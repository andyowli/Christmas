"use client";

import { useEffect } from "react";
import type { PhotoItem } from "@/lib/types";

type Props = {
  photo: PhotoItem;
  index: number;
  total: number;
  onClose: () => void;
};

export function PhotoViewer({ photo, index, total, onClose }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/72 px-4 backdrop-blur-md"
      data-testid="photo-viewer"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={photo.name}
    >
      <figure
        className="relative w-[min(86vw,28rem)] bg-[#f6f1e8] px-3 pb-12 pt-3 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          data-testid="photo-viewer-close"
          onClick={onClose}
          className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-slate-950/85 text-sm text-stone-100"
          aria-label="关闭照片"
        >
          ×
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.src}
          alt={photo.name}
          className="max-h-[68vh] w-full bg-slate-900 object-contain"
        />
        <figcaption className="absolute inset-x-3 bottom-3 text-center text-xs tracking-[0.22em] text-stone-600">
          {index + 1} / {total} · {photo.name}
        </figcaption>
      </figure>
    </div>
  );
}
