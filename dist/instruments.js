export const INSTRUMENT_CONFIGS = {
    guitar: {
        name: 'guitar',
        displayName: 'Guitar',
        strings: 6,
        fretsOnChord: 5,
        maxFrets: 18,
        maxSpan: 5,
        defaultTuning: 'standard',
        tunings: {
            standard: {
                name: 'Standard (E A D G B E)',
                midi: [40, 45, 50, 55, 59, 64],
                notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
            },
            dropD: {
                name: 'Drop D (D A D G B E)',
                midi: [38, 45, 50, 55, 59, 64],
                notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'],
            },
            dadgad: {
                name: 'DADGAD (D A D G A D)',
                midi: [38, 45, 50, 55, 57, 62],
                notes: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'],
            },
            openD: {
                name: 'Open D (D A D F# A D)',
                midi: [38, 45, 50, 54, 57, 62],
                notes: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'],
            },
            openG: {
                name: 'Open G (D G D G B D)',
                midi: [38, 43, 50, 55, 59, 62],
                notes: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'],
            },
            openC: {
                name: 'Open C (C G C G C E)',
                midi: [36, 43, 50, 55, 60, 64],
                notes: ['C2', 'G2', 'C3', 'G3', 'C4', 'E4'],
            },
            ebStandard: {
                name: 'Eb Standard (Eb Ab Db Gb Bb Eb)',
                midi: [39, 44, 49, 54, 58, 63],
                notes: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'],
            },
            dStandard: {
                name: 'D Standard (D G C F A D)',
                midi: [38, 43, 48, 53, 57, 62],
                notes: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'],
            },
            openE: {
                name: 'Open E (E B E G# B E)',
                midi: [40, 47, 52, 56, 59, 64],
                notes: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'],
            },
            dropC: {
                name: 'Drop C (C G C F A D)',
                midi: [36, 43, 48, 53, 57, 62],
                notes: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'],
            },
        },
    },
    bass: {
        name: 'bass',
        displayName: 'Bass (4-String)',
        strings: 4,
        fretsOnChord: 4,
        maxFrets: 18,
        maxSpan: 4,
        defaultTuning: 'standard',
        tunings: {
            standard: {
                name: 'Standard (E A D G)',
                midi: [28, 33, 38, 43],
                notes: ['E1', 'A1', 'D2', 'G2'],
            },
            dropD: {
                name: 'Drop D (D A D G)',
                midi: [26, 33, 38, 43],
                notes: ['D1', 'A1', 'D2', 'G2'],
            },
            dStandard: {
                name: 'D Standard (D G C F)',
                midi: [26, 31, 36, 41],
                notes: ['D1', 'G1', 'C2', 'F2'],
            },
            halfStepDown: {
                name: 'Eb Standard (Eb Ab Db Gb)',
                midi: [27, 32, 37, 42],
                notes: ['Eb1', 'Ab1', 'Db2', 'Gb2'],
            },
        },
    },
    bass5: {
        name: 'bass5',
        displayName: 'Bass (5-String)',
        strings: 5,
        fretsOnChord: 4,
        maxFrets: 18,
        maxSpan: 4,
        defaultTuning: 'standard',
        tunings: {
            standard: {
                name: 'Standard (B E A D G)',
                midi: [23, 28, 33, 38, 43],
                notes: ['B0', 'E1', 'A1', 'D2', 'G2'],
            },
            highC: {
                name: 'Tenor / High C (E A D G C)',
                midi: [28, 33, 38, 43, 48],
                notes: ['E1', 'A1', 'D2', 'G2', 'C3'],
            },
        },
    },
    ukulele: {
        name: 'ukulele',
        displayName: 'Ukulele',
        strings: 4,
        fretsOnChord: 5,
        maxFrets: 15,
        maxSpan: 5,
        lightStrumming: true,
        defaultTuning: 'standard',
        tunings: {
            standard: {
                name: 'Standard High-G (G C E A)',
                midi: [67, 60, 64, 69],
                notes: ['G4', 'C4', 'E4', 'A4'],
            },
            lowG: {
                name: 'Low-G (G C E A)',
                midi: [55, 60, 64, 69],
                notes: ['G3', 'C4', 'E4', 'A4'],
            },
            baritone: {
                name: 'Baritone (D G B E)',
                midi: [50, 55, 59, 64],
                notes: ['D3', 'G3', 'B3', 'E4'],
            },
            tenorD: {
                name: 'Tenor D-Tuning (A D F# B)',
                midi: [69, 62, 66, 71],
                notes: ['A4', 'D4', 'F#4', 'B4'],
            },
            slackKey: {
                name: 'Slack Key Open G (G C E G)',
                midi: [55, 60, 64, 67],
                notes: ['G3', 'C4', 'E4', 'G4'],
            },
        },
    },
    mandolin: {
        name: 'mandolin',
        displayName: 'Mandolin',
        strings: 4,
        fretsOnChord: 6,
        maxFrets: 15,
        maxSpan: 6,
        defaultTuning: 'standard',
        tunings: {
            standard: {
                name: 'Standard (G D A E)',
                midi: [55, 62, 69, 76],
                notes: ['G3', 'D4', 'A4', 'E5'],
            },
            sawmill: {
                name: 'Sawmill GDGD (G D G D)',
                midi: [55, 62, 67, 74],
                notes: ['G3', 'D4', 'G4', 'D5'],
            },
            openG: {
                name: 'Open G (G D G B)',
                midi: [55, 62, 67, 71],
                notes: ['G3', 'D4', 'G4', 'B4'],
            },
            mandola: {
                name: 'Mandola CGDA (C G D A)',
                midi: [48, 55, 62, 69],
                notes: ['C3', 'G3', 'D4', 'A4'],
            },
        },
    },
    banjo: {
        name: 'banjo',
        displayName: '5-String Banjo',
        strings: 5,
        fretsOnChord: 5,
        maxFrets: 18,
        maxSpan: 5,
        defaultTuning: 'openG',
        tunings: {
            openG: {
                name: 'Open G (g D G B D)',
                midi: [67, 50, 55, 59, 62],
                notes: ['G4', 'D3', 'G3', 'B3', 'D4'],
            },
            cTuning: {
                name: 'Drop C (g C G B D)',
                midi: [67, 48, 55, 59, 62],
                notes: ['G4', 'C3', 'G3', 'B3', 'D4'],
            },
            doubleC: {
                name: 'Double C (g C G C D)',
                midi: [67, 48, 55, 60, 62],
                notes: ['G4', 'C3', 'G3', 'C4', 'D4'],
            },
            sawmill: {
                name: 'Sawmill / Mountain (g D G C D)',
                midi: [67, 50, 55, 60, 62],
                notes: ['G4', 'D3', 'G3', 'C4', 'D4'],
            },
            openD: {
                name: 'Open D (f# D F# A D)',
                midi: [66, 50, 54, 57, 62],
                notes: ['F#4', 'D3', 'F#3', 'A3', 'D4'],
            },
        },
    },
    bouzouki: {
        name: 'bouzouki',
        displayName: 'Irish Bouzouki',
        strings: 4,
        fretsOnChord: 5,
        maxFrets: 18,
        maxSpan: 5,
        defaultTuning: 'gdad',
        tunings: {
            gdad: {
                name: 'Irish GDAD (G D A D)',
                midi: [43, 50, 57, 62],
                notes: ['G2', 'D3', 'A3', 'D4'],
            },
            gdae: {
                name: 'Octave Mandolin GDAE (G D A E)',
                midi: [43, 50, 57, 64],
                notes: ['G2', 'D3', 'A3', 'E4'],
            },
            cfad: {
                name: 'Greek CFAD (C F A D)',
                midi: [48, 53, 57, 62],
                notes: ['C3', 'F3', 'A3', 'D4'],
            },
        },
    },
    cavaquinho: {
        name: 'cavaquinho',
        displayName: 'Cavaquinho',
        strings: 4,
        fretsOnChord: 5,
        maxFrets: 15,
        maxSpan: 5,
        defaultTuning: 'standard',
        tunings: {
            standard: {
                name: 'Standard Brazilian (D G B D)',
                midi: [62, 67, 71, 74],
                notes: ['D4', 'G4', 'B4', 'D5'],
            },
            portuguese: {
                name: 'Portuguese (D A B E)',
                midi: [62, 69, 71, 76],
                notes: ['D4', 'A4', 'B4', 'E5'],
            },
        },
    },
    charango: {
        name: 'charango',
        displayName: 'Charango',
        strings: 5,
        fretsOnChord: 5,
        maxFrets: 15,
        maxSpan: 5,
        defaultTuning: 'standard',
        tunings: {
            standard: {
                name: 'Standard (G C E A E)',
                midi: [67, 72, 64, 69, 64],
                notes: ['G4', 'C5', 'E4', 'A4', 'E4'],
            },
        },
    },
};
//# sourceMappingURL=instruments.js.map