import "./globals.css";
export const metadata = {
  title: "GymFlow · Iron Club",
  description:
    "Manage your club, register members and try out renewals in a private gym demo.",
  icons: { icon: "/favicon.svg" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
