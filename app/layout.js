import "./globals.css";

export const metadata = {
  title: "ScratchCrate",
  description: "Discover one random hip-hop or rap album every day.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
