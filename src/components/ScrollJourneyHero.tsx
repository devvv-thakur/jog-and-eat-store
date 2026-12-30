import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';

interface ScrollJourneyHeroProps {
  onDiscoverStory: (event?: React.MouseEvent) => void;
  onEnterMenu: (event?: React.MouseEvent) => void;
  requestedStep?: number | null;
  onStepHandled?: () => void;
}

const HERO_VIDEO_SRC = '/assets/aistudio/j_e_store_intro.mp4';

const SERVICES = [
  { num: '01', title: 'Healthy Meals' },
  { num: '02', title: 'Protein-Rich Food' },
  { num: '03', title: 'Fresh Salads & Bowls' },
  { num: '04', title: 'Healthy Breakfast' },
  { num: '05', title: 'Energy Drinks & Shakes' },
  { num: '06', title: 'Customised Nutrition Options' },
];

export const ScrollJourneyHero: React.FC<ScrollJourneyHeroProps> = ({
  onDiscoverStory,
  onEnterMenu,
  requestedStep = null,
  onStepHandled,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wheelLockRef = useRef(0);
  const stepRef = useRef<0 | 1>(0);
  const reverseRafRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  // 0 = Outside storefront, 1 = Inside store (services visible on edges)
  const [step, setStep] = useState<0 | 1>(0);

  const stopReverseAnim = useCallback(() => {
    if (reverseRafRef.current !== null) {
      window.cancelAnimationFrame(reverseRafRef.current);
      reverseRafRef.current = null;
    }
  }, []);

  // Forward glide: hardware-accelerated buttery playback from outside -> wide interior
  const goInside = useCallback(() => {
    stopReverseAnim();
    stepRef.current = 1;
    setStep(1);
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = 1.65;
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Fallback seek to interior if autoplay restricted
        if (video.duration) {
          video.currentTime = Math.max(0, video.duration - 0.05);
        }
      });
    }
  }, [stopReverseAnim]);

  // Reverse glide: smooth eased seek back to the exterior frame
  const goOutside = useCallback(() => {
    stopReverseAnim();
    stepRef.current = 0;
    setStep(0);
    const video = videoRef.current;
    if (!video) return;
    video.pause();

    const startTime = video.currentTime;
    if (startTime <= 0.04) {
      video.currentTime = 0;
      return;
    }

    const durationMs = 720;
    const startTs = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTs) / durationMs);
      // Cubic ease-out for smooth settling back on frame 0
      const eased = 1 - Math.pow(1 - t, 3);
      const nextTime = Math.max(0, startTime * (1 - eased));
      if (!video.seeking && Math.abs(video.currentTime - nextTime) > 0.016) {
        try {
          video.currentTime = nextTime;
        } catch {
          // Ignore seek errors
        }
      }
      if (t < 1) {
        reverseRafRef.current = window.requestAnimationFrame(tick);
      } else {
        video.currentTime = 0;
        reverseRafRef.current = null;
      }
    };

    reverseRafRef.current = window.requestAnimationFrame(tick);
  }, [stopReverseAnim]);

  // Transition cleanly to existing Menu page via global Liquid Glass Distortion Transition
  const transitionToMenu = useCallback(
    (event?: React.MouseEvent) => {
      onEnterMenu(event);
    },
    [onEnterMenu]
  );

  // Respond to header links (e.g. clicking "Our Services" or "Home")
  useEffect(() => {
    if (requestedStep === 1) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      goInside();
      onStepHandled?.();
    } else if (requestedStep === 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      goOutside();
      onStepHandled?.();
    }
  }, [requestedStep, goInside, goOutside, onStepHandled]);

  // Crisp one-scroll stepping:
  // Step 0 + scroll down -> buttery playback inside (Step 1)
  // Step 1 + scroll down -> straight to existing Menu page
  // Step 1 + scroll up   -> smoothly back outside (Step 0)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const section = sectionRef.current;
      if (!section) return;
      if (Math.abs(e.deltaY) < 12) return;

      // Only intercept wheel while user is viewing the Hero section at top
      if (window.scrollY > 40) return;

      const goingDown = e.deltaY > 0;
      const current = stepRef.current;

      // Allow normal bounce/no-op if scrolling up on initial exterior frame
      if (!goingDown && current === 0) return;

      e.preventDefault();

      const now = Date.now();
      if (now < wheelLockRef.current) return;
      wheelLockRef.current = now + 780;

      if (goingDown) {
        if (current === 0) {
          goInside();
        } else {
          transitionToMenu();
        }
      } else if (current === 1) {
        goOutside();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (window.scrollY > 40) return;
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartYRef.current === null || window.scrollY > 40) return;
      const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
      const deltaY = touchStartYRef.current - endY;
      touchStartYRef.current = null;
      if (Math.abs(deltaY) < 42) return;

      const now = Date.now();
      if (now < wheelLockRef.current) return;
      wheelLockRef.current = now + 780;

      if (deltaY > 0) {
        if (stepRef.current === 0) goInside();
        else transitionToMenu();
      } else if (stepRef.current === 1) {
        goOutside();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      stopReverseAnim();
    };
  }, [goInside, goOutside, transitionToMenu, stopReverseAnim]);

  const isInside = step === 1;

  return (
    <section
      id="hero-journey"
      ref={sectionRef}
      aria-label="Jog & Eat Store Journey"
      className="relative h-[100svh] min-h-[580px] w-full overflow-hidden bg-[#0E180B]"
    >
      {/* Full-bleed 16:9 JOG & EAT Store Walkthrough Video (center stays 100% unobstructed) */}
      <video
        ref={videoRef}
        src={HERO_VIDEO_SRC}
        muted
        playsInline
        preload="auto"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          v.pause();
          v.currentTime = 0;
        }}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Side-only feathered edge scrims — keeps the entire center shop completely bright & clear */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0E180B]/68 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[34%] min-w-[260px] bg-gradient-to-r from-[#0E180B]/74 via-[#0E180B]/34 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-[30%] min-w-[220px] bg-gradient-to-l from-[#0E180B]/68 via-[#0E180B]/28 to-transparent"
      />

      {/* === STAGE 1: OUTSIDE THE SHOP (Compact Lower-Left Translucent Glass Card — banner stays clear) === */}
      <div
        style={{
          opacity: isInside ? 0 : 1,
          transform: isInside ? 'translate3d(-24px, 0, 0)' : 'translate3d(0, 0, 0)',
          pointerEvents: isInside ? 'none' : 'auto',
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 0.36), 0 20px 52px -18px rgba(10, 18, 8, 0.48)',
        }}
        className="absolute bottom-[68px] left-4 z-10 flex w-[calc(100%-2rem)] max-w-[330px] flex-col rounded-[26px] border border-white/28 bg-[#0E180B]/26 p-5 backdrop-blur-2xl transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:bottom-[76px] sm:left-8 sm:p-6 lg:bottom-[82px] lg:left-10 lg:max-w-[350px]"
      >
        <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-[#A2E67F]">
          Jog &amp; Eat
        </p>
        <h1 className="mt-1.5 font-display text-[32px] font-bold leading-[1.04] tracking-[-0.03em] text-white sm:text-[38px]">
          Run Well. <span className="text-[#A2E67F]">Eat Well.</span>
        </h1>
        <p className="mt-2.5 text-[13.5px] leading-[1.55] text-white/90 sm:text-[14px]">
          Fuel your everyday life with fresh, wholesome and thoughtfully prepared food.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={(e) => onDiscoverStory(e)}
            className="group inline-flex items-center gap-1.5 rounded-full bg-[#2F6E1E]/92 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(47,110,30,0.8)] transition-all hover:bg-[#3A8426] whitespace-nowrap"
          >
            <span>Discover Our Story</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            type="button"
            onClick={goInside}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/28 bg-white/12 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/22 whitespace-nowrap"
          >
            <span>Step Inside</span>
            <ArrowDown className="h-3.5 w-3.5 text-[#A2E67F]" />
          </button>
        </div>
      </div>

      {/* Stage 1 Right-edge quiet actions & step indicator */}
      <div
        style={{
          opacity: isInside ? 0 : 1,
          transform: isInside ? 'translate3d(24px, 0, 0)' : 'translate3d(0, 0, 0)',
          pointerEvents: isInside ? 'none' : 'auto',
        }}
        className="absolute inset-y-0 right-0 z-10 hidden flex-col items-end justify-center gap-5 pr-8 pt-12 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:flex lg:pr-10"
      >
        <div className="text-right">
          <span className="font-mono text-xs font-semibold tracking-[0.12em] text-[#8AD469] tabular-nums">
            01 / 02
          </span>
          <p className="mt-1 text-[11px] font-medium text-white/80">Outside Store</p>
        </div>

        <button
          type="button"
          onClick={(e) => transitionToMenu(e)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0E180B]/45 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-[#8AD469] hover:text-[#8AD469] whitespace-nowrap"
        >
          <span>Enter Menu</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>

        <div className="flex flex-col items-end gap-1 text-white/75">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em]">
            Scroll once
          </span>
          <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#8AD469]" />
        </div>
      </div>

      {/* === STAGE 2: INSIDE THE SHOP (Clean left rail — center & wooden board completely unobstructed) === */}
      <div
        id="our-services"
        style={{
          opacity: isInside ? 1 : 0,
          pointerEvents: isInside ? 'auto' : 'none',
        }}
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-4 pt-14 pb-16 transition-opacity duration-500 sm:px-8 lg:px-10"
      >
        {/* Left Edge Rail: Services Headline */}
        <div
          style={{
            transform: isInside ? 'translate3d(0, 0, 0)' : 'translate3d(-28px, 0, 0)',
          }}
          className="pointer-events-auto max-w-[270px] rounded-3xl border border-white/22 bg-[#0E180B]/48 p-5 backdrop-blur-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-[300px] sm:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-[#8AD469]">
              Our Services
            </p>
            <span className="font-mono text-[10.5px] font-semibold text-white/65 tabular-nums">
              02 / 02
            </span>
          </div>
          <h2 className="mt-2 font-display text-[24px] font-bold leading-[1.08] tracking-[-0.025em] text-white sm:text-[30px] [text-wrap:balance]">
            More Than Just <span className="text-[#8AD469]">Healthy Food.</span>
          </h2>
          <p className="mt-2.5 text-[13px] leading-[1.58] text-white/82 sm:text-[14px]">
            Everything your body needs to move, recover and perform better.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={(e) => transitionToMenu(e)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2F6E1E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#3A8426] whitespace-nowrap"
            >
              <span>Enter Menu</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={goOutside}
              className="rounded-full border border-white/22 bg-white/[0.08] px-4 py-2 text-[11.5px] font-medium text-white/86 transition-colors hover:bg-white/18 whitespace-nowrap"
            >
              Back Outside
            </button>
          </div>
        </div>
      </div>

      {/* === CONTINUOUSLY MOVING SERVICES LOOP AT THE BOTTOM OF THE HERO === */}
      <div
        aria-label="Our Services ticker"
        className="hero-services-marquee-wrapper absolute inset-x-0 bottom-0 z-20 overflow-hidden border-t border-white/18 bg-[#0B150A]/36 py-3 backdrop-blur-2xl"
        style={{
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.22)',
        }}
      >
        {/* Feathered edge fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#0B150A]/65 to-transparent sm:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0B150A]/65 to-transparent sm:w-24"
        />

        {/* Dual identical half-tracks for seamless pixel-exact -50% infinite loop */}
        <div className="hero-services-marquee-track items-center">
          {[0, 1].map((dupIdx) => (
            <div
              key={dupIdx}
              aria-hidden={dupIdx === 1 ? true : undefined}
              className="flex shrink-0 items-center gap-8 pr-8 sm:gap-12 sm:pr-12"
            >
              {SERVICES.map((service) => (
                <div
                  key={`${dupIdx}-${service.num}`}
                  className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
                >
                  <span className="font-mono text-[11px] font-bold tracking-[0.08em] text-[#A2E67F] tabular-nums">
                    {service.num}
                  </span>
                  <span className="font-display text-[13px] font-semibold tracking-[0.015em] text-white/95 sm:text-[14px]">
                    {service.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="ml-5 h-1.5 w-1.5 rounded-full bg-[#A2E67F]/65 sm:ml-8"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

    </section>
  );
};
