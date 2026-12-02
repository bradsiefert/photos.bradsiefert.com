import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDotsIcon, ImagesIcon, CropIcon, CameraIcon, ApertureIcon } from "@/components/icons";
import { PhotosetShell } from "@/components/photoset-shell";
import { PhotoMetadata } from "@/components/photo-metadata";

export const metadata: Metadata = {
  title: "The 83rd",
  alternates: { canonical: "/journal/2012/the-83rd" },
};

export default function Page() {
  return (
    <PhotosetShell>
<div>
    {/* Title */}
    <div className="journal-title">
      <h1>The 83rd</h1>
    </div>

    {/* Metadata */}
    <div className="journal-metadata">
      <div className="metadata-item">
        <div className="metadata-header">
          <CalendarDotsIcon size={16} weight="regular" />
          <span className="metadata-label">dates</span>
        </div>
        <div className="metadata-value">OCT 19 2012</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <ImagesIcon size={16} weight="regular" />
          <span className="metadata-label">shot</span>
        </div>
        <div className="metadata-value">???</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <CropIcon size={16} weight="regular" />
          <span className="metadata-label">edited</span>
        </div>
        <div className="metadata-value">225</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <CameraIcon size={16} weight="regular" />
          <span className="metadata-label">camera</span>
        </div>
        <div className="metadata-value">Nikon D600</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <ApertureIcon size={16} weight="regular" />
          <span className="metadata-label">Lenses</span>
        </div>
        <div className="metadata-value">50mm</div>
      </div>
    </div>

    {/* Main horizontal image */}
    <div className="photo-layout-single">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="The 83rd" 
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
