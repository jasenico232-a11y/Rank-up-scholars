import localFont from "next/font/local";

/** Display face: headings, rank labels, big numbers. */
export const lilita = localFont({
  src: "../fonts/lilita-one-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-lilita",
  display: "swap",
});

/** Body face, 500 to 900. Rounded and easy for weak readers. */
export const nunito = localFont({
  src: [
    { path: "../fonts/nunito-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/nunito-latin-700-normal.woff2", weight: "700" },
    { path: "../fonts/nunito-latin-800-normal.woff2", weight: "800" },
    { path: "../fonts/nunito-latin-900-normal.woff2", weight: "900" },
  ],
  variable: "--font-nunito",
  display: "swap",
});
