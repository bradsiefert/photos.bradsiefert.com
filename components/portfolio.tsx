"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SiteImage } from "@/components/site-image";

export type PortfolioPhoto = {
  src: string;
  alt: string;
};

type PortfolioProps = {
  photos: readonly PortfolioPhoto[];
  label: string;
};

export function Portfolio({ photos, label }: PortfolioProps) {
  const count = photos.length;
  const slides = [photos[count - 1], ...photos, photos[0]];
  const [position, setPosition] = useState(1);
  const [animate, setAnimate] = useState(true);
  const [ready, setReady] = useState(false);
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState(0);
  const [wide, setWide] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef(1);
  const animatingRef = useRef(false);
  const dragRef = useRef<{ x: number; y: number; t: number; dx: number; scrolling: boolean | null } | null>(null);
  const moveRef = useRef<(direction: 1 | -1) => void>(() => {});

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const wideQuery = window.matchMedia("(min-width: 1024px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const measure = () => {
      if (viewport) {
        setWidth(viewport.clientWidth);
      }
      setWide(wideQuery.matches);
    };
    const syncMotion = () => setReducedMotion(motionQuery.matches);
    measure();
    syncMotion();
    const observer = new ResizeObserver(measure);
    if (viewport) {
      observer.observe(viewport);
    }
    wideQuery.addEventListener("change", measure);
    motionQuery.addEventListener("change", syncMotion);
    return () => {
      observer.disconnect();
      wideQuery.removeEventListener("change", measure);
      motionQuery.removeEventListener("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    function onKeyUp(event: KeyboardEvent) {
      if (!window.matchMedia("(min-width: 1024px)").matches || animatingRef.current) {
        return;
      }
      if (event.key === "ArrowRight") {
        moveRef.current(1);
      } else if (event.key === "ArrowLeft") {
        moveRef.current(-1);
      }
    }
    document.addEventListener("keyup", onKeyUp);
    return () => document.removeEventListener("keyup", onKeyUp);
  }, []);

  function commit(next: number, withAnimation: boolean) {
    positionRef.current = next;
    setAnimate(withAnimation);
    setPosition(next);
  }

  function move(direction: 1 | -1) {
    if (animatingRef.current) {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = positionRef.current + direction;
    if (reduced) {
      const landed = next <= 0 ? count : next > count ? 1 : next;
      commit(landed, false);
      return;
    }
    animatingRef.current = true;
    commit(next, true);
  }

  moveRef.current = move;

  function onTransitionEnd(event: React.TransitionEvent<HTMLDivElement>) {
    if (event.target !== trackRef.current || event.propertyName !== "transform") {
      return;
    }
    animatingRef.current = false;
    const current = positionRef.current;
    if (current === 0) {
      commit(count, false);
    } else if (current === count + 1) {
      commit(1, false);
    }
  }

  function markReady(images: NodeListOf<HTMLImageElement>) {
    let pending = images.length;
    if (pending === 0) {
      setReady(true);
      return;
    }
    const done = () => {
      pending -= 1;
      if (pending <= 0) {
        setReady(true);
      }
    };
    images.forEach((image) => {
      if (image.complete) {
        done();
        return;
      }
      image.addEventListener("load", done, { once: true });
      image.addEventListener("error", done, { once: true });
    });
  }

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }
    markReady(viewport.querySelectorAll<HTMLImageElement>(".portfolio-slide:not(.portfolio-slide-clone) img"));
  }, [count]);

  function onTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1 || !window.matchMedia("(min-width: 1024px)").matches) {
      return;
    }
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    dragRef.current = { x: touch.pageX, y: touch.pageY, t: Date.now(), dx: 0, scrolling: null };
  }

  function onTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    const gesture = dragRef.current;
    const touch = event.touches[0];
    if (!gesture || !touch) {
      return;
    }
    const dx = touch.pageX - gesture.x;
    const dy = touch.pageY - gesture.y;
    if (gesture.scrolling === null) {
      gesture.scrolling = Math.abs(dy) > Math.abs(dx);
    }
    if (gesture.scrolling) {
      return;
    }
    gesture.dx = dx;
    setAnimate(false);
    setDrag(dx);
  }

  function onTouchEnd() {
    const gesture = dragRef.current;
    dragRef.current = null;
    if (!gesture || gesture.scrolling) {
      setDrag(0);
      setAnimate(true);
      return;
    }
    const elapsed = Date.now() - gesture.t;
    const distance = Math.abs(gesture.dx);
    const advance = (elapsed < 550 && distance > 50) || distance > width / 2;
    setDrag(0);
    setAnimate(true);
    if (!advance) {
      return;
    }
    move(gesture.dx < 0 ? 1 : -1);
  }

  const trackClass = animate && !reducedMotion ? "portfolio-track is-animated" : "portfolio-track";

  return (
    <div className={ready ? "portfolio portfolio-ready" : "portfolio"}>
      <section className="portfolio-slider" aria-label="Portfolio photo carousel">
        <div
          className="portfolio-viewport"
          ref={viewportRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
        >
          <div
            className={trackClass}
            ref={trackRef}
            onTransitionEnd={onTransitionEnd}
            style={{ transform: `translate3d(${-position * width + drag}px, 0, 0)` }}
          >
            {slides.map((photo, index) => {
              const clone = index === 0 || index === slides.length - 1;
              const realIndex = clone ? -1 : index - 1;
              const visible = index === position;
              return (
                <div
                  className={clone ? "portfolio-slide portfolio-slide-clone" : "portfolio-slide"}
                  key={`${photo.src}-${index}`}
                  aria-hidden={clone || (wide && !visible)}
                >
                  <SiteImage
                    src={photo.src}
                    alt={clone ? "" : photo.alt}
                    preload={!clone && realIndex === 0}
                    loading="eager"
                  />
                </div>
              );
            })}
          </div>
          <button type="button" className="portfolio-arrow portfolio-arrow-prev" aria-label="Previous" onClick={() => move(-1)}>
            Previous
          </button>
          <button type="button" className="portfolio-arrow portfolio-arrow-next" aria-label="Next" onClick={() => move(1)}>
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
