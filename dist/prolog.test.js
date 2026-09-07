import { test } from "node:test";
import assert from "node:assert/strict";
import { parseKB, query, ask, termStr, clauseStr, Atom, Num, Var, Compound, unify, emptySubst, applySubst, } from "./prolog.js";
test("termStr round-trips atoms, nums, compounds", () => {
    assert.equal(termStr(Atom("foo")), "foo");
    assert.equal(termStr(Num(42)), "42");
    assert.equal(termStr(Compound("el", [Atom("hdr"), Atom("div")])), "el(hdr, div)");
});
test("unify atoms", () => {
    assert.ok(unify(Atom("a"), Atom("a"), emptySubst()));
    assert.equal(unify(Atom("a"), Atom("b"), emptySubst()), null);
});
test("unify var binds", () => {
    const s = unify(Var("X"), Atom("a"), emptySubst());
    assert.ok(s);
    assert.equal(termStr(applySubst(s, Var("X"))), "a");
});
test("unify compound", () => {
    const s = unify(Compound("el", [Var("X"), Atom("div")]), Compound("el", [Atom("hdr"), Atom("div")]), emptySubst());
    assert.ok(s);
    assert.equal(termStr(applySubst(s, Var("X"))), "hdr");
});
test("occurs check prevents infinite term", () => {
    assert.equal(unify(Var("X"), Compound("f", [Var("X")]), emptySubst()), null);
});
test("anonymous var _ never binds", () => {
    const s = unify(Var("_"), Atom("anything"), emptySubst());
    assert.ok(s);
    assert.equal(s.size, 0);
});
test("parseKB reads facts and rules", () => {
    const kb = parseKB("parent(tom, bob). parent(bob, ann). grandparent(X, Y) :- parent(X, Z), parent(Z, Y).");
    assert.equal(kb.length, 3);
});
test("query finds all solutions", () => {
    const kb = parseKB(`
    parent(tom, bob).
    parent(bob, ann).
    parent(ann, cat).
    grandparent(X, Y) :- parent(X, Z), parent(Z, Y).
  `);
    const sols = query(kb, Compound("grandparent", [Var("X"), Var("Y")]));
    assert.equal(sols.length, 2);
    // X=tom,Y=ann and X=bob,Y=cat
    const pairs = sols
        .map((s) => `${termStr(applySubst(s, Var("X")))}-${termStr(applySubst(s, Var("Y")))}`)
        .sort();
    assert.deepEqual(pairs, ["bob-cat", "tom-ann"]);
});
test("ask is true when a solution exists", () => {
    const kb = parseKB("color(red). color(blue).");
    assert.equal(ask(kb, Compound("color", [Atom("red")])), true);
    assert.equal(ask(kb, Compound("color", [Atom("blue")])), true);
    assert.equal(ask(kb, Compound("color", [Atom("green")])), false);
});
test("clauseStr prints facts and rules", () => {
    assert.equal(clauseStr({ head: Atom("a"), body: [] }), "a.");
    assert.equal(clauseStr({ head: Compound("g", [Var("X")]), body: [Compound("p", [Var("X")])] }), "g(X) :- p(X).");
});
//# sourceMappingURL=prolog.test.js.map