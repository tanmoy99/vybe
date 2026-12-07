"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Check, Globe, ImagePlus, LoaderCircle, Lock, Pencil, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AvatarFigure } from "@/components/vybe/avatar-figure";
import { AvatarOrb } from "@/components/vybe/avatar-orb";
import type { Avatar } from "@/lib/avatar";
import { ACCEPTED_IMAGE_TYPES, ImagePrepError, prepareImage } from "@/lib/image-prep";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { addPhotoAction, deletePhotoAction, setPhotoVisibilityAction, setProfilePictureAction } from "../look-actions";

export type MyPhoto = { id: string; url: string | null; visibility: "public" | "connections" };
type Visibility = MyPhoto["visibility"];

const MAX = 6;

const VIS: Record<Visibility, { label: string; icon: typeof Globe; hint: string }> = {
  public: { label: "Everyone", icon: Globe, hint: "Anyone on VYBE can see it." },
  connections: { label: "Connections", icon: Lock, hint: "Only people you've connected with." },
};

export function PhotoManager({
  me,
  photos,
  pictureId,
  avatar,
}: {
  me: string;
  photos: MyPhoto[];
  pictureId: string | null;
  avatar: Avatar | null;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [newVisibility, setNewVisibility] = useState<Visibility>("public");
  const [selected, setSelected] = useState<MyPhoto | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [pending, start] = useTransition();
  const free = MAX - photos.length;

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files].slice(0, free);
    if (files.length > free) setStatus(`Only ${free} more photo${free === 1 ? "" : "s"} fit. Added the first ${free}.`);
    const supabase = createClient();
    setUploading(list.length);
    for (const file of list) {
      try {
        const { blob, width, height } = await prepareImage(file);
        const path = `${me}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage.from("profile-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (error) throw new ImagePrepError("Upload failed. Check your connection and try again.");
        const res = await addPhotoAction({ path, visibility: newVisibility, width, height });
        if (!res.ok) throw new ImagePrepError(res.message);
        setStatus("Photo added.");
      } catch (e) {
        setStatus(e instanceof ImagePrepError ? e.message : "Something went wrong with that photo.");
      } finally {
        setUploading((n) => n - 1);
      }
    }
    router.refresh();
  }

  function act(fn: () => Promise<{ ok: boolean; message: string }>) {
    start(async () => {
      const res = await fn();
      setStatus(res.message);
      setSelected(null);
      router.refresh();
    });
  }

  const pictureUrl = pictureId ? (photos.find((p) => p.id === pictureId)?.url ?? null) : null;

  return (
    <div className="space-y-8">
      {/* Which picture people see */}
      <section aria-labelledby="picture-h" className="rounded-3xl border border-ink/8 bg-card p-5">
        <h2 id="picture-h" className="text-base font-semibold">
          Your picture
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          If people can&apos;t see your chosen photo (for example it&apos;s for connections only), they see your avatar.
        </p>
        <div className="mt-4 flex items-center gap-4">
          {pictureUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pictureUrl} alt="Your current picture" className="size-16 shrink-0 rounded-full object-cover ring-2 ring-violet ring-offset-2 ring-offset-card" />
          ) : avatar ? (
            <AvatarFigure avatar={avatar} className="size-16 shrink-0" />
          ) : (
            <AvatarOrb hue="violet" className="size-16 shrink-0" />
          )}
          <div className="space-y-0.5 text-sm">
            <p className="font-medium">{pictureId ? "Showing a photo" : avatar ? "Showing your avatar" : "No picture yet"}</p>
            <Link href="/me/avatar" className="flex items-center gap-1 text-violet hover:underline">
              <Pencil className="size-3.5" aria-hidden="true" /> {avatar ? "Edit avatar" : "Make your avatar"}
            </Link>
            {pictureId && (
              <button type="button" onClick={() => act(() => setProfilePictureAction(null))} className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <UserRound className="size-3.5" aria-hidden="true" /> Use my avatar instead
              </button>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="photos-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="photos-h" className="text-xl font-semibold">
              Photos
            </h2>
            <p className="text-sm text-muted-foreground">
              Up to {MAX}. Location data is removed before upload.
            </p>
          </div>
          <div role="radiogroup" aria-label="New photos are visible to" className="inline-flex rounded-xl bg-ink/[0.06] p-1 text-sm">
            {(Object.keys(VIS) as Visibility[]).map((v) => {
              const Icon = VIS[v].icon;
              return (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={newVisibility === v}
                  onClick={() => setNewVisibility(v)}
                  className={cn(
                    "flex min-h-9 items-center gap-1.5 rounded-lg px-3 font-medium transition-all",
                    newVisibility === v ? "bg-background shadow-sm dark:bg-ink/15" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" /> {VIS[v].label}
                </button>
              );
            })}
          </div>
        </div>

        <ul className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {photos.map((p) => {
            const Icon = VIS[p.visibility].icon;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setSelected(p)}
                  className="group relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-muted transition-transform active:scale-[0.97]"
                  aria-label={`Photo, visible to ${VIS[p.visibility].label.toLowerCase()}${p.id === pictureId ? ", your profile picture" : ""}. Options`}
                >
                  {p.url && (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
                    <img src={p.url} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  )}
                  <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                    <Icon className="size-3" aria-hidden="true" /> {VIS[p.visibility].label}
                  </span>
                  {p.id === pictureId && (
                    <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-violet text-white shadow">
                      <UserRound className="size-3.5" aria-hidden="true" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {Array.from({ length: uploading }).map((_, i) => (
            <li key={`up-${i}`} className="flex aspect-[4/5] items-center justify-center rounded-2xl bg-ink/5">
              <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-label="Uploading" />
            </li>
          ))}
          {free - uploading > 0 && (
            <li>
              <button
                type="button"
                onClick={() => input.current?.click()}
                className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-ink/15 text-sm text-muted-foreground transition-colors hover:border-violet hover:text-violet"
              >
                <ImagePlus className="size-7" aria-hidden="true" />
                Add photo
              </button>
            </li>
          )}
        </ul>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void upload(e.currentTarget.files);
            e.currentTarget.value = "";
          }}
        />
      </section>

      {status && (
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      )}

      <Sheet open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-3xl pb-8">
          <SheetHeader>
            <SheetTitle>Photo options</SheetTitle>
            <SheetDescription>{selected ? VIS[selected.visibility].hint : ""}</SheetDescription>
          </SheetHeader>
          {selected && (
            <div className="grid gap-2 px-4">
              {selected.id !== pictureId && (
                <Button variant="outline" disabled={pending} onClick={() => act(() => setProfilePictureAction(selected.id))}>
                  <UserRound aria-hidden="true" /> Use as my picture
                </Button>
              )}
              <div role="radiogroup" aria-label="Who can see this photo" className="grid grid-cols-2 gap-2">
                {(Object.keys(VIS) as Visibility[]).map((v) => {
                  const Icon = VIS[v].icon;
                  const on = selected.visibility === v;
                  return (
                    <Button
                      key={v}
                      role="radio"
                      aria-checked={on}
                      variant={on ? "default" : "outline"}
                      disabled={pending}
                      onClick={() => !on && act(() => setPhotoVisibilityAction(selected.id, v))}
                    >
                      {on ? <Check aria-hidden="true" /> : <Icon aria-hidden="true" />} {VIS[v].label}
                    </Button>
                  );
                })}
              </div>
              <Button variant="destructive" disabled={pending} onClick={() => act(() => deletePhotoAction(selected.id))}>
                <Trash2 aria-hidden="true" /> Delete photo
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
