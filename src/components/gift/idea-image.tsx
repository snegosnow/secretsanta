"use client";

import * as React from "react";
import Image from "next/image";
import { Gift } from "lucide-react";

import type { GiftImageApiResponse } from "@/app/api/gift-image/route";

export function IdeaImage({ title, imageQuery }: { title: string; imageQuery?: string }) {
  const [image, setImage] = React.useState<GiftImageApiResponse["image"]>(null);
  const [failed, setFailed] = React.useState(false);
  const query = imageQuery ?? title;

  React.useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/gift-image?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((res) => res.json() as Promise<GiftImageApiResponse>)
      .then((data) => setImage(data.image))
      .catch(() => setFailed(true));
    return () => controller.abort();
  }, [query]);

  if (!image || failed) {
    return (
      <div className="flex h-48 w-full items-center justify-center rounded-(--radius-md) bg-(--color-muted)/10">
        <Gift className="h-8 w-8 text-(--color-muted)" aria-hidden />
      </div>
    );
  }

  return (
    <figure className="relative">
      <Image
        src={image.url}
        alt={image.alt}
        width={640}
        height={360}
        className="h-48 w-full rounded-(--radius-md) object-cover"
      />
      <figcaption className="mt-1 text-right text-[10px] text-(--color-muted)">
        Фото:{" "}
        <a href={image.photographerUrl} target="_blank" rel="noreferrer" className="underline">
          {image.photographerName}
        </a>{" "}
        /{" "}
        <a
          href="https://unsplash.com/?utm_source=secret-santa&utm_medium=referral"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          Unsplash
        </a>
      </figcaption>
    </figure>
  );
}
