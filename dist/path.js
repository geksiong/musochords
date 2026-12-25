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
    const backToStart = loop && N > 1 ? changes(stages[N - 1], stages[0]) : null;
    let cheapest = Infinity;
    let cheapestPath = [];
    // A loop has to end where it began, so it is searched once from each first option
    for (let start = 0; start < (backToStart ? stages[0].length : 1); start++) {
        // best[j] = lowest cost of reaching option j of this stage; parent[i][j] = the option before it
        let best = backToStart ? own[0].map((cost, j) => (j === start ? cost : Infinity)) : own[0];
        const parent = [[]];
        for (let i = 1; i < N; i++) {
            const table = changes(stages[i - 1], stages[i]);
            const next = new Array(stages[i].length).fill(Infinity);
            parent[i] = new Array(stages[i].length).fill(-1);
            for (let k = 0; k < best.length; k++) {
                if (best[k] === Infinity)
                    continue;
                for (let j = 0; j < next.length; j++) {
                    const total = best[k] + table[k][j] + own[i][j];
                    if (total < next[j]) {
                        next[j] = total;
                        parent[i][j] = k;
                    }
                }
            }
            best = next;
        }
        for (let j = 0; j < best.length; j++) {
            const total = best[j] + (backToStart ? backToStart[j][start] : 0);
            if (total >= cheapest)
                continue;
            cheapest = total;
            cheapestPath = new Array(N);
            for (let i = N - 1, node = j; i >= 0; i--) {
                cheapestPath[i] = stages[i][node];
                node = parent[i][node];
            }
        }
    }
    return cheapestPath;
}
//# sourceMappingURL=path.js.map