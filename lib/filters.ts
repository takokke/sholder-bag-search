export const TASTES = {
  all: { label: "おまかせ", query: "" },
  ribbon: { label: "リボン", query: "リボン" },
  round: { label: "まるい形", query: "ラウンド" },
  drawstring: { label: "巾着", query: "巾着" },
  quilted: { label: "キルティング", query: "キルティング" },
  gather: { label: "ギャザー", query: "ギャザー" },
  woven: { label: "編み込み", query: "編み込み" },
} as const;

export const COLORS = {
  all: { label: "すべての色", query: "", hex: "#c98a5e" },
  black: { label: "ブラック", query: "ブラック", hex: "#33303a" },
  brown: { label: "ブラウン", query: "ブラウン", hex: "#8a5136" },
  beige: { label: "ベージュ", query: "ベージュ", hex: "#d9bd97" },
  white: { label: "ホワイト", query: "ホワイト", hex: "#f7f2ea" },
  pink: { label: "ピンク", query: "ピンク", hex: "#ef9fb4" },
  red: { label: "レッド", query: "レッド", hex: "#c2273d" },
  green: { label: "グリーン", query: "グリーン", hex: "#6f8b4e" },
  blue: { label: "ブルー", query: "ブルー", hex: "#6c93bd" },
} as const;

export const CAPACITIES = {
  large: { label: "とにかく大容量", query: "大容量" },
  a4: { label: "A4が入る", query: "A4" },
  pc: { label: "ノートPCが入る", query: "PC" },
} as const;

export const MATERIALS = {
  any: { label: "レザー調もOK", query: "レザー" },
  genuine: { label: "本革だけ", query: "本革" },
} as const;

export const BUDGETS = {
  all: { label: "指定なし", min: undefined, max: undefined },
  "0-5000": { label: "5,000円まで", min: undefined, max: 5000 },
  "5000-10000": { label: "5,000〜10,000円", min: 5000, max: 10000 },
  "10000-20000": { label: "10,000〜20,000円", min: 10000, max: 20000 },
  "20000-40000": { label: "20,000〜40,000円", min: 20000, max: 40000 },
  "40000-": { label: "40,000円から", min: 40000, max: undefined },
} as const;

export const SORTS = {
  recommended: { label: "おすすめ順", rakuten: "standard", yahoo: "-score" },
  cheap: { label: "安い順", rakuten: "+itemPrice", yahoo: "+price" },
  expensive: { label: "高い順", rakuten: "-itemPrice", yahoo: "-price" },
  reviews: { label: "レビューが多い順", rakuten: "-reviewCount", yahoo: "-review_count" },
} as const;

export type Filters = {
  q: string;
  taste: keyof typeof TASTES;
  color: keyof typeof COLORS;
  capacity: keyof typeof CAPACITIES;
  material: keyof typeof MATERIALS;
  budget: keyof typeof BUDGETS;
  sort: keyof typeof SORTS;
};

export const DEFAULT_FILTERS: Filters = {
  q: "",
  taste: "all",
  color: "all",
  capacity: "large",
  material: "any",
  budget: "all",
  sort: "recommended",
};

function pick<T extends object>(table: T, value: string | null, fallback: keyof T): keyof T {
  return value !== null && Object.hasOwn(table, value) ? (value as keyof T) : fallback;
}

export function parseFilters(params: URLSearchParams): Filters {
  const d = DEFAULT_FILTERS;
  return {
    q: (params.get("q") ?? "").replace(/\s+/g, " ").trim().slice(0, 40),
    taste: pick(TASTES, params.get("taste"), d.taste),
    color: pick(COLORS, params.get("color"), d.color),
    capacity: pick(CAPACITIES, params.get("capacity"), d.capacity),
    material: pick(MATERIALS, params.get("material"), d.material),
    budget: pick(BUDGETS, params.get("budget"), d.budget),
    sort: pick(SORTS, params.get("sort"), d.sort),
  };
}

/** 初期値と同じ項目は省いて、共有しやすい短いURLにする */
export function toParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_FILTERS) as (keyof Filters)[]) {
    if (filters[key] !== DEFAULT_FILTERS[key]) params.set(key, filters[key]);
  }
  return params;
}

export function buildKeyword(f: Filters): string {
  return [
    MATERIALS[f.material].query,
    "ショルダーバッグ",
    CAPACITIES[f.capacity].query,
    TASTES[f.taste].query,
    COLORS[f.color].query,
    f.q,
  ]
    .filter(Boolean)
    .join(" ");
}

export function mallSearchUrls(f: Filters): Record<"rakuten" | "yahoo", string> {
  const keyword = encodeURIComponent(buildKeyword(f));
  return {
    rakuten: `https://search.rakuten.co.jp/search/mall/${keyword}/`,
    yahoo: `https://shopping.yahoo.co.jp/search?p=${keyword}`,
  };
}
