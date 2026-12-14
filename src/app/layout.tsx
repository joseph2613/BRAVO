import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "opsz"],
});

export const metadata: Metadata = {
  title: "bravo · le merci qui compte",
  description:
    "Scannez, notez, remerciez. BRAVO permet aux clients de remercier les professionnels de salle d'un mot ou d'un pourboire.",
};

export const viewport: Viewport = {
  themeColor: "#f6f1e9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${fraunces.variable} antialiased`}>
      <body className="min-h-dvh bg-cream font-sans text-ink">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
