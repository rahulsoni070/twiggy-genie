import type { Metadata } from "next";
import { Baloo_2, Mukta } from "next/font/google";
import "./globals.css";

// Two fonts from an Indian type studio. Both have ₹ and Hindi letters
const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin"] });
const mukta = Mukta({ variable: "--font-mukta", subsets: ["latin"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: "Twiggy Genie",
  description: "Order food by chatting, speaking or tapping, from any AI assistant",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baloo.variable} ${mukta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}