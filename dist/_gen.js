import { chromium } from "playwright";
import { distill } from "./distiller.js";
import { compileTest } from "./compiler.js";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("data:text/html,<html><body>" +
    "<header role='banner'><h1>Acme Portal</h1></header>" +
    "<nav role='navigation'><a href='/home'>Home</a></nav>" +
    "<main><form><input type='email' aria-label='Email'/>" +
    "<button type='submit'>Sign in</button></form></main>" +
    "<footer role='contentinfo'><p>2026 Acme</p></footer>" +
    "</body></html>");
const refPath = "/tmp/proloq-e2e/reference.png";
const c = await distill(page, refPath);
await browser.close();
const test = compileTest(c);
writeFileSync("/tmp/proloq-e2e/proloq.spec.ts", test);
console.log("wrote test + reference screenshot");
//# sourceMappingURL=_gen.js.map