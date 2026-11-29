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
const DESCRIPTION =
  "The Keeper is an AI agent who guards your door. Visitors plead their case out loud, he asks one question, then rules on who reaches you.";
const TITLE = "Wicket: only what matters gets through";
const OG_IMAGE = `${SITE}/og/wicket-og.png?v=c2`;
const OG_VIDEO = `${SITE}/og/wicket-og.mp4?v=c2`;
const OG_ALT = "WICKET: a lit wicket door in a rainy alley, and the Keeper, the AI agent who guards it";

export const viewport: Viewport = { viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#050605" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Wicket",
  description: DESCRIPTION,
  applicationName: "Wicket",
  // icon.png, apple-icon.png and favicon.ico in src/app are picked up by Next's file conventions.
  openGraph: {
    type: "video.other",
    siteName: "Wicket",
    title: TITLE,
    description: DESCRIPTION,
    url: SITE,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
    videos: [{ url: OG_VIDEO, secureUrl: OG_VIDEO, width: 1200, height: 630, type: "video/mp4" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: OG_IMAGE, alt: OG_ALT }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full bg-black antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
