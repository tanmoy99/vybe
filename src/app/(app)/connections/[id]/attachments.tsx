"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, ImageIcon, LoaderCircle, LocateFixed, MapPin, Plus, Search, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { imageSize } from "@/lib/chat-attachments";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/image-prep";
import { mapsEmbedUrl, mapsOpenUrl, parsePlaceInput, roundCoord, type SharedPlace } from "@/lib/places";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Composer: the + menu                                                 */
/* ------------------------------------------------------------------ */

const SHARE_OPTIONS = [
  { id: "photo", icon: ImageIcon, label: "Photo", tint: "bg-indigo/15 text-indigo" },
  { id: "search", icon: MapPin, label: "Place", tint: "bg-blush/15 text-blush" },
  { id: "current", icon: LocateFixed, label: "Where I am", tint: "bg-violet/15 text-violet" },
] as const;

export function AttachMenu({ disabled, onPhoto, onPlace }: { disabled?: boolean; onPhoto: (file: File) => void; onPlace: (p: SharedPlace) => void }) {
  const [menu, setMenu] = useState(false);
  const [place, setPlace] = useState<null | "search" | "current">(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function choose(id: (typeof SHARE_OPTIONS)[number]["id"]) {
    setMenu(false);
    if (id === "photo") fileInput.current?.click();
    else setPlace(id);
  }

  return (
    <>
      <Button type="button" variant="ghost" size="icon" className="mb-0.5 shrink-0" aria-label="Add a photo or place" disabled={disabled} onClick={() => setMenu(true)}>
        <Plus aria-hidden="true" />
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (f) onPhoto(f);
        }}
      />

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-3xl pb-8">
          <SheetHeader>
            <SheetTitle>Share</SheetTitle>
            <SheetDescription>Send a photo or a place.</SheetDescription>
          </SheetHeader>
          <div className="grid grid-cols-3 gap-3 px-4">
            {SHARE_OPTIONS.map(({ id, icon: Icon, label, tint }) => (
              <button
                key={id}
                type="button"
                onClick={() => choose(id)}
                className="flex flex-col items-center gap-2 rounded-2xl p-3 text-sm font-medium transition-colors hover:bg-ink/5 active:scale-95"
              >
                <span className={cn("flex size-14 items-center justify-center rounded-2xl", tint)}>
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                {label}
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <PlaceSheet
        mode={place}
        onClose={() => setPlace(null)}
        onSend={(p) => {
          setPlace(null);
          onPlace(p);
        }}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Place picker: search / paste a Google Maps link, or current spot     */
/* ------------------------------------------------------------------ */

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return v;
}

function PlaceSheet({ mode, onClose, onSend }: { mode: null | "search" | "current"; onClose: () => void; onSend: (p: SharedPlace) => void }) {
  return (
    <Sheet open={mode !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-lg overflow-y-auto rounded-t-3xl pb-8">
        {mode === "search" && <SearchPlace onSend={onSend} />}
        {mode === "current" && <CurrentPlace onSend={onSend} />}
      </SheetContent>
    </Sheet>
  );
}

function SearchPlace({ onSend }: { onSend: (p: SharedPlace) => void }) {
  const [text, setText] = useState("");
  const parsed = parsePlaceInput(text);
  const preview = useDebounced(parsed, 700);
  const badLink = /https?:\/\//.test(text) && !parsed;
  const googleSearch = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text.trim() || "Sydney")}`;

  return (
    <>
      <SheetHeader>
        <SheetTitle>Share a place</SheetTitle>
        <SheetDescription>Type a place, or paste a link from Google Maps (Share → Copy link).</SheetDescription>
      </SheetHeader>
      <form
        className="space-y-4 px-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (parsed) onSend(parsed);
        }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="place-input" className="sr-only">
            Place or Google Maps link
          </label>
          <Input
            id="place-input"
            autoFocus
            value={text}
            onChange={(e) => setText(e.currentTarget.value)}
            placeholder="e.g. Bald Hill Lookout, or a maps link"
            className="h-12 pl-9 text-base"
            maxLength={600}
          />
        </div>
        {badLink && <p className="text-sm text-destructive">Only Google Maps links can be shared.</p>}

        {preview && <MapPreview place={preview} />}

        <a href={googleSearch} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-violet hover:underline">
          <ExternalLink className="size-4" aria-hidden="true" /> Find it in Google Maps, then copy its link
        </a>

        <Button type="submit" size="lg" className="w-full" disabled={!parsed}>
          <MapPin aria-hidden="true" /> Send {parsed ? `"${parsed.name}"` : "place"}
        </Button>
      </form>
    </>
  );
}

function CurrentPlace({ onSend }: { onSend: (p: SharedPlace) => void }) {
  const [state, setState] = useState<{ status: "locating" } | { status: "error"; message: string } | { status: "ready"; lat: number; lng: number; accuracy: number }>(() =>
    typeof navigator !== "undefined" && "geolocation" in navigator
      ? { status: "locating" }
      : { status: "error", message: "Your browser can't share location." },
  );
  const [name, setName] = useState("I'm here");

  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setState({ status: "ready", lat: roundCoord(pos.coords.latitude), lng: roundCoord(pos.coords.longitude), accuracy: Math.round(pos.coords.accuracy) }),
      (err) =>
        setState({
          status: "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "Location is turned off for VYBE. Allow it in your browser settings, or share a place instead."
              : "We couldn't find your location. Try again outside, or share a place instead.",
        }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  }, []);

  return (
    <>
      <SheetHeader>
        <SheetTitle>Share where you are</SheetTitle>
        <SheetDescription>A one-off pin, not live tracking.</SheetDescription>
      </SheetHeader>
      <div className="space-y-4 px-4">
        {state.status === "locating" && (
          <p className="flex items-center gap-2 py-8 text-muted-foreground" role="status">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> Finding your location…
          </p>
        )}
        {state.status === "error" && (
          <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
            {state.message}
          </p>
        )}
        {state.status === "ready" && (
          <>
            <MapPreview place={{ name, lat: state.lat, lng: state.lng }} />
            <p className="text-xs text-muted-foreground">Accurate to about {state.accuracy} m.</p>
            <div>
              <label htmlFor="pin-name" className="text-sm font-medium">
                Label
              </label>
              <Input id="pin-name" value={name} maxLength={120} onChange={(e) => setName(e.currentTarget.value)} className="mt-1.5 h-11 text-base" />
            </div>
            <p className="flex gap-2 rounded-2xl bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
              <ShieldAlert className="size-5 shrink-0" aria-hidden="true" />
              This shows your exact spot. Only share it with people you trust, and prefer public places for first meet-ups.
            </p>
            <Button size="lg" className="w-full" disabled={!name.trim()} onClick={() => onSend({ name: name.trim(), lat: state.lat, lng: state.lng })}>
              <LocateFixed aria-hidden="true" /> Send my location
            </Button>
          </>
        )}
      </div>
    </>
  );
}

function MapPreview({ place, className }: { place: SharedPlace; className?: string }) {
  const src = mapsEmbedUrl(place);
  if (!src) {
    return (
      <div className={cn("flex h-28 items-center justify-center gap-2 rounded-2xl bg-ink/5 text-sm text-muted-foreground", className)}>
        <MapPin className="size-4" aria-hidden="true" /> Opens in Google Maps
      </div>
    );
  }
  return (
    <iframe
      key={src}
      src={src}
      title={`Map of ${place.name}`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      className={cn("h-48 w-full rounded-2xl border-0 bg-ink/5", className)}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Message bubbles                                                      */
/* ------------------------------------------------------------------ */

export function PlaceCard({ place, mine }: { place: SharedPlace; mine: boolean }) {
  const src = mapsEmbedUrl(place);
  return (
    <a
      href={mapsOpenUrl(place)}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "block w-64 max-w-[80vw] overflow-hidden rounded-2xl border border-ink/10 bg-card text-foreground shadow-sm transition-transform active:scale-[0.98]",
        mine ? "rounded-br-md" : "rounded-bl-md",
      )}
    >
      {src ? (
        // The map is only a picture here; the whole card is the link.
        <iframe src={src} title="" aria-hidden="true" tabIndex={-1} loading="lazy" className="pointer-events-none h-32 w-full border-0" />
      ) : (
        <span className="flex h-20 items-center justify-center bg-blush/10">
          <MapPin className="size-7 text-blush" aria-hidden="true" />
        </span>
      )}
      <span className="flex items-center gap-2 px-3 py-2.5">
        <MapPin className="size-4 shrink-0 text-blush" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{place.name}</span>
          <span className="block text-xs text-muted-foreground">Open in Google Maps</span>
        </span>
        <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </span>
    </a>
  );
}

export function PhotoBubble({ url, attachment, caption, mine, sending }: { url: string | null; attachment: unknown; caption?: string; mine: boolean; sending?: boolean }) {
  const size = imageSize(attachment);
  const ratio = size ? `${size.width} / ${size.height}` : "4 / 3";
  return (
    <figure className={cn("relative w-60 max-w-[75vw] overflow-hidden rounded-2xl bg-ink/5", mine ? "rounded-br-md" : "rounded-bl-md")}>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" aria-label="Open photo full size">
          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage */}
          <img src={url} alt={caption && caption !== "📷 Photo" ? caption : "Photo"} style={{ aspectRatio: ratio }} className="block w-full object-cover" loading="lazy" />
        </a>
      ) : (
        <div style={{ aspectRatio: ratio }} className="flex items-center justify-center text-sm text-muted-foreground">
          Photo
        </div>
      )}
      {sending && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/30">
          <LoaderCircle className="size-7 animate-spin text-white" aria-label="Sending photo" />
        </span>
      )}
    </figure>
  );
}
