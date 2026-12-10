import type { Metadata } from "next";
import { Barlow, Barlow_Condensed, Geist_Mono } from "next/font/google";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://velocicat.cat"),
  title: {
    default: "VelociCAT Junior Team | Escuderia de ral·li",
    template: "%s | VelociCAT Junior Team",
  },
  description:
    "VelociCAT Junior Team: escuderia de ral·li, programa Junior Racing Team, pilots, calendari, assistència tècnica i cessió de vehicles de competició.",
  keywords: [
    "VelociCAT",
    "VelociCAT Junior Team",
    "Junior Racing Team",
    "rally Catalunya",
    "escuderia rally",
    "cessió vehicles rally",
    "Ford Focus competició",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ca_ES",
    siteName: "VelociCAT Junior Team",
    title: "VelociCAT Junior Team | Escuderia de ral·li",
    description: "Vols convertir-te en pilot? Nosaltres t'ho posem fàcil!",
  },
  twitter: {
    card: "summary_large_image",
    title: "VelociCAT Junior Team | Escuderia de ral·li",
    description: "Vols convertir-te en pilot? Nosaltres t'ho posem fàcil!",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ca"
      className={`${barlow.variable} ${barlowCondensed.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
