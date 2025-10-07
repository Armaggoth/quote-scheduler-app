import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The metadata object allows you to define default SEO and head tags for your application.
export const metadata: Metadata = {
  title: "Daily Quote Scheduler",
  description: "Schedule quotes to your Google Calendar",
};

// This is the RootLayout component that wraps every page.
export default function RootLayout({
  children, // The 'children' prop will be the content of the active page (e.g., page.tsx).
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
