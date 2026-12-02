import type { Metadata } from "next";
import Link from "next/link";
import { PhotosetShell } from "@/components/photoset-shell";
import { PhotoMetadata } from "@/components/photo-metadata";

export const metadata: Metadata = {
  title: "Worship",
  alternates: { canonical: "/journal/ongoing/worship" },
};

export default function Page() {
  return (
    <PhotosetShell>
<div>
    {/* Title */}
    <div className="journal-title">
      <h1>Worship</h1>
    </div>

    {/* Main horizontal image */}
    <div className="photo-layout-single">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Worship" 
        />
      </div>
    </div>

    {/* Footer */}
    <div className="journal-footer">
      <Link href="/journal" className="footer-link">← Back to Journal</Link>
      <div className="divider-line"></div>
      <span className="footer-text">Until next time.</span>
    </div>
  </div>
    </PhotosetShell>
  );
}
