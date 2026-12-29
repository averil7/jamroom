import "./globals.css";
import { LangMeta } from "@/components/lang";
export const metadata = { authors: [{ name: "Rayhan" }], description: "Create a room, share the code, and hear the same song at the same second." };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&display=swap" rel="stylesheet" />
      </head>
      <body><LangMeta />{children}</body>
    </html>
  );
}
