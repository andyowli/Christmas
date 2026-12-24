"use client";

import type { RefObject } from "react";
import { MAX_PHOTOS, type PhotoItem } from "@/lib/types";

type Props = {
  photos: PhotoItem[];
  fileRef: RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onRemove: (id: string) => void;
  onRestore: () => void;
};

export function PhotoPanel({ photos, fileRef, onClose, onRemove, onRestore }: Props) {
  return (
    <section className="absolute inset-x-3 bottom-24 z-30 mx-auto max-h-[58vh] max-w-lg overflow-auto rounded-xl border border-cyan-100/20 bg-slate-950/88 p-4 shadow-2xl backdrop-blur-xl md:inset-x-auto md:right-8 md:bottom-28">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-lg tracking-[0.2em]">我的照片</h2>
        <button type="button" onClick={onClose} className="text-sm text-cyan-100/80">
          关闭
        </button>
      </div>
      <p className="mb-3 text-xs leading-6 tracking-wide text-stone-300">
        选中的照片只会留在当前浏览器，不会上传到服务器。最多挂上 {MAX_PHOTOS} 张。
      </p>
      <div className="mb-4 grid grid-cols-4 gap-2">
        {photos.map((photo) => (
          <figure key={photo.id} className="relative overflow-hidden rounded-md border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.name} className="aspect-square w-full object-cover" />
            <button
              type="button"
              onClick={() => onRemove(photo.id)}
              className="absolute right-1 top-1 rounded bg-slate-950/70 px-1.5 text-[10px] text-white"
            >
              移除
            </button>
          </figure>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="pick-photos"
          onClick={() => fileRef.current?.click()}
          className="min-h-11 rounded-md bg-cyan-200 px-4 text-sm tracking-[0.16em] text-slate-950"
        >
          从本机挑选
        </button>
        <button
          type="button"
          onClick={onRestore}
          className="min-h-11 rounded-md border border-white/20 px-4 text-sm tracking-[0.16em] text-stone-100"
        >
          恢复默认
        </button>
      </div>
    </section>
  );
}
