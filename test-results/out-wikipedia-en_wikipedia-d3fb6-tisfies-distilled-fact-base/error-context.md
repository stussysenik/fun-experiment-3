# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: out-wikipedia/en_wikipedia_org_wiki_Main_Page.spec.ts >> proloq: page satisfies distilled fact base
- Location: out-wikipedia/en_wikipedia_org_wiki_Main_Page.spec.ts:61078:1

# Error details

```
Error: button_main_menu visibility

expect(locator).toBeVisible({ visible: false }) failed

Locator:  locator('input[aria-label="Main menu"]')
Expected: hidden
Received: visible
Timeout:  5000ms

Call log:
  - button_main_menu visibility locator('input[aria-label="Main menu"]') with timeout 5000ms
  - waiting for locator('input[aria-label="Main menu"]')
    14 × locator resolved to <input role="button" type="checkbox" aria-haspopup="true" aria-label="Main menu" class="vector-dropdown-checkbox " id="vector-main-menu-dropdown-checkbox" data-event-name="ui.dropdown-vector-main-menu-dropdown"/>
       - unexpected value "visible"

```

```yaml
- button "Main menu"
```

# Test source

```ts
  61002 |     ],
  61003 |     [
  61004 |       "list_44",
  61005 |       "listitem_534"
  61006 |     ],
  61007 |     [
  61008 |       "list_44",
  61009 |       "listitem_534"
  61010 |     ],
  61011 |     [
  61012 |       "footer",
  61013 |       "list_44"
  61014 |     ],
  61015 |     [
  61016 |       "footer",
  61017 |       "list_44"
  61018 |     ],
  61019 |     [
  61020 |       "footer",
  61021 |       "list_44"
  61022 |     ],
  61023 |     [
  61024 |       "div_136",
  61025 |       "footer"
  61026 |     ],
  61027 |     [
  61028 |       "div_20",
  61029 |       "div_136"
  61030 |     ],
  61031 |     [
  61032 |       "div_20",
  61033 |       "div_136"
  61034 |     ],
  61035 |     [
  61036 |       "div_20",
  61037 |       "div_136"
  61038 |     ],
  61039 |     [
  61040 |       "div_20",
  61041 |       "div_136"
  61042 |     ],
  61043 |     [
  61044 |       "div_19",
  61045 |       "div_20"
  61046 |     ],
  61047 |     [
  61048 |       "button",
  61049 |       "span_search_1"
  61050 |     ],
  61051 |     [
  61052 |       "search_1",
  61053 |       "searchbox"
  61054 |     ],
  61055 |     [
  61056 |       "search_1",
  61057 |       "textbox_1"
  61058 |     ],
  61059 |     [
  61060 |       "search_1",
  61061 |       "button_search_1"
  61062 |     ],
  61063 |     [
  61064 |       "button_1",
  61065 |       "span_349_languages_1"
  61066 |     ],
  61067 |     [
  61068 |       "link_495",
  61069 |       "span_add_topic"
  61070 |     ],
  61071 |     [
  61072 |       "div_137",
  61073 |       "list_45"
  61074 |     ]
  61075 |   ]
  61076 | };
  61077 | 
  61078 | test('proloq: page satisfies distilled fact base', async ({ page }) => {
  61079 |   await page.setViewportSize(VIEWPORT);
  61080 |   await page.goto("https://en.wikipedia.org/wiki/Main_Page");
  61081 |   // freeze animations so layout matches capture time
  61082 |   await page.addStyleTag({
  61083 |     content: '*, *::before, *::after { animation: none !important; transition: none !important; }',
  61084 |   });
  61085 |   await page.waitForLoadState('networkidle');
  61086 |   // wait for fonts so geometry matches capture time
  61087 |   await page.evaluate(() => document.fonts.ready).catch(() => {});
  61088 | 
  61089 |   // --- Normalize interactive state ---
  61090 |   await normalizeState(page);
  61091 | 
  61092 |   // --- Structural / content / state / geometry ---
  61093 |   for (const el of FACTS.elements) {
  61094 |     const loc = locatorFor(page, el.id);
  61095 |     await expect(loc, 'element ' + el.id + ' exists').toHaveCount(1);
  61096 |     if (el.text) {
  61097 |       await expect(loc, el.id + ' text').toHaveText(el.text, { timeout: 5000 });
  61098 |     }
  61099 |     if (el.name) {
  61100 |       await expect(loc, el.id + ' accessible name').toHaveAttribute('aria-label', el.name);
  61101 |     }
> 61102 |     await expect(loc, el.id + ' visibility').toBeVisible({ visible: el.visible });
        |                                              ^ Error: button_main_menu visibility
  61103 |     if (el.canDisable) {
  61104 |       if (el.disabled) {
  61105 |         await expect(loc, el.id + ' disabled').toBeDisabled({ timeout: 5000 });
  61106 |       } else {
  61107 |         await expect(loc, el.id + ' enabled').not.toBeDisabled({ timeout: 5000 });
  61108 |       }
  61109 |     }
  61110 |     if (el.state) {
  61111 |       if (el.state.checked !== undefined) {
  61112 |         const isChecked = await loc.isChecked().catch(() => undefined);
  61113 |         if (isChecked !== undefined) {
  61114 |           await expect(loc, el.id + ' checked').toBeChecked({ checked: el.state.checked, timeout: 5000 });
  61115 |         }
  61116 |       }
  61117 |       if (el.state.expanded !== undefined) {
  61118 |         await expect(loc, el.id + ' expanded').toHaveAttribute('aria-expanded', String(el.state.expanded));
  61119 |       }
  61120 |     }
  61121 |     if (el.box) {
  61122 |       const box = await loc.boundingBox();
  61123 |       expect(box, el.id + ' box x').toBeTruthy();
  61124 |       expect(Math.abs(Math.round(box!.x) - el.box.x)).toBeLessThanOrEqual(5);
  61125 |       expect(Math.abs(Math.round(box!.y) - el.box.y)).toBeLessThanOrEqual(5);
  61126 |       expect(Math.abs(Math.round(box!.width) - el.box.w)).toBeLessThanOrEqual(5);
  61127 |       expect(Math.abs(Math.round(box!.height) - el.box.h)).toBeLessThanOrEqual(5);
  61128 |     }
  61129 |     if (el.styles) {
  61130 |       for (const [prop, val] of Object.entries(el.styles)) {
  61131 |         const cs = await loc.evaluate((el, p) => window.getComputedStyle(el).getPropertyValue(p), prop);
  61132 |         expect(cs, el.id + ' style ' + prop).toBe(val);
  61133 |       }
  61134 |     }
  61135 |   }
  61136 | 
  61137 |   // --- Hierarchy consistency (DOM containment) ---
  61138 |   for (const [parent, child] of FACTS.edges) {
  61139 |     const parentLoc = locatorFor(page, parent);
  61140 |     const childLoc = locatorFor(page, child);
  61141 |     const parentHandle = await parentLoc.elementHandle();
  61142 |     const childHandle = await childLoc.elementHandle();
  61143 |     const contained = await parentHandle.evaluate((p, c) => p.contains(c), childHandle);
  61144 |     expect(contained, child + ' is a DOM descendant of ' + parent).toBe(true);
  61145 |   }
  61146 | 
  61147 |   // --- Pixel-for-pixel rendering ---
  61148 |   await expect(page).toHaveScreenshot('reference.png', {
  61149 |     threshold: 0.1,
  61150 |     maxDiffPixels: 100,
  61151 |     fullPage: true,
  61152 |   });
  61153 | });
  61154 | 
```