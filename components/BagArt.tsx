import { COLORS, type Filters } from "@/lib/filters";

const SCALE = { large: 1, a4: 0.94, pc: 1.06 } as const;
const CONTENTS = {
  large: "ポーチも水筒も傘も",
  a4: "A4ファイルがすっぽり",
  pc: "ノートPCもいっしょに",
} as const;

/** 選んだ条件をそのまま映すバッグのイラスト */
export function BagArt({ taste, color, capacity }: Pick<Filters, "taste" | "color" | "capacity">) {
  const body =
    taste === "round"
      ? "M58 150 H302 C312 250 262 314 180 314 C98 314 48 250 58 150Z"
      : taste === "drawstring"
        ? "M92 150 Q180 166 268 150 C332 218 326 314 268 314 H92 C34 314 28 218 92 150Z"
        : "M62 150 H298 L318 284 Q320 314 290 314 H70 Q40 314 42 284Z";
  const line = { fill: "none", stroke: "var(--stitch)", strokeWidth: 2.5, strokeLinecap: "round" } as const;

  return (
    <figure className="art" style={{ "--leather": COLORS[color].hex } as React.CSSProperties} data-dark={color === "black" || undefined}>
      <svg viewBox="0 0 360 340" aria-hidden="true">
        <defs>
          <clipPath id="bag-body"><path d={body} /></clipPath>
          <pattern id="quilt" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0H36M0 0V36" stroke="var(--stitch)" strokeWidth="3" />
          </pattern>
          <pattern id="woven" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="15" height="15" fill="var(--stitch)" opacity=".5" />
            <rect x="16" y="16" width="15" height="15" fill="var(--stitch)" opacity=".5" />
          </pattern>
        </defs>
        <ellipse cx="180" cy="320" rx="140" ry="9" fill="var(--wine)" opacity=".16" />
        <g className="art-bag" style={{ transform: `scale(${SCALE[capacity]})` }}>
          {/* バックル付きのショルダーストラップ */}
          <path d="M72 156C40 -44 320 -44 288 156" fill="none" stroke="var(--leather)" strokeWidth="9" />
          <path d="M72 156C40 -44 320 -44 288 156" {...line} strokeWidth="1.8" strokeDasharray="6 6" />
          <rect x="262" y="42" width="24" height="28" rx="5" fill="none" stroke="var(--butter)" strokeWidth="5" transform="rotate(-24 274 56)" />
          <g fill="none" stroke="var(--butter)" strokeWidth="5">
            <circle cx="73" cy="148" r="9" />
            <circle cx="287" cy="148" r="9" />
          </g>
          {/* 口からのぞく持ち物 */}
          {capacity === "large" && (
            <>
              <rect x="106" y="86" width="34" height="90" rx="10" fill="var(--pistachio)" />
              <rect x="112" y="74" width="22" height="17" rx="5" fill="var(--wine)" />
              <rect x="154" y="112" width="68" height="60" rx="14" fill="var(--butter)" />
              <path d="M238 170V84q0-13 12-13t12 13" fill="none" stroke="var(--wine)" strokeWidth="8" strokeLinecap="round" />
            </>
          )}
          {capacity === "a4" && (
            <>
              <rect x="112" y="84" width="120" height="90" rx="4" fill="var(--pistachio)" transform="rotate(-4 172 130)" />
              <rect x="130" y="94" width="120" height="80" rx="4" fill="#fff" />
              <path d="M146 112H214M146 126H234" stroke="var(--wine)" strokeWidth="3" opacity=".45" />
            </>
          )}
          {capacity === "pc" && (
            <>
              <rect x="96" y="92" width="168" height="84" rx="9" fill="#b9bdc9" />
              <circle cx="180" cy="122" r="8" fill="#fff" />
            </>
          )}
          <path d={body} fill="var(--leather)" />
          <g clipPath="url(#bag-body)">
            {taste === "quilted" && <rect width="360" height="340" fill="url(#quilt)" />}
            {taste === "woven" && <rect width="360" height="340" fill="url(#woven)" />}
            {(taste === "gather" || taste === "drawstring") &&
              [96, 124, 152, 180, 208, 236, 264].map((x) => (
                <path key={x} d={`M${x} 172Q${x + (x - 180) * 0.12} 196 ${x + (x - 180) * 0.2} 222`} {...line} />
              ))}
            <path d="M40 298Q180 312 320 298" {...line} strokeDasharray="8 7" />
          </g>
          {taste === "drawstring" ? (
            <path d="M84 170Q180 186 276 170M180 180l-16 46M180 180l16 46" {...line} stroke="var(--wine)" strokeWidth="5" />
          ) : taste === "ribbon" ? (
            <g fill="var(--cherry)" stroke="var(--wine)" strokeWidth="3" strokeLinejoin="round">
              <path d="M174 200l-26 62 20-8 10 14 8-62M186 200l26 62-20-8-10 14-6-62" />
              <path d="M180 196C140 158 112 168 114 196S140 234 180 196C220 158 248 168 246 196S220 234 180 196Z" />
              <circle cx="180" cy="196" r="12" />
            </g>
          ) : (
            taste !== "gather" && (
              <>
                <path d="M160 150h40v44a20 20 0 0 1-40 0z" fill="var(--leather)" stroke="var(--stitch)" strokeWidth="2.5" />
                <circle cx="180" cy="194" r="9" fill="var(--butter)" stroke="var(--wine)" strokeWidth="2.5" />
              </>
            )
          )}
        </g>
      </svg>
      <figcaption>{CONTENTS[capacity]}</figcaption>
    </figure>
  );
}
