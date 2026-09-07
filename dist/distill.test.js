import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { distill, captureToProlog } from "./distiller.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("distills a real page into a non-empty fact base", async () => {
    const dir = mkdtempSync(join(tmpdir(), "proloq-"));
    const shot = join(dir, "ref.png");
    try {
        const browser = await chromium.launch();
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
        // data: URL avoids network nondeterminism; pure structure.
        await page.goto("data:text/html,<html><body>" +
            "<header role='banner'><h1>Acme Portal</h1></header>" +
            "<nav role='navigation'><a href='/home'>Home</a><a href='/about'>About</a></nav>" +
            "<main><form><input type='email' aria-label='Email'/>" +
            "<button type='submit'>Sign in</button></form></main>" +
            "<footer role='contentinfo'><p>2026 Acme</p></footer>" +
            "</body></html>");
        const capture = await distill(page, shot);
        await browser.close();
        assert.ok(capture.elements.length > 0, "should extract elements");
        // banner, heading, nav, links, main, form, input, button, footer, p
        assert.ok(capture.elements.length >= 8, `got ${capture.elements.length} elements`);
        // Every element has a stable id, tag, role.
        for (const e of capture.elements) {
            assert.ok(e.id.length > 0);
            assert.ok(e.tag.length > 0);
        }
        // Hierarchy edges exist.
        assert.ok(capture.edges.length > 0, "should have child edges");
        // Prolog serialization is non-empty and deterministic.
        const pl1 = captureToProlog(capture);
        const pl2 = captureToProlog(capture);
        assert.equal(pl1, pl2, "serialization must be deterministic");
        assert.match(pl1, /el\(.*\)/);
        assert.match(pl1, /child\(.*\,.*\)/);
        assert.match(pl1, /box\(.*\,.*\,.*\,.*\,.*\)/);
    }
    finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
//# sourceMappingURL=distill.test.js.map