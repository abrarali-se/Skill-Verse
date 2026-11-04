"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";

import { Brand } from "@/components/shared/brand";
import { useLanding } from "./landing-provider";

const SOLID_RECT = "M0 0H100V100H0Z";

/**
 * Draws a full-screen rectangle with an oval hole cut out of it. `progress` takes
 * the oval from just below the screen to larger than the screen.
 */
function curtainPath(progress: number, aspect: number) {
  const startRx = aspect < 1 ? 48 : 30;
  const startRy = startRx * aspect * 0.62;
  const rx = gsap.utils.interpolate(startRx, 135, progress);
  const ry = gsap.utils.interpolate(startRy, 135, progress);
  const cy = gsap.utils.interpolate(100 + startRy + 2, 30, progress);
  const left = 50 - rx;

  return `${SOLID_RECT}M${left} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

export function Preloader() {
  const { ready, markReady } = useLanding();
  const [finished, setFinished] = useState(ready);
  const rootRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<SVGPathElement>(null);
  const frontRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (ready) return;

    const context = gsap.context(() => {
      const aspect = window.innerWidth / window.innerHeight;
      const timeline = gsap.timeline({ onComplete: () => setFinished(true) });

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        timeline.to(rootRef.current, { opacity: 0, duration: 0.25, delay: 0.3, onStart: markReady });
        return;
      }

      const front = { progress: 0 };
      const back = { progress: 0 };
      const openOval = (target: { progress: number }, path: SVGPathElement | null) => ({
        progress: 1,
        duration: 1.35,
        ease: "power3.inOut",
        onUpdate: () => path?.setAttribute("d", curtainPath(target.progress, aspect)),
      });

      timeline
        .to(logoRef.current, { opacity: 0, y: -14, scale: 0.97, duration: 0.45, ease: "power2.in", delay: 0.85 })
        // The deep layer opens first, showing a brand-coloured oval as it rises.
        .to(front, openOval(front, frontRef.current), "-=0.05")
        // The brand layer follows just behind and reveals the page.
        .to(back, openOval(back, backRef.current), "<+=0.17")
        .call(markReady, undefined, "<+=0.55");
    });

    return () => context.revert();
    // The intro runs once, for the page load that mounted it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (finished) return null;

  return (
    <div aria-hidden="true" className="fixed inset-0 z-[100]" data-preloader ref={rootRef}>
      <noscript>
        <style>{"[data-preloader]{display:none}"}</style>
      </noscript>

      <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        <path className="fill-(--primary-solid)" d={SOLID_RECT} fillRule="evenodd" ref={backRef} />
        <path className="fill-(--deep-2)" d={SOLID_RECT} fillRule="evenodd" ref={frontRef} />
      </svg>

      <div className="absolute inset-0 grid place-items-center">
        {/* GSAP animates the outer box. The entrance animation's fill would override it on the same element. */}
        <div ref={logoRef}>
          <div className="animate-in fade-in zoom-in-95 duration-700 ease-out">
            <div className="scale-[1.6] sm:scale-[2]">
              <Brand light />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
