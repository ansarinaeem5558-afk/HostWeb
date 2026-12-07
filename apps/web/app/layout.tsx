import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "HostWeb — Ship without limits", description: "A clear, powerful home for every deployment." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
