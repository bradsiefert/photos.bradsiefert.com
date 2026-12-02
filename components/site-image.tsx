import Image from "next/image";
import { imageDimensions } from "@/lib/image-dimensions";

type Fit = "contain" | "cover";

type SiteImageProps = {
  src: string;
  alt: string;
  preload?: boolean;
  loading?: "eager" | "lazy";
  sizes?: string;
  className?: string;
  fit?: Fit;
  onLoad?: () => void;
  onError?: () => void;
};

function dimensionsFor(src: string) {
  const size = imageDimensions[src];
  if (!size) {
    throw new Error(`Missing image dimensions for ${src}`);
  }
  return size;
}

export function SiteImage({
  src,
  alt,
  preload = false,
  loading,
  sizes,
  className,
  fit = "contain",
  onLoad,
  onError,
}: SiteImageProps) {
  const size = dimensionsFor(src);

  switch (fit) {
    case "cover":
      return (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes ?? "(max-width: 1023px) 100vw, 40vw"}
          className={className}
          preload={preload}
          loading={loading}
          onLoad={onLoad}
          onError={onError}
        />
      );
    case "contain":
      return (
        <Image
          src={src}
          alt={alt}
          width={size.width}
          height={size.height}
          sizes={sizes ?? "(max-width: 1023px) 100vw, 70vw"}
          className={className}
          preload={preload}
          loading={loading}
          onLoad={onLoad}
          onError={onError}
          style={className ? undefined : { width: "100%", height: "auto" }}
        />
      );
    default: {
      const exhaustive: never = fit;
      return exhaustive;
    }
  }
}
