import { Finder } from "@/components/Finder";
import { parseFilters } from "@/lib/filters";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.set(key, value);
  }
  return <Finder initialFilters={parseFilters(params)} />;
}
