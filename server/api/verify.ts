import { chromium } from "playwright";
import { distill, captureToProlog } from "../../src/distiller";
import { parseKB, query, Compound, Var, Atom } from "../../src/prolog";

/**
 * POST /api/verify
 * Body: { referenceUrl: string, candidateUrl: string }
 *
 * Distills the reference URL into a spec, then checks the candidate URL
 * against the same structural expectations. Returns a comparison report.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { referenceUrl, candidateUrl } = body;

  if (!referenceUrl || !candidateUrl) {
    throw createError({
      statusCode: 400,
      statusMessage: "both referenceUrl and candidateUrl required",
    });
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });

    // Distill reference
    await page.goto(referenceUrl, { waitUntil: "networkidle", timeout: 30000 });
    const refCapture = await distill(page, "/tmp/proloq-ref.png");
    const refPl = captureToProlog(refCapture);

    // Distill candidate
    await page.goto(candidateUrl, { waitUntil: "networkidle", timeout: 30000 });
    const candCapture = await distill(page, "/tmp/proloq-cand.png");
    const candPl = captureToProlog(candCapture);

    // Parse both and compare structurally
    const refKB = parseKB(refPl);
    const candKB = parseKB(candPl);

    // Compare element counts
    const refElements = query(refKB, Compound("el", [Var("_"), Var("_"), Var("_")]));
    const candElements = query(candKB, Compound("el", [Var("_"), Var("_"), Var("_")]));

    // Compare visible elements
    const refVisible = query(refKB, Compound("visible", [Var("_"), Atom("true")]));
    const candVisible = query(candKB, Compound("visible", [Var("_"), Atom("true")]));

    // Compare roles present
    const refRoles = new Set(
      query(refKB, Compound("el", [Var("_"), Var("_"), Var("R")])).map(
        (s: Map<string, any>) => s.get("R")?.name ?? "_",
      ),
    );
    const candRoles = new Set(
      query(candKB, Compound("el", [Var("_"), Var("_"), Var("R")])).map(
        (s: Map<string, any>) => s.get("R")?.name ?? "_",
      ),
    );

    const missingRoles = [...refRoles].filter((r) => !candRoles.has(r));
    const extraRoles = [...candRoles].filter((r) => !refRoles.has(r));

    return {
      reference: {
        url: referenceUrl,
        elements: refElements.length,
        visible: refVisible.length,
        roles: [...refRoles],
      },
      candidate: {
        url: candidateUrl,
        elements: candElements.length,
        visible: candVisible.length,
        roles: [...candRoles],
      },
      comparison: {
        elementCountDelta: candElements.length - refElements.length,
        visibleCountDelta: candVisible.length - refVisible.length,
        missingRoles,
        extraRoles,
        structurallySimilar: missingRoles.length === 0 && extraRoles.length === 0,
      },
    };
  } catch (err: any) {
    throw createError({ statusCode: 500, statusMessage: err.message || String(err) });
  } finally {
    if (browser) await browser.close();
  }
});
