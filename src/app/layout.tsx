import type { Metadata, Viewport } from "next";
import { lilita, nunito } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RankUp Academy", template: "%s · RankUp Academy" },
  description: "Ranked classroom matches, career outfits and the subjects that lead to the job you want.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#091820",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-JM" className={`${lilita.variable} ${nunito.variable}`}>
      <body>{children}</body>
    </html>
  );
}
