/**
 * Chooses one option from each stage so that the total cost is lowest (Viterbi search).
 *
 * `optionCost` is the cost of an option by itself, and `changeCost` that of going from one to the
 * next. In a loop the change from the last stage back to the first counts too. Using the same array
 * for stages that repeat saves working out their changes again. No stage may be empty.
 */
export declare function findCheapestPath<T>(stages: T[][], optionCost: (option: T, stage: number) => number, changeCost: (from: T, to: T) => number, loop: boolean): T[];
