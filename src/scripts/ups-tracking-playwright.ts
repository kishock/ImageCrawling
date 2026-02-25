import { chromium, Page, BrowserContext } from "playwright";
import { promises as fs } from "fs";
import path from "path";

const UPS_TRACK_URL = "https://www.ups.com/track?loc=en_US";
const OUTPUT_DIR = path.join(process.cwd(), "output", "pod_pdfs");
const TRACKING_NUMBERS = ["1Z999AA10123456784"];

async function tryClickCookieBanner(page: Page): Promise<void> {
  const candidates = ["#onetrust-accept-btn-handler", "#acceptAllButton"];
  for (const selector of candidates) {
    const el = page.locator(selector);
    if (await el.count()) {
      try {
        await el.first().click({ timeout: 2000 });
        await page.waitForTimeout(300);
        return;
      } catch {
        // ignore
      }
    }
  }
}

async function submitTrackingNumber(page: Page, trackingNumber: string): Promise<void> {
  await page.waitForLoadState("domcontentloaded");
  const inputCandidates = [
    "#stApp_trackingNumber",
    "input[name='tracknum']",
    "input#tracknum",
    "input[id*='tracking']",
    "input[aria-label*='Tracking']",
    "input[placeholder*='Tracking']",
    "input[type='text']",
  ];
  let input = null as null | ReturnType<Page["locator"]>;
  for (const selector of inputCandidates) {
    const locator = page.locator(selector);
    if (await locator.count()) {
      input = locator.first();
      break;
    }
  }
  if (!input) {
    try {
      const byLabel = page.getByLabel(/tracking/i);
      if (await byLabel.count()) input = byLabel.first();
    } catch {
      // ignore
    }
  }
  if (!input) {
    try {
      const byPlaceholder = page.getByPlaceholder(/tracking/i);
      if (await byPlaceholder.count()) input = byPlaceholder.first();
    } catch {
      // ignore
    }
  }
  if (!input) {
    throw new Error("Tracking 입력창을 찾지 못했습니다. 사이트 구조가 바뀐 것 같습니다.");
  }

  await input.fill(trackingNumber);

  const buttonCandidates = ["#stApp_btnTrack", "button[type='submit']"];
  for (const selector of buttonCandidates) {
    const btn = page.locator(selector);
    if (await btn.count()) {
      try {
        await btn.first().click({ timeout: 2000 });
        await page.waitForLoadState("networkidle");
        return;
      } catch {
        // try next
      }
    }
  }

  await input.press("Enter");
  await page.waitForLoadState("networkidle");
}

async function findPodLink(page: Page) {
  const selectors = [
    "#stApp_btnProofOfDeliveryonDetails",
    "a:has-text('Proof of Delivery')",
    "button:has-text('Proof of Delivery')",
    "a:has-text('POD')",
    "button:has-text('POD')",
  ];
  for (const selector of selectors) {
    const el = page.locator(selector);
    if (await el.count()) {
      return el.first();
    }
  }
  return null;
}

async function dumpPopupInfo(context: BrowserContext, tag: string) {
  const pages = context.pages();
  for (const p of pages) {
    const title = await p.title();
    const url = p.url();
    console.log(`[${tag}] title=${title} | url=${url}`);
  }
}

async function savePdfFromUrl(context: BrowserContext, pdfUrl: string, outputPath: string) {
  const res = await context.request.get(pdfUrl);
  if (!res.ok()) {
    throw new Error(`PDF 다운로드 실패: ${res.status()} ${res.statusText()}`);
  }
  const buf = await res.body();
  await fs.writeFile(outputPath, buf);
}

async function trySavePodPdf(context: BrowserContext, page: Page, trackingNumber: string): Promise<boolean> {
  const podLink = await findPodLink(page);
  if (!podLink) return false;

  const beforePages = new Set(context.pages());

  await podLink.click();
  await page.waitForTimeout(2000);

  const afterPages = context.pages();
  await dumpPopupInfo(context, "POD-POPUP");

  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const outputPath = path.join(OUTPUT_DIR, `pod_${trackingNumber}.pdf`);

  const newPages = afterPages.filter((p) => !beforePages.has(p));
  for (const p of newPages) {
    const url = p.url();
    if (url.toLowerCase().includes(".pdf")) {
      await savePdfFromUrl(context, url, outputPath);
      return true;
    }

    const iframe = p.locator("iframe[src*='.pdf']").first();
    if (await iframe.count()) {
      const src = await iframe.getAttribute("src");
      if (src) {
        await savePdfFromUrl(context, src, outputPath);
        return true;
      }
    }
  }

  // 새 페이지가 없었을 때, 현재 페이지에서 iframe PDF 확인
  const iframe = page.locator("iframe[src*='.pdf']").first();
  if (await iframe.count()) {
    const src = await iframe.getAttribute("src");
    if (src) {
      await savePdfFromUrl(context, src, outputPath);
      return true;
    }
  }

  return false;
}

async function main() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(UPS_TRACK_URL, { waitUntil: "domcontentloaded" });
  await tryClickCookieBanner(page);

  for (const trackingNumber of TRACKING_NUMBERS) {
    await submitTrackingNumber(page, trackingNumber);
    console.log(`[OK] ${trackingNumber} | ${await page.title()} | ${page.url()}`);

    const ok = await trySavePodPdf(context, page, trackingNumber);
    if (ok) {
      console.log(`[POD] 저장 완료: ${trackingNumber}`);
    } else {
      console.log(`[POD] 링크를 찾지 못했거나 저장 실패: ${trackingNumber}`);
    }
  }

  console.log("완료.");
  // 필요하면 다음 줄을 주석 해제해 자동 종료 가능
  // await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
