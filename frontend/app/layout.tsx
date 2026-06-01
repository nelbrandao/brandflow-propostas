import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "BrandFlow Propostas | N.H. Brandão Advocacia",
  description: "Sistema interno de elaboração e gestão de propostas de honorários advocatícios.",
  icons: { apple: "/logo-nhb-transparent.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1F3864",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { fontFamily: "Calibri, Arial, sans-serif", fontSize: "14px" },
            success: { style: { borderLeft: "4px solid #2E75B6" } },
            error:   { style: { borderLeft: "4px solid #C0392B" } },
          }}
        />
        {children}
      </body>
    </html>
  );
}
