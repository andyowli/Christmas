"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  clearCustomPhotos,
  compressImage,
  defaultPhotoSet,
  loadCustomPhotos,
  loadWishes,
  readSavedMode,
  revokePhotoUrls,
  saveCustomPhotos,
  saveWish,
  writeSavedMode,
} from "@/lib/photoStore";
import { MAX_PHOTOS, type DisplayMode, type PhotoItem, type WishItem } from "@/lib/types";
import { PhotoPanel } from "./PhotoPanel";
import { PhotoViewer } from "./PhotoViewer";
import { Volume2Icon, VolumeXIcon } from "lucide-react";

const MUSIC_SRC = encodeURI("/music/Wham! - Last Christmas.mp3");

function subscribeViewport(onStoreChange: () => void) {
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
}

function getCompactSnapshot() {
  return window.innerWidth < 760;
}

function getServerCompactSnapshot() {
  return false;
}

const HarbourCanvas = dynamic(() => import("./HarbourCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm tracking-[0.28em] text-cyan-100/80">
      维港灯火正在点亮
    </div>
  ),
});

type IntroPhase = "cloud" | "tree" | "photos" | "ready";

export function ChristmasExperience() {
  const [mode, setMode] = useState<DisplayMode>("photo");
  const [photos, setPhotos] = useState<PhotoItem[]>(() => defaultPhotoSet());
  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [introKey, setIntroKey] = useState(0);
  const [skipIntro, setSkipIntro] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>("cloud");
  const compact = useSyncExternalStore(subscribeViewport, getCompactSnapshot, getServerCompactSnapshot);
  const [photoPanel, setPhotoPanel] = useState(false);
  const [wishPanel, setWishPanel] = useState(false);
  const [wishText, setWishText] = useState("");
  const [activeWish, setActiveWish] = useState<WishItem | null>(null);
  const [viewerPhoto, setViewerPhoto] = useState<PhotoItem | null>(null);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    const saved = readSavedMode();
    const skip = new URLSearchParams(window.location.search).get("skipIntro") === "1";
    const frame = window.requestAnimationFrame(() => {
      if (saved) setMode(saved);
      if (skip) {
        setSkipIntro(true);
        setPhase("ready");
      }
    });
    let alive = true;
    (async () => {
      try {
        const [custom, storedWishes] = await Promise.all([loadCustomPhotos(), loadWishes()]);
        if (!alive) {
          revokePhotoUrls(custom);
          return;
        }
        if (custom.length > 0) setPhotos(custom);
        setWishes(storedWishes);
      } catch {
        if (alive) setNotice("本地照片暂时无法读取，已先展示默认画面。");
      }
    })();
    return () => {
      alive = false;
      window.cancelAnimationFrame(frame);
      revokePhotoUrls(photosRef.current);
    };
  }, []);

  const switchMode = (next: DisplayMode) => {
    setMode(next);
    writeSavedMode(next);
    if (next === "clean") {
      setPhotoPanel(false);
      setViewerPhoto(null);
    }
  };

  const replayIntro = () => {
    setSkipIntro(false);
    setPhase("cloud");
    setIntroKey((value) => value + 1);
  };

  const onFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((file) => file.type.startsWith("image/"));
    if (files.length === 0) {
      setNotice("请选择图片文件。");
      return;
    }
    try {
      const prepared = await Promise.all(
        files.slice(0, MAX_PHOTOS).map(async (file, index) => ({
          id: `custom-${Date.now()}-${index}`,
          name: file.name,
          blob: await compressImage(file),
        })),
      );
      await saveCustomPhotos(prepared);
      const next = prepared.map((item) => ({
        id: item.id,
        name: item.name,
        src: URL.createObjectURL(item.blob),
        custom: true,
      }));
      setPhotos((current) => {
        revokePhotoUrls(current);
        return next;
      });
      setMode("photo");
      writeSavedMode("photo");
      setNotice(`已换上 ${next.length} 张照片，只保存在这台设备的浏览器里。`);
      setPhotoPanel(true);
    } catch {
      setNotice("这张照片没能读入，请换一张再试。");
    }
  };

  const restoreDefaults = async () => {
    await clearCustomPhotos();
    setPhotos((current) => {
      revokePhotoUrls(current);
      return defaultPhotoSet();
    });
    setNotice("已恢复默认照片。");
  };

  const removePhoto = async (id: string) => {
    const remaining = photos.filter((photo) => photo.id !== id);
    if (remaining.length === 0) {
      await restoreDefaults();
      return;
    }
    if (remaining.every((photo) => !photo.custom)) {
      await restoreDefaults();
      return;
    }
    const blobs = await Promise.all(
      remaining.map(async (photo) => ({
        id: photo.id,
        name: photo.name,
        blob: await fetch(photo.src).then((response) => response.blob()),
      })),
    );
    await saveCustomPhotos(blobs);
    setPhotos((current) => {
      current.filter((photo) => photo.id === id).forEach((photo) => {
        if (photo.custom) URL.revokeObjectURL(photo.src);
      });
      return remaining;
    });
  };

  const submitWish = async () => {
    const text = wishText.trim();
    if (!text) return;
    const wish: WishItem = {
      id: `wish-${Date.now()}`,
      text: text.slice(0, 40),
      createdAt: Date.now(),
    };
    await saveWish(wish);
    setWishes((current) => [...current, wish].slice(-8));
    setWishText("");
    setWishPanel(false);
    setActiveWish(wish);
    setNotice("心愿已化作树上的一盏灯。");
  };

  const onIntroPhase = useCallback((next: IntroPhase) => {
    setPhase(next);
  }, []);

  const onPhotoSelect = useCallback((photo: PhotoItem) => {
    setViewerPhoto(photo);
  }, []);

  const closeViewer = useCallback(() => {
    setViewerPhoto(null);
  }, []);

  const viewerIndex = viewerPhoto ? photos.findIndex((photo) => photo.id === viewerPhoto.id) : -1;

  const titleVisible = phase !== "cloud" || skipIntro;
  const hint = useMemo(() => {
    if (phase === "cloud") return "星屑正在维港上空聚拢";
    if (phase === "tree") return "粒子正在织成一棵灯树";
    if (phase === "photos") return "照片正飞向树梢";
    return mode === "photo" ? "照片只留在你的浏览器里" : "此刻只留下粒子与灯火";
  }, [mode, phase]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = true;
    const syncPlaying = () => setIsMusicPlaying(!audio.paused);
    audio.addEventListener("play", syncPlaying);
    audio.addEventListener("pause", syncPlaying);
    audio.addEventListener("ended", syncPlaying);
    return () => {
      audio.pause();
      audio.removeEventListener("play", syncPlaying);
      audio.removeEventListener("pause", syncPlaying);
      audio.removeEventListener("ended", syncPlaying);
    };
  }, []);

  const toggleMusic = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch {
      setIsMusicPlaying(false);
      setNotice("音乐暂时无法播放，请再点一次音量按钮。");
    }
  };

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#06101c] text-stone-100">
      <div
        className="absolute inset-0 bg-[url('/harbour/victoria-harbour-night.jpg')] bg-cover bg-center bg-no-repeat md:bg-position-[center_42%]"
        aria-hidden
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,10,22,0.28)_0%,rgba(4,10,22,0.05)_38%,rgba(3,8,18,0.18)_68%,rgba(3,8,18,0.62)_100%)]" />

      <div className="absolute inset-0">
        <HarbourCanvas
          key={introKey}
          mode={mode}
          photos={photos}
          wishes={wishes}
          introKey={introKey}
          skipIntro={skipIntro}
          compact={compact}
          onIntroPhase={onIntroPhase}
          onWishSelect={setActiveWish}
          onPhotoSelect={onPhotoSelect}
        />
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-3 px-4 pt-[max(0.9rem,env(safe-area-inset-top))] md:px-8">
        <div className="flex items-start justify-between gap-3">
          <p className="rounded-sm border border-cyan-100/25 bg-slate-950/35 px-2.5 py-1 text-[11px] tracking-[0.22em] text-cyan-50/90 backdrop-blur-md md:text-xs">
            香港 · 维多利亚港
          </p>
          <div className="flex items-center gap-2">
            <div className="pointer-events-auto rounded-full border border-white/15 bg-slate-950/45 p-1 backdrop-blur-md">
              <button
                type="button"
                data-testid="mode-photo"
                onClick={() => switchMode("photo")}
                className={`rounded-full px-3 py-1.5 text-xs tracking-[0.16em] transition md:px-4 md:text-sm ${
                  mode === "photo" ? "bg-cyan-200 text-slate-950" : "text-cyan-50/80"
                }`}
              >
                照片模式
              </button>
              <button
                type="button"
                data-testid="mode-clean"
                onClick={() => switchMode("clean")}
                className={`rounded-full px-3 py-1.5 text-xs tracking-[0.16em] transition md:px-4 md:text-sm ${
                  mode === "clean" ? "bg-rose-200 text-slate-950" : "text-cyan-50/80"
                }`}
              >
                纯净模式
              </button>
            </div>
            <div className="pointer-events-auto">
              <button
                type="button"
                data-testid="toggle-music"
                aria-label={isMusicPlaying ? "暂停音乐" : "播放音乐"}
                onClick={() => void toggleMusic()}
                className="rounded-lg border border-white/15 bg-slate-950/45 p-2 text-cyan-50 backdrop-blur-md"
              >
                {isMusicPlaying ? <Volume2Icon className="h-6 w-6" /> : <VolumeXIcon className="h-6 w-6" />}
              </button>
              <audio ref={audioRef} src={MUSIC_SRC} loop preload="auto" playsInline className="hidden" />
            </div>
          </div>
        </div>

        <div
          className={`mx-auto mt-1 max-w-xl text-center transition duration-700 ${
            titleVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <div className="mb-2 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-rose-200/70 md:w-14" />
            <span className="inline-flex h-7 w-7 items-center justify-center border border-rose-300/80 text-xs text-rose-100">
              港
            </span>
            <span className="h-px w-8 bg-rose-200/70 md:w-14" />
          </div>
          <h1 className="font-serif text-[1.7rem] font-semibold tracking-[0.28em] text-stone-50 md:text-[2.6rem] md:tracking-[0.36em]">
            冬夜灯会
          </h1>
          <p className="mt-2 text-[11px] tracking-[0.32em] text-cyan-100/85 md:text-sm">
            维港之上 · 一树星光
          </p>
        </div>
      </header>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">
        <p className="mb-3 text-center text-[11px] tracking-[0.22em] text-cyan-50/75 md:text-xs">{hint}</p>
        <div className="pointer-events-auto mx-auto flex max-w-3xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap justify-center gap-2 md:justify-start">
            {mode === "photo" ? (
              <button
                type="button"
                data-testid="my-photos"
                onClick={() => setPhotoPanel(true)}
                className="min-h-11 rounded-md border border-cyan-100/30 bg-slate-950/55 px-4 text-sm tracking-[0.18em] text-cyan-50 backdrop-blur-md"
              >
                我的照片
              </button>
            ) : null}
            <button
              type="button"
              data-testid="make-wish"
              onClick={() => setWishPanel(true)}
              className="min-h-11 rounded-md border border-rose-100/30 bg-slate-950/55 px-4 text-sm tracking-[0.18em] text-rose-50 backdrop-blur-md"
            >
              点亮心愿
            </button>
            <button
              type="button"
              onClick={replayIntro}
              className="min-h-11 rounded-md border border-white/15 bg-slate-950/40 px-4 text-sm tracking-[0.18em] text-stone-100/90 backdrop-blur-md"
            >
              重播开场
            </button>
            {phase !== "ready" ? (
              <button
                type="button"
                data-testid="skip-intro"
                onClick={() => {
                  setSkipIntro(true);
                  setPhase("ready");
                  setIntroKey((value) => value + 1);
                }}
                className="min-h-11 rounded-md border border-white/15 bg-slate-950/40 px-4 text-sm tracking-[0.18em] text-stone-100/90 backdrop-blur-md"
              >
                跳过开场
              </button>
            ) : null}
          </div>
          <p className="text-center text-[11px] tracking-[0.16em] text-stone-200/70 md:text-right">
            {mode === "photo" ? "可换成自己的照片" : "已收起全部照片"}
          </p>
        </div>
        {notice ? (
          <p className="mt-2 text-center text-xs tracking-wide text-cyan-50/85" data-testid="notice">
            {notice}
          </p>
        ) : null}
      </div>

      <input
        ref={fileRef}
        data-testid="photo-input"
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          void onFiles(event.target.files);
          event.target.value = "";
        }}
      />

      {photoPanel ? (
        <PhotoPanel
          photos={photos}
          fileRef={fileRef}
          onClose={() => setPhotoPanel(false)}
          onRemove={(id) => void removePhoto(id)}
          onRestore={() => void restoreDefaults()}
        />
      ) : null}

      {viewerPhoto && viewerIndex >= 0 ? (
        <PhotoViewer
          photo={viewerPhoto}
          index={viewerIndex}
          total={photos.length}
          onClose={closeViewer}
        />
      ) : null}

      {wishPanel ? (
        <section className="absolute inset-x-4 top-1/2 z-30 mx-auto w-[min(92vw,26rem)] -translate-y-1/2 rounded-xl border border-rose-100/20 bg-slate-950/90 p-5 shadow-2xl backdrop-blur-xl">
          <h2 className="font-serif text-lg tracking-[0.2em]">点亮心愿</h2>
          <p className="mt-2 text-xs leading-6 text-stone-300">写下不超过四十字的心愿，它会变成树上的一盏灯。</p>
          <textarea
            data-testid="wish-input"
            value={wishText}
            maxLength={40}
            onChange={(event) => setWishText(event.target.value)}
            className="mt-3 h-24 w-full rounded-md border border-white/15 bg-slate-900/80 p-3 text-sm text-stone-50 outline-none"
            placeholder="例如：愿港湾今夜平安"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => setWishPanel(false)} className="min-h-11 px-3 text-sm text-stone-300">
              取消
            </button>
            <button
              type="button"
              data-testid="wish-submit"
              onClick={() => void submitWish()}
              className="min-h-11 rounded-md bg-rose-200 px-4 text-sm tracking-[0.16em] text-slate-950"
            >
              挂上灯火
            </button>
          </div>
        </section>
      ) : null}

      {activeWish ? (
        <button
          type="button"
          onClick={() => setActiveWish(null)}
          className="absolute left-1/2 top-[42%] z-30 w-[min(86vw,20rem)] -translate-x-1/2 rounded-lg border border-cyan-100/25 bg-slate-950/85 px-4 py-3 text-center text-sm tracking-wide text-cyan-50 backdrop-blur-md"
        >
          {activeWish.text}
        </button>
      ) : null}
    </main>
  );
}
