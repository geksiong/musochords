# How musochords finds chord voicings

A chord name says which notes to play, but not where. C major is C, E and G; a guitarist has hundreds of ways to play those, and a pianist dozens. This article explains how the library chooses.

The two halves work differently, because the instruments are hard in different ways:

- **On a guitar** the difficulty is physical. Most combinations of frets cannot be played, so the library searches all of them and scores what is left.
- **On a keyboard** nearly everything can be played. The question is which voicing follows well from the last one, so the library starts from known piano voicings and looks for the smoothest path through the song.

Neither half uses a chord dictionary or machine learning. The rules and weights are set by hand.

## Step 1: reading the chord name

`Cmaj7`, `CM7` and `CΔ7` are first reduced to one name, `maj7`. A table then gives the intervals in semitones above the root, and which of them are *essential*:

| Chord | Intervals | Essential |
|---|---|---|
| `major` | 0 4 7 | root, 3rd |
| `7` | 0 4 7 10 | root, 3rd, 7th |
| `9` | 0 4 7 10 14 | root, 3rd, 7th, 9th |
| `7b5` | 0 4 6 10 | all |

The plain 5th is left out of the essentials because the ear hardly misses it. An altered 5th is what gives the chord its name, so it stays.

## Fretted instruments

### Searching one hand position at a time

A guitar string can be muted, open, or pressed at one of 18 frets: 20 choices. Six strings make 20⁶, or 64 million combinations, for every chord.

Almost all of them can be skipped. The search puts the hand at each position from 1 to 12 and looks only at frets within its reach, and only at those that give a note of the chord. For C major that leaves 7,932 combinations over all twelve positions.

The search goes through the strings one by one, and drops a partial shape as soon as it cannot succeed:

- the remaining strings cannot supply a note that is still required
- too few strings would sound (at least 3 are needed with six or more strings, otherwise 2)
- more than one string is muted between sounding ones, which is hard to strum
- the shape belongs to another hand position, and would be found twice

A finished shape is also dropped if it uses more than four different frets.

Sets of notes are stored as the bits of one number, with a bit for each of the 12 pitch classes. "Can the remaining strings still supply the 3rd?" is then a single `&`. A typical guitar chord takes about a millisecond.

### Required notes

Every shape must contain all the essential notes. A C9 without its D is just C7, however comfortable it is. If nothing playable has them all, the search runs again and accepts shapes with some missing.

A slash chord adds a rule: the note after the slash must be the lowest. If it is not part of the chord, as in `C/Bb`, it must also not appear anywhere else. On ukulele it only has to be somewhere in the chord, as no string is a real bass: G/B is played like G (`0 2 3 2`), and G/F like G7 (`0 2 1 2`).

"Lowest" means the lowest *pitch*, not the first string. On a ukulele or a banjo the first string is one of the high ones.

On ukulele a chord with more notes than strings, such as a 9th, may leave out the root. C9 is then `0 2 0 1`: G, D, E and B♭. Players do this all the time, and the singer or bass supplies the C.

### Working out the fingers

The shape alone does not say whether four fingers can hold it, so the library assigns them:

1. If the lowest fret is pressed on two or more strings and no string is open, the index finger lies across it as a barre. On a guitar it can also lie across just the last strings with open ones below, as in Dm7 `x x 0 2 1 1`.
2. The other frets are taken from low to high, with one finger per string while there are enough, keeping one back for each higher fret.
3. When fingers run short, one may lie flat across neighbouring strings, as the ring finger does in C9 `x 3 2 3 3 3`. This costs some points.
4. If there is a finger to spare, one is left out where the next fret is two away: Fm `1 3 3 1 1 1` uses fingers 1, 3 and 4.
5. If it still does not fit, or the stretch is too wide, the shape is penalised so heavily that it drops out.

Because this is the slowest step, a shape is first scored without it. If even the best possible fingering could not lift it into the results, the step is skipped.

### Scoring

| What | Points |
|---|---|
| Any shape | 100 |
| Share of the chord's notes present | up to 120 (50 on a guitar) |
| Right note in the bass | 90, otherwise 30 (0 on a guitar) |
| Small stretch | 20 per fret under 4, minus 20 per fret over (about half that on a guitar or four strings) |
| Low on the neck | 4 per fret below the 12th |
| Each open string | 25 (12 on a guitar) if nothing is above fret 4; otherwise minus 10 for each fret above it |
| Each sounding string | 15 |
| Each muted string | −15, and −35 more if between sounding ones |
| Lowest string muted, on a guitar | 30, or 45 if the next is too |
| All four strings pressed, on a four-string instrument | 60 |
| Index-finger barre, with no open strings | 35 |
| Each other finger lying flat | −20 |
| Middle, ring or little finger stretched over more than a fret from the one before, on a guitar | −60 per extra fret |
| One of those lying flat, with an open string or another of them on a lower fret beyond it, as in `3 3 2 2 1 0`, on a guitar | −150 |
| Fingering not playable | −500 or more |

On a guitar these count too:

| What | Points |
|---|---|
| Nothing above the 3rd fret | 30 |
| Lowest fret above the 7th | −10 per fret above it |
| Two lowest notes no more than a minor third apart, which sounds muddy | −35 |
| A 2nd or 4th next to the bass, except in slash chords | −30 |
| Bass of a slash chord at the 5th fret of the D string or higher | −10 |
| Bass of a slash chord on the top three strings | −20 |
| Only three strings sound, unless the chord has just two notes, as power chords do | −50 |
| Full six-string barre at the 1st fret, where it is hardest to press | −20 |
| Index finger lying across three or more strings, with another finger on the bass string. Slash chords with an unbroken barre, as in A/C♯ (`x 4 2 2 2 5`), are excepted | −30 |
| Little finger two frets above the middle finger, across two or more strings, beside an open string, as in B minor `x 2 0 4 0 2` | −100 |

Many of the usual guitar shapes leave out the lowest strings, such as `x x 0 2 3 2` for D, so muting those costs less than muting others. "Guitar" here means any instrument with six or more strings.

A ukulele is scored a little differently. No bass note is preferred, as its strings are all high. Staying low on the neck counts for more (9 points per fret), muting a string costs 80, each fret of a stretch beyond three costs 20 more, and there is no bonus for pressing all four strings. A barre gains only 10, so that Dm7 is `2 2 1 3` and not `5 5 5 5`.

For C major on guitar the best are:

| Shape | Score | |
|---|---|---|
| `x 3 2 0 1 0` | 448 | the first C chord everyone learns |
| `x 3 2 0 1 3` | 436 | the open C with a high G |
| `x 3 5 5 5 3` | 421 | the A-shape barre |
| `x 3 2 0 1 x` | 406 | the open C without its top string |
| `8 10 10 9 8 8` | 391 | the E-shape barre |

The 32 best are returned, listed from the nut upwards.

The weights are a matter of taste, adjusted until the standard shapes came out near the top. For guitar, `test/usual-guitar-shapes.test.ts` lists the expected first shape of 74 common chords; 72 come first, and F♯m7 and Fmaj7 do not yet. `test/usual-ukulele-shapes.test.ts` does the same for ukulele, where 71 of 75 come first. [The comparison](comparison.md#checking-against-a-hand-made-database) tests the result against a hand-made database.

### Without barres

With the `noBarres` option, shapes where a finger lies across three or more strings are left out during the search, so the list is still full. The usual shapes of many chords are then gone, so on a guitar the rest are scored a little differently: the points for a barre no longer count, a second half barre costs 40, a muted string between sounding ones costs 60 more, and the 5th in the bass gains 45. Stretches where the higher finger crosses to a thicker string cost 60, as in G minor `3 1 0 0 3 3` or C minor `x 3 1 0 1 3`. B♭ then opens on `x 1 3 3 3 x` and B minor on `x 2 4 4 3 x`, and the easy `x x 4 4 3 2` is on the list.

### Limits on the hand

`maxStretch`, `minFret` and `maxFret` also apply during the search, so the list is filled with the best shapes within the limits. Scores do not change.

`maxStretch` is not simply the number of frets covered, as the direction matters too. The hand slants, so the little finger easily reaches a thinner string, but has to twist back to a thicker one:

- Between two fingers, the stretch is the number of frets between them. If that is three or more, it is one less when the higher finger is on a thinner string. So A/C♯ `x 4 2 2 2 5` is 2, but E/G♯ `4 x 2 1 0 0` is 3.
- On a guitar, it is at least 3 if the middle finger reaches two frets up from the index finger to a thicker string with no other finger free to do it, as in G minor `3 1 0 0 3 3`, or the ring or little finger reaches two frets up from the middle finger, back across two or more strings, as in C minor `x 3 5 0 4 3`.

### From one chord to the next

The best shape for a chord on its own is not always the best one in a song. `solveFrettedProgression` takes up to 60 shapes per chord and looks for the easiest way through all of them, with [the same path search as the keyboard half](#finding-the-path).

A shape can often be fingered in several ways, and the best depends on what comes next. Open G can use fingers 1, 2 and 3, or 2, 3 and 4; before C the second is easier, as it leaves the index finger over the 1st fret. So each way counts as a separate option.

The cost of a change:

| What | Cost |
|---|---|
| Finger stays on its string and fret | 0 |
| Finger slides along its string | 0.5 |
| Finger moves to another string | 2, plus 0.5 per string |
| Finger moves differently from the hand | 0.5 per fret |
| Finger is put down / lifted off | 1 / 0.5 |
| Whole hand shifts | 2 per fret |

Each unit is worth 4 points of the shape's own score, so an easier change never brings in a much worse shape. Fingerings that stretch, or skip a finger for no reason, cost a little extra. So does any fingering but the shape's usual one: 1 unit for those players use as well, such as 3-2-4 for G, and 5 for the rest. Without that, the solver saves tiny movements with fingers nobody would use.

On instruments with five or more strings, lowest first, only shapes with the right bass note are used. Otherwise a D minor would often turn into D minor over F, just because it is nearby. When there are limits on the shapes, the 5th in the bass will do too, as in C `x x 5 5 5 8`. Shapes with more than two muted strings cost extra, as do guitar shapes that lack a note of the chord or mute a low open string that has the bass note, because fewer notes are always easier to change to.

For `C G Am F`, choosing each chord alone and choosing them together gives the same shapes, but better fingers for G. For `Bb Eb F` the shapes change too:

| | B♭ | E♭ | F |
|---|---|---|---|
| Alone | `x 1 3 3 3 1` | `x 6 8 8 8 6` | `x x 3 2 1 1` |
| Together | `x 1 3 3 3 1` | `x x 1 3 4 3` | `x x 3 2 1 1` |

## Keyboard

### Candidates

The left hand plays the bass note. For the right hand the library builds the voicings pianists are taught, at three octaves:

- close position in every inversion
- drop-2: a close chord with its second-highest note moved down an octave
- rootless "Type A" (3rd at the bottom) and "Type B" (7th at the bottom)
- shells: the 3rd, the 7th and one more note
- open and spread triads, and triads with an added 9th

The note that gives the chord its name must be there. A 9th takes the place of the root, which the left hand already has. An 11th or a 13th takes the place of the 5th.

Voicings that would sound muddy in the low register or run off the comfortable range are dropped. `Dm7` ends up with 66 candidates and `C` with 46. (The same notes count once for each style they suit.)

### The cost of moving from one chord to the next

Good voice leading means each finger moves as little as possible. For two voicings, the library finds the nearest previous note for each new one, and adds up:

| What | Cost |
|---|---|
| Distance of each note, squared | × 1.5 |
| Each note kept | −35 |
| Each move of one or two semitones | −18 |
| Largest move of 4 semitones or more | 20 for each semitone above 3, and 45 more for each above 6 |
| Average pitch away from E♭4 | 1.2 per semitone |
| Average pitch moving | 2.5 per semitone |
| Bass kept / moving by step / by a 4th or 5th | −15 / −10 / −5 |
| Bass leaping further than a 5th | 8 per extra semitone |
| Bass outside its range | 15 per semitone |
| Voicing suits the chosen style | −10 to −45 |

Squaring means that one large jump costs more than several small steps.

### Finding the path

Choosing the cheapest next chord each time is easy, but can lead into a corner that makes a later chord awkward. `solveProgressionVoicings` looks at the whole progression instead.

With 60 candidates per chord, eight chords have 60⁸ possible paths. The Viterbi algorithm avoids trying them: the best way to reach a voicing depends only on the best ways to reach the voicings before it. Each step compares 60 × 60 pairs, so the work grows with the length of the song rather than exploding.

Songs repeat, so the change from the last chord back to the first counts too. In principle the search has to be run from every starting voicing. One pass backwards from the end first gives the least that each start could cost. The most promising are then searched in turn, until none of the rest could beat the best loop found. The result is still the cheapest loop there is, but most starts are never searched.

`Dm7 G7 Cmaj7` in the default style:

```
Dm7    D2 | C4 D4 F4 A4
G7     G2 | B3 D4 F4 G4     D and F stay; C and A step down
Cmaj7  C2 | B3 D4 E4 G4     B, D and G stay; F steps down to E
```

The right hand hardly moves, and `Cmaj7` has gained a 9th along the way.

For live playing, where the rest of the song is not known, `getVoiceLedVoicing` chooses one chord at a time. If it is told the next chord, it takes that into account.

## Weak points

- **The weights are opinions.** The guitar ones have been checked against standard shapes; the keyboard ones have not been tested with listeners or against published voicings.
- **The cost of a guitar chord change is a guess.** It has been checked against 40 common progressions, which all come out with usual shapes (`test/usual-guitar-changes.test.ts`), but not against recordings or tablature. It ignores tempo and style.
- **Other four-string instruments have had less attention.** The bonus for pressing every string suits mandolin, but may push the others too high on the neck.
- **Shapes always include the root, except on ukulele.** Guitarists often leave it to the bass player.
- **Fingering is by rule.** It does not know hand sizes, or that frets are closer together higher up. A thumb over the neck is not considered.
- **Keyboard distance is one-sided.** Each new note looks for its nearest old one, so two notes may claim the same one, and an old note that nobody follows costs nothing.
