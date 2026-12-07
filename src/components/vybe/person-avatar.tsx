import { AvatarFigure } from "@/components/vybe/avatar-figure";
import { AvatarOrb } from "@/components/vybe/avatar-orb";
import { parseAvatar } from "@/lib/avatar";
import { hueFor } from "@/lib/person-hue";
import { cn } from "@/lib/utils";

/** What we know about how to draw someone. Built on the server by getFaces(). */
export type Face = { avatar: unknown; photoUrl: string | null };

/**
 * A person's picture: their photo if they shared one with you, otherwise their look-alike avatar,
 * otherwise the faceless orb. Decorative by default; pass `label` when it stands alone.
 */
export function PersonAvatar({ id, face, className, label }: { id: string; face?: Face | null; className?: string; label?: string }) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  if (face?.photoUrl) {
    return (
      <span {...a11y} className={cn("block size-12 shrink-0 overflow-hidden rounded-full bg-muted", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage */}
        <img src={face.photoUrl} alt="" className="size-full object-cover" loading="lazy" decoding="async" draggable={false} />
      </span>
    );
  }
  const avatar = parseAvatar(face?.avatar);
  if (avatar) {
    return (
      <span {...a11y} className={cn("block size-12 shrink-0", className)}>
        <AvatarFigure avatar={avatar} className="size-full" />
      </span>
    );
  }
  return (
    <span {...a11y} className={cn("block size-12 shrink-0", className)}>
      <AvatarOrb hue={hueFor(id)} className="size-full" />
    </span>
  );
}
