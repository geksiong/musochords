import { type GeneratedPosition, type VoicingOptions } from './fretted.js';
import { type InstrumentName } from './instruments.js';
/**
 * How much work it is to change from one voicing to another, for the fretting hand: 0 if nothing
 * moves. Fingers that stay down cost nothing, and fingers that slide along their strings cost less
 * than those that are lifted and put down elsewhere.
 */
export declare function calculateChordChangeCost(from: GeneratedPosition, to: GeneratedPosition): number;
/**
 * Chooses a voicing and fingering for each chord of a progression so that the changes between them
 * are easy, without giving up good shapes. It is treated as a loop.
 *
 * Returns one entry per chord given: null for one that is blank or not a chord name (such as
 * "N.C."), or that has no playable voicing.
 */
export declare function solveFrettedProgression(instrumentName: InstrumentName, chords: (string | null | undefined)[], tuning?: string | number[], voicingOptions?: VoicingOptions): (GeneratedPosition | null)[];
