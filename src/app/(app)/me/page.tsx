import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Camera, ChevronRight, EyeOff, Lock, LogOut, Pencil } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { DnaWave } from "@/components/vybe/dna-wave";
import { PersonAvatar } from "@/components/vybe/person-avatar";
import { ThemeToggle } from "@/components/vybe/theme";
import { isAdmin } from "@/lib/admin";
import { adminPublicPath } from "@/lib/admin-path";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { getFace } from "@/lib/faces";
import { HUE_DOT } from "@/lib/hue";
import { getMyDna } from "@/lib/interests";

export const metadata: Metadata = { title: "My VYBE" };

export default function MyVybePage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-ink/5" aria-label="Loading your VYBE" />}>
      <MyVybe />
    </Suspense>
  );
}

const MORE_LINKS = [
  { href: "/me/photos", label: "Photos & avatar", description: "Add photos, choose who sees them, or build a look-alike avatar." },
  { href: "/plans?view=mine", label: "My plans", description: "Plans you're hosting, in, or waiting to hear back on." },
  { href: "/me/interests", label: "Edit my interests", description: "Add, remove or hide anything in your VYBE DNA." },
  { href: "/me/privacy", label: "Privacy controls", description: "Home area, discovery radius, pause and visibility." },
  { href: "/notifications", label: "Notifications", description: "Requests, matches and messages." },
];

async function MyVybe() {
  const profile = await requireOnboardedProfile();
  const [dna, face, admin] = await Promise.all([getMyDna(profile.id), getFace(profile.id), isAdmin()]);
  // Only admins are ever sent the console's secret address.
  const adminHref = admin ? adminPublicPath() : null;
  const links = adminHref
    ? [...MORE_LINKS, { href: adminHref, label: "Admin console", description: "Members, sign-ups, feature usage and reports. Only you can see this." }]
    : MORE_LINKS;
  const total = dna.reduce((n, s) => n + s.items.length, 0);

  return (
    <div className="space-y-10">
      <header className="flex items-center gap-4">
        <Link href="/me/photos" className="group relative shrink-0 rounded-full" aria-label="Change your picture">
          <PersonAvatar id={profile.id} face={face} className="size-20 ring-2 ring-ink/5" />
          <span className="absolute -right-0.5 -bottom-0.5 flex size-7 items-center justify-center rounded-full border-2 border-background bg-violet text-white shadow transition-transform group-hover:scale-110">
            <Camera className="size-3.5" aria-hidden="true" />
          </span>
        </Link>
        <div>
          <p className="text-sm font-medium tracking-[0.2em] text-violet uppercase">My VYBE</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">{profile.nickname}</h1>
        </div>
      </header>

      <section aria-labelledby="dna-heading" className="glass rounded-3xl p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="dna-heading" className="text-xl font-semibold">
              VYBE DNA
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {total === 0 ? "Your DNA is blank so far." : `${total} interests across ${dna.length} worlds.`}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/me/interests">
              <Pencil aria-hidden="true" /> Edit
            </Link>
          </Button>
        </div>

        {dna.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-ink/15 p-6 text-center">
            <p className="text-muted-foreground">
              Add what you love so people on your wavelength can find you. Matching needs at least 5 interests.
            </p>
            <Button asChild className="mt-4">
              <Link href="/me/interests">Build my VYBE DNA</Link>
            </Button>
          </div>
        ) : (
          <>
            <DnaWave
              className="mt-6 h-28"
              label={`Signal waves for ${dna.map((s) => s.category.world_name).join(", ")}`}
              strands={dna.map((s) => ({
                label: s.category.slug,
                hue: s.category.hue,
                weight: Math.min(1, s.items.reduce((n, i) => n + i.intensity, 0) / 12),
              }))}
            />
            <dl className="mt-6 space-y-5">
              {dna.map((strand) => (
                <div key={strand.category.id} className="grid gap-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
                  <dt className="flex items-center gap-2 text-sm font-medium">
                    <span className={`size-2 rounded-full ${HUE_DOT[strand.category.hue]}`} aria-hidden="true" />
                    {strand.category.world_name}
                  </dt>
                  <dd>
                    <ul className="flex flex-wrap gap-1.5">
                      {strand.items.map((item) => (
                        <li
                          key={item.optionId}
                          className="flex items-center gap-1 rounded-full border border-ink/10 bg-ink/5 px-2.5 py-1 text-sm"
                        >
                          {item.name}
                          {item.intensity === 3 && <span className="text-blush" aria-label="(loves it)">♥</span>}
                          {item.visibility === "matching_only" && (
                            <EyeOff className="size-3.5 text-muted-foreground" aria-label="(used for matching only)" />
                          )}
                          {item.visibility === "private" && <Lock className="size-3.5 text-muted-foreground" aria-label="(private)" />}
                        </li>
                      ))}
                    </ul>
                    {strand.details.map((d) => (
                      <p key={d.subcategory} className="mt-2 text-sm text-muted-foreground">
                        <span className="text-foreground">{d.subcategory}:</span> {d.details}
                        {d.visibility !== "public" && <Lock className="ml-1 inline size-3.5" aria-label="(not public)" />}
                      </p>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>
                <span className="text-blush">♥</span> loves it
              </span>
              <span className="inline-flex items-center gap-1">
                <EyeOff className="size-3.5" aria-hidden="true" /> matching only
              </span>
              <span className="inline-flex items-center gap-1">
                <Lock className="size-3.5" aria-hidden="true" /> private
              </span>
            </p>
          </>
        )}
      </section>

      <nav aria-label="My VYBE settings">
        <ul className="divide-y divide-ink/5 overflow-hidden rounded-3xl border border-ink/8 bg-card">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink/[0.03]">
                <span className="flex-1">
                  <span className="block font-medium">{link.label}</span>
                  <span className="block text-sm text-muted-foreground">{link.description}</span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="appearance-h" className="rounded-3xl border border-ink/8 bg-card p-5">
        <h2 id="appearance-h" className="text-base font-semibold">
          Appearance
        </h2>
        <p className="mt-0.5 mb-4 text-sm text-muted-foreground">Auto follows your phone&apos;s setting.</p>
        <ThemeToggle />
      </section>

      <form action={signOutAction}>
        <Button type="submit" variant="ghost" className="w-full text-muted-foreground">
          <LogOut aria-hidden="true" /> Sign out
        </Button>
      </form>
    </div>
  );
}
