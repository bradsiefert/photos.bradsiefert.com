import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { SiteImage } from "@/components/site-image";

export const metadata: Metadata = {
  title: "About",
  alternates: { canonical: "/about" },
};

export default function Page() {
  return (
    <SiteShell>
<div className="content page-fade">
    <div className="about-layout">
      <div className="about-copy">
        <h1>About</h1>
        <h2>Bio</h2>
        <p className="block-gap">
          Hello 👋, I'm a Chicago-based photographer and <a target="_blank" rel="noopener noreferrer" href="https://bradsiefert.com">Design Engineer ↗</a>. I custom built this site as a labor of love. I'm experienced shooting portraits, landscapes, travel, and long-exposure photography. I shoot instant film to keep analog alive. My headshot was taken by my daughter on her 1st day of kintergarten. I had to straighten the photo in post, a lot. 😅
        </p>

        

        <h2>Contributed to</h2>
        <p className="block-gap">
          Special Olympics, Block Club Chicago, Chicago Tribune, Complex, The Red Bulletin, North Park University, Red Letter Christians, Relevant Magazine, The FADER, Vibe, Christianity Today
        </p>

        <h2>Elsewhere</h2>
        <ul className="plain-list">
          <li><strong>BLUESKY:</strong> <a rel="me" href="https://bsky.app/profile/bradsiefert.bsky.social">@bradsiefert</a></li>
          <li><strong>INSTAGRAM:</strong> <a target="_blank" rel="noopener noreferrer" href="https://instagram.com/bradsiefert/">@bradsiefert</a></li>
        </ul>
      </div>

      <div className="about-photo">
        <SiteImage src="/images/headshot.jpg" alt="Brad Siefert Headshot" />
      </div>
    </div>
  </div>
    </SiteShell>
  );
}
