import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GrandX — Palestine's home of competitive gaming",
  description:
    "Join tournaments, train at GX Academy and meet the community at live events. Solo or with your team.",
  applicationName: "GrandX",
  openGraph: {
    title: "GrandX — Palestine's home of competitive gaming",
    description: "Join tournaments, train at GX Academy and meet the community at live events.",
    locale: "ar_PS",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
