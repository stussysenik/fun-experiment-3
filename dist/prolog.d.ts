/**
 * prolog.ts — a tiny, dependency-free Prolog interpreter.
 *
 * This is the rigor backbone of proloq. The distilled UI state lives as
 * facts; invariants live as rules; the test harness queries both. SLD
 * resolution with a correct occurs-check keeps unification sound.
 *
 * Term grammar:
 *   term   := var | num | atom | compound
 *   var    := [A-Z_][A-Za-z0-9_]*
 *   num    := -?[0-9]+(\.[0-9]+)?
 *   atom   := [a-z][a-zA-Z0-9_]* | 'quoted'
 *   compound := atom '(' term (',' term)* ')'
 *   clause := term '.' | term ':-' term (',' term)* '.'
 */
export type Term = {
    tag: "var";
    name: string;
} | {
    tag: "atom";
    name: string;
} | {
    tag: "num";
    value: number;
} | {
    tag: "compound";
    functor: string;
    args: Term[];
};
export declare const Var: (name: string) => Term;
export declare const Atom: (name: string) => Term;
export declare const Num: (value: number) => Term;
export declare const Compound: (functor: string, args: Term[]) => Term;
export type Subst = Map<string, Term>;
export declare const emptySubst: () => Subst;
/** Apply substitution to a term (with path compression). */
export declare function applySubst(s: Subst, t: Term): Term;
export declare function occursIn(name: string, t: Term): boolean;
/** Returns a new extended subst, or null on failure. */
export declare function unify(t1: Term, t2: Term, s: Subst): Subst | null;
export interface Clause {
    head: Term;
    body: Term[];
}
export type KB = Clause[];
/** Rename all variables in a clause to fresh _N variants (per resolution). */
export declare function renameVars(c: Clause, salt: number): Clause;
export declare function solve(goals: Term[], kb: KB, subst: Subst, depth?: number): Generator<Subst, void, unknown>;
/** Query a single goal, return all solution substitutions. */
export declare function query(kb: KB, goal: Term): Subst[];
/** True if any solution exists. */
export declare function ask(kb: KB, goal: Term): boolean;
export declare function termStr(t: Term): string;
export declare function clauseStr(c: Clause): string;
export declare function parseTerm(src: string): Term;
export declare function parseClause(src: string): Clause;
export declare function parseKB(src: string): KB;
