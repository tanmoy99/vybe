"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarPlus, Camera, Compass, House, MessageCircle, MessagesSquare, Plus, Sparkles, UserRound } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** The whole app in five places, Instagram-style. Discover covers Plans, People (Radar) and Communities. */
export const APP_NAV = [
  { href: "/home", label: "Home", icon: House, match: ["/home"] },
  { href: "/discover", label: "Discover", icon: Compass, match: ["/discover", "/plans", "/radar", "/worlds", "/communities", "/events"] },
  { href: "/connections", label: "Chats", icon: MessageCircle, match: ["/connections"] },
  { href: "/me", label: "Profile", icon: UserRound, match: ["/me"] },
] as const;

type NavItem = (typeof APP_NAV)[number];
type IsActive = (item: NavItem) => boolean;

function usePathActive(): IsActive {
  const pathname = usePathname();
  // /plans/new belongs to Create, not Discover.
  return (item) => pathname !== "/plans/new" && item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}
const never: IsActive = () => false;

const CREATE_OPTIONS = [
  { href: "/plans/new", icon: CalendarPlus, title: "Start a plan", body: "Road trip, hike, game night, food crawl… find your crew." },
  { href: "/worlds#communities", icon: MessagesSquare, title: "Post in a community", body: "Ask a question, share a story or start a poll." },
  { href: "/me/photos", icon: Camera, title: "Add photos or your avatar", body: "Show people who you are. You choose who sees each photo." },
  { href: "/me/interests", icon: Sparkles, title: "Add to your VYBE", body: "More interests means better people and plans for you." },
];

function CreateSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="glass mx-auto max-w-md rounded-t-3xl border-ink/10 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <SheetHeader>
          <SheetTitle>Create</SheetTitle>
          <SheetDescription>What do you want to do?</SheetDescription>
        </SheetHeader>
        <ul className="grid gap-2 px-4">
          {CREATE_OPTIONS.map(({ href, icon: Icon, title, body }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => onOpenChange(false)}
                className="flex items-center gap-4 rounded-2xl border border-ink/10 bg-ink/[0.03] p-4 transition-colors hover:border-violet/50 hover:bg-violet/10"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet to-blush text-background">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-muted-foreground">{body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

function Badge({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <span className="absolute -top-1.5 -right-2 min-w-4 rounded-full bg-blush px-1 text-center text-[10px] leading-4 font-semibold text-background">
      {count > 9 ? "9+" : count}
      <span className="sr-only"> new</span>
    </span>
  );
}

type Props = { badges?: Partial<Record<NavItem["href"], number>> };

function MobileList({ badges = {}, isActive }: Props & { isActive: IsActive }) {
  const [creating, setCreating] = useState(false);
  const [home, discover, chats, profile] = APP_NAV;
  const item = (i: NavItem) => {
    const active = isActive(i);
    const Icon = i.icon;
    return (
      <li key={i.href} className="flex-1">
        <Link
          href={i.href}
          aria-current={active ? "page" : undefined}
          className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-muted-foreground", active && "text-foreground")}
        >
          <span className="relative">
            <Icon className={cn("size-6 transition-transform", active && "scale-110 text-foreground")} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
            <Badge count={badges[i.href]} />
          </span>
          {i.label}
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="mx-auto flex max-w-lg items-center justify-around">
        {item(home)}
        {item(discover)}
        <li className="flex-1">
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet to-blush text-background shadow-[0_6px_24px_-8px_var(--vybe-violet)] transition-transform active:scale-90"
            aria-label="Create"
          >
            <Plus className="size-6" strokeWidth={2.6} aria-hidden="true" />
          </button>
        </li>
        {item(chats)}
        {item(profile)}
      </ul>
      <CreateSheet open={creating} onOpenChange={setCreating} />
    </nav>
  );
}

function SideList({ badges = {}, isActive, footer }: Props & { isActive: IsActive; footer?: React.ReactNode }) {
  const [creating, setCreating] = useState(false);
  const row = "flex h-12 w-full items-center gap-4 rounded-xl px-3 text-[15px] transition-colors hover:bg-ink/5";
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col">
      <ul className="space-y-1">
        {APP_NAV.map((i) => {
          const active = isActive(i);
          const Icon = i.icon;
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? "page" : undefined} className={cn(row, active ? "font-semibold text-foreground" : "text-muted-foreground")}>
                <span className="relative">
                  <Icon className={cn("size-6", active && "text-violet")} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                  <Badge count={badges[i.href]} />
                </span>
                {i.label}
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={() => setCreating(true)} className={cn(row, "text-muted-foreground")}>
            <span className="flex size-6 items-center justify-center rounded-md bg-gradient-to-br from-violet to-blush text-background">
              <Plus className="size-4" strokeWidth={2.6} aria-hidden="true" />
            </span>
            Create
          </button>
        </li>
      </ul>
      <div className="mt-auto">{footer}</div>
      <CreateSheet open={creating} onOpenChange={setCreating} />
    </nav>
  );
}

/** Bottom tab bar for phones. Wrap in <Suspense> with MobileTabBarFallback. */
export function MobileTabBar(props: Props) {
  return <MobileList {...props} isActive={usePathActive()} />;
}
export function MobileTabBarFallback(props: Props) {
  return <MobileList {...props} isActive={never} />;
}

/** Left sidebar for tablets and desktops. Wrap in <Suspense> with SideNavFallback. */
export function SideNav(props: Props & { footer?: React.ReactNode }) {
  return <SideList {...props} isActive={usePathActive()} />;
}
export function SideNavFallback(props: Props & { footer?: React.ReactNode }) {
  return <SideList {...props} isActive={never} />;
}
