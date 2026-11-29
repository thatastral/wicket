import type { Metadata, Viewport } from "next";
import "@fontsource/big-shoulders-display/600";
import "@fontsource/big-shoulders-display/800";
import "@fontsource/libre-caslon-text/400";
import "@fontsource/libre-caslon-text/700";
import "@fontsource/cutive-mono/400";
import "@fontsource/lilita-one/400";
import "@fontsource/rubik/500";
import "@fontsource/rubik/600";
import "@fontsource/rubik/700";
import "@fontsource/rubik/800";
import "./globals.css";

const SITE = process.env.APP_URL || "https://wicket-b63id.sprites.app";
const DESCRIPTION = "Visitors knock and make their case out loud. The Keeper asks one question, then decides who reaches you.";

export const viewport: Viewport = { viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#050605" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Wicket",
  description: DESCRIPTION,
  openGraph: {
    type: "video.other",
    siteName: "Wicket",
    title: "Wicket: only what matters gets through",
    description: DESCRIPTION,
    images: [{ url: "/og/wicket-og.png", width: 1200, height: 630, alt: "WICKET, with the Keeper at his desk" }],
    videos: [{ url: `${SITE}/og/wicket-og.mp4`, width: 1280, height: 720, type: "video/mp4" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wicket: only what matters gets through",
    description: DESCRIPTION,
    images: ["/og/wicket-og.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full bg-black antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
