export { NOTES, ROOT_OFFSETS, midiToNoteName, normalizeKey, noteNameToMidi } from './notes.js';
export {
  INSTRUMENT_CONFIGS, type InstrumentConfig, type InstrumentName, type TuningInfo,
} from './instruments.js';
export { CHORD_FORMULAS, normalizeSuffix } from './chords.js';
export {
  computeFingersAndBarres, measureStretch, generateChordVoicings, parseChordInfo,
  type FingeringResult, type GeneratedPosition, type ParsedChord, type VoicingOptions,
} from './fretted.js';
export { calculateChordChangeCost, solveFrettedProgression } from './fretted-progression.js';
export {
  calculateVoiceLeadingCost, calculateVoiceLeadingDistance, generatePianoVoicingCandidates,
  getVoiceLedVoicing, getVoicedMidiNotes, parseChordDetails, selectBestIsolatedVoicing,
  solveProgressionVoicings,
  type ParsedChordDetails, type PianoVoicing, type PianoVoicingStyle,
} from './piano.js';
