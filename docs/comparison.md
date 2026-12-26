# How musochords compares with other approaches

There are several known ways to turn a chord name into something playable. This page sets them beside [the way musochords works](how-it-works.md). It describes what the papers and project pages say, read in December 2026; apart from chords-db, none of the other systems was run.

## In short

- **Guitar:** searching and scoring is an established method. The library's version is close to CombinoChord, with stricter rules on which notes must be present and a simpler model of the hand.
- **Keyboard:** finding the smoothest path with dynamic programming is also well known, and tonal.js now does the same. Counting the return to the start of the loop is the less usual part.
- **Main gap:** the weights are set by hand and only lightly tested. Several of the others were checked against players, listeners or textbooks.

None of the ideas is new on its own. What is useful is having both halves in one small library with no dependencies, for nine instruments and any tuning.

## Guitar

| Approach | Where shapes come from | Fingers | Previous chord | Any tuning |
|---|---|---|---|---|
| **musochords** | search | by rule; in a progression, chosen to suit the neighbouring chords | yes, over the whole progression | yes |
| [chords-db][db] | entered by hand | by hand | no | no |
| [CombinoChord][combino] | search | best of several, from a table of finger stretches | no | yes |
| [Radicioni and Lombardo][csp] | constraint solving, for exact notes from a score | part of the solution | no | not tested |
| [pcorey/chord][pcorey] | search | lists the possible ones | yes | standard only, per its README |
| [d'Hooge et al.][dhooge] | neural network | no | yes | not covered |

**Hand-made databases.** The shapes are ones people really use, and lookup is instant. But each instrument, tuning and chord type has to be entered, and chords-db's own README says many are missing. A search covers anything, including shapes nobody would choose.

**CombinoChord** is the closest relative. It also keeps only frets with chord notes, prunes, and scores what is left. Its hand model is better: it uses the smallest and largest stretch for each pair of fingers, which can be set for the player. Its sound scores cover muted strings, repeated notes and the number of strings.

**Constraint solving** answers a slightly different question: given these exact notes, how should they be fingered? It was tested on 34 chords against three expert guitarists. Every fingering it gave was playable, and its first choice matched the expert's about 67% of the time. musochords has had no test of that kind.

**pcorey/chord** ranks shapes by how far they are from the previous chord, both in pitch and in finger movement. musochords' cost of a change is similar on the finger side but ignores pitch, and it plans the whole progression rather than the next chord.

**Neural network.** d'Hooge and colleagues trained a small network on real tablature. Showing it the previous shape raised its F1 score from 0.40 to 0.72 on one dataset and from 0.38 to 0.63 on another, which is strong evidence that context matters. But 15% of its suggestions were unplayable by the authors' measure. A rule-based search can rule such shapes out, as far as its rules are right.

**What makes a chord hard?** [A study with guitar teachers][ease] arrived at seven criteria for a whole song. The two about shapes are finger spacing, and the number of fingers and barres. musochords scores the first but rates barres as a *plus*, because they make a shape movable. For beginners that is the wrong way round, so an app for them should use the `noBarres` option.

### Checking against a hand-made database

Shapes in chords-db (standard tuning, chord types that both know) compared with those musochords gives:

| | Guitar | Ukulele |
|---|---|---|
| Shapes in the database | 2,774 | 1,490 |
| In the library's default 32 | 75% | 99% |
| Found at all, with no limit on results | 94% | 99.7% |
| Chords whose first database shape is in the default 32 | 620 of 697 | 382 of 384 |

On guitar the search finds nearly everything, and ranking decides what is shown. Most of the 6% it misses have a note outside the library's formula for the chord, lack an essential note, or are two-string power chords.

The figures are somewhat flattering, because the library's ranking was adjusted with this database at hand. For guitar that raised the default 32 from 67% to 73%. Tuning it to [the usual shapes of 60 chords](how-it-works.md#scoring) and charging for wide stretches and blocked strings, which the database hardly ever has, brought it to 75%. The first shape of other chords is in the database for 189 of 350, up from 148. For ukulele it mattered much more: before, only 63% of the shapes were found. All but four of the others had no root, which the library then insisted on, and the database leaves it out exactly when a chord has more notes than there are strings.

The database gives fingers too. Where it has the same guitar shape, the library's own fingering is among the database's for 83% of 2,218 shapes (ukulele: 84% of 889). For the shapes suggested in musobuddy's 59 built-in songs and progressions it is 88% (ukulele: 80%). Some differences are only a matter of taste, such as fingers 1 and 2 or 2 and 3 for Em.

## Keyboard

| Approach | Where voicings come from | How the next is chosen | Whole progression |
|---|---|---|---|
| **musochords** | built from known piano types | hand-set cost | yes, as a loop |
| [tonal.js][tonal] | every arrangement in a range, or named forms | distance moved plus a cost for the sound | yes |
| [Kitahara et al.][bayes] | learned from 30 jazz arrangements | most probable, given the melody and neighbouring chords | one chord at a time, looking one ahead |
| [Chord Jazzification][jazz] | learned from pop-jazz piano | neural network | yes |

**tonal.js** is the best-known music theory library for JavaScript, and the nearest alternative. Its older functions chose from a dictionary by how far the top note moved. The current ones search all arrangements and find an exact shortest path. Its cost has been checked against 148 voicings from a jazz piano textbook, which musochords' has not. For keyboard alone, it is well worth considering.

**Learned models** can pick up habits that are hard to write as rules, and Kitahara's also fits the voicing to the melody, which musochords ignores. Jazz experts found 94.7% of its chords and 84.1% of its chord changes at least acceptable. The price is training data, and results that are harder to explain or adjust.

**Measuring smoothness.** In [Tymoczko's geometry of chords][geometry], a voice leading pairs up the notes of two chords so that every note on *both* sides is used, and its size depends on how far they move. musochords only makes sure that every *new* note is paired. It is simpler, but a voice that drops out is not noticed.

## What this suggests for musochords

In the order I would try them:

1. Test the cost of guitar chord changes against real tablature.
2. Pair notes from both sides when measuring keyboard movement.
3. Let the caller adjust the scoring. So far it can only leave out barres, for beginners.

## Sources

- [chords-db][db], David Rubert and contributors
- [CombinoChord: A Guitar Chord Generator App][combino], Nicholas Smith, 2016. A [paper by Wortman and Smith][combino-paper] followed in 2021; only the article was read.
- [Computational Modeling of Chord Fingering for String Instruments][csp], Radicioni and Lombardo, 2005
- [chord][pcorey], Pete Corey
- [Guitar Chord Diagram Suggestion for Western Popular Music][dhooge], d'Hooge, Bigo, Déguernel and Martin, 2024
- [Quantifying the Ease of Playing Song Chords on the Guitar][ease], Vélez Vásquez, Baelemans, Driedger, Zuidema and Burgoyne, 2023
- [tonal.js voicing][tonal] and [voice leading][tonal-vl]
- [Computational Model for Automatic Chord Voicing based on Bayesian Network][bayes], Kitahara, Katsura, Katayose and Nagata, 2008
- [Chord Jazzification: Learning Jazz Interpretations of Chord Symbols][jazz], Chen, Fukayama, Goto and Su, 2020
- [The Geometry of Musical Chords][geometry], Dmitri Tymoczko, 2006

[db]: https://github.com/tombatossals/chords-db
[combino]: https://nogilnick.github.io/Posts/4.html
[combino-paper]: https://doi.org/10.1109/CCWC51732.2021.9376001
[csp]: https://escholarship.org/uc/item/7cp5z258
[pcorey]: https://github.com/pcorey/chord
[dhooge]: https://arxiv.org/abs/2407.14260
[ease]: https://archives.ismir.net/ismir2023/paper/000086.pdf
[tonal]: https://github.com/tonaljs/tonal/tree/main/packages/voicing
[tonal-vl]: https://github.com/tonaljs/tonal/tree/main/packages/voice-leading
[bayes]: https://ist.ksc.kwansei.ac.jp/~nagata/data/2008_kitahara_ICMPC2008.pdf
[jazz]: https://program.ismir2020.net/static/final_papers/90.pdf
[geometry]: https://dmitri.mycpanel.princeton.edu/files/publications/science.pdf
