import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, Noto_Sans_Gurmukhi } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["600", "700"] });
const gurmukhi = Noto_Sans_Gurmukhi({
  variable: "--font-gurmukhi",
  subsets: ["gurmukhi"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Van Ledger",
  description: "Daily expenses, earnings and driver salaries for the van",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#10243e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${interTight.variable} ${gurmukhi.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-canvas text-fg">{children}</body>
    </html>
  );
}
