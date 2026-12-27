import type { Filters } from "./filters";
import { judge } from "./judge";
import type { Bag, RawItem } from "./types";

const COMPARE: Record<Filters["sort"], (a: Bag, b: Bag) => number> = {
  recommended: (a, b) => b.score - a.score,
  cheap: (a, b) => a.price - b.price,
  expensive: (a, b) => b.price - a.price,
  reviews: (a, b) => b.reviewCount - a.reviewCount,
};

export function rankBags(raw: RawItem[], filters: Filters): Bag[] {
  const bags = new Map<string, Bag>();
  for (const item of raw) {
    const bag = judge(item, filters);
    if (bag) bags.set(bag.id, bag);
  }
  return [...bags.values()].sort(COMPARE[filters.sort]);
}
