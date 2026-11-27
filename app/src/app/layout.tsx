import type { Metadata } from "next";
import "@fontsource/league-gothic/400.css";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/400-italic.css";
import "@fontsource-variable/newsreader/index.css";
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
