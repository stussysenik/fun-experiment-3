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
    viewport: {
        width: number;
        height: number;
    };
    elements: CapturedElement[];
    /** Parent→child edges, both ends are stable semantic IDs. */
    edges: [string, string][];
    screenshotPath: string;
}
export declare const DISABLED_TAGS: Set<string>;
export declare function distill(page: Page, screenshotPath: string): Promise<Capture>;
export declare function captureToProlog(c: Capture): string;
