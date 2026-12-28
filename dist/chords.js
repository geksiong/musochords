export const CHORD_FORMULAS = {
    'major': { label: 'Major', intervals: [0, 4, 7], essentialIndices: [0, 1] },
    'minor': { label: 'Minor', intervals: [0, 3, 7], essentialIndices: [0, 1] },
    'm': { label: 'Minor', intervals: [0, 3, 7], essentialIndices: [0, 1] },
    '7': { label: 'Dominant 7th', intervals: [0, 4, 7, 10], essentialIndices: [0, 1, 3] },
    'maj7': { label: 'Major 7th', intervals: [0, 4, 7, 11], essentialIndices: [0, 1, 3] },
    'min7': { label: 'Minor 7th', intervals: [0, 3, 7, 10], essentialIndices: [0, 1, 3] },
    'm7': { label: 'Minor 7th', intervals: [0, 3, 7, 10], essentialIndices: [0, 1, 3] },
    'sus2': { label: 'Suspended 2nd', intervals: [0, 2, 7], essentialIndices: [0, 1] },
    'sus4': { label: 'Suspended 4th', intervals: [0, 5, 7], essentialIndices: [0, 1] },
    'add9': { label: 'Add 9th', intervals: [0, 4, 7, 14], essentialIndices: [0, 1, 3] },
    'dim': { label: 'Diminished', intervals: [0, 3, 6], essentialIndices: [0, 1, 2] },
    'dim7': { label: 'Diminished 7th', intervals: [0, 3, 6, 9], essentialIndices: [0, 1, 3] },
    'm7b5': { label: 'Half-Diminished 7th', intervals: [0, 3, 6, 10], essentialIndices: [0, 1, 2, 3] },
    'aug': { label: 'Augmented', intervals: [0, 4, 8], essentialIndices: [0, 1, 2] },
    '6': { label: 'Major 6th', intervals: [0, 4, 7, 9], essentialIndices: [0, 1, 3] },
    'm6': { label: 'Minor 6th', intervals: [0, 3, 7, 9], essentialIndices: [0, 1, 3] },
    '69': { label: '6/9', intervals: [0, 4, 7, 9, 14], essentialIndices: [0, 1, 3, 4] },
    '9': { label: 'Dominant 9th', intervals: [0, 4, 7, 10, 14], essentialIndices: [0, 1, 3, 4] },
    'm9': { label: 'Minor 9th', intervals: [0, 3, 7, 10, 14], essentialIndices: [0, 1, 3, 4] },
    '11': { label: '11th', intervals: [0, 4, 7, 10, 14, 17], essentialIndices: [0, 1, 3, 5] },
    'm11': { label: 'Minor 11th', intervals: [0, 3, 7, 10, 14, 17], essentialIndices: [0, 1, 3, 5] },
    '13': { label: '13th', intervals: [0, 4, 7, 10, 14, 17, 21], essentialIndices: [0, 1, 3, 6] },
    '7#9': { label: '7#9 (Hendrix)', intervals: [0, 4, 7, 10, 15], essentialIndices: [0, 1, 3, 4] },
    '7b9': { label: '7♭9 Dominant', intervals: [0, 4, 7, 10, 13], essentialIndices: [0, 1, 3, 4] },
    '7b13': { label: '7♭13 Dominant', intervals: [0, 4, 7, 10, 20], essentialIndices: [0, 1, 3, 4] },
    'maj7#11': { label: 'Maj7♯11 (Flamenco)', intervals: [0, 4, 7, 11, 18], essentialIndices: [0, 1, 3, 4] },
    'madd9': { label: 'Minor Add 9th', intervals: [0, 3, 7, 14], essentialIndices: [0, 1, 3] },
    'm69': { label: 'Minor 6/9', intervals: [0, 3, 7, 9, 14], essentialIndices: [0, 1, 3, 4] },
    'mmaj7': { label: 'Minor Major 7th', intervals: [0, 3, 7, 11], essentialIndices: [0, 1, 3] },
    '5': { label: 'Power Chord', intervals: [0, 7], essentialIndices: [0, 1] },
    'aug7': { label: 'Augmented 7th', intervals: [0, 4, 8, 10], essentialIndices: [0, 1, 2, 3] },
    '7b5': { label: '7♭5 Dominant', intervals: [0, 4, 6, 10], essentialIndices: [0, 1, 2, 3] },
    '7sus4': { label: '7th Suspended 4th', intervals: [0, 5, 7, 10], essentialIndices: [0, 1, 3] },
    '9sus4': { label: '9th Suspended 4th', intervals: [0, 5, 7, 10, 14], essentialIndices: [0, 1, 3, 4] },
    '7#11': { label: '7♯11 Dominant', intervals: [0, 4, 7, 10, 18], essentialIndices: [0, 1, 3, 4] },
    'maj9': { label: 'Major 9th', intervals: [0, 4, 7, 11, 14], essentialIndices: [0, 1, 3, 4] },
    'maj13': { label: 'Major 13th', intervals: [0, 4, 7, 11, 14, 21], essentialIndices: [0, 1, 3, 5] },
    'm13': { label: 'Minor 13th', intervals: [0, 3, 7, 10, 14, 21], essentialIndices: [0, 1, 3, 5] },
    'mmaj7b5': { label: 'Minor Major 7♭5', intervals: [0, 3, 6, 11], essentialIndices: [0, 1, 2, 3] },
    'mmaj9': { label: 'Minor Major 9th', intervals: [0, 3, 7, 11, 14], essentialIndices: [0, 1, 3, 4] },
};
const SUFFIX_ALIASES = {
    'm': 'minor', 'dom7': '7', 'm7+': 'maj7',
    'o': 'dim', '°': 'dim', 'o7': 'dim7', '°7': 'dim7', 'ø': 'm7b5', 'ø7': 'm7b5',
    '+': 'aug', '+5': 'aug', '#5': 'aug', '+7': 'aug7', '7+': 'aug7', '7#5': 'aug7',
    'sus': 'sus4', '7sus': '7sus4', '9sus': '9sus4', 'add2': 'add9', 'madd2': 'madd9',
    'majadd9': 'add9', 'maj6': '6', 'maj69': '69', 'maj6/9': '69', '6/9': '69', 'm6/9': 'm69',
};
/**
 * Standardizes a chord suffix to a key of CHORD_FORMULAS (e.g. "M7" -> "maj7", "-7" -> "m7").
 * One that is not recognized only has its ♯ and ♭ replaced.
 */
export function normalizeSuffix(suffix) {
    const plain = suffix.trim().replace(/♭/g, 'b').replace(/♯/g, '#');
    // Upper-case M is major and lower-case m is minor, so settle that before ignoring case
    const major = (s) => s
        .replace(/^[Δ△]$/, 'maj7')
        .replace(/^(?:major|maj|ma(?!d)|[Δ△](?=\d))/i, 'maj')
        .replace(/^M(?![iI])/, 'maj');
    let s = major(plain.replace(/[()\s]/g, ''));
    if (!s.startsWith('maj')) {
        s = s.replace(/^(?:minor|min|mi|-)/i, 'm');
        if (s.startsWith('m'))
            s = 'm' + major(s.slice(1));
    }
    s = s.toLowerCase();
    if (s === '' || s === 'maj')
        return 'major';
    s = SUFFIX_ALIASES[s] ?? s;
    return Object.hasOwn(CHORD_FORMULAS, s) ? s : plain;
}
//# sourceMappingURL=chords.js.map