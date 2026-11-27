import type { Metadata } from "next";
import "@fontsource/big-shoulders-display/600";
import "@fontsource/big-shoulders-display/800";
import "@fontsource/bodoni-moda/400-italic";
import "@fontsource/bodoni-moda/500-italic";
import "@fontsource/libre-caslon-text/400";
import "@fontsource/libre-caslon-text/400-italic";
import "@fontsource/libre-caslon-text/700";
import "@fontsource/cutive-mono/400";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wicket",
  description: "Don't get lost in the inbox. Get through the wicket.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full bg-black antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
