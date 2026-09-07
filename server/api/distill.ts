import { chromium } from "playwright";
import { distill, captureToProlog } from "../../src/distiller";

/**
 * GET /api/distill?url=https://example.com
 *
 * Distills the given URL into a Prolog fact base and returns it as text.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const url = query.url as string;

  if (!url) {
    throw createError({ statusCode: 400, statusMessage: "missing ?url parameter" });
  }

  // Validate URL
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("invalid protocol");
    }
  } catch {
    throw createError({ statusCode: 400, statusMessage: "invalid URL — must be http(s)" });
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });

    const capture = await distill(page, "/tmp/proloq-ref.png");
    const pl = captureToProlog(capture);

    // Set content type to text/plain
    setHeader(event, "Content-Type", "text/plain; charset=utf-8");
    setHeader(event, "Cache-Control", "public, max-age=300");

    return pl;
  } catch (err: any) {
    throw createError({ statusCode: 500, statusMessage: err.message || String(err) });
  } finally {
    if (browser) await browser.close();
  }
});
