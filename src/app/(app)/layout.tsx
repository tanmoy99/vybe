import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { MobileTabBarFallback, SideNavFallback } from "@/components/vybe/app-nav";
import { Logo } from "@/components/vybe/logo";
import { MainMobileNav, MainSideNav } from "@/components/vybe/main-nav";
import { BellLink, NotificationBell } from "@/components/vybe/notification-bell";
import { ThemeQuickToggle } from "@/components/vybe/theme";

function SideFooter() {
  return (
    <div className="space-y-1 border-t border-ink/5 pt-3">
      <div className="flex items-center gap-1 px-1">
        <Suspense fallback={<BellLink count={0} />}>
          <NotificationBell />
        </Suspense>
        <span className="text-[15px] text-muted-foreground">Notifications</span>
      </div>
      <div className="flex items-center gap-1 px-1">
        <ThemeQuickToggle />
        <span className="text-[15px] text-muted-foreground">Appearance</span>
      </div>
      <form action={signOutAction}>
        <button type="submit" className="flex h-11 w-full items-center gap-4 rounded-xl px-3 text-[15px] text-muted-foreground hover:bg-ink/5 hover:text-foreground">
          <LogOut className="size-5" aria-hidden="true" /> Sign out
        </button>
      </form>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:pl-64">
      {/* Desktop and tablet: Instagram-style left sidebar. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-ink/5 bg-background/80 px-3 py-6 backdrop-blur-md md:flex">
        <Logo href="/home" className="mb-8 px-3" />
        <Suspense fallback={<SideNavFallback footer={<SideFooter />} />}>
          <MainSideNav footer={<SideFooter />} />
        </Suspense>
      </aside>

      {/* Phones: slim top bar with the logo and notifications. */}
      <header className="sticky top-0 z-30 border-b border-ink/5 bg-background/85 backdrop-blur-xl md:hidden">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
          <Logo href="/home" />
          <div className="flex items-center">
            <ThemeQuickToggle />
            <Suspense fallback={<BellLink count={0} />}>
              <NotificationBell />
            </Suspense>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 sm:px-6 md:pt-10 md:pb-16">
        {children}
      </main>

      <Suspense fallback={<MobileTabBarFallback />}>
        <MainMobileNav />
      </Suspense>
    </div>
  );
}
