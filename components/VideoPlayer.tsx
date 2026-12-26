"use client";

import { useRef } from "react";
import { viewPost } from "@/app/actions/social";

export default function VideoPlayer({
  postId,
  src,
  embed,
}: {
  postId: number;
  src: string;
  embed: string | null;
}) {
  const counted = useRef(false);
  const count = () => {
    if (counted.current) return;
    counted.current = true;
    void viewPost(postId);
  };

  if (embed) {
    return (
      <div className="aspect-video w-full bg-black">
        <iframe
          src={embed}
          className="h-full w-full"
          allowFullScreen
          loading="lazy"
          onLoad={count}
          title="video"
        />
      </div>
    );
  }
  return (
    <video
      src={src}
      controls
      preload="metadata"
      onPlay={count}
      className="max-h-[560px] w-full bg-black"
    />
  );
}
