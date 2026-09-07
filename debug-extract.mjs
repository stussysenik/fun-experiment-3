import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('https://en.wikipedia.org/wiki/Main_Page', { waitUntil: 'networkidle' });
await page.addStyleTag({
  content: `*, *::before, *::after { animation: none !important; transition: none !important; }`,
});

const result = await page.evaluate(() => {
  const el = document.querySelector('input[aria-label="Main menu"]');
  if (!el) return { found: false };
  const cs = window.getComputedStyle(el);
  return {
    found: true,
    tagName: el.tagName,
    opacity: cs.opacity,
    display: cs.display,
    visibility: cs.visibility,
    hasPopup: el.getAttribute('aria-haspopup'),
    expanded: el.getAttribute('aria-expanded'),
  };
});

console.log(JSON.stringify(result, null, 2));
await browser.close();
