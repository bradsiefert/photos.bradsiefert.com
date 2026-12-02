import type { Metadata } from "next";
import { Portfolio } from "@/components/portfolio";
import { SiteShell } from "@/components/site-shell";

const photos = [
  { src: "/portfolio/people/people-triptotulum1.jpg", alt: "Man sitting on the side of the street in Tulum, Mexico" },
  { src: "/portfolio/people/people-ourhoneymoon.jpg", alt: "Man prays at church in Granada, Nicaragua" },
  { src: "/portfolio/people/people-gtrain.jpg", alt: "People waiting for the G train at the Hoyt Schermerhorn stop in NYC" },
  { src: "/portfolio/people/people-rabbitislandschool2016.jpg", alt: "Five men in silhouette at Rabbit Island in Torch Lake Township, Michigan" },
  { src: "/portfolio/people/people-triptotulum2.jpg", alt: "Woman swimming underwater in Grand Cenote in Tulum, Mexico" },
  { src: "/portfolio/people/people-triptomaine.jpg", alt: "Man sleeping in a boat in BoothBay Harbor, Maine" },
  { src: "/portfolio/people/people-navypiertripledate.jpg", alt: "People enjoying the swings at Navy Pier in Chicago, IL" },
  { src: "/portfolio/people/people-applevscophotowalk1.jpg", alt: "Apple + VSCO photo walk" },
  { src: "/portfolio/people/people-lawrence.jpg", alt: "Portrait of Lawrence Agyei" },
  { src: "/portfolio/people/people-jimmyspencerjr.jpg", alt: "Portrait of Jimmy Spencer Jr." },
  { src: "/portfolio/people/people-gerard-moorer.jpg", alt: "Portrait of Gerard Moorer politician" },
  { src: "/portfolio/people/people-joshua-willis.jpg", alt: "Portrait of Joshua Willis" },
  { src: "/portfolio/people/people-the83rd.jpg", alt: "Portrait of Will" },
  { src: "/portfolio/people/people-djslugodocumentary1.jpg", alt: "Portrait of Will and DJ Slugo" },
  { src: "/portfolio/people/people-djslugodocumentary2.jpg", alt: "Portrait of Will and DJ Slugo" },
  { src: "/portfolio/people/people-triptosedona.jpg", alt: "Portrait of Nicole Siefert" },
  { src: "/portfolio/people/people-applepicking.jpg", alt: "Portrait of Charity Luce" },
  { src: "/portfolio/people/people-samanthiamassage.jpg", alt: "Portrait of Samanthia Omega" },
  { src: "/portfolio/people/people-triptodenver.jpg", alt: "Portrait of Matt Siefert" },
  { src: "/portfolio/people/people-wolfpackretreat2017.jpg", alt: "Portrait of Jon Colon" },
  { src: "/portfolio/people/people-theliturgistsgatheringboston.jpg", alt: "Portrait of The Liturgists, Michael Gungor and Science Mike Mchargue" },
  { src: "/portfolio/people/people-sciencemike.jpg", alt: "Portrait of Science Mike Mchargue" },
  { src: "/portfolio/people/people-lindlawfirmphotoshoot.jpg", alt: "Portrait of Lind Law Firm, Jeff Lind" },
] as const;

export const metadata: Metadata = {
  title: { absolute: "Brad Siefert / Photography" },
  alternates: { canonical: "/" },
};

export default function Page() {
  return (
    <SiteShell showArrowHint>
      <h1 className="visually-hidden">Brad Siefert Photography</h1>
      <Portfolio photos={photos} label="Portfolio photos" />
    </SiteShell>
  );
}
