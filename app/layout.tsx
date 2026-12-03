import type { Metadata, Viewport } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: { default: "PropertyNeer Bangladesh — trusted property marketplace", template: "%s · PropertyNeer Bangladesh" },
  description: "Bangladesh-first B2B2C marketplace for residential, commercial, land and industrial property with scope-limited verification, B2B CRM and partner services."
};

export const viewport: Viewport = { themeColor: "#11100e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
