import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDotsIcon, ImagesIcon, CropIcon, CameraIcon } from "@/components/icons";
import { PhotosetShell } from "@/components/photoset-shell";
import { PhotoMetadata } from "@/components/photo-metadata";

export const metadata: Metadata = {
  title: "4th of July",
  alternates: { canonical: "/journal/2021/4th-of-july" },
};

export default function Page() {
  return (
    <PhotosetShell>
<div>
    {/* Title */}
    <div className="journal-title">
      <h1>4th of July</h1>
    </div>

    {/* Metadata */}
    <div className="journal-metadata">
      <div className="metadata-item">
        <div className="metadata-header">
          <CalendarDotsIcon size={16} weight="regular" />
          <span className="metadata-label">dates</span>
        </div>
        <div className="metadata-value">JUL 3-5 2021</div>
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
        <div className="metadata-value">65</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <CameraIcon size={16} weight="regular" />
          <span className="metadata-label">camera</span>
        </div>
        <div className="metadata-value">iPhone 13 Pro Max</div>
      </div>
    </div>

    {/* Main horizontal image */}
    <div className="photo-layout-single">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="4th of July" 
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
