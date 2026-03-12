import type { Metadata } from "next";
import "./globals.css"; // Tailwind globals
import { Poppins } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { AnalysisProvider } from "@/context/AnalysisContext";
import GlobalAnalysisProgress from "@/components/features/analyse/GlobalAnalysisProgress";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["100", "200", "400", "500", "600", "700", "800", "900"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Court Vision",
  description: "Every Move, In Focus",
};

import { Toaster } from "@/components/ui/sonner";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${poppins.variable} font-poppins antialiased`}>
        {/* Protected Routes */}
        <AuthProvider>
          <AnalysisProvider>
            {children}
            <Toaster position="bottom-right" richColors />
            <GlobalAnalysisProgress />
          </AnalysisProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
