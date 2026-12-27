import type { Bag } from "@/lib/types";

const MALL = { rakuten: "楽天市場", yahoo: "Yahoo!ショッピング" } as const;
const MATERIAL = { genuine: "本革", synthetic: "合皮", unknown: "素材は要確認" } as const;

export function BagCard({ bag, saved, onToggle }: { bag: Bag; saved: boolean; onToggle: () => void }) {
  return (
    <li className="card">
      <a href={bag.url} target="_blank" rel="noopener noreferrer">
        <span className="photo">
          {bag.image ? (
            // モール側のCDNから直接配信する(Vercelの画像最適化枠を消費しない)
            <img src={bag.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
          ) : (
            <span className="no-photo">写真なし</span>
          )}
        </span>
        <span className="price">
          {bag.price.toLocaleString("ja-JP")}
          <small>円{bag.freeShipping && "・送料無料"}</small>
        </span>
        <span className="name">{bag.name}</span>
        <span className="tags">
          <span data-material={bag.material}>{MATERIAL[bag.material]}</span>
          {bag.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </span>
        <span className="meta">
          {bag.reviewCount > 0 && (
            <span>
              ★{bag.reviewAverage.toFixed(1)}（{bag.reviewCount.toLocaleString("ja-JP")}件）
            </span>
          )}
          <span>{MALL[bag.source]}</span>
          <span className="shop">{bag.shop}</span>
        </span>
      </a>
      <button
        type="button"
        className="heart"
        aria-pressed={saved}
        aria-label={`お気に入り: ${bag.name.slice(0, 40)}`}
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20.5C5 15.5 2.5 12 2.5 8.5A5 5 0 0 1 12 6.6 5 5 0 0 1 21.5 8.5C21.5 12 19 15.5 12 20.5Z" />
        </svg>
      </button>
    </li>
  );
}
