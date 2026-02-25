import { promises as fs } from "fs";
import path from "path";

type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: string | number;
  status?: string;
};

const BASE_URL = process.env.UPS_BASE_URL || "https://wwwcie.ups.com";
const CLIENT_ID = process.env.UPS_CLIENT_ID || "";
const CLIENT_SECRET = process.env.UPS_CLIENT_SECRET || "";
const TRANSACTION_SRC = process.env.UPS_TRANSACTION_SRC || "tracking-script";
const TRACKING_NUMBERS = (process.env.UPS_TRACKING_NUMBERS || "1Z999AA10123456784")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const OUTPUT_DIR = path.join(process.cwd(), "output", "tracking_api_output");

async function getAccessToken(): Promise<string> {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error("UPS_CLIENT_ID / UPS_CLIENT_SECRET 환경변수가 필요합니다.");
  }

  const url = `${BASE_URL}/security/v1/oauth/token`;
  const body = new URLSearchParams({ grant_type: "client_credentials" });
  const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token 요청 실패: ${res.status} ${res.statusText}\n${text}`);
  }

  const data = (await res.json()) as TokenResponse;
  return data.access_token;
}

async function trackByNumber(token: string, trackingNumber: string): Promise<unknown> {
  const url =
    `${BASE_URL}/api/track/v1/details/${encodeURIComponent(trackingNumber)}` +
    `?locale=en_US&returnSignature=false`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      transId: `track-${Date.now()}`,
      transactionSrc: TRANSACTION_SRC,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Tracking 실패: ${res.status} ${res.statusText}\n${text}`);
  }

  return res.json();
}

async function main() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const token = await getAccessToken();

  for (const tn of TRACKING_NUMBERS) {
    try {
      const data = await trackByNumber(token, tn);
      const outPath = path.join(OUTPUT_DIR, `${tn}.json`);
      await fs.writeFile(outPath, JSON.stringify(data, null, 2), "utf-8");
      console.log(`[OK] ${tn} -> ${outPath}`);
    } catch (err) {
      console.error(`[ERR] ${tn} -> ${(err as Error).message}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
