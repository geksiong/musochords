import { INSTRUMENT_CONFIGS } from './instruments.js';
import { normalizeKey, parsePitchClass, spellChordNote, tidyNoteName, withOctave } from './notes.js';
import { CHORD_FORMULAS, normalizeSuffix } from './chords.js';
export function parseChordInfo(key, suffix) {
    const normKey = normalizeKey(key);
    const normSuffix = normalizeSuffix(suffix);
    const pitchClass = parsePitchClass(key);
    const rootOffset = pitchClass ?? 0;
    const knownSuffix = Object.hasOwn(CHORD_FORMULAS, normSuffix);
    const formula = CHORD_FORMULAS[knownSuffix ? normSuffix : 'major'];
    const targetPitchClasses = Array.from(new Set(formula.intervals.map(inv => (rootOffset + inv) % 12)));
    const essentialPitchClasses = formula.essentialIndices.map(idx => (rootOffset + formula.intervals[idx]) % 12);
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
        recognized: pitchClass !== null && knownSuffix,
    };
}
/**
 * Memory cache for generated voicings
 */
const voicingCache = new Map();
function copyPosition(p) {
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
/**
 * Main Algorithmic Chord Generator Engine
 * Fast sliding-window combinatorial generator with playability heuristics
 */
export function generateChordVoicings(instrumentName = 'guitar', key = 'C', suffix = 'major', tuningKey, maxVoicings = 32) {
    const inst = INSTRUMENT_CONFIGS[instrumentName] || INSTRUMENT_CONFIGS['guitar'];
    const tuning = inst.tunings[tuningKey ?? inst.defaultTuning] || inst.tunings[inst.defaultTuning];
    const parsed = parseChordInfo(key, suffix);
    const numStrings = inst.strings;
    const maxSpan = inst.maxSpan;
    const maxFrets = inst.maxFrets;
    const cacheKey = `${instrumentName}_${tuningKey}_${key}_${suffix}_${maxSpan}_${maxVoicings}`;
    const cached = voicingCache.get(cacheKey);
    if (cached)
        return cached.map(copyPosition);
    const candidates = [];
    // Voicings without some essential note, used only if there is no complete one
    const incomplete = [];
    // Generate for sliding base fret windows B from 1 to 12
    for (let B = 1; B <= 12; B++) {
        const stringCandidates = [];
        for (let s = 0; s < numStrings; s++) {
            const openMidi = tuning.midi[s];
            const openPitchClass = openMidi % 12;
            const options = [];
            // Muted string (-1) is always a potential option
            options.push(-1);
            // Open string (0) if open note belongs to chord
            if (parsed.targetPitchClasses.includes(openPitchClass)) {
                options.push(0);
            }
            // Fretted notes in window [B, B + maxSpan]
            for (let f = B; f <= Math.min(B + maxSpan, maxFrets); f++) {
                const fretPitchClass = (openMidi + f) % 12;
                if (parsed.targetPitchClasses.includes(fretPitchClass)) {
                    options.push(f);
                }
            }
            stringCandidates.push(options);
        }
        // Backtracking combinations search across strings
        function search(sIndex, currentFrets) {
            if (sIndex === numStrings) {
                // Validate fret combination
                const fretted = currentFrets.filter(f => f > 0);
                const sounding = currentFrets.filter(f => f >= 0);
                // Need at least 2 sounding strings (3 for guitar)
                if (sounding.length < (numStrings >= 6 ? 3 : 2))
                    return;
                // Fret span check
                if (fretted.length > 0) {
                    const minFret = Math.min(...fretted);
                    const maxFret = Math.max(...fretted);
                    if (maxFret - minFret > maxSpan)
                        return;
                }
                // Distinct frets count check (max 4 fingers)
                const distinctFrets = new Set(fretted).size;
                if (distinctFrets > 4)
                    return;
                // Check if mandatory root and essential pitch classes are present
                const soundingPitchClasses = currentFrets
                    .map((f, idx) => (f >= 0 ? (tuning.midi[idx] + f) % 12 : -1))
                    .filter(pc => pc >= 0);
                const hasRoot = soundingPitchClasses.includes(parsed.rootPitchClass);
                if (!hasRoot)
                    return; // Root is required
                // Check essential pitch classes (e.g. 3rd, 7th)
                let essentialCount = 0;
                for (const epc of parsed.essentialPitchClasses) {
                    if (soundingPitchClasses.includes(epc))
                        essentialCount++;
                }
                if (essentialCount < Math.min(2, parsed.essentialPitchClasses.length))
                    return;
                // Mute gap check: disallow string muted in between sounding strings if too fragmented
                let firstSounding = -1;
                let lastSounding = -1;
                for (let i = 0; i < numStrings; i++) {
                    if (currentFrets[i] >= 0) {
                        if (firstSounding === -1)
                            firstSounding = i;
                        lastSounding = i;
                    }
                }
                let innerMutes = 0;
                for (let i = firstSounding; i <= lastSounding; i++) {
                    if (currentFrets[i] === -1)
                        innerMutes++;
                }
                if (innerMutes > 1)
                    return; // Ignore choppy voicings
                // Calculate score & barres
                const frettedInSearch = currentFrets.filter(f => f > 0);
                const effectiveBaseFret = frettedInSearch.length > 0 ? Math.min(...frettedInSearch) : 1;
                const { score, barres } = scoreVoicing(currentFrets, effectiveBaseFret, parsed, tuning, numStrings);
                if (score > 0) {
                    const complete = essentialCount === parsed.essentialPitchClasses.length;
                    (complete ? candidates : incomplete).push({
                        frets: [...currentFrets],
                        baseFret: effectiveBaseFret,
                        barres,
                        score,
                    });
                }
                return;
            }
            for (const fretOpt of stringCandidates[sIndex]) {
                currentFrets.push(fretOpt);
                search(sIndex + 1, currentFrets);
                currentFrets.pop();
            }
        }
        search(0, []);
    }
    // Deduplicate fret combinations
    const uniqueMap = new Map();
    for (const c of candidates.length > 0 ? candidates : incomplete) {
        const keyStr = c.frets.join(',');
        if (!uniqueMap.has(keyStr) || uniqueMap.get(keyStr).score < c.score) {
            uniqueMap.set(keyStr, c);
        }
    }
    // Sort candidates by score descending to pick top quality voicings first
    const sortedByScore = Array.from(uniqueMap.values()).sort((a, b) => b.score - a.score);
    // Take top candidates
    const topCandidates = sortedByScore.slice(0, maxVoicings);
    // Helper for sorting by fretted position from lowest to highest
    const getMinFretPos = (frets) => {
        const fretted = frets.filter(f => f > 0);
        return fretted.length > 0 ? Math.min(...fretted) : 0;
    };
    const getMaxFretPos = (frets) => {
        const fretted = frets.filter(f => f > 0);
        return fretted.length > 0 ? Math.max(...fretted) : 0;
    };
    topCandidates.sort((a, b) => {
        const minA = getMinFretPos(a.frets);
        const minB = getMinFretPos(b.frets);
        if (minA !== minB)
            return minA - minB;
        const maxA = getMaxFretPos(a.frets);
        const maxB = getMaxFretPos(b.frets);
        if (maxA !== maxB)
            return maxA - maxB;
        return b.score - a.score;
    });
    // Convert to final GeneratedPosition format
    const result = topCandidates.map(c => {
        const fingering = computeFingersAndBarres(c.frets, numStrings);
        const { noteNames, pitchClasses, inversionLabel, tags, fretSpan } = computeVoicingMetadata(c.frets, c.baseFret, fingering.barres, tuning, parsed);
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
const FLATTENED_FINGER_PENALTY = 20;
/**
 * Splits strings pressed at the same fret into runs that one flattened finger can cover:
 * strings in between must be muted.
 */
function groupByReach(strings, frets) {
    const groups = [];
    for (const s of strings) {
        const last = groups[groups.length - 1];
        const previous = last?.[last.length - 1];
        if (last && frets.slice(previous + 1, s).every(f => f === -1))
            last.push(s);
        else
            groups.push([s]);
    }
    return groups;
}
/**
 * Assign ergonomic fingerings (1=index, 2=middle, 3=ring, 4=pinky) and detect valid barres.
 */
export function computeFingersAndBarres(frets, numStrings) {
    const fingers = new Array(frets.length).fill(0);
    const barres = [];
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
    if (stringsAtMinFret.length >= 2 && !frets.includes(0)) {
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
    const fretMap = new Map();
    for (const item of remaining) {
        if (!fretMap.has(item.fret))
            fretMap.set(item.fret, []);
        fretMap.get(item.fret).push(item.stringIndex);
    }
    const sortedFrets = Array.from(fretMap.keys()).sort((a, b) => a - b);
    let lastAssignedFinger = isBarre ? 1 : 0;
    for (let idx = 0; idx < sortedFrets.length; idx++) {
        const f = sortedFrets[idx];
        const stringsOnFret = fretMap.get(f);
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
            for (const s of group)
                fingers[s] = lastAssignedFinger;
            // Flattening any finger but the index is harder than using separate ones
            if (group.length > 1 && lastAssignedFinger > 1)
                penalty += FLATTENED_FINGER_PENALTY;
        }
    }
    // 3. Ergonomic & Physical Feasibility Checks
    if (numStrings <= 4) {
        if (span > 6) {
            isPractical = false;
            penalty += 200;
        }
    }
    else {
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
function lowestMidi(frets, tuning) {
    return Math.min(...frets.flatMap((f, i) => (f >= 0 ? [tuning.midi[i] + f] : [])));
}
/**
 * Score a voicing candidate based on musical correctness, pitch coverage, and physical playability
 */
function scoreVoicing(frets, windowBaseFret, parsed, tuning, numStrings) {
    let score = 100;
    const fingering = computeFingersAndBarres(frets, numStrings);
    score -= fingering.penalty;
    if (!fingering.isPractical) {
        score -= 300; // Filter out impractical voicings
    }
    const fretted = frets.filter(f => f > 0);
    const soundingIndices = frets.map((f, i) => (f >= 0 ? i : -1)).filter(i => i >= 0);
    const soundingPitchClasses = soundingIndices.map(i => (tuning.midi[i] + frets[i]) % 12);
    // 1. Coverage of chord pitch classes
    const uniqueSoundingPC = new Set(soundingPitchClasses);
    const coveredTargetCount = Array.from(uniqueSoundingPC).filter(pc => parsed.targetPitchClasses.includes(pc)).length;
    const coverageRatio = coveredTargetCount / parsed.targetPitchClasses.length;
    score += Math.round(coverageRatio * 120);
    // 2. Bass note analysis
    const lowestPitchClass = lowestMidi(frets, tuning) % 12;
    if (lowestPitchClass === parsed.rootPitchClass) {
        score += 90; // Root position bonus!
    }
    else {
        score += 30; // Inversion
    }
    // 3. Physical ergonomics & fret span
    if (fretted.length > 0) {
        const minFret = Math.min(...fretted);
        const maxFret = Math.max(...fretted);
        const span = maxFret - minFret;
        if (numStrings <= 4) {
            score += Math.max(-20, (4 - span) * 10);
        }
        else {
            score += (4 - span) * 20;
        }
        score += Math.max(0, (12 - minFret) * 4);
    }
    // 4. Closed 4-string chop chord / movable shape bonus
    if (numStrings <= 4 && frets.length === 4 && frets.every(f => f > 0)) {
        score += 60;
    }
    // 5. Open strings help near the nut, but are awkward to mix with notes higher up the neck
    const openCount = frets.filter(f => f === 0).length;
    const fretsPastOpenPosition = Math.max(0, Math.max(...frets) - 4);
    score += openCount * (fretsPastOpenPosition === 0 ? 25 : -10 * fretsPastOpenPosition);
    // 6. Sounding string count
    score += soundingIndices.length * 15;
    // 7. Muted string penalty
    const mutedCount = frets.filter(f => f === -1).length;
    score -= mutedCount * 15;
    // Inner muted strings penalty
    for (let i = soundingIndices[0]; i <= soundingIndices[soundingIndices.length - 1]; i++) {
        if (frets[i] === -1)
            score -= 35;
    }
    if (fingering.barres.length > 0) {
        score += 35; // Clean barre chord bonus
    }
    return { score, barres: fingering.barres };
}
/**
 * Computes human-readable metadata, tags, note names, and inversions
 */
function computeVoicingMetadata(frets, baseFret, barres, tuning, parsed) {
    const spell = (pc) => parsed.noteNames[parsed.targetPitchClasses.indexOf(pc)];
    const noteNames = [];
    const pitchClasses = [];
    frets.forEach((f, i) => {
        if (f >= 0) {
            const midi = tuning.midi[i] + f;
            noteNames.push(withOctave(spell(midi % 12), midi));
            pitchClasses.push(midi % 12);
        }
        else {
            noteNames.push('X');
            pitchClasses.push(-1);
        }
    });
    const bassPitchClass = lowestMidi(frets, tuning) % 12;
    let inversionLabel = 'Root Position';
    if (bassPitchClass !== parsed.rootPitchClass) {
        const bassNoteName = spell(bassPitchClass);
        inversionLabel = `Inversion (Slash ${bassNoteName})`;
    }
    const tags = [];
    if (frets.includes(0))
        tags.push('Open Position');
    if (frets.every(f => f > 0)) {
        if (frets.length === 4)
            tags.push('Chop Chord');
        else
            tags.push('Closed Voicing');
    }
    if (barres.length > 0)
        tags.push('Barre Chord');
    if (bassPitchClass === parsed.rootPitchClass)
        tags.push('Root in Bass');
    else
        tags.push('Inverted Bass');
    const fretted = frets.filter(f => f > 0);
    const fretSpan = fretted.length > 0 ? Math.max(...fretted) - Math.min(...fretted) : 0;
    if (fretSpan <= 2 && fretted.length >= 3)
        tags.push('Compact Reach');
    return { noteNames, pitchClasses, inversionLabel, tags, fretSpan };
}
//# sourceMappingURL=fretted.js.map