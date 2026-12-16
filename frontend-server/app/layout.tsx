import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "KRIYOMA — Intelligent Systems for the Physical World",
  description: "KRIYOMA is the brand. Vision, Sensor, Acoustic, and Core are its technology divisions.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
