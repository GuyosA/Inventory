import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PostFlow - Social Media Publisher",
  description: "Publish to all your social media platforms from one place",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  );
}
