#!/usr/bin/env node
/**
 * cli.ts — the `proloq` entrypoint.
 *
 *   proloq <url> [--dir <out>] [--run]
 *
 * Pipeline:
 *   1. launch headless chromium
 *   2. distill <url> → semantic fact base + reference screenshot
 *   3. write <out>/<name>.pl        (the Prolog spec — auditable source of truth)
 *   4. write <out>/<name>.spec.ts   (compiled Playwright test)
 *   5. (optional --run) execute the test against the live page, report pass/fail
 *
 * Exit codes: 0 = pass / no-run, 1 = test failure, 2 = usage/distill error.
 * Deterministic, CI-friendly, no network calls beyond the single <url> load.
 */
import { chromium } from "playwright";
import { distill, captureToProlog } from "./distiller.js";
import { compileTest } from "./compiler.js";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseKB, query, Compound, Var, Atom } from "./prolog.js";
import { spawnSync } from "node:child_process";
import { copyFileSync } from "node:fs";
/**
 * Set up the Playwright snapshot so `toHaveScreenshot('reference.png')`
 * finds an expected image on first run. The reference capture IS the
 * ground truth — we just need to put it where Playwright looks.
 */
function setupSnapshot(specPath, refPath) {
    // Playwright names snapshots <name>-<platform>.<ext> in a
    // <spec-file>.spec.ts-snapshots/ directory next to the test.
    const dir = specPath.replace(/\.spec\.ts$/, ".spec.ts-snapshots");
    mkdirSync(dir, { recursive: true });
    const platform = process.platform; // 'linux' | 'darwin' | 'win32'
    const snapPath = join(dir, `reference-${platform}.png`);
    copyFileSync(refPath, snapPath);
}
function parseArgs(argv) {
    let url = "";
    let dir = "";
    let run = false;
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--dir")
            dir = argv[++i] ?? "";
        else if (a === "--run")
            run = true;
        else if (a === "--help" || a === "-h") {
            printUsage();
            process.exit(0);
        }
        else if (!a.startsWith("--"))
            url = a;
    }
    if (!url) {
        printUsage();
        process.exit(2);
    }
    if (!dir) {
        dir = join(process.cwd(), slugifyUrl(url));
    }
    return { url, dir: resolve(dir), run };
}
function printUsage() {
    process.stdout.write(`proloq — distill any website into a Prolog spec, compile to pixel-rigorous tests.

Usage:
  proloq <url> [--dir <out>] [--run]

Options:
  --dir <out>   output directory (default: <cwd>/<host_slug>/)
  --run         also execute the generated test against the live page
  --help        show this help

Examples:
  proloq https://example.com
  proloq https://example.com --run
  proloq ./out-test/distilled --dir ./specs/my-app --run

Writes:
  <out>/<name>.pl        Prolog fact base (the spec)
  <out>/<name>.spec.ts   compiled Playwright test
  <out>/reference.png    reference screenshot (pixel ground truth)

Exit codes:
  0  pass (or --run not given)
  1  test failure (--run)
  2  usage / distill error
`);
}
function slugifyUrl(url) {
    try {
        const u = new URL(url);
        if (u.protocol === "data:")
            return "proloq-data";
        const slug = (u.host + u.pathname)
            .replace(/[^a-zA-Z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "")
            .slice(0, 60);
        return slug || "proloq-out";
    }
    catch {
        return "proloq-out";
    }
}
async function main() {
    const args = parseArgs(process.argv.slice(2));
    mkdirSync(args.dir, { recursive: true });
    const name = slugifyUrl(args.url);
    const plPath = join(args.dir, `${name}.pl`);
    const specPath = join(args.dir, `${name}.spec.ts`);
    const refPath = join(args.dir, "reference.png");
    process.stdout.write(`[proloq] distilling ${args.url}\n`);
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
        await page.goto(args.url, { waitUntil: "networkidle" });
        const capture = await distill(page, refPath);
        const pl = captureToProlog(capture);
        writeFileSync(plPath, pl);
        const test = compileTest(capture);
        writeFileSync(specPath, test);
        // Place the reference capture where Playwright expects its snapshot,
        // so the pixel comparison has ground truth on the first run.
        setupSnapshot(specPath, refPath);
        process.stdout.write(`[proloq] wrote spec      → ${plPath}\n`);
        process.stdout.write(`[proloq] wrote test      → ${specPath}\n`);
        process.stdout.write(`[proloq] wrote reference → ${refPath}\n`);
        process.stdout.write(`[proloq] wrote snapshot  → <spec-dir>.spec.ts-snapshots/\n`);
        process.stdout.write(`[proloq] ${capture.elements.length} elements, ${capture.edges.length} edges\n`);
        // Report a quick structural summary via the Prolog engine itself —
        // the spec is live data, not just a file. We can query it.
        // Wrapped in try/catch: the summary is diagnostic, not fatal.
        try {
            const kb = parseKB(pl);
            const visibleCount = query(kb, Compound("visible", [Var("X"), Atom("true")])).length;
            const disabledCount = query(kb, Compound("disabled", [Var("X"), Atom("true")])).length;
            process.stdout.write(`[proloq] query: ${visibleCount} visible, ${disabledCount} disabled\n`);
        }
        catch (e) {
            process.stdout.write(`[proloq] query: (summary skipped — ${e instanceof Error ? e.message : String(e)})\n`);
        }
        if (args.run) {
            process.stdout.write(`[proloq] running test…\n`);
            // Use the run config (no testDir restriction) so the generated
            // spec can live in any --dir, not just ./out-test.
            const runConfig = resolve(process.cwd(), "playwright.run.config.ts");
            const result = spawnSync("npx", ["playwright", "test", specPath, "--config", runConfig], { stdio: "inherit", cwd: process.cwd() });
            if (result.status !== 0) {
                process.exit(1);
            }
        }
    }
    finally {
        await browser.close();
    }
}
main().catch((err) => {
    process.stderr.write(`[proloq] error: ${err instanceof Error ? err.stack : String(err)}\n`);
    process.exit(2);
});
//# sourceMappingURL=cli.js.map