import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Baloo_2, Poppins } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const baloo2 = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#FFD93D",
};

export const metadata: Metadata = {
  title: "UpinPay - QRIS Payment Gateway",
  description:
    "Payment gateway terpercaya dengan QRIS. Bayar mudah, cepat, dan aman bersama UpinPay!",
  keywords: [
    "UpinPay",
    "payment gateway",
    "QRIS",
    "fintech",
    "pembayaran",
    "Indonesia",
    "Malaysia",
  ],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "UpinPay - QRIS Payment Gateway",
    description:
      "Bayar apa-apa, senang je! Payment gateway terpercaya dengan QRIS. Bayar mudah, cepat, dan aman bersama UpinPay!",
    type: "website",
    locale: "id_ID",
    siteName: "UpinPay",
    images: [
      {
        url: process.env.NEXT_PUBLIC_LOGO_URL || "/upinpay-logo.png",
        width: 1200,
        height: 630,
        alt: "UpinPay - QRIS Payment Gateway",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "UpinPay - QRIS Payment Gateway",
    description:
      "Bayar apa-apa, senang je! Payment gateway terpercaya dengan QRIS.",
    images: [process.env.NEXT_PUBLIC_LOGO_URL || "/upinpay-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${plusJakarta.variable} ${baloo2.variable} ${poppins.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} themes={["light", "dark", "rain", "halloween"]}>
          {children}
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
