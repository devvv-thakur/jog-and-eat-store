import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { ProductCategory } from '../data/products';
import { WHY_CHOOSE_STORIES } from '../data/whyChooseUs';

interface WhyChooseUsSectionProps {
  onExploreCategory: (category: 'ALL' | ProductCategory) => void;
  onReachTop?: () => void;
  onReachBottom?: () => void;
}

const STORY_COUNT = WHY_CHOOSE_STORIES.length;

export const WhyChooseUsSection: React.FC<WhyChooseUsSectionProps> = ({
  onExploreCategory,
  onReachTop,
  onReachBottom,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRefs = useRef<(HTMLElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const wheelLockRef = useRef(0);
  const activeIndexRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isSectionVisible, setIsSectionVisible] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [revealedSet, setRevealedSet] = useState<Set<number>>(() => new Set([0]));

  activeIndexRef.current = activeIndex;

  // Track section visibility so videos pause cleanly when scrolled up in the catalog
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsSectionVisible(entry.isIntersecting),
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Track which stacked row is most visible & mark rows revealed as they enter viewport
  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    rowRefs.current.forEach((row, idx) => {
      if (!row) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setRevealedSet((prev) => {
              if (prev.has(idx)) return prev;
              const next = new Set(prev);
              next.add(idx);
              return next;
            });
            if (entry.intersectionRatio >= 0.48 && Date.now() > wheelLockRef.current) {
              setActiveIndex(idx);
            }
          }
        },
        { threshold: [0.2, 0.48, 0.7] }
      );
      obs.observe(row);
      observers.push(obs);
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, []);

  // Smoothly scroll a chosen card row to the visual center of the viewport
  const scrollToRow = useCallback((targetIndex: number) => {
    const clamped = Math.max(0, Math.min(STORY_COUNT - 1, targetIndex));
    const row = rowRefs.current[clamped];
    if (!row) return;

    wheelLockRef.current = Date.now() + 680;
    setActiveIndex(clamped);
    setRevealedSet((prev) => {
      if (prev.has(clamped)) return prev;
      const next = new Set(prev);
      next.add(clamped);
      return next;
    });

    const rect = row.getBoundingClientRect();
    const headerOffset = 72;
    const availableHeight = window.innerHeight - headerOffset;
    const targetTop =
      rect.top + window.scrollY - headerOffset - Math.max(0, (availableHeight - rect.height) / 2);

    window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, []);

  // Strict "one scroll = next row" wheel handler across all 4 cards (including seamless exit past Row 04)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const section = sectionRef.current;
      const firstRow = rowRefs.current[0];
      const lastRow = rowRefs.current[STORY_COUNT - 1];
      if (!section || !firstRow || !lastRow) return;
      if (Math.abs(e.deltaY) < 16) return;

      const current = activeIndexRef.current;
      const goingDown = e.deltaY > 0;
      const now = Date.now();

      // Prevent trackpad momentum from skipping multiple rows at once
      if (now < wheelLockRef.current) {
        e.preventDefault();
        return;
      }

      if (!goingDown && current === 0) {
        if (onReachTop) {
          e.preventDefault();
          wheelLockRef.current = now + 1100;
          onReachTop();
        }
        return;
      }

      if (goingDown && current === STORY_COUNT - 1) {
        if (onReachBottom) {
          e.preventDefault();
          wheelLockRef.current = now + 1100;
          onReachBottom();
        }
        return;
      }

      const nextIndex = goingDown ? current + 1 : current - 1;
      if (nextIndex < 0 || nextIndex >= STORY_COUNT) return;

      e.preventDefault();
      scrollToRow(nextIndex);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [onReachBottom, onReachTop, scrollToRow]);

  // Active-only video playback keeps transitions crisp and stutter-free
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      const storyId = WHY_CHOOSE_STORIES[idx].id;
      const isPaused = Boolean(pausedMap[storyId]);
      video.muted = isMuted;

      if (idx === activeIndex && isSectionVisible && !isPaused) {
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Autoplay fallback handled silently while controls stay active
          });
        }
      } else {
        video.pause();
      }
    });
  }, [activeIndex, isSectionVisible, isMuted, pausedMap]);

  const togglePlay = (storyId: string) => {
    setPausedMap((prev) => ({
      ...prev,
      [storyId]: !prev[storyId],
    }));
  };

  return (
    <section
      id="why-choose-us"
      ref={sectionRef}
      aria-label="Why Choose Us"
      className="relative w-full border-t border-[#182415]/6 bg-white py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-10 px-4 sm:px-6 lg:px-8">
        {/* Clean Section Header + Quick-Jump Tabs */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#2F6E1E]">
              Why Choose Us
            </p>
            <h2 className="mt-1.5 font-display text-[28px] font-bold leading-[1.12] tracking-[-0.025em] text-[#182415] sm:text-[34px] [text-wrap:balance]">
              Built for how you <span className="text-[#2F6E1E]">move &amp; eat</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Why Choose Us stories"
              className="glass-panel slim-scroll flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1"
            >
              {WHY_CHOOSE_STORIES.map((story, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={story.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => scrollToRow(idx)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#2F6E1E] text-white'
                        : 'text-[#182415]/68 hover:text-[#182415]'
                    }`}
                  >
                    {story.tabLabel}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-xs font-semibold text-[#182415]/55 tabular-nums whitespace-nowrap shrink-0">
              {String(activeIndex + 1).padStart(2, '0')} / {String(STORY_COUNT).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Four Compact Vertically Stacked Alternating Frosted-Glass Video Cards */}
        <div className="flex flex-col gap-7 sm:gap-8 lg:gap-10">
          {WHY_CHOOSE_STORIES.map((story, idx) => {
            // Alternating sides: 0 & 2 -> text left / video right; 1 & 3 -> video left / text right
            const videoOnRight = idx % 2 === 0;
            const isActive = idx === activeIndex;
            const isRevealed = revealedSet.has(idx);
            const isPaused = Boolean(pausedMap[story.id]);

            return (
              <article
                key={story.id}
                ref={(node) => {
                  rowRefs.current[idx] = node;
                }}
                onClick={() => {
                  if (!isActive) scrollToRow(idx);
                }}
                style={{ scrollMarginTop: '92px' }}
                className={`relative overflow-hidden rounded-[28px] p-5 transition-[transform,opacity,box-shadow,border-color] duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-7 lg:p-8 ${
                  isActive
                    ? 'glass-card-active opacity-100'
                    : 'glass-card opacity-90 hover:opacity-100 cursor-pointer'
                }`}
              >
                {/* Soft whisper specular highlight matching site glassmorphism */}
                <div
                  aria-hidden="true"
                  className="glass-specular pointer-events-none absolute inset-0 rounded-[28px]"
                />

                <div
                  className={`relative z-10 grid grid-cols-1 items-center gap-6 lg:gap-10 ${
                    videoOnRight
                      ? 'lg:grid-cols-[minmax(0,42%)_minmax(0,58%)]'
                      : 'lg:grid-cols-[minmax(0,58%)_minmax(0,42%)]'
                  }`}
                >
                  {/* Video Column (~58% width on desktop, stacked first on mobile) */}
                  <div
                    style={{
                      opacity: isRevealed ? 1 : 0.01,
                      transform: isRevealed
                        ? 'translate3d(0px, 0px, 0px)'
                        : `translate3d(${videoOnRight ? 28 : -28}px, 0px, 0px)`,
                    }}
                    className={`order-1 transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      videoOnRight ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <div className="relative overflow-hidden rounded-[22px] border border-white/95 bg-white/65 p-1.5 shadow-[0_20px_48px_-22px_rgba(24,36,21,0.2)] backdrop-blur-xl">
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[17px] bg-[#182415]/5">
                        <video
                          ref={(node) => {
                            videoRefs.current[idx] = node;
                          }}
                          src={story.videoSrc}
                          muted={isMuted}
                          loop
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />

                        {/* Corner glass story index label */}
                        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-full border border-white/30 bg-[#182415]/62 px-3 py-1 backdrop-blur-md">
                          <span className="font-mono text-[10.5px] font-semibold text-white/85 tabular-nums">
                            {story.indexLabel}
                          </span>
                          <span className="text-[11.5px] font-semibold text-white whitespace-nowrap">
                            {story.tabLabel}
                          </span>
                        </div>

                        {/* Glass playback controls */}
                        <div
                          className="absolute right-3 bottom-3 flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => togglePlay(story.id)}
                            aria-label={isPaused ? `Play ${story.tabLabel} video` : `Pause ${story.tabLabel} video`}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-[#182415]/60 text-white backdrop-blur-md transition-colors hover:bg-[#2F6E1E]"
                          >
                            {isPaused || !isActive ? (
                              <Play className="h-3.5 w-3.5" />
                            ) : (
                              <Pause className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsMuted((m) => !m)}
                            aria-label={isMuted ? 'Unmute videos' : 'Mute videos'}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/35 bg-[#182415]/60 text-white backdrop-blur-md transition-colors hover:bg-[#2F6E1E]"
                          >
                            {isMuted ? (
                              <VolumeX className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Description Column (~42% width on desktop, stacked second on mobile) */}
                  <div
                    style={{
                      opacity: isRevealed ? 1 : 0.01,
                      transform: isRevealed
                        ? 'translate3d(0px, 0px, 0px)'
                        : 'translate3d(0px, 18px, 0px)',
                    }}
                    className={`order-2 flex flex-col justify-center transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      videoOnRight ? 'lg:order-1 lg:pr-2' : 'lg:order-2 lg:pl-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[#2F6E1E] tabular-nums">
                        {story.indexLabel} · {story.tabLabel}
                      </span>

                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => scrollToRow(idx - 1)}
                          disabled={idx === 0}
                          aria-label="Previous story"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#182415]/12 bg-white/85 text-[#182415] transition-colors hover:border-[#2F6E1E]/45 hover:text-[#2F6E1E] disabled:opacity-30"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollToRow(idx + 1)}
                          disabled={idx === STORY_COUNT - 1}
                          aria-label="Next story"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#182415]/12 bg-white/85 text-[#182415] transition-colors hover:border-[#2F6E1E]/45 hover:text-[#2F6E1E] disabled:opacity-30"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="mt-3 font-display text-[28px] font-bold leading-[1.08] tracking-[-0.025em] text-[#182415] sm:text-[34px] lg:text-[38px] [text-wrap:balance]">
                      {story.titleLine1}
                      <br />
                      <span className="text-[#2F6E1E]">{story.titleLine2}</span>
                    </h3>

                    <p className="mt-3.5 max-w-[44ch] text-[14.5px] leading-[1.65] text-[#182415]/76 sm:text-[15px]">
                      {story.description}
                    </p>

                    {/* Clean unboxed metadata highlights */}
                    <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#2F6E1E]">
                      {story.highlights.map((item, i) => (
                        <React.Fragment key={item}>
                          <span>{item}</span>
                          {i < story.highlights.length - 1 && (
                            <span aria-hidden="true" className="text-[#182415]/25">
                              ·
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    <p className="mt-3 text-xs font-medium text-[#182415]/52">
                      {story.tagline}
                    </p>

                    <div className="mt-6" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onExploreCategory(story.targetCategory)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#2F6E1E] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#245616] whitespace-nowrap"
                      >
                        <span>{story.ctaLabel}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
