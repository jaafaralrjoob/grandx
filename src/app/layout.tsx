import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GrandX — البيت الرقمي للألعاب في فلسطين",
  description:
    "اكتشف بطولات الألعاب، انضم إلى فريقك، وابنِ هويتك في مجتمع الألعاب والرياضات الإلكترونية الفلسطيني.",
  applicationName: "GrandX",
  openGraph: {
    title: "GrandX — اللعب يجمعنا",
    description: "منصة واحدة تجمع مجتمع الألعاب والرياضات الإلكترونية في فلسطين.",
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
