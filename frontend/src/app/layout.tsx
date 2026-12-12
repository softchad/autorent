import { Archivo } from "next/font/google";
import "./globals.css";
import Layout from "@/app/components/Layout";
import ClientProvider from "@/app/components/ClientProvider";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import AuthGuard from "./providers/AuthGuard";
import { CustomerAuthProvider } from "./providers/CustomerAuthProvider";
import { palette } from "./theme";

// Kintamas plotis: platesnės antraštės ir siauresni skaičiai iš to paties šrifto.
const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

// ClientProvider pirmas: AuthGuard ir Layout skaito Redux būseną.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="lt" className={archivo.variable} style={{ backgroundColor: palette.page }}>
      {/* Fonas nurodytas tiesiogiai, kad kraunantis CSS nesimatytų balto ekrano. */}
      <body style={{ backgroundColor: palette.page }} className="font-sans antialiased">
        <ClientProvider>
          <CustomerAuthProvider>
            <AuthGuard>
              <Layout>{children}</Layout>
            </AuthGuard>
          </CustomerAuthProvider>
        </ClientProvider>
      </body>
    </html>
  );
}
