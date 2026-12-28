# musochords

Chord voicings for guitar and other fretted instruments, and for keyboard. It works out notes and fingerings only: no drawing, no audio, no runtime dependencies. Extracted from musobuddy.

- [API](docs/api.md): every function and field
- [How it works](docs/how-it-works.md): an article on the algorithms
- [Comparison](docs/comparison.md) with other approaches

## Fretted instruments

```ts
import { generateChordVoicings, INSTRUMENT_CONFIGS, noteNameToMidi, solveFrettedProgression } from 'musochords';

const [first] = generateChordVoicings('guitar', 'C', 'maj7');
first.frets;    // one per string, in the order of the tuning; -1 = muted, 0 = open
first.fingers;  // 0 = none, 1 = index … 4 = little finger
first.barres;   // frets with an index-finger barre; another finger given twice covers those strings flat

generateChordVoicings('guitar', 'D', 'm', 'dadgad', 8);  // tuning, most voicings to return
generateChordVoicings('guitar', 'A', 'm7/G');            // slash chord; '/E' for a major one

solveFrettedProgression('guitar', ['G', 'C', 'D']);      // shapes and fingers that are easy to change between
solveFrettedProgression('guitar', ['F', 'Bb', 'C'], undefined, { noBarres: true });  // for beginners
solveFrettedProgression('guitar', ['Am', 'Dm', 'E7'], undefined, { maxStretch: 2, minFret: 5, maxFret: 9 });
```

The best-scoring voicings are picked, then listed from the lowest position on the neck to the highest. Each has its `score`. Shapes near the nut, with open strings and the root in the bass, score best; mixing open strings with high frets scores badly.

Instruments: guitar, bass, bass5, ukulele, mandolin, banjo, bouzouki, cavaquinho, charango. `INSTRUMENT_CONFIGS` has their tunings, and `CHORD_FORMULAS` the chord types.

A tuning can also be the MIDI note of each open string, for up to 9 strings. This covers a capo, or a 7-string guitar:

```ts
const { midi } = INSTRUMENT_CONFIGS.guitar.tunings.standard;
generateChordVoicings('guitar', 'D', 'major', midi.map(note => note + 2));  // capo at the 2nd fret; frets count from it

const sevenString = ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(name => noteNameToMidi(name)!);
generateChordVoicings('guitar', 'E', 'm', sevenString);
```

For a 12-string guitar use the normal tuning, as its strings are pressed in pairs.

`computeFingersAndBarres(frets, strings)` works out the fingering of a shape from elsewhere, such as a chord database.

## Keyboard

```ts
import { getVoiceLedVoicing, solveProgressionVoicings } from 'musochords';

solveProgressionVoicings(['Dm7', 'G7', 'Cmaj7'], 'lush_jazz_drop2');  // a whole progression, treated as a loop

const dm = getVoiceLedVoicing('Dm7');
const g = getVoiceLedVoicing('G7', dm);  // one chord at a time, following the last
g.bassNote; g.upperNotes; g.noteNames;   // MIDI numbers, and names
```

Styles: `smooth_voice_leading` (default), `lush_jazz_drop2`, `pop_open_spread`, `close_inversions`, `root_position`.

`generatePianoVoicingCandidates(chord)` returns every voicing considered.

## Chord names

Both halves read chord types the same way: `CM7`, `Cmaj7` and `CΔ7` are one chord, as are `Cm7`, `Cmin7` and `C-7`. `normalizeSuffix` gives the name used in `CHORD_FORMULAS`. Roots can be any note name, including `Cb` and `E#`, in either case.

A type that is not recognised is treated as major. `parseChordInfo` and `parseChordDetails` then return `recognized: false`.

Note names are spelled to suit the chord: E♭ minor is `Eb Gb Bb`, and `C7b9` has a `Db`. Names that would need a double sharp or flat are simplified, so the last note of `Cdim7` is `A`. Octaves go by the letter, so `Cb4` is the same pitch as `B3`. `normalizeKey` and `midiToNoteName` always use sharps.

## Known limits

- Keyboard: a plain major or minor chord may be voiced with an added 9th, even in the default style. `root_position` does not do this.
- Fretted instruments: every voicing has the notes that define the chord, such as the 3rd and 7th. The exception is ukulele, where a chord with more notes than strings, such as a 9th, may leave out its root (tagged `No Root`). If an instrument and tuning have no playable voicing with all of them, incomplete ones are returned instead; compare `pitchClasses` with `parseChordInfo(…).essentialPitchClasses` to tell.

## Development

`npm test`, `npm run typecheck`, `npm run build`

## License

MIT, see `LICENSE`.
