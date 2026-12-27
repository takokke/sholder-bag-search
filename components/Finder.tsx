"use client";

import { useEffect, useRef, useState } from "react";
import {
  BUDGETS, CAPACITIES, COLORS, DEFAULT_FILTERS, MATERIALS, SORTS, TASTES,
  mallSearchUrls, toParams, type Filters,
} from "@/lib/filters";
import type { Bag, SearchResponse } from "@/lib/types";
import { BagArt } from "./BagArt";
import { BagCard } from "./BagCard";
import { useFavorites } from "./useFavorites";

type State = {
  phase: "loading" | "more" | "done" | "failed";
  items: Bag[];
  page: number;
  hasMore: boolean;
  sources: SearchResponse["sources"] | null;
};
const LOADING: State = { phase: "loading", items: [], page: 1, hasMore: false, sources: null };

async function fetchPage(filters: Filters, page: number, signal: AbortSignal): Promise<SearchResponse> {
  const params = toParams(filters);
  if (page > 1) params.set("page", String(page));
  const res = await fetch(`/api/search?${params}`, { signal });
  if (!res.ok) throw new Error(`search ${res.status}`);
  return res.json();
}

export function Finder({ initialFilters }: { initialFilters: Filters }) {
  const [filters, setFilters] = useState(initialFilters);
  const [draft, setDraft] = useState(initialFilters.q);
  const [state, setState] = useState<State>(LOADING);
  const [showFavorites, setShowFavorites] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const request = useRef<AbortController | null>(null);
  const { favorites, toggle } = useFavorites();

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    setState(LOADING);
    const query = toParams(filters).toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);

    // 続けて条件を変えたときに、途中の検索を飛ばさない
    const timer = setTimeout(() => {
      fetchPage(filters, 1, controller.signal).then(
        (r) => {
          const usable = Object.values(r.sources).includes("ok");
          const broken = !usable && Object.values(r.sources).includes("error");
          setState({ ...r, phase: broken ? "failed" : "done", page: 1 });
        },
        () => {
          if (!controller.signal.aborted) setState({ ...LOADING, phase: "failed" });
        },
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, attempt]);

  async function loadMore() {
    const signal = request.current!.signal;
    const page = state.page + 1;
    setState((s) => ({ ...s, phase: "more" }));
    try {
      const r = await fetchPage(filters, page, signal);
      if (signal.aborted) return;
      if (!Object.values(r.sources).includes("ok")) throw new Error("no source");
      setState((s) => {
        const seen = new Set(s.items.map((b) => b.id));
        return {
          phase: "done",
          items: [...s.items, ...r.items.filter((b) => !seen.has(b.id))],
          page,
          hasMore: r.hasMore,
          sources: r.sources,
        };
      });
    } catch {
      // 読み込み済みの商品は残し、同じボタンで再試行できるようにする
      if (!signal.aborted) {
        setState((s) => ({ ...s, phase: "done", sources: s.sources && { rakuten: "error", yahoo: "error" } }));
      }
    }
  }

  function set<K extends keyof Filters>(key: K, value: Filters[K]) {
    setShowFavorites(false);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  const savedIds = new Set(favorites.map((b) => b.id));
  const items = showFavorites ? favorites : state.items;
  const urls = mallSearchUrls(filters);
  const sources = state.sources ? Object.values(state.sources) : [];
  const unconfigured = sources.length > 0 && sources.every((s) => s === "unconfigured");
  const partial = state.phase === "done" && sources.includes("error");

  const mallLinks = (
    <p className="mall-links">
      <a href={urls.rakuten} target="_blank" rel="noopener noreferrer">楽天市場でこの条件を見る</a>
      <a href={urls.yahoo} target="_blank" rel="noopener noreferrer">Yahoo!ショッピングでこの条件を見る</a>
    </p>
  );

  return (
    <>
      <header className="hero">
        <div className="hero-copy">
          <h1><span>ぜんぶ入る、</span><span>かわいい革バッグ。</span></h1>
          <p>楽天市場とYahoo!ショッピングから、大容量のレザーショルダーだけを集めて、寸法や素材を読み取って並べます。</p>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              set("q", draft.replace(/\s+/g, " ").trim());
            }}
          >
            <label htmlFor="q" className="sr-only">追加のキーワード</label>
            <input id="q" type="search" value={draft} maxLength={40} placeholder="軽量、日本製、ブランド名など" onChange={(e) => setDraft(e.target.value)} />
            <button type="submit">探す</button>
          </form>
        </div>
        <BagArt taste={filters.taste} color={filters.color} capacity={filters.capacity} />
      </header>

      <main>
        <section className="filters" aria-label="条件">
          <Chips legend="かわいさ" name="taste" table={TASTES} value={filters.taste} onChange={(v) => set("taste", v)} />
          <Chips legend="入れたいもの" name="capacity" table={CAPACITIES} value={filters.capacity} onChange={(v) => set("capacity", v)} />
          <fieldset>
            <legend>色<b>{COLORS[filters.color].label}</b></legend>
            <div className="swatches">
              {(Object.keys(COLORS) as Filters["color"][]).map((key) => (
                <label key={key} title={COLORS[key].label}>
                  <input type="radio" name="color" checked={filters.color === key} onChange={() => set("color", key)} />
                  <span data-any={key === "all" || undefined} style={key === "all" ? undefined : { background: COLORS[key].hex }} />
                  <span className="sr-only">{COLORS[key].label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Chips legend="素材" name="material" table={MATERIALS} value={filters.material} onChange={(v) => set("material", v)} />
          <label className="select">予算
            <select value={filters.budget} onChange={(e) => set("budget", e.target.value as Filters["budget"])}>
              {Object.entries(BUDGETS).map(([key, b]) => <option key={key} value={key}>{b.label}</option>)}
            </select>
          </label>
        </section>

        <div className="bar">
          <div className="tabs">
            <button type="button" aria-pressed={!showFavorites} onClick={() => setShowFavorites(false)}>見つけたバッグ</button>
            <button type="button" aria-pressed={showFavorites} onClick={() => setShowFavorites(true)}>お気に入り {favorites.length}</button>
          </div>
          {!showFavorites && (
            <label className="select">並び順
              <select value={filters.sort} onChange={(e) => set("sort", e.target.value as Filters["sort"])}>
                {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
              </select>
            </label>
          )}
        </div>

        <p className="sr-only" role="status">
          {showFavorites ? "" : state.phase === "loading" ? "検索中" : state.phase === "done" ? `${state.items.length}件表示中` : ""}
        </p>

        {showFavorites && favorites.length > 0 && <p className="notice">価格は保存したときのものです。最新の価格はショップで確認してください。</p>}
        {!showFavorites && partial && <p className="notice">一部のショップから結果を取得できませんでした。少し待ってからもう一度お試しください。</p>}

        {items.length > 0 && (
          <ul className="grid">
            {items.map((bag) => <BagCard key={bag.id} bag={bag} saved={savedIds.has(bag.id)} onToggle={() => toggle(bag)} />)}
          </ul>
        )}

        {showFavorites ? (
          favorites.length === 0 && (
            <div className="empty">
              <h2>お気に入りはまだありません</h2>
              <p>気になるバッグのハートを押すと、ここで見比べられます。</p>
            </div>
          )
        ) : state.phase === "loading" ? (
          <ul className="grid" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => <li key={i} className="card skeleton"><span className="photo" /><span /><span /></li>)}
          </ul>
        ) : state.phase === "failed" ? (
          <div className="empty">
            <h2>検索できませんでした</h2>
            <p>通信状況を確認して、もう一度お試しください。</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)}>もう一度探す</button>
            {mallLinks}
          </div>
        ) : unconfigured ? (
          <div className="empty">
            <h2>ショップとの接続がまだです</h2>
            <p>このサイトの環境変数に楽天またはYahoo!のAPIキーを設定すると、ここに商品が並びます。それまでは、選んだ条件のまま各ショップで探せます。</p>
            {mallLinks}
          </div>
        ) : (
          <>
            {items.length === 0 && (
              <div className="empty">
                <h2>{state.hasMore ? "ここまでに条件に合うバッグがありません" : "条件に合うバッグが見つかりませんでした"}</h2>
                <p>色や予算をゆるめると見つかりやすくなります。</p>
                <button type="button" onClick={() => { setDraft(""); setFilters(DEFAULT_FILTERS); }}>条件をリセット</button>
                {mallLinks}
              </div>
            )}
            {state.hasMore && (
              <button type="button" className="more" disabled={state.phase === "more"} onClick={loadMore}>
                {state.phase === "more" ? "探しています…" : "もっと見る"}
              </button>
            )}
          </>
        )}
      </main>

      <footer>
        <p>容量は商品説明の外寸から計算した目安です。素材・寸法・価格・在庫は、購入前に各ショップで確認してください。</p>
        <p>
          <a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener noreferrer">Supported by Rakuten Developers</a>
          <a href="https://developer.yahoo.co.jp/sitemap/" target="_blank" rel="noopener noreferrer">Web Services by Yahoo! JAPAN</a>
        </p>
      </footer>
    </>
  );
}

function Chips<K extends string>({ legend, name, table, value, onChange }: {
  legend: string;
  name: string;
  table: Record<K, { label: string }>;
  value: K;
  onChange: (value: K) => void;
}) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="chips">
        {(Object.keys(table) as K[]).map((key) => (
          <label key={key}>
            <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} />
            <span>{table[key].label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
