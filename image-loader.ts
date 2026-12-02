"use client";

type LoaderProps = {
  src: string;
  width: number;
  quality?: number;
};

export default function netlifyImageLoader({ src, width, quality }: LoaderProps): string {
  if (process.env.NODE_ENV === "development") {
    return `${src}?w=${width}`;
  }

  const params = new URLSearchParams({
    url: src,
    w: String(width),
    q: String(quality ?? 81),
  });

  return `/.netlify/images?${params.toString()}`;
}
