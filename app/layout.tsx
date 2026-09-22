import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "Canvas Sync",
  description: "Zero-maintenance Canvas LMS task tracker",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Canvas Sync",
  },
  applicationName: "Canvas Sync",
  formatDetection: { telephone: false },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F1EC" },
    { media: "(prefers-color-scheme: dark)",  color: "#0B0B09" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",   // enables env(safe-area-inset-*) on iOS
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          {/* Graph paper under the whole app. Static and painted once,
              outside the route tree. */}
          <div className="rule-grid" aria-hidden />

          {children}

          <Toaster
            theme="system"
            position="top-center"
            richColors
            toastOptions={{
              style: {
                borderRadius: "var(--r-md)",
                border: "1px solid var(--border-strong)",
                background: "var(--surface-card)",
                color: "var(--foreground)",
                boxShadow: "var(--shadow-md)",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
