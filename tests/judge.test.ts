import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, buildKeyword, parseFilters, toParams } from "@/lib/filters";
import { judge, parseSize } from "@/lib/judge";
import { normalizeRakuten, normalizeYahoo } from "@/lib/normalize";
import type { RawItem } from "@/lib/types";

const item = (name: string, description = ""): RawItem => ({
  id: "x", source: "rakuten", name, description, url: "https://example.com", image: "https://example.com/a.jpg",
  price: 9800, freeShipping: true, reviewAverage: 4.5, reviewCount: 99, shop: "shop",
});
const f = DEFAULT_FILTERS;

describe("parseSize", () => {
  it.each([
    ["サイズ:W32×H28×D12cm", 11],
    ["横32cm×縦28cm×マチ12cm", 11],
    ["約 縦28 x 横32 x マチ12 (cm)", 11],
    ["320×280×120mm", 11],
  ])("%s", (text, liters) => expect(parseSize(text)?.liters).toBe(liters));
  it("寸法でない数字は無視する", () => {
    expect(parseSize("A4(21×29.7cm) 品番 1234")).toBeNull();
    expect(parseSize("金具 3×2×1cm")).toBeNull();
  });
});

describe("judge", () => {
  it("全角表記でも容量と素材とかわいさを読み取る", () => {
    const bag = judge(item("本革 ショルダーバッグ 大容量 リボン Ａ４", "Ｗ３２×Ｈ２８×Ｄ１２ｃｍ"), f);
    expect(bag?.material).toBe("genuine");
    expect(bag?.dimensions).toBe("32×28×12cm");
    expect(bag?.tags).toEqual(["約11L", "A4", "リボン"]);
  });
  it("大容量と書いてあっても小さければ外す", () => {
    expect(judge(item("レザー ショルダーバッグ 大容量", "18×14×6cm"), f)).toBeNull();
  });
  it("バッグ本体でないものを外す", () => {
    expect(judge(item("本革 ショルダーストラップ 単品 大容量バッグ用"), f)).toBeNull();
    expect(judge(item("レザー スマホショルダー 大容量"), f)).toBeNull();
  });
  it("本革だけの指定で合皮と素材不明を外す", () => {
    const g = { ...f, material: "genuine" as const };
    expect(judge(item("PUレザー ショルダーバッグ 大容量"), g)).toBeNull();
    expect(judge(item("レザー ショルダーバッグ 大容量"), g)).toBeNull();
    expect(judge(item("牛革 ショルダーバッグ 大容量"), g)).not.toBeNull();
  });
  it("A4不可・PC不可を対応と誤認しない", () => {
    expect(judge(item("レザー ショルダーバッグ 大容量", "A4サイズは入りません"), { ...f, capacity: "a4" })).toBeNull();
    expect(judge(item("レザー ショルダーバッグ 大容量", "ノートPC収納不可"), { ...f, capacity: "pc" })).toBeNull();
  });
  it("容量が大きく可愛いほど上位になる", () => {
    const good = judge(item("レザー ショルダーバッグ 大容量 巾着 A4", "35×30×14cm"), f)!;
    const plain = judge(item("レザー ショルダーバッグ 大容量"), f)!;
    expect(good.score).toBeGreaterThan(plain.score);
  });
});

describe("filters", () => {
  it("URLと相互変換でき、不正な値は初期値に戻る", () => {
    const filters = { ...f, q: "くすみ", color: "pink" as const, budget: "5000-10000" as const };
    expect(parseFilters(toParams(filters))).toEqual(filters);
    expect(parseFilters(new URLSearchParams("color=toString&sort=zzz"))).toEqual(f);
  });
  it("検索語を組み立てる", () => {
    expect(buildKeyword({ ...f, taste: "ribbon", color: "pink" })).toBe("レザー ショルダーバッグ 大容量 リボン ピンク");
  });
});

describe("normalize", () => {
  it("楽天の両方のレスポンス形式を読む", () => {
    const base = { itemName: "a", itemUrl: "https://item.rakuten.co.jp/a", itemPrice: 100, itemCode: "s:1", postageFlag: 0 };
    const v2 = { Items: [{ ...base, mediumImageUrls: ["https://t/a.jpg?_ex=128x128"] }] };
    const v1 = { Items: [{ Item: { ...base, mediumImageUrls: [{ imageUrl: "https://t/a.jpg?_ex=128x128" }] } }] };
    expect(normalizeRakuten(v2)).toEqual(normalizeRakuten(v1));
    expect(normalizeRakuten(v2)[0]).toMatchObject({ image: "https://t/a.jpg?_ex=480x480", freeShipping: true });
  });
  it("危険なURLや壊れた応答を捨てる", () => {
    expect(normalizeYahoo({ hits: [{ name: "a", url: "javascript:alert(1)", price: 1 }] })).toEqual([]);
    expect(normalizeYahoo(null)).toEqual([]);
  });
});
