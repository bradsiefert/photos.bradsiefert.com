"use client";

import { useEffect, useRef, useState } from "react";
import {
  ApertureIcon,
  CalendarDotsIcon,
  CameraIcon,
  CameraRotateIcon,
  CylinderIcon,
  FilmStripIcon,
  ImagesIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { SiteImage } from "@/components/site-image";

type PhotoDetails = {
  date?: string;
  camera?: string;
  lens?: string;
  aperture?: string;
  shutter?: string;
  iso?: string;
};

type PhotoMetadataProps = {
  imageSrc: string;
  imageAlt: string;
  metadata?: PhotoDetails;
};

const sampleDetails = {
  date: "2025-05-19",
  camera: "SONY A7RIII",
  lens: "70-200mm",
  aperture: "f/6.3",
  shutter: "160th",
  iso: "200",
} as const;

function resolveSrc(src: string) {
  if (!src.startsWith("@/")) {
    return src;
  }
  const withoutAlias = src.slice(2);
  return withoutAlias.startsWith("/") ? withoutAlias : `/${withoutAlias}`;
}

export function PhotoMetadata({ imageSrc, imageAlt, metadata = {} }: PhotoMetadataProps) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [fadingIn, setFadingIn] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const showButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const details = { ...sampleDetails, ...metadata };
  const src = resolveSrc(imageSrc);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open && !closing) {
      closeButtonRef.current?.focus();
    }
  }, [open, closing]);

  useEffect(() => {
    if (!open && restoreFocus.current) {
      showButtonRef.current?.focus();
      restoreFocus.current = false;
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current);
      }
    };
  }, []);

  function close() {
    restoreFocus.current = true;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      if (hovered) {
        setFadingIn(true);
        window.setTimeout(() => setFadingIn(false), 300);
      }
    }, 250);
  }

  const buttonClass = [
    "metadata-button",
    hovered && !open ? "is-visible" : "",
    fadingIn ? "is-fading-in" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className="photo-metadata-wrapper"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <SiteImage src={src} alt={imageAlt} className="metadata-photo" />
      {open ? (
        <div className={closing ? "metadata-overlay is-closing" : "metadata-overlay"}>
          <button
            type="button"
            className="metadata-close-button"
            onClick={close}
            aria-label="Close metadata"
            ref={closeButtonRef}
          >
            <XCircleIcon size={16} weight="regular" />
          </button>
          <div className="metadata-content">
            <Detail icon={<CalendarDotsIcon size={12} weight="regular" />} label="date" value={details.date} />
            <Detail icon={<CameraIcon size={12} weight="regular" />} label="camera" value={details.camera} />
            <Detail icon={<CylinderIcon size={12} weight="regular" />} label="Lens" value={details.lens} />
            <Detail icon={<ApertureIcon size={12} weight="regular" />} label="Aperture" value={details.aperture} />
            <Detail icon={<CameraRotateIcon size={12} weight="regular" />} label="shutter" value={details.shutter} />
            <Detail icon={<FilmStripIcon size={12} weight="regular" />} label="ISO" value={details.iso} />
          </div>
        </div>
      ) : (
        <button
          type="button"
          className={buttonClass}
          onClick={() => setOpen(true)}
          onFocus={(event) => {
            if (restoreFocus.current) {
              return;
            }
            if (event.currentTarget.matches(":focus-visible")) {
              setOpen(true);
            }
          }}
          ref={showButtonRef}
          aria-label="Show photo metadata"
        >
          <ImagesIcon size={24} weight="regular" />
        </button>
      )}
    </div>
  );
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="metadata-item">
      <div className="metadata-header">
        {icon}
        <span className="metadata-label">{label}</span>
      </div>
      <div className="metadata-value">{value}</div>
    </div>
  );
}
