export type DisplayMode = "photo" | "clean";

export type PhotoItem = {
  id: string;
  src: string;
  name: string;
  custom: boolean;
};

export type WishItem = {
  id: string;
  text: string;
  createdAt: number;
};

export const DEFAULT_PHOTOS: PhotoItem[] = [
  { id: "bell", src: "/placeholders/bell.jpg", name: "铜铃", custom: false },
  { id: "harbour", src: "/placeholders/harbour.jpg", name: "维港夜色", custom: false },
  { id: "lanterns", src: "/placeholders/lanterns.jpg", name: "灯笼", custom: false },
  { id: "gifts", src: "/placeholders/gifts.jpg", name: "礼物", custom: false },
  { id: "star", src: "/placeholders/star.jpg", name: "星饰", custom: false },
  { id: "tram", src: "/placeholders/tram.jpg", name: "叮叮车", custom: false },
  { id: "oranges", src: "/placeholders/oranges.jpg", name: "柑橘", custom: false },
  { id: "globe", src: "/placeholders/globe.jpg", name: "雪球", custom: false },
];

export const MAX_PHOTOS = 8;
