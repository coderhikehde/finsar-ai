import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { DemoBanner } from "@/components/demo-banner";

export const metadata: Metadata = {
  title: {
    default: "FinSAR AI · AML Compliance Console",
    template: "%s · FinSAR AI"
  },
  description:
    "Banking-grade anti-money-laundering investigation, regulatory retrieval and suspicious activity reporting for FIU-IND compliance teams."
};

const THEME_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('finsar.theme');
    var dark = stored === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  } catch (error) {}
})();
`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <DemoBanner />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
