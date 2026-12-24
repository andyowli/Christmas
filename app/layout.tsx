import type { Metadata } from "next";
import { Noto_Serif_SC, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const serif = Noto_Serif_SC({
  variable: "--font-serif-sc",
  weight: ["600", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "冬夜灯会 · 维多利亚港",
  description: "香港维多利亚港夜色中的粒子圣诞树。照片只保存在访客自己的浏览器里。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className={`${outfit.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#06101c] font-sans text-stone-100">{children}</body>
    </html>
  );
}
