import type { Filters } from "./filters";
import type { Bag, Material, RawItem } from "./types";

const SYNTHETIC =
  /合皮|合成皮革|人工皮革|フェイクレザー|ヴィーガンレザー|ビーガンレザー|エコレザー|シンセティック|PU\s*(レザー|革)|PVC|ポリウレタン/i;
const GENUINE =
  /本革|本皮|牛革|牛本革|羊革|山羊革|豚革|馬革|ヌメ革|リアルレザー|カウレザー|シープレザー|ゴートレザー|天然皮革/;
const LEATHER = /レザー|革|皮|leather/i;

/** ショルダーバッグ本体ではないもの */
const NOT_A_BAG =
  /(ストラップ|ショルダーベルト|肩紐)\s*(のみ|単品)|スマホショルダー|スマホポーチ|スマホケース|バッグインバッグ|インナーバッグ|ペットキャリー|型紙|ランドセル/;
const BAG = /バッグ|バック|bag|ショルダー|ポシェット|メッセンジャー/i;

const CUTE: [RegExp, string][] = [
  [/リボン/, "リボン"],
  [/巾着/, "巾着"],
  [/ギャザー|シャーリング|フリル/, "ギャザー"],
  [/キルティング/, "キルティング"],
  [/編み込み|編みこみ|イントレチャート|メッシュ/, "編み込み"],
  [/ラウンド|半月|ハーフムーン|まんまる|丸み|丸い|ころん|コロン/, "まるい形"],
  [/くすみ|ニュアンスカラー|パステル/, "くすみカラー"],
  [/かわいい|可愛い|カワイイ/, ""],
  [/ふわふわ|もこもこ|やわらか|柔らか/, "やわらか"],
];

const NUM = String.raw`(\d{1,3}(?:\.\d+)?)`;
const GAP = String.raw`[^\d×xX✕*＊]{0,10}`;
const DIMENSIONS = new RegExp(
  `${NUM}${GAP}[×xX✕*＊]${GAP}${NUM}${GAP}[×xX✕*＊]${GAP}${NUM}\\s*(mm|ミリ)?`,
  "g",
);

type Size = { label: string; liters: number; longest: number; middle: number };

/** 「W32×H28×D12cm」のような三辺表記のうち、バッグとして妥当な最大のものを返す */
export function parseSize(text: string): Size | null {
  let best: Size | null = null;
  for (const m of text.matchAll(DIMENSIONS)) {
    const scale = m[4] ? 0.1 : 1;
    const written = [m[1], m[2], m[3]].map((n) => Math.round(Number(n) * scale * 10) / 10);
    const [longest, middle, shortest] = written.toSorted((a, b) => b - a);
    // 外箱や配送サイズ、金具の寸法を拾わないための範囲
    if (longest < 12 || longest > 60 || middle < 10 || shortest < 2 || shortest > 35) continue;
    const liters = Math.round((longest * middle * shortest) / 1000);
    if (!best || liters > best.liters) best = { label: `${written.join("×")}cm`, liters, longest, middle };
  }
  return best;
}

function materialOf(name: string, text: string): Material {
  // 商品名は説明文より信頼できるので先に見る
  for (const target of [name, text]) {
    const synthetic = SYNTHETIC.test(target);
    const genuine = GENUINE.test(target);
    if (synthetic && genuine) return "unknown";
    if (synthetic) return "synthetic";
    if (genuine) return "genuine";
  }
  return "unknown";
}

const cannotHold = (text: string, what: string) =>
  new RegExp(`(${what})[^。、\\n]{0,8}(不可|入りません|入らない|入りませ|非対応)`, "i").test(text);

/** 条件に合わない商品は null、合うものは特徴とスコアを付けて返す */
export function judge(item: RawItem, filters: Filters): Bag | null {
  // 全角英数・記号の表記揺れを揃える
  const name = item.name.normalize("NFKC");
  const text = `${name} ${item.description.normalize("NFKC")}`;

  if (!BAG.test(name) || NOT_A_BAG.test(name) || !LEATHER.test(text)) return null;

  const material = materialOf(name, text);
  if (filters.material === "genuine" && material !== "genuine") return null;

  const size = parseSize(text);
  const pc =
    /ノートPC|ノートパソコン|PC\s*(収納|対応|バッグ|ケース|が入る)|1[1-6](\.\d)?\s*インチ/i.test(text) &&
    !cannotHold(text, "PC|パソコン");
  const a4 =
    !cannotHold(text, "A4") &&
    (/A4/i.test(text) || (size !== null && size.longest >= 31 && size.middle >= 23));
  const saysLarge = /大容量|たっぷり|大きめ|ビッグ/.test(text);

  if (filters.capacity === "a4" && !a4) return null;
  if (filters.capacity === "pc" && !pc) return null;
  // 「大容量」と書いてあっても、寸法が小さければ外す
  if (size && size.liters < 4 && !a4) return null;
  if (!saysLarge && !a4 && !pc && !(size && size.liters >= 8)) return null;

  const cute = CUTE.filter(([pattern]) => pattern.test(text));
  const tags = [
    ...(size ? [`約${size.liters}L`] : []),
    ...(a4 ? ["A4"] : []),
    ...(pc ? ["PC"] : []),
    ...cute.map(([, label]) => label).filter(Boolean).slice(0, 2),
  ];

  const capacityScore =
    (size ? Math.min(size.liters, 16) / 4 : 0) + (a4 ? 2 : 0) + (pc ? 1 : 0) + (saysLarge ? 1 : 0);
  // キーワードの羅列で上位に来ないよう頭打ちにする
  const cuteScore = Math.min(cute.length, 3) * 1.5;
  const reviewScore =
    item.reviewAverage >= 3.5 ? Math.min(Math.log10(item.reviewCount + 1), 3) : 0;

  const { description: _description, ...rest } = item;
  return {
    ...rest,
    material,
    dimensions: size?.label,
    tags,
    score:
      capacityScore + cuteScore + reviewScore + (material === "genuine" ? 1 : 0) + (item.image ? 0 : -3),
  };
}
