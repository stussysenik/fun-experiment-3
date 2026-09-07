/**
 * distiller.ts — any URL → deterministic Prolog fact base + reference screenshot.
 *
 * The compression insight: a page's *semantic* structure (a11y roles, hierarchy,
 * key geometry, curated computed styles) is orders of magnitude smaller than its
 * raw DOM, yet fully determines its observable state. We distill to that.
 *
 * Determinism is non-negotiable (NASA/enterprise). We kill nondeterminism by:
 *   - disabling animations/transitions via injected CSS
 *   - waiting for network idle before capture
 *   - deriving stable semantic IDs (never from random class/id attrs)
 *   - normalizing whitespace, rounding geometry, sorting all output
 *   - capturing no timestamps in the fact base itself
 */

import type { Page } from "playwright";

// ---------------------------------------------------------------------------
// Data model
// ---------------------------------------------------------------------------

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CapturedElement {
  id: string;
  tag: string;
  role: string;
  name: string;
  text: string;
  box: Box;
  styles: Record<string, string>;
  visible: boolean;
  disabled: boolean;
  /** Interactive state for elements that control UI visibility/state. */
  state?: ElementState;
  /**
   * True when the element is hidden ONLY via opacity:0 (not display:none).
   * Playwright considers opacity:0 elements as "visible" (they occupy layout),
   * so we must assert opacity via styles, not toBeVisible.
   */
  hiddenByOpacity?: boolean;
}

/**
 * Interactive state that must be normalized before assertions.
 * These are UI-control elements (checkboxes, buttons with aria-expanded)
 * whose state affects the visibility of other elements on the page.
 * Without resetting these, the same URL can render differently across loads.
 */
export interface ElementState {
  checked?: boolean;
  selected?: boolean;
  expanded?: boolean;
  hasPopup?: boolean;
  /** Opacity value to force (for elements hidden via opacity:0). */
  opacity?: string;
}

export interface Capture {
  url: string;
  viewport: { width: number; height: number };
  elements: CapturedElement[];
  /** Parent→child edges, both ends are stable semantic IDs. */
  edges: [string, string][];
  screenshotPath: string;
}

// ---------------------------------------------------------------------------
// Curated computed styles — the visual properties that define "look".
// Kept small on purpose: these are what structural assertions reason about.
// ---------------------------------------------------------------------------

const STYLE_KEYS = [
  "color",
  "background-color",
  "font-size",
  "font-family",
  "font-weight",
  "display",
  "visibility",
  "opacity",
  "border-radius",
  "border-width",
  "text-align",
] as const;

// ---------------------------------------------------------------------------
// Only form-control elements have a meaningful "disabled" state.
// ---------------------------------------------------------------------------
export const DISABLED_TAGS = new Set(["BUTTON", "INPUT", "SELECT", "TEXTAREA", "FIELDSET"]);

// ---------------------------------------------------------------------------
// Browser-side extraction. Runs in-page; must be self-contained.
// ---------------------------------------------------------------------------

// This string is eval'd inside the browser. Kept separate for readability.
const EXTRACT_JS = String.raw`
(function () {
  const STYLE_KEYS = ${JSON.stringify([...STYLE_KEYS])};

  // Implicit ARIA roles for semantic HTML.
  // Landmark roles (form, region, complementary, banner, contentinfo) are
  // only EXPOSED by the platform when the element has an accessible name —
  // we mirror that so our fact base matches what an assistive tool actually sees.
  const IMPLICIT_ROLE = {
    BUTTON: "button", A: "link", INPUT: "textbox", SELECT: "combobox",
    TEXTAREA: "textbox", NAV: "navigation", MAIN: "main",
    IMG: "img", UL: "list", OL: "list", LI: "listitem", TABLE: "table",
    THEAD: "rowgroup", TBODY: "rowgroup", TR: "row", TH: "columnheader",
    TD: "cell", H1: "heading", H2: "heading", H3: "heading", H4: "heading",
    H5: "heading", H6: "heading", ARTICLE: "article",
  };
  // Roles that require an accessible name to be exposed.
  const NAMED_LANDMARKS = { FORM: "form", ASIDE: "complementary", SECTION: "region", HEADER: "banner", FOOTER: "contentinfo" };

  function roleOf(el) {
    const explicit = el.getAttribute("role");
    if (explicit) return explicit;
    const tag = el.tagName;
    if (tag === "INPUT") {
      const t = (el.getAttribute("type") || "text").toLowerCase();
      const map = { checkbox: "checkbox", radio: "radio", submit: "button",
        button: "button", range: "slider", search: "searchbox" };
      return map[t] || "textbox";
    }
    const named = NAMED_LANDMARKS[tag];
    if (named) {
      const name = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby");
      return name ? named : "";
    }
    return IMPLICIT_ROLE[tag] || "";
  }

  // Non-renderable elements: their content is not part of the UI surface.
  const NON_RENDERABLE = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);

  function isSignificant(el) {
    if (el.nodeType !== 1) return false;
    if (NON_RENDERABLE.has(el.tagName)) return false;
    const role = roleOf(el);
    if (role) return true;
    // bare text-bearing leaves matter
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return false;
  }

  function visibleText(el) {
    // direct text content only, normalized
    let t = "";
    for (const n of el.childNodes) {
      if (n.nodeType === 3) t += n.textContent;
    }
    return t.replace(/\s+/g, " ").trim();
  }

  function boxOf(el) {
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y),
             w: Math.round(r.width), h: Math.round(r.height) };
  }

  function stylesOf(el) {
    const cs = window.getComputedStyle(el);
    const out = {};
    for (const k of STYLE_KEYS) out[k] = cs.getPropertyValue(k);
    return out;
  }

  function accessibleName(el) {
    const labelled = el.getAttribute("aria-label");
    if (labelled) return labelled.replace(/\s+/g, " ").trim();
    const by = el.getAttribute("aria-labelledby");
    if (by) {
      const ref = document.getElementById(by);
      if (ref) return (ref.textContent || "").replace(/\s+/g, " ").trim();
    }
    return "";
  }

  // Returns a tree of significant nodes. Decorative empties are skipped but
  // their descendants are still inspected (a styled div wrapping a button).
  function walk(el) {
    const nodes = [];
    for (const child of el.children) {
      // Non-renderable elements (script, style, noscript, template) are not
      // part of the UI surface — skip entirely, do not recurse.
      if (NON_RENDERABLE.has(child.tagName)) continue;
      const role = roleOf(child);
      const name = accessibleName(child);
      const text = visibleText(child);
      const box = boxOf(child);
      const styles = stylesOf(child);
      const cs = window.getComputedStyle(child);
      const visible = cs.display !== "none" && cs.visibility !== "hidden" && cs.opacity !== "0";
      const canDisable = ["BUTTON","INPUT","SELECT","TEXTAREA","FIELDSET"].includes(child.tagName);
      const disabled = canDisable &&
        (child.disabled === true || child.getAttribute("aria-disabled") === "true");
      const isEmpty = !role && !text && !name && box.h === 0;

      // Capture state for elements that affect rendering determinism.
      // Two categories:
      //   1. Interactive controls (checkboxes, buttons with aria-expanded) whose
      //      state drives the visibility of other content via CSS or JS.
      //   2. Visually-hidden elements (opacity:0) that are still in the layout —
      //      disabling animations/transitions in the test can change their
      //      computed opacity, so we capture and force it.
      const interactiveTags = new Set(["INPUT","BUTTON","SELECT","DETAILS"]);
      let state;
      const expanded = child.getAttribute("aria-expanded");
      const hasPopup = child.getAttribute("aria-haspopup");
      const needsOpacityFix = cs.opacity === "0" && cs.display !== "none";
      if (interactiveTags.has(child.tagName) && (expanded !== null || hasPopup !== null || child.tagName === "DETAILS")) {
        state = {
          checked: child.checked ?? undefined,
          selected: child.selected ?? undefined,
          expanded: expanded === "true" ? true : expanded === "false" ? false : undefined,
          hasPopup: hasPopup != null ? true : undefined,
        };
      }
      if (needsOpacityFix) {
        state = state || {};
        state.opacity = "0";
      }

      const descendants = walk(child);
      if (isEmpty) { nodes.push(...descendants); continue; }

      const hiddenByOpacity = cs.opacity === "0" && cs.display !== "none" && cs.visibility !== "hidden";
      nodes.push({
        tag: child.tagName.toLowerCase(),
        role, name, text, box, styles, visible, disabled, state,
        hiddenByOpacity: hiddenByOpacity || undefined,
        children: descendants,
      });
    }
    return nodes;
  }

  return walk(document.body);
})();
`;

// ---------------------------------------------------------------------------
// Stable ID generation — semantic, never derived from random attributes.
// ---------------------------------------------------------------------------

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

interface BrowserNode {
  tag: string;
  role: string;
  name: string;
  text: string;
  box: { x: number; y: number; w: number; h: number };
  styles: Record<string, string>;
  visible: boolean;
  disabled: boolean;
  state?: ElementState;
  hiddenByOpacity?: boolean;
  children: BrowserNode[];
}

interface Flattener extends CapturedElement {
  childIds: string[];
  children: string[];
}

/**
 * Flatten the tree, assigning stable semantic IDs. Sibling-position
 * disambiguates (button_sign-in, button_sign-in_1, ...). ID derivation
 * ignores all class/id attributes → deterministic across deploys.
 *
 * Single pass: assign the node's ID, recurse to assign children's IDs,
 * then record the parent→child edges (children already have IDs).
 */
function flattenTree(nodes: BrowserNode[]): { flat: Flattener[]; edges: [string, string][] } {
  const flat: Flattener[] = [];
  const edges: [string, string][] = [];
  const counts = new Map<string, number>();

  function proposedId(e: BrowserNode): string {
    const base = e.role || e.tag;
    const qualifier = e.name || e.text || "";
    return qualifier ? `${base}_${slugify(qualifier)}` : base;
  }

  function rec(coll: BrowserNode[]) {
    for (const e of coll) {
      const base = proposedId(e);
      const n = counts.get(base) ?? 0;
      counts.set(base, n + 1);
      const id = n === 0 ? base : `${base}_${n}`;
      rec(e.children);
      const childIds = e.children.map((c) => {
        const cid = proposedId(c);
        // find the assigned id: it's either cid or cid_N
        return resolveId(flat, c, cid);
      });
      const entry: Flattener = {
        id,
        tag: e.tag,
        role: e.role,
        name: e.name,
        text: e.text,
        box: e.box,
        styles: e.styles,
        visible: e.visible,
        disabled: e.disabled,
        children: childIds,
        childIds,
      };
      if (e.state) entry.state = e.state;
      if (e.hiddenByOpacity) entry.hiddenByOpacity = true;
      flat.push(entry);
      edges.push(...childIds.map((c) => [id, c] as [string, string]));
    }
  }

  rec(nodes);
  return { flat, edges };
}

/** Resolve the assigned id for a child browser node. */
function resolveId(flat: Flattener[], _node: BrowserNode, base: string): string {
  // The child was already pushed to flat by the time we're called (post-order).
  // Find it by matching the base id; if multiple share the base, the last
  // pushed one with matching tag/role is ours. Simpler: search by base prefix.
  for (let i = flat.length - 1; i >= 0; i--) {
    const f = flat[i]!;
    if (f.id === base || f.id.startsWith(base + "_")) return f.id;
  }
  return base; // fallback (shouldn't happen)
}

// ---------------------------------------------------------------------------
// Public: distill a page into a Capture.
// ---------------------------------------------------------------------------

export async function distill(
  page: Page,
  screenshotPath: string,
): Promise<Capture> {
  // 1. Disable animations/transitions so layout is stable.
  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation: none !important;
      transition: none !important;
    }`,
  });

  // 1b. Wait for fonts to load — async web fonts can shift layout after
  // network idle, making geometry nondeterministic between capture and test.
  await page.evaluate(() => document.fonts.ready).catch(() => {});

  // 2. Extract the semantic tree.
  const raw = (await page.evaluate(EXTRACT_JS)) as BrowserNode[];

  // 3. Assign stable IDs and record hierarchy.
  const { flat, edges } = flattenTree(raw);
  const elements = flat.map(({ childIds: _c, ...rest }) => rest);

  // 4. Capture reference screenshot (full page → pixel ground truth).
  await page.screenshot({ path: screenshotPath, fullPage: true });

  const viewport = page.viewportSize() ?? { width: 1280, height: 720 };

  return {
    url: page.url(),
    viewport,
    elements,
    edges,
    screenshotPath,
  };
}

// ---------------------------------------------------------------------------
// Serialize a Capture to a Prolog fact base (.pl).
// ---------------------------------------------------------------------------

export function captureToProlog(c: Capture): string {
  const lines: string[] = [];
  lines.push(`% proloq fact base — distilled from ${c.url}`);
  lines.push(`% viewport(${c.viewport.width}, ${c.viewport.height}).`);
  lines.push("");

  const byId = new Map(c.elements.map((e) => [e.id, e]));

  for (const e of c.elements) {
    // el(Id, Tag, Role).
    lines.push(`el(${e.id}, ${e.tag}, ${e.role || "_"}).`);
    // name/ text facts (only when present).
    if (e.name) lines.push(`name(${e.id}, '${escapeAtom(e.name)}').`);
    if (e.text) lines.push(`text(${e.id}, '${escapeAtom(e.text)}').`);
    // visibility + state.
    lines.push(`visible(${e.id}, ${e.visible}).`);
    if (DISABLED_TAGS.has(e.tag.toUpperCase())) {
      lines.push(`disabled(${e.id}, ${e.disabled}).`);
    }
    // interactive state (for elements that control UI visibility/rendering).
    if (e.state) {
      if (e.state.checked !== undefined) lines.push(`state(${e.id}, checked, ${e.state.checked}).`);
      if (e.state.expanded !== undefined) lines.push(`state(${e.id}, expanded, ${e.state.expanded}).`);
      if (e.state.hasPopup) lines.push(`state(${e.id}, hasPopup, true).`);
      if (e.state.opacity) lines.push(`state(${e.id}, opacity, '${escapeAtom(e.state.opacity)}').`);
    }
    // geometry.
    lines.push(
      `box(${e.id}, ${e.box.x}, ${e.box.y}, ${e.box.w}, ${e.box.h}).`,
    );
    // curated styles. Property names are quoted (they contain hyphens).
    for (const [k, v] of Object.entries(e.styles)) {
      lines.push(`style(${e.id}, '${escapeAtom(k)}', '${escapeAtom(v)}').`);
    }
    lines.push("");
  }

  // Hierarchy edges.
  lines.push("% hierarchy");
  for (const [parent, child] of c.edges) {
    lines.push(`child(${parent}, ${child}).`);
  }

  return lines.join("\n") + "\n";
}

function escapeAtom(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}
