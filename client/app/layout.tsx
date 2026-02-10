import type { Metadata } from "next";
import "./globals.css"; // Tailwind globals
import { Poppins } from "next/font/google";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["100", "200", "400", "500", "600", "700", "800", "900"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Court Vision",
  description: "Every Move, In Focus",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body
        className={`${poppins.variable} font-poppins antialiased h-full`}
      >
        {children}
      </body>
    </html>
  );
}
