import { Archivo_Black, DM_Sans, Space_Mono } from "next/font/google";

/* Nama variabel memakai awalan --font-face-* agar tidak bentrok dengan
   namespace font Tailwind (--font-display/--font-body/--font-mono). */

export const fontDisplay = Archivo_Black({
  variable: "--font-face-display",
  subsets: ["latin"],
  display: "swap",
  weight: "400",
});

export const fontBody = DM_Sans({
  variable: "--font-face-body",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
});

export const fontMono = Space_Mono({
  variable: "--font-face-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "700"],
});
