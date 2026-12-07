"use client";

import Link from "next/link";
import { useState } from "react";
import type { FeedPost } from "@/lib/communities";
import { HUE_DOT, type Hue } from "@/lib/hue";
import { cn } from "@/lib/utils";
import { PostCard } from "../communities/[slug]/post-card";

/** A community post in the Home feed, with its community above it. Reactions, polls and comments work inline. */
export function CommunityPost({ post, community }: { post: FeedPost; community: { slug: string; name: string; hue: Hue } }) {
  const [removed, setRemoved] = useState(false);
  if (removed) return null;
  return (
    <div>
      <Link href={`/communities/${community.slug}`} className="mb-2 ml-2 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
        <span className={cn("size-2 rounded-full", HUE_DOT[community.hue])} aria-hidden="true" />
        {community.name}
      </Link>
      <PostCard post={post} joined canModerate={false} onRemoved={() => setRemoved(true)} />
    </div>
  );
}
