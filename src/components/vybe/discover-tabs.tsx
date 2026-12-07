import Link from "next/link";
import { CalendarHeart, Globe2, Radar } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "plans", href: "/plans", label: "Plans", icon: CalendarHeart },
  { key: "people", href: "/radar", label: "People", icon: Radar },
  { key: "communities", href: "/worlds", label: "Communities", icon: Globe2 },
] as const;

/** Segmented switcher shared by the three Discover screens. */
export function DiscoverTabs({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <nav aria-label="Discover" className="mb-6 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
      {TABS.map(({ key, href, label, icon: Icon }) => (
        <Link
          key={key}
          href={href}
          aria-current={active === key ? "page" : undefined}
          className={cn(
            "flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-colors",
            active === key ? "bg-violet/20 text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
