import { generateChordVoicings, measureStretch, parseChordInfo, type GeneratedPosition, type VoicingOptions } from './fretted.js';
import { INSTRUMENT_CONFIGS, type InstrumentName } from './instruments.js';
import { splitRoot } from './notes.js';
import { findCheapestPath } from './path.js';

interface FingerPlace {
  fret: number;
  strings: number[];
}

/** Where each finger is, by finger number from 1 to 4; undefined if it is free */
function placeFingers({ frets, fingers }: GeneratedPosition): (FingerPlace | undefined)[] {
  const places: (FingerPlace | undefined)[] = new Array(5).fill(undefined);
  fingers.forEach((finger, s) => {
    if (finger === 0) return;
    const place = places[finger];
    if (place) place.strings.push(s);
    else places[finger] = { fret: frets[s], strings: [s] };
  });
  return places;
}

/** The fret where the index finger is, or would be; null if every string is open */
function handPosition(places: (FingerPlace | undefined)[]): number | null {
  const lowest = places.findIndex(place => place !== undefined);
  return lowest === -1 ? null : places[lowest]!.fret - lowest + 1;
}

const middle = (strings: number[]) => (strings[0] + strings[strings.length - 1]) / 2;

/** What changing to and from a voicing depends on */
interface Grip {
  places: (FingerPlace | undefined)[];
  hand: number | null;
}

function gripOf(voicing: GeneratedPosition): Grip {
  const places = placeFingers(voicing);
  return { places, hand: handPosition(places) };
}

/**
 * How much work it is to change from one voicing to another, for the fretting hand: 0 if nothing
 * moves. Fingers that stay down cost nothing, and fingers that slide along their strings cost less
 * than those that are lifted and put down elsewhere.
 */
export function calculateChordChangeCost(from: GeneratedPosition, to: GeneratedPosition): number {
  return changeGrip(gripOf(from), gripOf(to));
}

function changeGrip(from: Grip, to: Grip): number {
  const shift = from.hand === null || to.hand === null ? 0 : to.hand - from.hand;

  let cost = Math.abs(shift) * 2;
  for (let finger = 1; finger <= 4; finger++) {
    const a = from.places[finger];
    const b = to.places[finger];
    if (!a && !b) continue;
    if (!b) cost += 0.5; // lifted
    else if (!a) cost += 1; // put down
    else {
      const sameStrings = a.strings.length === b.strings.length && a.strings.every((string, i) => string === b.strings[i]);
      if (sameStrings && a.fret === b.fret) continue; // stays down
      if (sameStrings) cost += 0.5 + 0.5 * Math.abs(b.fret - a.fret - shift); // slides
      else cost += 2 + 0.5 * Math.abs(middle(b.strings) - middle(a.strings)) + 0.5 * Math.abs(b.fret - a.fret - shift);
    }
  }
  return cost;
}

/**
 * The ways to finger a voicing, its own fingering first. Fingers stay in the same order, so open G
 * can be played with fingers 1-2-3 or 2-3-4, but the hand never has to reach behind the nut.
 */
function alternativeFingerings(voicing: GeneratedPosition): GeneratedPosition[] {
  const own = [1, 2, 3, 4].filter(finger => voicing.fingers.includes(finger));
  const result = [voicing];
  for (let set = 1; set < 16; set++) {
    const chosen = [1, 2, 3, 4].filter(finger => set & (1 << (finger - 1)));
    if (chosen.length !== own.length || chosen.join() === own.join()) continue;
    if (voicing.barres.length > 0 && chosen[0] !== 1) continue;
    const fingers = voicing.fingers.map(finger => (finger === 0 ? 0 : chosen[own.indexOf(finger)]));
    const alternative = { ...voicing, fingers };
    if (handPosition(placeFingers(alternative))! >= 1) result.push(alternative);
  }
  return result;
}

/** Whether players often use an alternative fingering: 2-3 for two strings, as in Em, or 3-2-4 for open G */
function isAlsoUsual({ frets, fingers }: GeneratedPosition): boolean {
  const pressed = fingers.filter(finger => finger > 0);
  if (pressed.length === 2) return pressed.join() === '2,3' && Math.max(...frets) === 2;
  return frets.slice(0, 4).join() === '3,2,0,0' && fingers.slice(0, 2).join() === '3,2';
}

/**
 * How far a fingering is from the relaxed one finger per fret: frets that neighbouring fingers are
 * stretched over, and fingers left out between them.
 */
function discomfort(voicing: GeneratedPosition): number {
  const places = placeFingers(voicing);
  const used = [1, 2, 3, 4].filter(finger => places[finger]);
  return used.slice(1).reduce((sum, finger, i) => {
    const frets = places[finger]!.fret - places[used[i]]!.fret;
    return sum + Math.abs(Math.max(1, frets) - (finger - used[i]));
  }, 0);
}

// How many points of a voicing's score one unit of the cost of changing is worth
const POINTS_PER_COST = 4;
// Voicings considered for each chord, before those with the wrong bass are left out
const VOICINGS_PER_CHORD = 60;
const THIN_CHORD = 25;
// Cost of another fingering than the voicing's own, and of one that players use as well
const UNUSUAL_FINGERING = 5;
const OTHER_USUAL_FINGERING = 1;

/** The MIDI note of each open string */
function openStrings(instrumentName: InstrumentName, tuning?: string | number[]): number[] {
  const { tunings, defaultTuning } = INSTRUMENT_CONFIGS[instrumentName] ?? INSTRUMENT_CONFIGS.guitar;
  return Array.isArray(tuning) ? tuning : (tunings[tuning ?? defaultTuning] ?? tunings[defaultTuning]).midi;
}

/** Whether the strings start with the lowest, as on a guitar, so that the bass is heard clearly */
function hasBassStrings(midi: number[]): boolean {
  return midi.length >= 5 && midi[0] === Math.min(...midi);
}

interface Option {
  voicing: GeneratedPosition;
  grip: Grip;
  cost: number;
}

/** The voicings and fingerings to choose from for a chord */
function listOptions(
  instrumentName: InstrumentName, key: string, suffix: string, tuning?: string | number[], options?: VoicingOptions
): Option[] {
  const voicings = generateChordVoicings(instrumentName, key, suffix, tuning, VOICINGS_PER_CHORD, options);
  const { bassPitchClass, rootPitchClass, targetPitchClasses, isSlash } = parseChordInfo(key, suffix);
  // Within limits the 5th will do as well, as in the easy Bm (xx4432), or C (xx5558) at the 5th fret
  const { noBarres, maxStretch, minFret, maxFret } = options ?? {};
  const isLimited = noBarres || [maxStretch, minFret, maxFret].some(limit => limit !== undefined);
  const goodBass = isLimited && !isSlash ? [bassPitchClass, (rootPitchClass + 7) % 12] : [bassPitchClass];
  const lowestString = (v: GeneratedPosition) => v.pitchClasses.findIndex(pc => pc >= 0);
  const midi = openStrings(instrumentName, tuning);
  const rightBass = hasBassStrings(midi)
    ? voicings.filter(v => goodBass.includes(v.pitchClasses[lowestString(v)]))
    : [];

  return (rightBass.length > 0 ? rightBass : voicings).flatMap(voicing => alternativeFingerings(voicing)
    .filter(({ frets, fingers }) => measureStretch(frets, fingers) <= (options?.maxStretch ?? Infinity))
    .map(option => ({
      voicing: option,
      unusual: option === voicing ? 0 : isAlsoUsual(option) ? OTHER_USUAL_FINGERING : UNUSUAL_FINGERING,
    })))
    .map(({ voicing, unusual }) => {
      // Fewer notes are always easier to change to, so keep the solver from thinning chords out
      let missing = Math.max(0, voicing.frets.filter(f => f < 0).length - 2);
      if (midi.length >= 6) {
        missing += targetPitchClasses.filter(pc => !voicing.pitchClasses.includes(pc)).length;
        // Nor to leave out a low open string that has the bass note, as in E
        if (voicing.frets.some((f, s) => f < 0 && s < lowestString(voicing) && midi[s] % 12 === bassPitchClass)) missing++;
      }
      return { voicing, grip: gripOf(voicing), cost: (discomfort(voicing) + unusual) * POINTS_PER_COST + missing * THIN_CHORD - voicing.score };
    });
}

/**
 * Chooses a voicing and fingering for each chord of a progression so that the changes between them
 * are easy, without giving up good shapes. It is treated as a loop.
 *
 * Returns one entry per chord given: null for one that is blank or not a chord name (such as
 * "N.C."), or that has no playable voicing.
 */
export function solveFrettedProgression(
  instrumentName: InstrumentName,
  chords: (string | null | undefined)[],
  tuning?: string | number[],
  voicingOptions?: VoicingOptions
): (GeneratedPosition | null)[] {
  // A chord that repeats shares its list
  const byChord = new Map<string, Option[]>();
  const stages: Option[][] = [];
  const stageOf = chords.map(name => {
    const chord = name?.trim() ?? '';
    const parts = splitRoot(chord);
    if (!parts) return -1;
    let options = byChord.get(chord);
    if (!options) byChord.set(chord, options = listOptions(instrumentName, ...parts, tuning, voicingOptions));
    return options.length === 0 ? -1 : stages.push(options) - 1;
  });

  const path = findCheapestPath(
    stages,
    option => option.cost,
    (from, to) => changeGrip(from.grip, to.grip) * POINTS_PER_COST,
    true
  );
  return stageOf.map(i => (i === -1 ? null : path[i].voicing));
}
