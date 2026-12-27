export type Source = "rakuten" | "yahoo";
export type Material = "genuine" | "synthetic" | "unknown";

/** 各モールのレスポンスを揃えた、判定前の商品 */
export type RawItem = {
  id: string;
  source: Source;
  name: string;
  description: string;
  url: string;
  image: string | null;
  price: number;
  freeShipping: boolean;
  reviewAverage: number;
  reviewCount: number;
  shop: string;
};

export type Bag = Omit<RawItem, "description"> & {
  material: Material;
  /** 「A4」「約12L」など、おすすめの根拠になる特徴 */
  tags: string[];
  score: number;
};

export type SourceStatus = "ok" | "unconfigured" | "error";

export type SearchResponse = {
  items: Bag[];
  hasMore: boolean;
  sources: Record<Source, SourceStatus>;
};
