import { parseFilters } from "@/lib/filters";
import { searchRakuten, searchYahoo, type MallPage } from "@/lib/malls";
import { rankBags } from "@/lib/search";
import type { SearchResponse, SourceStatus } from "@/lib/types";

const statusOf = (r: PromiseSettledResult<MallPage | null>): SourceStatus =>
  r.status === "rejected" ? "error" : r.value ? "ok" : "unconfigured";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const filters = parseFilters(params);
  const page = Math.min(Math.max(Math.trunc(Number(params.get("page"))) || 1, 1), 30);

  const results = await Promise.allSettled([
    searchRakuten(filters, page),
    searchYahoo(filters, page),
  ]);
  for (const r of results) if (r.status === "rejected") console.error(r.reason);

  const pages = results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
  const sources = { rakuten: statusOf(results[0]), yahoo: statusOf(results[1]) };
  const body: SearchResponse = {
    items: rankBags(pages.flatMap((p) => p.items), filters),
    hasMore: pages.some((p) => p.hasMore),
    sources,
  };

  // 片方でも失敗した結果や未設定の結果はCDNに残さない
  const cacheable = pages.length > 0 && !Object.values(sources).includes("error");
  return Response.json(body, {
    headers: {
      "Cache-Control": cacheable ? "public, s-maxage=600, stale-while-revalidate=1800" : "no-store",
    },
  });
}
