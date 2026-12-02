import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDotsIcon, ImagesIcon, CropIcon, CameraIcon, ApertureIcon } from "@/components/icons";
import { PhotosetShell } from "@/components/photoset-shell";
import { PhotoMetadata } from "@/components/photo-metadata";

export const metadata: Metadata = {
  title: "Upper Peninsula of Michigan",
  alternates: { canonical: "/journal/2020/upper-peninsula-of-michigan" },
};

export default function Page() {
  return (
    <PhotosetShell>
<div>
    {/* Title */}
    <div className="journal-title">
      <h1>Upper Peninsula of Michigan</h1>
    </div>

    {/* Metadata */}
    <div className="journal-metadata">
      <div className="metadata-item">
        <div className="metadata-header">
          <CalendarDotsIcon size={16} weight="regular" />
          <span className="metadata-label">dates</span>
        </div>
        <div className="metadata-value">SEP 13-23 2020</div>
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
        <div className="metadata-value">350</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <CameraIcon size={16} weight="regular" />
          <span className="metadata-label">camera</span>
        </div>
        <div className="metadata-value">SONY A7RIII</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <ApertureIcon size={16} weight="regular" />
          <span className="metadata-label">Lenses</span>
        </div>
        <div className="metadata-value">40mm</div>
      </div>
    </div>

    {/* Main horizontal image */}
    <div className="photo-layout-single">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Upper Peninsula of Michigan" 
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
