/**
 * compiler.ts — Capture → executable Playwright test.
 *
 * Every fact in the distilled base becomes an assertion. The test re-loads
 * the page and *proves* the live UI satisfies the spec:
 *   - structure   : getByRole(+name) resolves to exactly one element
 *   - content     : textContent / accessible name matches
 *   - state       : visibility + disabled match the captured truth
 *   - geometry    : bounding box matches within tolerance
 *   - styles      : curated computed styles match
 *   - pixel       : full-page screenshot matches the reference capture
 *
 * The generated file is self-contained, readable, and traces each assertion
 * back to the fact that produced it — auditable, version-controllable.
 */
import type { Capture } from "./distiller.js";
export interface CompileOptions {
    /** Geometry tolerance in pixels (rounding + sub-pixel rendering). */
    pixelTolerance: number;
    /** Screenshot matching threshold (0 = exact, 0.3 = lenient). */
    screenshotThreshold: number;
    /** Max allowed different pixels for the screenshot check. */
    maxDiffPixels: number;
}
export declare const DEFAULTS: CompileOptions;
/**
 * Generate a Playwright test file from a capture. The test is data-driven:
 * it builds a locator per element, then runs every fact as an assertion.
 */
export declare function compileTest(capture: Capture, opts?: CompileOptions): string;
