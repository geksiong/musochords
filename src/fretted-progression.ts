import { generateChordVoicings, parseChordInfo, type GeneratedPosition } from './fretted.js';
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

/**
 * How much work it is to change from one voicing to another, for the fretting hand: 0 if nothing
 * moves. Fingers that stay down cost nothing, and fingers that slide along their strings cost less
 * than those that are lifted and put down elsewhere.
 */
export function calculateChordChangeCost(from: GeneratedPosition, to: GeneratedPosition): number {
  const before = placeFingers(from);
  const after = placeFingers(to);
  const handBefore = handPosition(before);
  const handAfter = handPosition(after);
  const shift = handBefore === null || handAfter === null ? 0 : handAfter - handBefore;

  let cost = Math.abs(shift) * 2;
  for (let finger = 1; finger <= 4; finger++) {
    const a = before[finger];
    const b = after[finger];
    if (!a && !b) continue;
    if (!b) cost += 0.5; // lifted
    else if (!a) cost += 1; // put down
    else {
      const across = Math.abs(middle(b.strings) - middle(a.strings));
      const sameStrings = a.strings.join() === b.strings.join();
      if (sameStrings && a.fret === b.fret) continue; // stays down
      if (sameStrings) cost += 0.5 + 0.5 * Math.abs(b.fret - a.fret - shift); // slides
      else cost += 2 + 0.5 * across + 0.5 * Math.abs(b.fret - a.fret - shift);
    }
  }
  return cost;
}

/**
 * The ways to finger a voicing, its own fingering first. Fingers stay in the same order, so open G
 * can be played with fingers 1-2-3 or 2-3-4, but the hand never has to reach behind the nut.
 */
function alternativeFingerings(voicing: GeneratedPosition): GeneratedPosition[] {
  const used = Math.max(...voicing.fingers);
  const result = [voicing];
  for (let set = 1; set < 16; set++) {
    const chosen = [1, 2, 3, 4].filter(finger => set & (1 << (finger - 1)));
    if (chosen.length !== used || chosen[used - 1] === used) continue;
    if (voicing.barres.length > 0 && chosen[0] !== 1) continue;
    const fingers = voicing.fingers.map(finger => (finger === 0 ? 0 : chosen[finger - 1]));
    const alternative = { ...voicing, fingers };
    if (handPosition(placeFingers(alternative))! >= 1) result.push(alternative);
  }
  return result;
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
const SILENT_LOWEST_STRING = 20;

/** Whether the strings start with the lowest, as on a guitar, so that the bass is heard clearly */
function hasBassStrings(instrumentName: InstrumentName, tuning?: string | number[]): boolean {
  const { tunings, defaultTuning } = INSTRUMENT_CONFIGS[instrumentName] ?? INSTRUMENT_CONFIGS.guitar;
  const midi = Array.isArray(tuning) ? tuning : (tunings[tuning ?? defaultTuning] ?? tunings[defaultTuning]).midi;
  return midi.length >= 5 && midi[0] === Math.min(...midi);
}

interface Option {
  voicing: GeneratedPosition;
  cost: number;
}

/** The voicings and fingerings to choose from for a chord */
function listOptions(instrumentName: InstrumentName, key: string, suffix: string, tuning?: string | number[]): Option[] {
  const voicings = generateChordVoicings(instrumentName, key, suffix, tuning, VOICINGS_PER_CHORD);
  const { bassPitchClass } = parseChordInfo(key, suffix);
  const lowestString = (v: GeneratedPosition) => v.pitchClasses.findIndex(pc => pc >= 0);
  const rightBass = hasBassStrings(instrumentName, tuning)
    ? voicings.filter(v => v.pitchClasses[lowestString(v)] === bassPitchClass)
    : [];

  return (rightBass.length > 0 ? rightBass : voicings).flatMap(voicing => {
    // A silent lowest string is normal if the bass note is on the next, so most of its penalty goes
    const score = voicing.score + (rightBass.length > 0 && lowestString(voicing) > 0 ? SILENT_LOWEST_STRING : 0);
    return alternativeFingerings(voicing)
      .map(option => ({ voicing: option, cost: discomfort(option) * POINTS_PER_COST - score }));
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
  tuning?: string | number[]
): (GeneratedPosition | null)[] {
  // A chord that repeats shares its list
  const byChord = new Map<string, Option[]>();
  const stages: Option[][] = [];
  const stageOf = chords.map(name => {
    const chord = name?.trim() ?? '';
    const parts = splitRoot(chord);
    if (!parts) return -1;
    let options = byChord.get(chord);
    if (!options) byChord.set(chord, options = listOptions(instrumentName, ...parts, tuning));
    return options.length === 0 ? -1 : stages.push(options) - 1;
  });

  const path = findCheapestPath(
    stages,
    option => option.cost,
    (from, to) => calculateChordChangeCost(from.voicing, to.voicing) * POINTS_PER_COST,
    true
  );
  return stageOf.map(i => (i === -1 ? null : path[i].voicing));
}
