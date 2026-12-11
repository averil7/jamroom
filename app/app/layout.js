import "./globals.css";
export const metadata = { title: "Jamroom — putar musik bareng", authors: [{ name: "Rayhan" }], description: "Buat room, bagikan kode, dan susun playlist bersama." };
export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
