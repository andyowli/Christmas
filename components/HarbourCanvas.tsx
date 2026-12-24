"use client";

import { HarbourScene } from "./scene/HarbourScene";
import type { DisplayMode, PhotoItem, WishItem } from "@/lib/types";

type Props = {
  mode: DisplayMode;
  photos: PhotoItem[];
  wishes: WishItem[];
  introKey: number;
  skipIntro: boolean;
  compact: boolean;
  onIntroPhase: (phase: "cloud" | "tree" | "photos" | "ready") => void;
  onWishSelect: (wish: WishItem) => void;
  onPhotoSelect: (photo: PhotoItem) => void;
};

export default function HarbourCanvas(props: Props) {
  return <HarbourScene {...props} />;
}
