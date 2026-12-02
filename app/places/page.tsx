import type { Metadata } from "next";
import { Portfolio } from "@/components/portfolio";
import { SiteShell } from "@/components/site-shell";

const photos = [
  { src: "/portfolio/places/places-triptowashington1.jpg", alt: "Nicole at the beach in La Push, Washington" },
  { src: "/portfolio/places/places-summerjourneys2013-yellowstonefalls.jpg", alt: "Yellowstone Falls at sunset" },
  { src: "/portfolio/places/places-summerjourneyswestcoasttrip2.jpg", alt: "Matilija Dam near Ojai, CA" },
  { src: "/portfolio/places/places-saintjohnevangelicallutheranchurch.jpg", alt: "Saint John Evangelical Lutheran Church in Auburn, Wisconsin" },
  { src: "/portfolio/places/places-summerjourneyswestcoasttrip1.jpg", alt: "Waves crash at Sunset Cliffs" },
  { src: "/portfolio/places/places-ourhoneymoon1.jpg", alt: "Volcan Concepcion in Lake Nicaragua on Ometepe island" },
  { src: "/portfolio/places/places-ourhoneymoon2.jpg", alt: "Sunset kayaker in Ometepe, Nicaragua" },
  { src: "/portfolio/places/places-ourhoneymoon3.jpg", alt: "Firey sunset in Ometepe, Nicaragua" },
  { src: "/portfolio/places/places-summerjourneystetonstrip.jpg", alt: "Staring at the mountains" },
  { src: "/portfolio/places/places-triptosedona.jpg", alt: "Nicole at Cathedral Rock in Sedona, AZ" },
  { src: "/portfolio/places/places-triptowashington2.jpg", alt: "Nicole at Lake Crescent in Olympic National Park near Olympia, Washington" },
  { src: "/portfolio/places/places-triptowashington3.jpg", alt: "Nicole at Hoh Rainforest in Olympic National Park near Olympia, Washington" },
  { src: "/portfolio/places/places-mortonarboretum.jpg", alt: "Lush greens at Morton Arboretum" },
  { src: "/portfolio/places/places-2016wolfpackretreat1.jpg", alt: "Sunset at Saugatuck Dunes State Park" },
  { src: "/portfolio/places/places-applepickingwithfriends.jpg", alt: "Honeycrisp apples at Cody's Farm & Orchard near Marengo, Illinois" },
  { src: "/portfolio/places/places-archesnationalpark2.jpg", alt: "Nicole at Balance Rock, Arches National Park" },
  { src: "/portfolio/places/places-rabbitislandschool2016-1.jpg", alt: "Driving a boat to Rabbit Island in Torch Lake Township, Michigan" },
  { src: "/portfolio/places/places-triptomiami3.jpg", alt: "Fisherman at sunset in Key Biscayne near Miami, Florida" },
  { src: "/portfolio/places/places-2016wolfpackretreat2.jpg", alt: "Sunset at Lake Michigan near Saugatuck, Michigan" },
  { src: "/portfolio/places/places-nyetriptothestunkelfarm.jpg", alt: "Snowy, rural road at Blue hour near Magnolia, Illinois" },
  { src: "/portfolio/places/places-bearlakecolorado.jpg", alt: "Sunset panorama at Bear Lake in Rocky Mountain National Park" },
  { src: "/portfolio/places/places-archesnationalpark3.jpg", alt: "Sunset at Delicate Arch in Arches National Park" },
  { src: "/portfolio/places/places-archesnationalpark4.jpg", alt: "The Milky Way at Delicate Arch in Arches National Park" },
  { src: "/portfolio/places/places-archesnationalpark1.jpg", alt: "The Milky Way at Delicate Arch in Arches National Park" },
  { src: "/portfolio/places/places-rabbitislandschool2016-3.jpg", alt: "Rabbit Island in Torch Lake Township, Michigan" },
  { src: "/portfolio/places/places-rabbitislandschool2016-5.jpg", alt: "The Northern Lights at Rabbit Island in Torch Lake Township, Michigan" },
  { src: "/portfolio/places/places-summerjourneys2013-cowboycafe.jpg", alt: "Long exposure at Cowboy Cafe in Dubios, Wyoming" },
  { src: "/portfolio/places/places-goodbyelogansquare2.jpg", alt: "Long exposure of The Logan Theatre in Chicago, Illinois" },
  { src: "/portfolio/places/places-bankofamerica-specialolympicsshoot2.jpg", alt: "Bank of America & Special Olympics" },
  { src: "/portfolio/places/places-bankofamerica-specialolympicsshoot4.jpg", alt: "Bank of America & Special Olympics" },
  { src: "/portfolio/places/places-bankofamerica-specialolympicsshoot1.jpg", alt: "Bank of America & Special Olympics" },
  { src: "/portfolio/places/places-bankofamerica-specialolympicsshoot5.jpg", alt: "Bank of America & Special Olympics" },
  { src: "/portfolio/places/places-peaceonearth.jpg", alt: "Long exposure of 'Peace' lights at Country Evangelical Covenant Church in Campton Hills, Illinois" },
  { src: "/portfolio/places/places-theloopchicago1.jpg", alt: "The Flamingo by Alexander Calder in Chicago, Illinois" },
  { src: "/portfolio/places/places-fromdusktildarkinstameet.jpg", alt: "Long exposure of Wells Street Bridge in Chicago, Illinois" },
  { src: "/portfolio/places/places-goodbyelogansquare1.jpg", alt: "Blue hour long exposure of The Logan Theatre in Chicago, Illinois" },
  { src: "/portfolio/places/places-theloopchicago2.jpg", alt: "The Berghoff Restaurant sign in Chicago, Illinois" },
  { src: "/portfolio/places/places-dcweekendtrip.jpg", alt: "Work sign in Washington, DC" },
  { src: "/portfolio/places/places-triptomiami1.jpg", alt: "Here sign in Wynwood Walls in Miami, Florida" },
  { src: "/portfolio/places/places-earlybirdnycdaytrip.jpg", alt: "Nice graffiti in New York City, New York" },
] as const;

export const metadata: Metadata = {
  title: "Places",
  alternates: { canonical: "/places" },
};

export default function Page() {
  return (
    <SiteShell showArrowHint>
      <h1 className="visually-hidden">Places</h1>
      <Portfolio photos={photos} label="Places photos" />
    </SiteShell>
  );
}
