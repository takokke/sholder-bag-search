import type { RawItem } from "./types";

type Obj = Record<string, unknown>;

const obj = (v: unknown): Obj => (v !== null && typeof v === "object" ? (v as Obj) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const num = (v: unknown): number => Number(v) || 0;

/** 外部から来たURLなので http(s) 以外は捨て、画像の混在コンテンツも避ける */
function safeUrl(v: unknown): string | null {
  const url = str(v).replace(/^http:/, "https:");
  return url.startsWith("https://") ? url : null;
}

const plain = (html: string) => html.replace(/<[^>]*>/g, " ");

export function normalizeRakuten(body: unknown): RawItem[] {
  const root = obj(body);
  return list(root.Items ?? root.items).flatMap((entry) => {
    const outer = obj(entry);
    const item = outer.Item ? obj(outer.Item) : outer;
    const url = safeUrl(item.itemUrl);
    const price = num(item.itemPrice);
    if (!url || !price) return [];
    const first = list(item.mediumImageUrls)[0];
    const image = safeUrl(typeof first === "string" ? first : obj(first).imageUrl);
    return [
      {
        id: `rakuten:${str(item.itemCode) || url}`,
        source: "rakuten" as const,
        name: str(item.itemName),
        description: plain(`${str(item.catchcopy)} ${str(item.itemCaption)}`),
        url,
        // 既定の128pxサムネイルでは粗いので大きめを要求する
        image: image && `${image.split("?")[0]}?_ex=480x480`,
        price,
        freeShipping: num(item.postageFlag) === 0 && item.postageFlag !== undefined,
        reviewAverage: num(item.reviewAverage),
        reviewCount: num(item.reviewCount),
        shop: str(item.shopName),
      },
    ];
  });
}

export function normalizeYahoo(body: unknown): RawItem[] {
  return list(obj(body).hits).flatMap((entry) => {
    const item = obj(entry);
    const url = safeUrl(item.url);
    const price = num(item.price);
    if (!url || !price) return [];
    const review = obj(item.review);
    return [
      {
        id: `yahoo:${str(item.code) || url}`,
        source: "yahoo" as const,
        name: str(item.name),
        description: plain(`${str(item.headLine)} ${str(item.description)}`),
        url,
        image: safeUrl(obj(item.exImage).url) ?? safeUrl(obj(item.image).medium),
        price,
        freeShipping: num(obj(item.shipping).code) === 2,
        reviewAverage: num(review.rate),
        reviewCount: num(review.count),
        shop: str(obj(item.seller).name),
      },
    ];
  });
}
