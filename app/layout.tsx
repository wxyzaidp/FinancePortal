import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import '@coinbase/cds-web/globalStyles';
import '@coinbase/cds-web/defaultFontStyles';
import '@coinbase/cds-icons/fonts/web/icon-font.css';
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { CDSMediaProvider, CDSThemeProvider } from "@/components/providers/cds-provider";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MyFinance Portal",
  description: "Private finance portal for credit card tracking and Splitwise expense management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning style={{ backgroundColor: 'hsl(0 0% 3.9%)' }}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        style={{ backgroundColor: 'hsl(0 0% 3.9%)' }}
      >
        <CDSMediaProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            disableTransitionOnChange
            forcedTheme="dark"
          >
            <CDSThemeProvider>
              <QueryProvider>
                {children}
                <Toaster />
              </QueryProvider>
            </CDSThemeProvider>
          </ThemeProvider>
        </CDSMediaProvider>
      </body>
    </html>
  );
}
