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

// ---------------------------------------------------------------------------
// Terms
// ---------------------------------------------------------------------------

export type Term =
  | { tag: "var"; name: string }
  | { tag: "atom"; name: string }
  | { tag: "num"; value: number }
  | { tag: "compound"; functor: string; args: Term[] };

export const Var = (name: string): Term => ({ tag: "var", name });
export const Atom = (name: string): Term => ({ tag: "atom", name });
export const Num = (value: number): Term => ({ tag: "num", value });
export const Compound = (functor: string, args: Term[]): Term => ({
  tag: "compound",
  functor,
  args,
});

// ---------------------------------------------------------------------------
// Substitutions  (variable name → term)
// ---------------------------------------------------------------------------

export type Subst = Map<string, Term>;

export const emptySubst = (): Subst => new Map();

/** Apply substitution to a term (with path compression). */
export function applySubst(s: Subst, t: Term): Term {
  if (t.tag === "var") {
    const v = s.get(t.name);
    if (v === undefined) return t;
    const r = applySubst(s, v);
    if (r !== v) s.set(t.name, r);
    return r;
  }
  if (t.tag === "compound") {
    return Compound(t.functor, t.args.map((a) => applySubst(s, a)));
  }
  return t;
}

// ---------------------------------------------------------------------------
// Unification with occurs check
// ---------------------------------------------------------------------------

export function occursIn(name: string, t: Term): boolean {
  switch (t.tag) {
    case "var":
      return t.name === name;
    case "compound":
      return t.args.some((a) => occursIn(name, a));
    default:
      return false;
  }
}

/** Returns a new extended subst, or null on failure. */
export function unify(t1: Term, t2: Term, s: Subst): Subst | null {
  const a = applySubst(s, t1);
  const b = applySubst(s, t2);
  if (a.tag === "var" && a.name === "_") return s; // anonymous wildcard
  if (b.tag === "var" && b.name === "_") return s;
  if (a.tag === "var") {
    if (a.tag === b.tag && a.name === b.name) return s;
    if (occursIn(a.name, b)) return null;
    const n = new Map(s);
    n.set(a.name, b);
    return n;
  }
  if (b.tag === "var") return unify(b, a, s);
  if (a.tag === "num" && b.tag === "num") return a.value === b.value ? s : null;
  if (a.tag === "atom" && b.tag === "atom") return a.name === b.name ? s : null;
  if (a.tag === "compound" && b.tag === "compound") {
    if (a.functor !== b.functor || a.args.length !== b.args.length) return null;
    let acc: Subst | null = s;
    for (let i = 0; i < a.args.length; i++) {
      if (acc === null) return null;
      acc = unify(a.args[i]!, b.args[i]!, acc);
    }
    return acc;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Clauses & knowledge base
// ---------------------------------------------------------------------------

export interface Clause {
  head: Term;
  body: Term[]; // empty = fact
}

export type KB = Clause[];

/** Rename all variables in a clause to fresh _N variants (per resolution). */
export function renameVars(c: Clause, salt: number): Clause {
  const mapping = new Map<string, string>();
  const fresh = (name: string): string => {
    if (name === "_") return "_";
    if (!mapping.has(name)) mapping.set(name, `_${name}${salt}`);
    return mapping.get(name)!;
  };
  const walk = (t: Term): Term => {
    switch (t.tag) {
      case "var":
        return Var(fresh(t.name));
      case "compound":
        return Compound(t.functor, t.args.map(walk));
      default:
        return t;
    }
  };
  return { head: walk(c.head), body: c.body.map(walk) };
}

// ---------------------------------------------------------------------------
// SLD resolution — yields all substitutions solving the goal stack
// ---------------------------------------------------------------------------

export function* solve(
  goals: Term[],
  kb: KB,
  subst: Subst,
  depth = 0,
): Generator<Subst, void, unknown> {
  if (goals.length === 0) {
    yield subst;
    return;
  }
  if (depth > 10000) return; // guard against infinite-rule blowup
  const goal = goals[0];
  if (goal === undefined) { yield subst; return; }
  const rest = goals.slice(1);
  for (let i = 0; i < kb.length; i++) {
    const clause = renameVars(kb[i]!, depth * 1000 + i);
    const s2 = unify(goal, clause.head, subst);
    if (s2 === null) continue;
    const newGoals = clause.body.map((g) => applySubst(s2, g)).concat(rest);
    yield* solve(newGoals, kb, s2, depth + 1);
  }
}

/** Query a single goal, return all solution substitutions. */
export function query(kb: KB, goal: Term): Subst[] {
  return [...solve([goal], kb, emptySubst())];
}

/** True if any solution exists. */
export function ask(kb: KB, goal: Term): boolean {
  return solve([goal], kb, emptySubst()).next().done === false;
}

// ---------------------------------------------------------------------------
// Pretty-printing
// ---------------------------------------------------------------------------

export function termStr(t: Term): string {
  switch (t.tag) {
    case "var":
      return t.name;
    case "num":
      return String(t.value);
    case "atom":
      return /^[a-z][a-zA-Z0-9_]*$/.test(t.name) ? t.name : `'${t.name}'`;
    case "compound": {
      const args = t.args.map(termStr).join(", ");
      return `${t.functor}(${args})`;
    }
  }
}

export function clauseStr(c: Clause): string {
  if (c.body.length === 0) return `${termStr(c.head)}.`;
  return `${termStr(c.head)} :- ${c.body.map(termStr).join(", ")}.`;
}

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------

type Token =
  | { type: "atom"; value: string }
  | { type: "var"; value: string }
  | { type: "num"; value: number }
  | { type: "op" } // :-
  | { type: "lparen" }
  | { type: "rparen" }
  | { type: "comma" }
  | { type: "dot" };

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (c === "%") { // line comment
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if (c === ".") { tokens.push({ type: "dot" }); i++; continue; }
    if (c === ",") { tokens.push({ type: "comma" }); i++; continue; }
    if (c === "(") { tokens.push({ type: "lparen" }); i++; continue; }
    if (c === ")") { tokens.push({ type: "rparen" }); i++; continue; }
    if (c === ":" && src[i + 1] === "-") { tokens.push({ type: "op" }); i += 2; continue; }
    if (c === "'") {
      const { value, end } = readQuoted(src, i);
      tokens.push({ type: "atom", value });
      i = end;
      continue;
    }
    if (/[0-9]/.test(c) || (c === "-" && /[0-9]/.test(src[i + 1] ?? ""))) {
      const { value, len } = readNum(src, i);
      tokens.push({ type: "num", value });
      i += len;
      continue;
    }
    if (/[A-Z_]/.test(c)) {
      const { value, len } = readIdent(src, i);
      tokens.push({ type: "var", value });
      i += len;
      continue;
    }
    if (/[a-z]/.test(c)) {
      const { value, len } = readIdent(src, i);
      tokens.push({ type: "atom", value });
      i += len;
      continue;
    }
    throw new SyntaxError(`Unexpected char '${c}' at position ${i}`);
  }
  return tokens;
}

function readQuoted(src: string, start: number): { value: string; end: number } {
  let i = start + 1;
  let buf = "";
  while (i < src.length) {
    if (src[i] === "\\") { buf += src[i + 1] ?? ""; i += 2; continue; } // \X → X
    if (src[i] === "'") { i++; break; } // consume closing quote
    buf += src[i++];
  }
  return { value: buf, end: i };
}

function readNum(src: string, start: number): { value: number; len: number } {
  let i = start + (src[start] === "-" ? 1 : 0);
  while (i < src.length && /[0-9.]/.test(src[i]!)) i++;
  return { value: parseFloat(src.slice(start, i)), len: i - start };
}

function readIdent(src: string, start: number): { value: string; len: number } {
  let i = start;
  while (i < src.length && /[a-zA-Z0-9_]/.test(src[i]!)) i++;
  return { value: src.slice(start, i), len: i - start };
}

class Parser {
  private pos = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private eat(type: Token["type"]): Token {
    const t = this.peek();
    if (t === undefined || t.type !== type) {
      throw new SyntaxError(`Expected ${type}, got ${t?.type ?? "EOF"}`);
    }
    this.pos++;
    return t;
  }

  parseAll(): KB {
    const clauses: Clause[] = [];
    while (this.peek() !== undefined) {
      clauses.push(this.parseClause());
      if (this.peek() !== undefined) this.eat("dot");
    }
    return clauses;
  }

  parseClause(): Clause {
    const head = this.parseTerm();
    const t = this.peek();
    if (t === undefined || t.type === "dot") {
      return { head, body: [] };
    }
    this.eat("op"); // :-
    const body: Term[] = [this.parseTerm()];
    let next = this.peek();
    while (next !== undefined && next.type === "comma") {
      this.eat("comma");
      body.push(this.parseTerm());
      next = this.peek();
    }
    return { head, body };
  }

  parseTerm(): Term {
    const t = this.peek();
    if (t === undefined) throw new SyntaxError("Unexpected EOF in term");
    switch (t.type) {
      case "var":
        this.pos++;
        return Var(t.value);
      case "num":
        this.pos++;
        return Num(t.value);
      case "atom": {
        this.pos++;
        const after = this.peek();
        if (after !== undefined && after.type === "lparen") {
          this.eat("lparen");
          const args: Term[] = [this.parseTerm()];
          let next = this.peek();
          while (next !== undefined && next.type === "comma") {
            this.eat("comma");
            args.push(this.parseTerm());
            next = this.peek();
          }
          this.eat("rparen");
          return Compound(t.value, args);
        }
        return Atom(t.value);
      }
      default:
        throw new SyntaxError(`Expected term, got '${t.type}'`);
    }
  }
}

export function parseTerm(src: string): Term {
  const p = new Parser(tokenize(src));
  const t = p.parseTerm();
  return t;
}

export function parseClause(src: string): Clause {
  return new Parser(tokenize(src)).parseClause();
}

export function parseKB(src: string): KB {
  return new Parser(tokenize(src)).parseAll();
}
