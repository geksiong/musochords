/**
 * Chooses one option from each stage so that the total cost is lowest (Viterbi search).
 *
 * `optionCost` is the cost of an option by itself, and `changeCost` that of going from one to the
 * next. In a loop the change from the last stage back to the first counts too. Using the same array
 * for stages that repeat saves working out their changes again. No stage may be empty.
 */
export function findCheapestPath(stages, optionCost, changeCost, loop) {
    const N = stages.length;
    if (N === 0)
        return [];
    const tables = new Map();
    const changes = (from, to) => {
        let byTarget = tables.get(from);
        if (!byTarget)
            tables.set(from, byTarget = new Map());
        let table = byTarget.get(to);
        if (!table)
            byTarget.set(to, table = from.map(a => to.map(b => changeCost(a, b))));
        return table;
    };
    const own = stages.map((stage, i) => stage.map(option => optionCost(option, i)));
    const tableTo = stages.map((stage, i) => (i > 0 ? changes(stages[i - 1], stage) : []));
    // Searches forwards, from one first option or from any
    const search = (start, backToStart) => {
        // best[j] = lowest cost of reaching option j of this stage; parent[i][j] = the option before it
        let best = start === null ? own[0] : own[0].map((cost, j) => (j === start ? cost : Infinity));
        const parent = [[]];
        for (let i = 1; i < N; i++) {
            const next = new Array(stages[i].length).fill(Infinity);
            const from = new Array(stages[i].length).fill(-1);
            for (let k = 0; k < best.length; k++) {
                const reached = best[k];
                if (reached === Infinity)
                    continue;
                const row = tableTo[i][k];
                for (let j = 0; j < next.length; j++) {
                    const total = reached + row[j] + own[i][j];
                    if (total < next[j]) {
                        next[j] = total;
                        from[j] = k;
                    }
                }
            }
            best = next;
            parent[i] = from;
        }
        let total = Infinity;
        let last = 0;
        for (let j = 0; j < best.length; j++) {
            const cost = best[j] + (backToStart ? backToStart[j][start] : 0);
            if (cost < total) {
                total = cost;
                last = j;
            }
        }
        const path = new Array(N);
        for (let i = N - 1, node = last; i >= 0; i--) {
            path[i] = node;
            node = parent[i][node];
        }
        return { total, path };
    };
    const toOptions = (path) => path.map((option, i) => stages[i][option]);
    if (!loop || N === 1)
        return toOptions(search(null, null).path);
    // A loop has to end where it began, so it is searched once from each first option. First find the
    // least each could cost, by going backwards from the end without having to return to it exactly.
    const backToStart = changes(stages[N - 1], stages[0]);
    let toEnd = new Array(stages[N - 1].length).fill(0);
    for (let i = N - 1; i > 0; i--) {
        toEnd = tableTo[i].map(row => {
            let least = Infinity;
            for (let j = 0; j < row.length; j++)
                least = Math.min(least, row[j] + own[i][j] + toEnd[j]);
            return least;
        });
    }
    const least = toEnd.map((cost, start) => own[0][start] + cost + backToStart.reduce((min, row) => Math.min(min, row[start]), Infinity));
    // Then try the most promising first, and stop when no other can be cheaper. Rounding can make
    // equal sums differ slightly, hence the margin. Of equally cheap loops, the first option wins.
    const starts = least.map((_, start) => start).sort((a, b) => least[a] - least[b]);
    let cheapest = Infinity;
    let cheapestPath = [];
    for (const start of starts) {
        if (least[start] > cheapest + 1e-6)
            break;
        const { total, path } = search(start, backToStart);
        if (total < cheapest || (total === cheapest && start < cheapestPath[0])) {
            cheapest = total;
            cheapestPath = path;
        }
    }
    return toOptions(cheapestPath);
}
//# sourceMappingURL=path.js.map