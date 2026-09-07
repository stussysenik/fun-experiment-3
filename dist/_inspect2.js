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
const c = await distill(page, "/tmp/proloq-ref.png");
await browser.close();
const test = compileTest(c);
writeFileSync("/tmp/proloq-generated.spec.ts", test);
console.log(test);
//# sourceMappingURL=_inspect2.js.map