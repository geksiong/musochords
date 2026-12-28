# API

Everything is imported from `'musochords'`. Notes are MIDI numbers (60 is middle C, C4) unless they are names. A *pitch class* is a note without its octave, from 0 for C to 11 for B.

## Fretted instruments

### `generateChordVoicings(instrument?, key?, suffix?, tuning?, maxVoicings?, options?)`

Returns `GeneratedPosition[]`: the best voicings, listed from the lowest position on the neck to the highest.

| Argument | Default | |
|---|---|---|
| `instrument` | `'guitar'` | an `InstrumentName` |
| `key` | `'C'` | any note name, such as `'F#'` or `'Bb'` |
| `suffix` | `'major'` | the chord type, optionally with a bass note: `'m7'`, `'m7/G'`, `'/E'`. The bass note is the lowest, except on ukulele, where it can be anywhere in the chord |
| `tuning` | the instrument's usual one | the name of one of its tunings, or an array with the MIDI note of each open string |
| `maxVoicings` | `32` | most voicings to return |
| `options` | `{}` | limits on the shapes, see below |

An unknown instrument is treated as guitar, and an unknown tuning name as the usual tuning. A tuning array must have 1 to 9 whole numbers of 0 or more; otherwise it throws a `RangeError`.

`VoicingOptions`, which can be combined:

| Option | |
|---|---|
| `noBarres` | `true` leaves out voicings where a finger lies across three or more strings. Two are allowed, as in the small F (`xx3211`) |
| `maxStretch` | how far the hand may open, in frets. Open C (`x32010`), full barre chords and A/C♯ (`x42225`) need 2, E/G♯ (`4x2100`) and G minor as `310033` need 3. [How it is measured](how-it-works.md#limits-on-the-hand) |
| `minFret`, `maxFret` | the lowest and highest fret to press. Open strings are always allowed |

```ts
generateChordVoicings('guitar', 'C', 'maj7', undefined, 32, { maxStretch: 2 });
generateChordVoicings('guitar', 'A', 'm7', undefined, 32, { minFret: 5, maxFret: 9 });
```

Tight limits can leave only voicings that lack one of the chord's defining notes, or none at all: then the list is empty.

Results are cached. You get a copy, so changing it is safe.

`GeneratedPosition`:

| Field | |
|---|---|
| `frets` | one per string, in the order of the tuning; −1 is muted, 0 is open |
| `fingers` | one per string; 0 is none, 1 the index finger, 4 the little finger |
| `barres` | frets with an index-finger barre |
| `baseFret` | the lowest fret pressed, or 1 if all strings are open |
| `fretSpan` | highest fret pressed minus the lowest |
| `score` | higher is better; only comparable within one chord and instrument |
| `noteNames` | one per string, with octave; `'X'` if muted |
| `pitchClasses` | one per string; −1 if muted |
| `inversionLabel` | such as `'Root Position'` or `'Inversion (Slash E)'` |
| `tags` | any of `'Open Position'`, `'Chop Chord'`, `'Closed Voicing'`, `'Barre Chord'`, `'No Root'`, `'Root in Bass'`, `'Inverted Bass'`, `'Slash Bass'`, `'Compact Reach'` |

For the single best voicing, take the highest score:

```ts
const best = generateChordVoicings('guitar', 'C').reduce((a, b) => (b.score > a.score ? b : a));
best.frets;  // [-1, 3, 2, 0, 1, 0]
```

### `solveFrettedProgression(instrument, chords, tuning?, options?)`

Chooses a voicing and fingering for each chord of a progression so that the changes are easy. It is treated as a loop. Chords are given as one string each, such as `'Am7'` or `'G/B'`.

Returns one `GeneratedPosition` per entry of `chords`, or `null` where the entry is blank, is not a chord name (such as `'N.C.'`) or has no playable voicing.

```ts
solveFrettedProgression('guitar', ['G', 'C', 'D']).map(v => v?.frets);
// [[3, 2, 0, 0, 0, 3], [-1, 3, 2, 0, 1, 0], [-1, -1, 0, 2, 3, 2]]
```

The `options` are those of `generateChordVoicings`. For a beginner:

```ts
solveFrettedProgression('guitar', ['F', 'Bb', 'C'], undefined, { noBarres: true });
```

The `fingers` can differ from those `generateChordVoicings` gives for the same shape, as they are chosen to suit the chords around it.

### `calculateChordChangeCost(from, to)`

How much work a change is for the fretting hand; 0 if nothing moves.

### `computeFingersAndBarres(frets, numStrings)`

Works out the fingering of a shape from elsewhere. Returns `{ fingers, barres, isPractical, penalty }`. `isPractical` is false if it needs more than four fingers or too wide a stretch.

### `measureStretch(frets, fingers)`

How far the hand has to open for a shape, in frets: what `maxStretch` limits. Takes the direction of the reach into account, so it needs the fingering.

```ts
const frets = [-1, 4, 2, 2, 2, 5];
measureStretch(frets, computeFingersAndBarres(frets, 6).fingers);  // 2
```

### `parseChordInfo(key, suffix)`

Returns a `ParsedChord`: the chord's notes for fretted instruments, including `targetPitchClasses` (all its notes), `essentialPitchClasses` (those that define it), `noteNames`, `bassPitchClass`, `isSlash` and `recognized`.

### `INSTRUMENT_CONFIGS`

The instruments and their tunings. Each tuning has a `name`, the `midi` note of each open string, and their `notes`.

| Instrument | Tunings (the usual one first) |
|---|---|
| `guitar` | `standard`, `dropD`, `dadgad`, `openD`, `openG`, `openC`, `ebStandard`, `dStandard`, `openE`, `dropC` |
| `bass` | `standard`, `dropD`, `dStandard`, `halfStepDown` |
| `bass5` | `standard`, `highC` |
| `ukulele` | `standard`, `lowG`, `baritone`, `tenorD`, `slackKey` |
| `mandolin` | `standard`, `sawmill`, `openG`, `mandola` |
| `banjo` | `openG`, `cTuning`, `doubleC`, `sawmill`, `openD` |
| `bouzouki` | `gdad`, `gdae`, `cfad` |
| `cavaquinho` | `standard`, `portuguese` |
| `charango` | `standard` |

## Keyboard

Here a chord is one string, such as `'Dm7'` or `'C/E'`.

### `solveProgressionVoicings(chords, style?)`

Voices a whole progression, treated as a loop. Returns one `PianoVoicing` per chord. Empty entries in `chords` are skipped, so the result can be shorter than the input.

### `getVoiceLedVoicing(chord, previousVoicing?, nextChord?, style?)`

Voices one chord to follow the last. Give the next chord too, if you know it, for a better choice.

### `getVoicedMidiNotes(chord, options?)`

The same, but returns only the MIDI notes. Options: `prevVoicing` or `prevChord`, `nextChord`, `style`.

### `generatePianoVoicingCandidates(chord)`

Every voicing considered for a chord. The same notes can appear once for each style.

### `selectBestIsolatedVoicing(candidates, style?)`

The best of them when there are no chords around it.

### `calculateVoiceLeadingCost(previous, current, style?)`

The cost the solver uses. Lower is smoother, and it is often negative.

### `calculateVoiceLeadingDistance(first, second)`

The semitones from each right-hand note of the second voicing to the nearest one in the first, added up.

### `parseChordDetails(chord)`

Returns the chord's `root`, `suffix`, `bassRoot`, `quality`, `intervals` and `recognized`, among others, or `null` if the text does not start with a note name.

### Styles

| `PianoVoicingStyle` | |
|---|---|
| `'smooth_voice_leading'` | the default; as little movement as possible |
| `'lush_jazz_drop2'` | prefers drop-2 and rootless voicings |
| `'pop_open_spread'` | prefers wide, open voicings |
| `'close_inversions'` | prefers close position |
| `'root_position'` | `solveProgressionVoicings` uses only root position; the others prefer it |

A style is otherwise a preference: a smoother voicing of another style can still win.

`PianoVoicing`:

| Field | |
|---|---|
| `bassNote` | left hand |
| `upperNotes` | right hand, lowest first |
| `allNotes`, `noteNames` | both, lowest first |
| `label` | such as `'Drop-2 Root Position'` |
| `style`, `inversion` | what kind of voicing it is |
| `centerOfGravity` | average pitch of the right hand |
| `chordName`, `root`, `suffix` | the chord |

## Chord types and note names

| | |
|---|---|
| `CHORD_FORMULAS` | the known chord types, each with a `label`, its `intervals` in semitones above the root, and `essentialIndices`, which point to the intervals that define it |
| `normalizeSuffix(suffix)` | the name used in `CHORD_FORMULAS`: `'M7'` gives `'maj7'`, `'-7'` gives `'m7'`. If unknown, the text comes back nearly unchanged |
| `normalizeKey(key)` | the note name with sharps: `'Bb'` gives `'A#'` |
| `noteNameToMidi(name)` | `'E2'` gives 40; `null` if it is not a note |
| `midiToNoteName(midi)` | 40 gives `'E2'`, always with sharps |
| `NOTES`, `ROOT_OFFSETS` | the twelve note names, and the pitch class of each name |

Types: `major`, `minor`, `5`, `dim`, `aug`, `sus2`, `sus4`, `6`, `m6`, `69`, `m69`, `add9`, `madd9`, `7`, `maj7`, `m7`, `mmaj7`, `dim7`, `m7b5`, `mmaj7b5`, `aug7`, `7b5`, `7b9`, `7#9`, `7#11`, `7b13`, `7sus4`, `9`, `maj9`, `m9`, `mmaj9`, `9sus4`, `11`, `m11`, `maj7#11`, `13`, `maj13`, `m13`. Common other spellings are understood.

An unknown type is treated as major. Check `recognized` if that matters:

```ts
parseChordInfo('C', 'maj7#5').recognized;  // false
```
