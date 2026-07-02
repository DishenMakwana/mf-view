import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/spline-sans/index.css";
import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Portfolio Valuation Explorer",
  description: "Deep visual analysis for the 01-07-2026 portfolio valuation report.",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
