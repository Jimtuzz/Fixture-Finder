"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { MultiSelect } from "@/components/MultiSelect";
import { AGE_GROUPS, CATEGORIES, CATEGORY_LABEL } from "@/lib/constants";

export function BoardFilters({ ages, cats, showAll, hiddenByRange }: { ages: string[]; cats: string[]; showAll: boolean; hiddenByRange: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const go = (next: { ages?: string[]; cats?: string[]; all?: boolean }) => {
    const a = next.ages ?? ages;
    const c = next.cats ?? cats;
    const all = next.all ?? showAll;
    const q = new URLSearchParams();
    if (a.length) q.set("age", AGE_GROUPS.filter((x) => a.includes(x)).join(","));
    if (c.length) q.set("cat", CATEGORIES.filter((x) => c.includes(x)).join(","));
    if (all) q.set("range", "all");
    const s = q.toString();
    start(() => router.replace(s ? `/board?${s}` : "/board", { scroll: false }));
  };

  return (
    <div className={pending ? "opacity-70 transition-opacity" : "transition-opacity"}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
        <MultiSelect
          label="Age groups"
          allLabel="All ages"
          options={AGE_GROUPS.map((a) => ({ value: a, label: a }))}
          selected={ages}
          onChange={(v) => go({ ages: v })}
        />
        <MultiSelect
          label="Category"
          allLabel="All categories"
          options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
          selected={cats}
          onChange={(v) => go({ cats: v })}
        />
      </div>
      {(ages.length > 0 || cats.length > 0) && (
        <Link href={showAll ? "/board?range=all" : "/board"} className="mt-3 inline-block text-[13px] font-semibold text-muted hover:text-ink">
          Clear filters
        </Link>
      )}
      {(hiddenByRange > 0 || showAll) && (
        <button type="button" onClick={() => go({ all: !showAll })} className="mt-3 block text-left text-[13px] font-semibold text-pitch hover:underline">
          {showAll ? "Only show posts in travel range" : `Show ${hiddenByRange} more beyond travel range`}
        </button>
      )}
    </div>
  );
}
