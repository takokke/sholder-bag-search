import "server-only";
import { BUDGETS, SORTS, buildKeyword, type Filters } from "./filters";
import { normalizeRakuten, normalizeYahoo } from "./normalize";
import type { RawItem } from "./types";

export type MallPage = { items: RawItem[]; hasMore: boolean };

const PER_PAGE = 30;
const options = { next: { revalidate: 600 } };

async function getJson(url: URL, headers?: HeadersInit): Promise<{ status: number; body: unknown }> {
  const res = await fetch(url, { ...options, headers, signal: AbortSignal.timeout(8000) });
  const body: unknown = await res.json().catch(() => null);
  return { status: res.status, body };
}

function siteUrl(): string {
  if (process.env.APP_URL) return new URL(process.env.APP_URL).origin;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

/** 未設定なら null */
export async function searchRakuten(filters: Filters, page: number): Promise<MallPage | null> {
  const applicationId = process.env.RAKUTEN_APPLICATION_ID;
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  if (!applicationId || !accessKey) return null;

  const { min, max } = BUDGETS[filters.budget];
  const url = new URL("https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260401");
  url.search = new URLSearchParams({
    applicationId,
    format: "json",
    formatVersion: "2",
    keyword: buildKeyword(filters),
    hits: String(PER_PAGE),
    page: String(page),
    sort: SORTS[filters.sort].rakuten,
    availability: "1",
    imageFlag: "1",
    ...(min !== undefined && { minPrice: String(min) }),
    ...(max !== undefined && { maxPrice: String(max) }),
  }).toString();

  const site = siteUrl();
  const { status, body } = await getJson(url, { accessKey, Origin: site, Referer: `${site}/` });
  // 楽天は該当0件を404で返すことがある
  if (status === 404 && (body as { error?: string } | null)?.error === "not_found") {
    return { items: [], hasMore: false };
  }
  if (status !== 200) throw new Error(`Rakuten API ${status}: ${JSON.stringify(body)?.slice(0, 300)}`);
  const pageCount = Number((body as { pageCount?: unknown }).pageCount) || 0;
  return { items: normalizeRakuten(body), hasMore: page < pageCount };
}

/** 未設定なら null */
export async function searchYahoo(filters: Filters, page: number): Promise<MallPage | null> {
  const appid = process.env.YAHOO_CLIENT_ID;
  if (!appid) return null;

  const { min, max } = BUDGETS[filters.budget];
  const start = (page - 1) * PER_PAGE + 1;
  const url = new URL("https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch");
  url.search = new URLSearchParams({
    appid,
    query: buildKeyword(filters),
    results: String(PER_PAGE),
    start: String(start),
    sort: SORTS[filters.sort].yahoo,
    in_stock: "true",
    condition: "new",
    image_size: "600",
    ...(min !== undefined && { price_from: String(min) }),
    ...(max !== undefined && { price_to: String(max) }),
  }).toString();

  const { status, body } = await getJson(url);
  if (status !== 200) throw new Error(`Yahoo API ${status}: ${JSON.stringify(body)?.slice(0, 300)}`);
  const total = Number((body as { totalResultsAvailable?: unknown }).totalResultsAvailable) || 0;
  // このAPIで取得できるのは1000件目まで
  const next = start + PER_PAGE;
  return { items: normalizeYahoo(body), hasMore: next <= total && next + PER_PAGE - 1 <= 1000 };
}
