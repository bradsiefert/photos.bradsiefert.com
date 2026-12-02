import type { Metadata } from "next";
import localFont from "next/font/local";
import { NavStateProvider } from "@/components/nav-state";
import "@/css/site.css";
import "@/css/portfolio.css";
import "@/css/photoset.css";
import "@/css/journal.css";
import "@/css/photo-metadata.css";

const sfm = localFont({
  src: [
    { path: "../fonts/SFM-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/SFM-Heavy.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-sfm",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://photos.bradsiefert.com"),
  title: {
    default: "Brad Siefert / Photography",
    template: "%s / Brad Siefert",
  },
  description:
    "I'm a Chicago-based photographer and Product Designer experienced in portraits, landscapes, travel, long-exposure, and instant film photography.",
  openGraph: {
    images: ["https://photos.bradsiefert.com/sharing-tile.jpg"],
  },
  icons: { icon: "/favicon.png" },
  manifest: "/site.webmanifest",
};

const darkModeScript = `(function(){try{var stored=localStorage.getItem("dark-mode");var dark=stored===null?window.matchMedia("(prefers-color-scheme: dark)").matches:stored==="true";if(dark)document.documentElement.setAttribute("dark-mode","");}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sfm.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: darkModeScript }} />
      </head>
      <body>
        <NavStateProvider>{children}</NavStateProvider>
      </body>
    </html>
  );
}
