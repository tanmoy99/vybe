import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { DeviceCapabilities } from "@/components/vybe/device-capabilities";
import { ThemeScript } from "@/components/vybe/theme-script";
import "./globals.css";

// Fallback for non-Apple devices; iPhone, iPad and Mac use the system San Francisco font.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "VYBE: find someone on your wavelength", template: "%s · VYBE" },
  description:
    "Discover someone's world before their face. Anonymous, interest-first friendship, dating and community for adults in Sydney.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0b17" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // ThemeScript sets .dark on <html> before paint, so its class differs from the server's on purpose.
    <html lang="en-AU" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <DeviceCapabilities />
        {children}
      </body>
    </html>
  );
}
