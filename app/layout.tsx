import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Sidebar } from "@/components/layout/Sidebar";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const geist = Geist({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Godot VFX Field Guide",
    template: "%s · Godot VFX Field Guide",
  },
  description:
    "Make it move. Make it sparkle. An interactive reference for tweens, particles, shaders, and post-processing in Godot 4.6+.",
  metadataBase: new URL("https://godot-vfx-field-guide.vercel.app"),
  openGraph: {
    title: "Godot VFX Field Guide",
    description: "Make it move. Make it sparkle.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${geist.variable} ${geistMono.variable}`}
    >
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="relative z-[1] grid min-h-screen grid-cols-[var(--sidebar-w)_1fr] max-[960px]:grid-cols-1">
          <Sidebar />
          <main id="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
