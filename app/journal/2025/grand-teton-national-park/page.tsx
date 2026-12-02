import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDotsIcon, ImagesIcon, CropIcon, CameraIcon, ApertureIcon } from "@/components/icons";
import { PhotosetShell } from "@/components/photoset-shell";
import { PhotoMetadata } from "@/components/photo-metadata";

export const metadata: Metadata = {
  title: "Grand Teton National Park",
  alternates: { canonical: "/journal/2025/grand-teton-national-park" },
};

export default function Page() {
  return (
    <PhotosetShell>
<div>
    {/* Title */}
    <div className="journal-title">
      <h1>Grand Teton National Park</h1>
    </div>

    {/* Metadata */}
    <div className="journal-metadata">
      <div className="metadata-item">
        <div className="metadata-header">
          <CalendarDotsIcon size={16} weight="regular" />
          <span className="metadata-label">dates</span>
        </div>
        <div className="metadata-value">MAY 18-21 2025</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <ImagesIcon size={16} weight="regular" />
          <span className="metadata-label">shot</span>
        </div>
        <div className="metadata-value">2115</div>
      </div>
      <div className="metadata-item">
        <div className="metadata-header">
          <CropIcon size={16} weight="regular" />
          <span className="metadata-label">edited</span>
        </div>
        <div className="metadata-value">250</div>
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
        <div className="metadata-value">15mm, 24-70mm, 70-200mm</div>
      </div>
    </div>

    {/* Main horizontal image */}
    <div className="photo-layout-single">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
    </div>

    {/* Story Section */}
    <div className="journal-text-section">
      <div className="section-divider">
        <div className="divider-line"></div>
        <span className="section-label">STORY</span>
        <div className="divider-line"></div>
      </div>
      <div className="text-content">
        <p>Rwanda is the land of a thousand hills. That was one of the first things our guide Abou shared when he picked us up from Kigali airport. This was the beginning of a two week adventure in Africa filled with wildlife sightings from silverback mountain gorilla treks in Rwanda to Serengeti game drives in Tanzania afterwards.</p>
        
        <p>Mike Davidson, a former colleague from Twitter, and his wife Chelan were the ones behind the entire trip. Mike had been planning a trip to Africa and invited a few folks. My sister and I had long been considering a trip to Africa and this opportunity came at the perfect time. After some coordination—as well as buying appropriate gear and getting a few vaccines—the trip was set for six of us to meet in Rwanda. Our friends Jen and Sana would join us later.</p>
      </div>
      <div className="text-divider"></div>
    </div>

    {/* Two landscape images */}
    <div className="photo-layout-landscape-2">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
    </div>

    {/* Single landscape image */}
    <div className="photo-layout-single">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
    </div>

    {/* Three landscape images */}
    <div className="photo-layout-landscape-3">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
    </div>

    {/* Text Section */}
    <div className="journal-text-section">
      <div className="section-divider">
        <div className="divider-line"></div>
        <span className="section-label">In The Valley</span>
        <div className="divider-line"></div>
      </div>
      <div className="text-content">
        <p>Rwanda is the land of a thousand hills. That was one of the first things our guide Abou shared when he picked us up from Kigali airport. This was the beginning of a two week adventure in Africa filled with wildlife sightings from silverback mountain gorilla treks in Rwanda to Serengeti game drives in Tanzania afterwards.</p>
        
        <p>Mike Davidson, a former colleague from Twitter, and his wife Chelan were the ones behind the entire trip. Mike had been planning a trip.</p>
      </div>
      <div className="text-divider"></div>
    </div>

    {/* Grid layout 2x2 */}
    <div className="photo-layout-grid-2x2">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-portrait">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
    </div>

    {/* Text Section */}
    <div className="journal-text-section">
      <div className="section-divider">
        <div className="divider-line"></div>
        <span className="section-label">In The Valley</span>
        <div className="divider-line"></div>
      </div>
      <div className="text-content">
        <p>Rwanda is the land of a thousand hills. That was one of the first things our guide Abou shared when he picked us up from Kigali airport. This was the beginning of a two week adventure in Africa filled with wildlife sightings from silverback mountain gorilla treks in Rwanda to Serengeti game drives in Tanzania afterwards.</p>
        
        <p>Mike Davidson, a former colleague from Twitter, and his wife Chelan were the ones behind the entire trip. Mike had been planning a trip.</p>
      </div>
      <div className="text-divider"></div>
    </div>

    {/* Two portrait images */}
    <div className="photo-layout-portrait-2">
      <div className="photo-item photo-portrait">
        <PhotoMetadata 
          imageSrc="/portfolio/people/people-wolfpackretreat2017.jpg" 
          imageAlt="Portrait" 
        />
      </div>
      <div className="photo-item photo-portrait">
        <PhotoMetadata 
          imageSrc="/portfolio/people/people-wolfpackretreat2017.jpg" 
          imageAlt="Portrait" 
        />
      </div>
    </div>

    {/* Grid layout 3x4 */}
    {/* <div className="photo-layout-grid-3x4">
      <div className="photo-item photo-landscape">
        <img src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Grand Teton National Park" />
      </div>
      <div className="photo-item photo-landscape">
        <img src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Grand Teton National Park" />
      </div>
      <div className="photo-item photo-portrait">
        <img src="/portfolio/people/people-wolfpackretreat2017.jpg" alt="Portrait" />
      </div>
      <div className="photo-item photo-portrait">
        <img src="/portfolio/people/people-wolfpackretreat2017.jpg" alt="Portrait" />
      </div>
      <div className="photo-item photo-portrait">
        <img src="/portfolio/people/people-wolfpackretreat2017.jpg" alt="Portrait" />
      </div>
    </div> */}

    {/* Two landscape images */}
    <div className="photo-layout-landscape-2">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
    </div>

    {/* Three landscape images */}
    <div className="photo-layout-landscape-3">
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
      <div className="photo-item photo-landscape">
        <PhotoMetadata 
          imageSrc="/portfolio/places/places-summerjourneystetonstrip.jpg" 
          imageAlt="Grand Teton National Park" 
        />
      </div>
    </div>

    {/* Three portrait images */}
    <div className="photo-layout-portrait-3">
      <div className="photo-item photo-portrait">
        <PhotoMetadata 
          imageSrc="/portfolio/people/people-wolfpackretreat2017.jpg" 
          imageAlt="Portrait" 
        />
      </div>
      <div className="photo-item photo-portrait">
        <PhotoMetadata 
          imageSrc="/portfolio/people/people-wolfpackretreat2017.jpg" 
          imageAlt="Portrait" 
        />
      </div>
      <div className="photo-item photo-portrait">
        <PhotoMetadata 
          imageSrc="/portfolio/people/people-wolfpackretreat2017.jpg" 
          imageAlt="Portrait" 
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
