import { INSTRUMENT_CONFIGS, type InstrumentConfig, type InstrumentName } from './instruments.js';
import { normalizeKey, parsePitchClass, spellChordNote, splitBass, tidyNoteName, withOctave } from './notes.js';
import { CHORD_FORMULAS, normalizeSuffix } from './chords.js';

export interface GeneratedPosition {
  frets: number[]; // -1 = muted, 0 = open, >0 = fret number
  fingers: number[]; // 0 = none, 1 = index, 2 = middle, 3 = ring, 4 = pinky
  baseFret: number;
  barres: number[];
  capo?: boolean;
  score: number;
  noteNames: string[]; // Note names with octaves (e.g. ["E2", "A2", "D3", "G3", "B3", "E4"])
  pitchClasses: number[];
  tags: string[];
  inversionLabel: string;
  fretSpan: number;
}

export interface ParsedChord {
  root: string;
  normalizedRoot: string;
  rootPitchClass: number;
  suffix: string;
  formula: { label: string; intervals: number[]; essentialIndices: number[] };
  targetPitchClasses: number[];
  essentialPitchClasses: number[];
  noteNames: string[];
  /** The bass note, which in a slash chord such as C/Bb may not be one of the chord's */
  bassRoot: string;
  bassPitchClass: number;
  isSlash: boolean;
  /** false if the key or suffix was not understood; C and major are used in their place */
  recognized: boolean;
}

/**
 * Looks up a chord. The suffix may end in a bass note: "m7/G", or "/E" for a major chord.
 */
export function parseChordInfo(key: string, suffix: string): ParsedChord {
  const [type, bass] = splitBass(suffix);
  const normKey = normalizeKey(key);
  const normSuffix = normalizeSuffix(type);
  const pitchClass = parsePitchClass(key);
  const rootOffset = pitchClass ?? 0;

  const knownSuffix = Object.hasOwn(CHORD_FORMULAS, normSuffix);
  const formula = CHORD_FORMULAS[knownSuffix ? normSuffix : 'major'];
  const targetPitchClasses = Array.from(
    new Set(formula.intervals.map(inv => (rootOffset + inv) % 12))
  );

  const essentialPitchClasses = formula.essentialIndices.map(
    idx => (rootOffset + formula.intervals[idx]) % 12
  );

  const spelledRoot = pitchClass === null ? 'C' : tidyNoteName(key);
  const noteNames = targetPitchClasses.map(pc => spellChordNote(spelledRoot, formula.intervals, pc));

  return {
    root: key,
    normalizedRoot: normKey,
    rootPitchClass: rootOffset,
    suffix: normSuffix,
    formula,
    targetPitchClasses,
    essentialPitchClasses,
    noteNames,
    bassRoot: bass ?? spelledRoot,
    bassPitchClass: (bass === null ? null : parsePitchClass(bass)) ?? rootOffset,
    isSlash: bass !== null,
    recognized: pitchClass !== null && knownSuffix,
  };
}

/**
 * Memory cache for generated voicings
 */
const voicingCache = new Map<string, GeneratedPosition[]>();

function copyPosition(p: GeneratedPosition): GeneratedPosition {
  return {
    ...p,
    frets: [...p.frets],
    fingers: [...p.fingers],
    barres: [...p.barres],
    noteNames: [...p.noteNames],
    pitchClasses: [...p.pitchClasses],
    tags: [...p.tags],
  };
}

interface Candidate {
  frets: number[];
  score: number;
  lowestWindow: number; // the lowest position of the hand that reaches every fret
}

/** Best score first; equal scores go by position, then by the frets from the first string on */
function compareCandidates(a: Candidate, b: Candidate): number {
  if (a.score !== b.score) return b.score - a.score;
  if (a.lowestWindow !== b.lowestWindow) return a.lowestWindow - b.lowestWindow;
  const i = a.frets.findIndex((f, s) => f !== b.frets[s]);
  return i === -1 ? 0 : a.frets[i] - b.frets[i];
}

const HIGHEST_POSITION = 12;
const MAX_FINGERS = 4;
// Each string makes the search several times longer: 9 can take half a second
const MAX_STRINGS = 9;

/**
 * Tries every playable combination of frets, one hand position at a time, and returns the best.
 * `complete` asks for voicings with all essential notes; without it, for those lacking some.
 */
function findBestVoicings(
  inst: InstrumentConfig,
  tuning: number[],
  parsed: ParsedChord,
  complete: boolean,
  limit: number,
  { noBarres, maxStretch, minFret: lowestFret, maxFret: highestFret }: Required<VoicingOptions>
): Candidate[] {
  const { maxSpan, lightStrumming = false } = inst;
  const maxFrets = Math.min(inst.maxFrets, highestFret);
  const numStrings = tuning.length;
  const minSounding = numStrings >= 6 ? 3 : 2;

  // Sets of pitch classes are kept as bits, which makes them quick to combine
  const bit = (pc: number) => 1 << pc;
  const chordNotes = parsed.targetPitchClasses.reduce((set, pc) => set | bit(pc), 0);
  const bass = parsed.isSlash ? bit(parsed.bassPitchClass) : 0;
  const playable = chordNotes | bass;
  // With more notes in the chord than strings, a ukulele player leaves out the root
  const rootOptional = lightStrumming && countBits(playable) > numStrings;
  const root = rootOptional ? 0 : bit(parsed.rootPitchClass);
  const essentials = parsed.essentialPitchClasses.map(bit).filter(b => !rootOptional || b !== bit(parsed.rootPitchClass));
  const allEssentials = essentials.reduce((set, b) => set | b, 0);
  const required = root | bass | (complete ? allEssentials : 0);

  let found: Candidate[] = [];
  let worstKept = 0;
  const keep = (candidate: Candidate) => {
    found.push(candidate);
    if (found.length >= limit * 4) {
      found = found.sort(compareCandidates).slice(0, limit);
      worstKept = found[limit - 1]?.score ?? 0;
    }
  };

  const frets: number[] = new Array(numStrings).fill(-1);

  for (let position = 1; position <= HIGHEST_POSITION; position++) {
    // For each string, the frets within reach that give a chord note or the bass note
    const options: number[][] = tuning.map(open => {
      const list = playable & bit(open % 12) ? [0] : [];
      for (let f = Math.max(position, lowestFret); f <= Math.min(position + maxSpan, maxFrets); f++) {
        if (playable & bit((open + f) % 12)) list.push(f);
      }
      return list;
    });

    // What the strings from s on can still add
    const notesFrom: number[] = new Array(numStrings + 1).fill(0);
    const positionFretFrom: boolean[] = new Array(numStrings + 1).fill(false);
    for (let s = numStrings - 1; s >= 0; s--) {
      notesFrom[s] = options[s].reduce((set, f) => set | bit((tuning[s] + f) % 12), notesFrom[s + 1]);
      positionFretFrom[s] = positionFretFrom[s + 1] || options[s].includes(position);
    }

    const search = (
      s: number, notes: number, sounding: number, mutesSinceLast: number, innerMutes: number,
      minFret: number, maxFret: number
    ) => {
      if (((notes | notesFrom[s]) & required) !== required) return;
      if (sounding + numStrings - s < minSounding) return;
      // A shape is counted once, in the position of its lowest fret. All-open shapes count in
      // the first position, and those above the highest position in that one.
      if (minFret !== position && !positionFretFrom[s]) {
        if (minFret === Infinity ? s === numStrings && position > 1 : position < HIGHEST_POSITION) return;
      }

      if (s < numStrings) {
        frets[s] = -1;
        search(s + 1, notes, sounding, mutesSinceLast + 1, innerMutes, minFret, maxFret);
        const mutes = sounding === 0 ? 0 : innerMutes + mutesSinceLast;
        if (mutes > 1) return; // Too choppy
        for (const f of options[s]) {
          const lowest = f > 0 ? Math.min(minFret, f) : minFret;
          const highest = Math.max(maxFret, f);
          if (highest - lowest > maxStretch + 1) continue; // see measureStretch
          frets[s] = f;
          search(s + 1, notes | bit((tuning[s] + f) % 12), sounding + 1, 0, mutes, lowest, highest);
        }
        return;
      }

      let distinctFrets = 0;
      for (const f of frets) if (f > 0) distinctFrets |= 1 << (f - position);
      if (countBits(distinctFrets) > MAX_FINGERS) return;
      // On a ukulele the bass note can be anywhere, as no string is a real bass
      if (bass && !lightStrumming && !hasBass(frets, tuning, parsed)) return;
      if (!complete) {
        const count = essentials.filter(b => notes & b).length;
        if (count === essentials.length || count < Math.min(2, essentials.length)) return;
      }

      // Working out the fingering is slow, so skip it if the best it could give is too low
      const shapeScore = scoreShape(frets, parsed, tuning, countBits(notes & chordNotes), innerMutes, lightStrumming);
      if (shapeScore + (noBarres ? FIFTH_IN_BASS : BARRE_BONUS) < worstKept) return;
      const fingering = computeFingersAndBarres(frets, numStrings);
      if (noBarres && hasWideBarre(fingering.fingers)) return;
      if (maxStretch < Infinity && measureStretch(frets, fingering.fingers) > maxStretch) return;
      const score = shapeScore + scoreFingering(frets, fingering, parsed.isSlash, lightStrumming)
        - (noBarres ? costOfAvoidingBarres(frets, fingering, tuning, parsed, innerMutes) : 0);
      if (score > 0 && score >= worstKept) {
        keep({ frets: [...frets], score, lowestWindow: Math.max(1, maxFret - maxSpan) });
      }
    };

    search(0, 0, 0, 0, 0, Infinity, 0);
  }

  return found.sort(compareCandidates).slice(0, limit);
}

// Points for the guitar when barres are left out
const SECOND_HALF_BARRE = 40;
const INNER_MUTE = 60;
const FIFTH_IN_BASS = 45;
const CROSSED_STRETCH = 60;

/**
 * Without barres the usual shapes of many chords are gone. Of the rest, prefer those that a beginner
 * would be shown: without half barres or muted strings in the middle, and with the 5th in the bass
 * if need be, as in the easy B (xx4442) and Bm (xx4432).
 */
function costOfAvoidingBarres(
  frets: number[], { fingers, barres }: FingeringResult, tuning: number[], parsed: ParsedChord, innerMutes: number
): number {
  if (frets.length < 6) return 0;
  const halfBarres = [1, 2, 3, 4].filter(finger => fingers.indexOf(finger) !== fingers.lastIndexOf(finger)).length;
  const bonus = barres.length > 0 && !frets.includes(0) ? BARRE_BONUS : 0;
  const hasFifthInBass = !parsed.isSlash && lowestMidi(frets, tuning) % 12 === (parsed.rootPitchClass + 7) % 12;
  return bonus + Math.max(0, halfBarres - 1) * SECOND_HALF_BARRE + innerMutes * INNER_MUTE - (hasFifthInBass ? FIFTH_IN_BASS : 0)
    + costOfCrossedStretches(frets, fingers);
}

/**
 * Reaching two frets up is harder when the higher finger is on a thicker string: from the index to the
 * middle finger, as in Gm (310033), or from the middle to the ring or little finger across two or more
 * strings, as in Cm (x31013).
 */
function costOfCrossedStretches(frets: number[], fingers: number[]): number {
  const cost = countCrossedStretches(frets, fingers) * CROSSED_STRETCH;
  // Charged for all guitar chords already
  return isPinkyCramped(frets, fingers) ? cost - CROSSED_STRETCH : cost;
}

function countCrossedStretches(frets: number[], fingers: number[]): number {
  const [index, middle, ring, pinky] = [1, 2, 3, 4].map(finger => fingers.indexOf(finger));
  let count = 0;
  if (index >= 0 && middle >= 0 && middle < index && frets[middle] - frets[index] >= 2) count++;
  for (const higher of [ring, pinky]) {
    if (higher >= 0 && middle - higher >= 2 && frets[higher] - frets[middle] >= 2) count++;
  }
  return count;
}

/**
 * How far the hand has to open, in frets. The hand slants, so a higher finger reaches further on a thinner
 * string than its neighbours are on: A/C# (x42225) is 2, though it covers 3. Reaching back to a thicker
 * string has no such help, as in E/G# (4x2100), which is 3, and between some fingers it is a fret harder,
 * as in Gm (310033), also 3.
 */
export function measureStretch(frets: number[], fingers: number[]): number {
  const middleOf = (finger: number) => (fingers.indexOf(finger) + fingers.lastIndexOf(finger)) / 2;
  const used = [1, 2, 3, 4].filter(finger => fingers.includes(finger));
  let stretch = 0;
  for (const low of used) {
    for (const high of used) {
      const apart = frets[fingers.indexOf(high)] - frets[fingers.indexOf(low)];
      stretch = Math.max(stretch, apart >= 3 && middleOf(high) > middleOf(low) ? apart - 1 : apart);
    }
  }
  // Only guitar fingerings leave out a finger for a wider gap, so only there do these say anything
  if (frets.length < 6) return stretch;
  // With the little finger free, the others can move up one: xx0331 is easy with 3-4-1
  const isEasedByMovingUp = !fingers.includes(4) && fingers.includes(1);
  const eased = isEasedByMovingUp ? fingers.map(finger => (finger > 1 ? finger + 1 : finger)) : fingers;
  return countCrossedStretches(frets, eased) > 0 ? Math.max(stretch, 3) : stretch;
}

/**
 * Whether the little finger reaches two frets up from the middle finger, back across two or more strings,
 * and must stay clear of an open string beside it: Bm as x20402, or Cm as x35043
 */
function isPinkyCramped(frets: number[], fingers: number[]): boolean {
  const middle = fingers.indexOf(2);
  const pinky = fingers.indexOf(4);
  return pinky >= 0 && middle - pinky >= 2 && frets[pinky] - frets[middle] >= 2 && frets[pinky + 1] === 0;
}

/** Whether any finger lies across three or more strings. Two, as in the small F (xx3211), are easy. */
function hasWideBarre(fingers: number[]): boolean {
  return [1, 2, 3, 4].some(finger => fingers.lastIndexOf(finger) - fingers.indexOf(finger) >= 2);
}

/**
 * Whether the bass note of a slash chord is the lowest one. If it is not a note of the chord, it
 * must not be anywhere else either.
 */
function hasBass(frets: number[], tuning: number[], { bassPitchClass, targetPitchClasses }: ParsedChord): boolean {
  if (lowestMidi(frets, tuning) % 12 !== bassPitchClass) return false;
  return targetPitchClasses.includes(bassPitchClass)
    || frets.filter((f, s) => f >= 0 && (tuning[s] + f) % 12 === bassPitchClass).length === 1;
}

function countBits(n: number): number {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
}

export interface VoicingOptions {
  /** Leave out voicings where a finger lies across three or more strings */
  noBarres?: boolean;
  /** How far the hand may open, in frets: 2 for open C (x32010) and A/C# (x42225), 3 for E/G# (4x2100) */
  maxStretch?: number;
  /** Lowest fret to press. Open strings are always allowed. */
  minFret?: number;
  /** Highest fret to press */
  maxFret?: number;
}

/**
 * Generates voicings of a chord for a fretted instrument: the best-scoring ones, listed from the
 * lowest position on the neck to the highest.
 *
 * The suffix may end in a bass note, e.g. "m7/G". The tuning is the name of one of the instrument's
 * tunings, or the MIDI note of each open string, for up to 9 strings.
 */
export function generateChordVoicings(
  instrumentName: InstrumentName = 'guitar',
  key: string = 'C',
  suffix: string = 'major',
  tuning?: string | number[],
  maxVoicings: number = 32,
  { noBarres = false, maxStretch = Infinity, minFret = 1, maxFret = Infinity }: VoicingOptions = {}
): GeneratedPosition[] {
  const inst = INSTRUMENT_CONFIGS[instrumentName] || INSTRUMENT_CONFIGS['guitar'];
  const midi = Array.isArray(tuning)
    ? tuning
    : (inst.tunings[tuning ?? inst.defaultTuning] || inst.tunings[inst.defaultTuning]).midi;
  if (midi.length < 1 || midi.length > MAX_STRINGS || !midi.every(note => Number.isInteger(note) && note >= 0)) {
    throw new RangeError(`A tuning needs a MIDI note number for each string, for 1 to ${MAX_STRINGS} strings`);
  }
  const parsed = parseChordInfo(key, suffix);
  const limits = { noBarres, maxStretch, minFret, maxFret };

  const cacheKey = `${instrumentName}_${midi}_${key}_${suffix}_${maxVoicings}_${Object.values(limits)}`;
  const cached = voicingCache.get(cacheKey);
  if (cached) return cached.map(copyPosition);

  // Voicings without some essential note are used only if there is no complete one
  let topCandidates = findBestVoicings(inst, midi, parsed, true, maxVoicings, limits);
  if (topCandidates.length === 0) {
    topCandidates = findBestVoicings(inst, midi, parsed, false, maxVoicings, limits);
  }

  // Helper for sorting by fretted position from lowest to highest
  const getMinFretPos = (frets: number[]) => {
    const fretted = frets.filter(f => f > 0);
    return fretted.length > 0 ? Math.min(...fretted) : 0;
  };

  const getMaxFretPos = (frets: number[]) => {
    const fretted = frets.filter(f => f > 0);
    return fretted.length > 0 ? Math.max(...fretted) : 0;
  };

  topCandidates.sort((a, b) => {
    const minA = getMinFretPos(a.frets);
    const minB = getMinFretPos(b.frets);
    if (minA !== minB) return minA - minB;

    const maxA = getMaxFretPos(a.frets);
    const maxB = getMaxFretPos(b.frets);
    if (maxA !== maxB) return maxA - maxB;

    return b.score - a.score;
  });

  // Convert to final GeneratedPosition format
  const result: GeneratedPosition[] = topCandidates.map(c => {
    const fingering = computeFingersAndBarres(c.frets, midi.length);
    const { noteNames, pitchClasses, inversionLabel, tags, fretSpan } = computeVoicingMetadata(
      c.frets,
      fingering.barres,
      midi,
      parsed
    );

    // Calculate actual baseFret for rendering (lowest fretted position or 1)
    const fretted = c.frets.filter(f => f > 0);
    const displayBaseFret = fretted.length > 0 ? Math.min(...fretted) : 1;

    return {
      frets: c.frets,
      fingers: fingering.fingers,
      baseFret: displayBaseFret,
      barres: fingering.barres,
      score: c.score,
      noteNames,
      pitchClasses,
      tags,
      inversionLabel,
      fretSpan,
    };
  });

  // Callers get copies, so changing a result cannot corrupt the cache
  voicingCache.set(cacheKey, result.map(copyPosition));
  return result;
}

export interface FingeringResult {
  fingers: number[];
  barres: number[];
  isPractical: boolean;
  penalty: number;
}

const FLATTENED_FINGER_PENALTY = 20;
const STRETCH_PENALTY = 60;
const BLOCKED_STRINGS_PENALTY = 150;

/**
 * Splits strings pressed at the same fret into runs that one flattened finger can cover:
 * strings in between must be muted.
 */
function groupByReach(strings: number[], frets: number[]): number[][] {
  const groups: number[][] = [];
  for (const s of strings) {
    const last = groups[groups.length - 1];
    const previous = last?.[last.length - 1];
    if (last && frets.slice(previous + 1, s).every(f => f === -1)) last.push(s);
    else groups.push([s]);
  }
  return groups;
}

/**
 * Assign ergonomic fingerings (1=index, 2=middle, 3=ring, 4=pinky) and detect valid barres.
 */
export function computeFingersAndBarres(frets: number[], numStrings: number): FingeringResult {
  const fingers = new Array(frets.length).fill(0);
  const barres: number[] = [];
  let isPractical = true;
  let penalty = 0;

  const fretted = frets
    .map((f, i) => ({ fret: f, stringIndex: i }))
    .filter(item => item.fret > 0);

  if (fretted.length === 0) {
    return { fingers, barres, isPractical: true, penalty: 0 };
  }

  const minFret = Math.min(...fretted.map(item => item.fret));
  const maxFret = Math.max(...fretted.map(item => item.fret));
  const span = maxFret - minFret;

  // 1. Barre Detection
  const stringsAtMinFret = fretted.filter(item => item.fret === minFret).map(item => item.stringIndex);
  let isBarre = false;

  // Open strings can only ring below a barre, here one over just the last strings, as in Dm7 (xx0211)
  const highestOpen = frets.lastIndexOf(0);
  const isFree = highestOpen === -1
    || (numStrings >= 6 && stringsAtMinFret[0] > highestOpen && maxFret > minFret
      && numStrings - stringsAtMinFret[0] === stringsAtMinFret.length);
  if (stringsAtMinFret.length >= 2 && isFree) {
    const minString = Math.min(...stringsAtMinFret);
    const maxString = Math.max(...stringsAtMinFret);

    // Check if all intermediate strings between minString and maxString are valid under a barre
    let barreValid = true;
    for (let s = minString; s <= maxString; s++) {
      if (frets[s] === 0 || (frets[s] > 0 && frets[s] < minFret)) {
        barreValid = false;
        break;
      }
    }

    if (barreValid) {
      isBarre = true;
      barres.push(minFret);
      for (let s = minString; s <= maxString; s++) {
        if (frets[s] === minFret) {
          fingers[s] = 1;
        }
      }
    }
  }

  // 2. Process remaining fretted strings
  const remaining = fretted.filter(item => fingers[item.stringIndex] === 0);

  // Group remaining strings by fret ascending
  const fretMap = new Map<number, number[]>();
  for (const item of remaining) {
    if (!fretMap.has(item.fret)) fretMap.set(item.fret, []);
    fretMap.get(item.fret)!.push(item.stringIndex);
  }

  const sortedFrets = Array.from(fretMap.keys()).sort((a, b) => a - b);
  let lastAssignedFinger = isBarre ? 1 : 0;

  for (let idx = 0; idx < sortedFrets.length; idx++) {
    const f = sortedFrets[idx];
    const stringsOnFret = fretMap.get(f)!;
    // Sort strings by index
    stringsOnFret.sort((a, b) => a - b);

    // Remaining distinct frets to process including this one
    const remainingDistinctFrets = sortedFrets.length - idx;

    // One finger per string if there are enough, keeping one back for each higher fret.
    // Otherwise a finger may cover neighbouring strings, e.g. the ring finger in C9 (x32333).
    const available = 4 - lastAssignedFinger - (remainingDistinctFrets - 1);
    const groups = stringsOnFret.length <= available
      ? stringsOnFret.map(s => [s])
      : groupByReach(stringsOnFret, frets);

    if (groups.length > available) {
      isPractical = false;
      penalty += 250;
    }
    for (const group of groups) {
      lastAssignedFinger = Math.min(4, lastAssignedFinger + 1);
      for (const s of group) fingers[s] = lastAssignedFinger;
      // Flattening any finger but the index is harder than using separate ones
      if (group.length > 1 && lastAssignedFinger > 1) penalty += FLATTENED_FINGER_PENALTY;
    }
  }

  // Leave a finger out where the frets are two apart, if there is one to spare: Fm (133111) is
  // played 1-3-4-1-1-1, not 1-2-3-1-1-1
  if (isBarre || numStrings >= 6) {
    // Without a barre the index and middle finger can reach that far
    for (let finger = isBarre ? 2 : 3; finger <= lastAssignedFinger && lastAssignedFinger < 4; finger++) {
      const gap = frets[fingers.indexOf(finger)] - frets[fingers.indexOf(finger - 1)];
      if (gap < 2) continue;
      const spare = Math.min(gap - 1, 4 - lastAssignedFinger);
      fingers.forEach((f, i) => { if (f >= finger) fingers[i] += spare; });
      lastAssignedFinger += spare;
      finger += spare;
    }
  }

  // The middle, ring and little finger do not spread as far as the index finger: Cm as x31013 would
  // need a gap of two frets between the middle and the ring finger
  if (numStrings >= 6) {
    const fretOf = (finger: number) => frets[fingers.indexOf(finger)];
    const used = [1, 2, 3, 4].filter(finger => fingers.includes(finger));
    for (let i = 1; i < used.length; i++) {
      const reach = used[i] - used[i - 1] + (used[i - 1] === 1 ? 1 : 0);
      penalty += Math.max(0, fretOf(used[i]) - fretOf(used[i - 1]) - reach) * STRETCH_PENALTY;
    }

    // A flattened finger gets in the way of the strings after it. Nothing can ring open there, nor can
    // other fingers curl round in front of it, as in 332210. Only the index finger fits behind it.
    for (const finger of used.filter(f => f > 1)) {
      const last = fingers.lastIndexOf(finger);
      if (last === fingers.indexOf(finger)) continue;
      const isBlocked = frets.some((f, s) => s > last && (f === 0 || (f > 0 && f < frets[last] && fingers[s] > 1)));
      if (isBlocked) penalty += BLOCKED_STRINGS_PENALTY;
    }
  }

  // 3. Ergonomic & Physical Feasibility Checks
  if (numStrings <= 4) {
    if (span > 6) {
      isPractical = false;
      penalty += 200;
    }
  } else {
    if (span > 4) {
      isPractical = false;
      penalty += 200;
    }
  }

  return { fingers, barres, isPractical, penalty };
}

/**
 * The lowest note that sounds. On a high-G ukulele or a banjo it is not on the first string.
 */
function lowestMidi(frets: number[], tuning: number[]): number {
  return Math.min(...frets.flatMap((f, i) => (f >= 0 ? [tuning[i] + f] : [])));
}

const BARRE_BONUS = 35;
const CRAMPED_PINKY = 100;
const THIN_SHAPE = 50;
// On a ukulele the bonus must not outweigh a shape nearer the nut: Dm7 is 2213, not 5555
const LIGHT_BARRE_BONUS = 10;

/**
 * Score the fingering of a voicing: at most BARRE_BONUS
 */
function scoreFingering(
  frets: number[], fingering: FingeringResult, isSlash: boolean, lightStrumming: boolean
): number {
  const { fingers, barres, isPractical, penalty } = fingering;
  const barreBonus = lightStrumming ? LIGHT_BARRE_BONUS : BARRE_BONUS;
  let score = (barres.length > 0 && !frets.includes(0) ? barreBonus : 0) - penalty - (isPractical ? 0 : 300);
  if (frets.length >= 6) {
    if (barres.length > 0) {
      // A barre that starts above the bass string, with the bass fretted by another finger, is awkward
      // unless it only covers two neighbouring strings. Slash chords are often played like that, if no
      // other finger is in the middle of the barre, as in A/C# (x42225).
      const first = fingers.indexOf(1);
      const last = fingers.lastIndexOf(1);
      const isUsual = isSlash && fingers.slice(first, last + 1).every(finger => finger === 1);
      if (!isUsual && first > frets.findIndex(f => f >= 0) && last - first >= 2) score -= 30;
    }
    if (isPinkyCramped(frets, fingers)) score -= CRAMPED_PINKY;
  }
  return score;
}

/**
 * Score a voicing on its notes, bass and position on the neck, leaving out the fingering
 */
function scoreShape(
  frets: number[],
  parsed: ParsedChord,
  tuning: number[],
  distinctNotes: number,
  innerMutes: number,
  lightStrumming: boolean
): number {
  let minFret = Infinity;
  let maxFret = 0;
  let lowest = Infinity;
  let open = 0;
  let muted = 0;
  for (let i = 0; i < frets.length; i++) {
    const f = frets[i];
    if (f < 0) {
      muted++;
      continue;
    }
    lowest = Math.min(lowest, tuning[i] + f);
    if (f === 0) open++;
    else {
      minFret = Math.min(minFret, f);
      maxFret = Math.max(maxFret, f);
    }
  }
  const fewStrings = frets.length <= 4;

  // Coverage of the chord's notes
  const isGuitar = frets.length >= 6;
  let score = 100 + Math.round((distinctNotes / parsed.targetPitchClasses.length) * (isGuitar ? 50 : 120));

  // The right note in the bass, or an inversion, which is heard most clearly on a guitar
  if (lowest % 12 === parsed.bassPitchClass && !lightStrumming) score += 90;
  else if (!isGuitar) score += 30;

  // The lowest strings of a guitar are often left out, so muting them costs less
  if (isGuitar && frets[0] < 0) score += frets[1] < 0 ? 45 : 30;

  // Short stretches, low on the neck
  if (maxFret === 0 && lightStrumming) minFret = 0;
  if (minFret !== Infinity) {
    const span = maxFret - minFret;
    if (lightStrumming) score += (4 - span) * 10 - Math.max(0, span - 3) * 20;
    else score += fewStrings ? Math.max(-20, (4 - span) * 10) : (4 - span) * (isGuitar ? 10 : 20);
    score += Math.max(0, (12 - minFret) * (lightStrumming ? 9 : 4));
  }

  if (isGuitar) {
    // The first three frets are where most players look first, but a full barre is hardest at the nut
    if (maxFret <= 3) score += 30;
    if (minFret !== Infinity && minFret > 7) score -= 10 * (minFret - 7);
    if (minFret === 1 && frets[0] === 1 && frets[frets.length - 1] === 1) score -= 20;

    // Three strings sound thin, unless it is a power chord
    if (frets.length - muted < 4 && parsed.targetPitchClasses.length > 2) score -= THIN_SHAPE;

    // Low notes close together sound muddy, and so does a 2nd or 4th next to the bass
    const bassString = frets.findIndex(f => f >= 0);
    const nextString = frets.findIndex((f, i) => i > bassString && f >= 0);
    const next = tuning[nextString] + frets[nextString];
    const gap = next - tuning[bassString] - frets[bassString];
    if (gap > 0 && gap <= 3) score -= 35;
    if (!parsed.isSlash && [1, 2, 5].includes((next - parsed.rootPitchClass) % 12)) score -= 30;

    // The bass of a slash chord should sound low. From the 5th fret of the 4th string up, the same note is
    // within reach an octave lower: Am/G is 302210, not xx5555.
    if (parsed.isSlash && frets[bassString] > 4 && bassString >= frets.length - 4) score -= 10;
    if (parsed.isSlash && bassString >= frets.length - 3) score -= 20;
  }

  // Closed 4-string chop chord / movable shape
  if (!lightStrumming && frets.length === 4 && open === 0 && muted === 0) score += 60;

  // Open strings help near the nut, but are awkward to mix with notes higher up the neck
  const fretsPastOpenPosition = Math.max(0, maxFret - 4);
  score += open * (fretsPastOpenPosition === 0 ? (isGuitar ? 12 : lightStrumming ? 20 : 25) : -10 * fretsPastOpenPosition);

  // Sounding strings are good, muted ones bad, and worse between sounding ones
  return score + (frets.length - muted) * 15 - muted * (lightStrumming ? 80 : 15) - innerMutes * 35;
}

/**
 * Computes human-readable metadata, tags, note names, and inversions
 */
function computeVoicingMetadata(
  frets: number[],
  barres: number[],
  tuning: number[],
  parsed: ParsedChord
): {
  noteNames: string[];
  pitchClasses: number[];
  inversionLabel: string;
  tags: string[];
  fretSpan: number;
} {
  const spell = (pc: number) => (parsed.isSlash && pc === parsed.bassPitchClass ? parsed.bassRoot
    : parsed.noteNames[parsed.targetPitchClasses.indexOf(pc)]);
  const noteNames: string[] = [];
  const pitchClasses: number[] = [];

  frets.forEach((f, i) => {
    if (f >= 0) {
      const midi = tuning[i] + f;
      noteNames.push(withOctave(spell(midi % 12), midi));
      pitchClasses.push(midi % 12);
    } else {
      noteNames.push('X');
      pitchClasses.push(-1);
    }
  });

  const bassPitchClass = lowestMidi(frets, tuning) % 12;

  let inversionLabel = 'Root Position';
  if (bassPitchClass !== parsed.rootPitchClass) {
    const bassNoteName = spell(bassPitchClass);
    inversionLabel = parsed.targetPitchClasses.includes(bassPitchClass)
      ? `Inversion (Slash ${bassNoteName})`
      : `Slash ${bassNoteName}`;
  }

  const tags: string[] = [];
  if (frets.includes(0)) tags.push('Open Position');
  if (frets.every(f => f > 0)) {
    if (frets.length === 4) tags.push('Chop Chord');
    else tags.push('Closed Voicing');
  }
  if (barres.length > 0) tags.push('Barre Chord');
  if (!pitchClasses.includes(parsed.rootPitchClass)) tags.push('No Root');
  if (bassPitchClass === parsed.rootPitchClass) tags.push('Root in Bass');
  else if (parsed.targetPitchClasses.includes(bassPitchClass)) tags.push('Inverted Bass');
  else tags.push('Slash Bass');

  const fretted = frets.filter(f => f > 0);
  const fretSpan = fretted.length > 0 ? Math.max(...fretted) - Math.min(...fretted) : 0;
  if (fretSpan <= 2 && fretted.length >= 3) tags.push('Compact Reach');

  return { noteNames, pitchClasses, inversionLabel, tags, fretSpan };
}
