import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sooner } from "@/components/ui/sonner";
import { METADATA_BASE_URL } from "@/utils/constants";
import { AuthProvider } from "@/contexts/authContext";
import { ReactQueryClientProvider } from "@/contexts/ReactQueryClientProvider";
import "@/styles/globals.css";

export const metadata = {
  title: {
    metadataBase: new URL(METADATA_BASE_URL),
    default: "Attend QR",
    template: `%s | Attend QR`,
  },
  description: "Just Scan & Attend",
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`antialiased`}>
        <ReactQueryClientProvider>
          <AuthProvider>{children}</AuthProvider>
        </ReactQueryClientProvider>
        <Toaster />
        <Sooner
          // position="bottom-right"
          richColors
          closeButton
        />
      </body>
    </html>
  );
}
