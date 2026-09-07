import { chromium } from "playwright";
import { distill, captureToProlog } from "./distiller.js";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("data:text/html,<html><body>" +
    "<header role='banner'><h1>Acme Portal</h1></header>" +
    "<nav role='navigation'><a href='/home'>Home</a><a href='/about'>About</a></nav>" +
    "<main><form><input type='email' aria-label='Email'/>" +
    "<button type='submit'>Sign in</button></form></main>" +
    "<footer role='contentinfo'><p>2026 Acme</p></footer>" +
    "</body></html>");
const c = await distill(page, "/tmp/proloq-ref.png");
await browser.close();
console.log("ELEMENTS:", c.elements.length);
console.log("EDGES:", c.edges.length);
console.log("--- FACT BASE ---");
console.log(captureToProlog(c));
//# sourceMappingURL=_inspect.js.map