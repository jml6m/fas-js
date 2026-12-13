/*
 * Symbols and separators of a machine definition. One purpose, one constant: two constants with
 * the same value today are still two things.
 */

// The input symbol of an ε (empty) transition
export const EMPTY_SYMBOL = "";

// Between the destination states of one NFA transition, as in { to: "q1,q2" }
export const DESTINATION_SEPARATOR = ",";

// Between the NFA state names that form the name of one state built by the subset construction
export const SUBSET_STATE_SEPARATOR = ",";
