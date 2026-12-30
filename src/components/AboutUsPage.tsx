import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Globe, Instagram, Mail, Phone } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { OrbitalDishSlider } from './OrbitalDishSlider';

interface AboutUsPageProps {
  onExploreMenu: () => void;
  onViewWhyUs: () => void;
}

const LEFT_BENEFITS = [
  {
    title: '31 fresh daily choices',
    description: 'Millet breakfasts, egg sandos, multigrain toasts, salads, bowls, and fresh drinks.',
  },
  {
    title: 'It tastes genuinely good',
    description: 'Crisp herbs, ripe seasonal fruit, roasted peanuts, and balanced house spices.',
  },
  {
    title: 'Gut-friendly ingredients',
    description: 'Fermented millet idly batter, bloomed chia seeds, and probiotic yoghurt bowls.',
  },
];

const RIGHT_BENEFITS = [
  {
    title: 'Fuel for longer mornings',
    description: 'Slow-release rolled oats and complex carbs built for steady focus and workouts.',
  },
  {
    title: 'Protein in every category',
    description: 'Thoughtful pairings with eggs, seared paneer, chickpeas, and spiced chicken keema.',
  },
  {
    title: 'Zero refined oil or sugar',
    description: 'Lightly sweetened with ripe banana, fresh apple, mango, and real vanilla notes.',
  },
];

const ROTATING_PLATE_ITEMS = [
  {
    id: 'signature-chia-oat',
    name: 'Signature Chia Oat Bowl',
    tag: 'Morning Favorite',
    image: '/src/assets/images/about_center_bowl_1798633950282.jpg',
    benefitTitle: 'It tastes genuinely good',
  },
  {
    id: 'avocado-smoothie-bowl',
    name: 'Avocado Smoothie Bowl',
    tag: 'Heart-Healthy Fiber',
    image: '/src/assets/images/products/avocado-smoothie-bowl.jpg',
    benefitTitle: 'Zero refined oil or sugar',
  },
  {
    id: 'paneer-salad',
    name: 'Paneer Salad',
    tag: 'High Protein',
    image: '/src/assets/images/products/paneer-salad.jpg',
    benefitTitle: 'Protein in every category',
  },
  {
    id: 'yoghurt-ragi-porridge',
    name: 'Yoghurt Ragi Porridge',
    tag: 'Gut-Friendly',
    image: '/src/assets/images/products/yoghurt-ragi-porridge.jpg',
    benefitTitle: 'Gut-friendly ingredients',
  },
  {
    id: 'chickpeas-salad',
    name: 'Chickpeas Salad',
    tag: 'Plant Protein',
    image: '/src/assets/images/products/chickpeas-salad.jpg',
    benefitTitle: '31 fresh daily choices',
  },
  {
    id: 'mediterranean-salad',
    name: 'Mediterranean Salad',
    tag: 'Fresh Crunch',
    image: '/src/assets/images/products/mediterranean-salad.jpg',
    benefitTitle: 'Fuel for longer mornings',
  },
  {
    id: 'cucumber-poha',
    name: 'Cucumber Poha',
    tag: 'Light & Cooling',
    image: '/src/assets/images/products/cucumber-poha.jpg',
    benefitTitle: '31 fresh daily choices',
  },
];

export const AboutUsPage: React.FC<AboutUsPageProps> = ({
  onExploreMenu,
  onViewWhyUs,
}) => {
  const benefitsRef = useRef<HTMLElement>(null);
  const [benefitsVisible, setBenefitsVisible] = useState(false);
  const [bowlProgress, setBowlProgress] = useState(0.5);
  const [activeBenefit, setActiveBenefit] = useState<string | null>(null);
  const [morningDishId, setMorningDishId] = useState<string>(PRODUCTS[1]?.id ?? PRODUCTS[0].id);
  const [plateIndex, setPlateIndex] = useState(0);
  const [plateHovered, setPlateHovered] = useState(false);

  // Smoothly cycle the dish inside the rotating plate every 2.8s
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || plateHovered || activeBenefit) return;
    const id = window.setInterval(() => {
      setPlateIndex((prev) => (prev + 1) % ROTATING_PLATE_ITEMS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [plateHovered, activeBenefit]);

  // Pair plate dish when user hovers or selects a benefit card
  useEffect(() => {
    if (!activeBenefit) return;
    const matchedIdx = ROTATING_PLATE_ITEMS.findIndex(
      (item) => item.benefitTitle === activeBenefit
    );
    if (matchedIdx !== -1) {
      setPlateIndex(matchedIdx);
    }
  }, [activeBenefit]);

  // Trigger staggered sliding reveals as Benefits section enters viewport
  useEffect(() => {
    const el = benefitsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBenefitsVisible(true);
        }
      },
      { threshold: 0.16 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Gentle scroll-linked motion for the center bowl and subtle opposing card drift
  useEffect(() => {
    let rafId: number | null = null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setBowlProgress(0.5);
      return;
    }

    const update = () => {
      const el = benefitsRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight;
        const total = vh + rect.height;
        const raw = (vh - rect.top) / Math.max(1, total);
        const clamped = Math.max(0, Math.min(1, raw));
        setBowlProgress(clamped);
      }
      rafId = null;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Subtle balanced scroll offset (0 at midpoint so cards sit perfectly aligned)
  const drift = (bowlProgress - 0.5) * 18;
  const bowlScale = 0.94 + Math.sin(bowlProgress * Math.PI) * 0.08;
  const activePlateItem = ROTATING_PLATE_ITEMS[plateIndex];

  return (
    <div className="flex w-full flex-col bg-white text-[#182415]">
      {/* Band 1: Centered About Us Hero Banner with panoramic bottom food strip */}
      <section className="relative overflow-hidden bg-[#F3F8F1]">
        <div className="relative mx-auto flex min-h-[340px] max-w-[1380px] flex-col items-center justify-start px-4 pt-14 text-center sm:min-h-[410px] sm:pt-16 lg:min-h-[460px] lg:pt-20">
          <div className="relative z-10 max-w-2xl">
            <h1 className="font-display text-[42px] font-bold leading-[1.05] tracking-[-0.03em] text-[#182415] sm:text-[54px] lg:text-[62px]">
              About <span className="text-[#2F6E1E]">Us</span>
            </h1>
            <p className="mx-auto mt-4 max-w-[52ch] text-[14.5px] leading-relaxed text-[#182415]/68 sm:text-[16px]">
              Freshly prepared morning bowls, wholesome millet classics, and cold-pressed drinks
              crafted before sunrise for healthier societies, runners, and busy desks.
            </p>
          </div>
        </div>

        {/* Seamless infinite looping row of menu items moving one by one */}
        <div className="about-marquee-wrapper relative -mt-10 w-full overflow-hidden pb-12 pt-4 sm:-mt-16 sm:pb-14 lg:-mt-20 lg:pb-16">
          {/* Soft side edge fades seamlessly merging items into hero background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#F3F8F1] to-transparent sm:w-28 lg:w-40"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#F3F8F1] to-transparent sm:w-28 lg:w-40"
          />

          {/* Two identical half-tracks for a mathematically pixel-exact -50% seamless loop */}
          <div className="about-marquee-track items-center">
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                aria-hidden={dupIdx === 1 ? true : undefined}
                className="flex shrink-0 items-center gap-6 pr-6 sm:gap-8 sm:pr-8 lg:gap-10 lg:pr-10"
              >
                {PRODUCTS.map((product) => (
                  <button
                    key={`${dupIdx}-${product.id}`}
                    type="button"
                    onClick={onExploreMenu}
                    tabIndex={dupIdx === 1 ? -1 : 0}
                    className="group flex shrink-0 flex-col items-center gap-3 text-center transition-transform duration-300 hover:-translate-y-1.5"
                  >
                    <div className="flex h-[138px] w-[138px] items-center justify-center overflow-hidden rounded-full border-[3px] border-white/95 bg-white p-2 shadow-[0_20px_42px_-20px_rgba(24,36,21,0.28)] transition-shadow duration-300 group-hover:shadow-[0_26px_48px_-18px_rgba(47,110,30,0.3)] sm:h-[168px] sm:w-[168px] lg:h-[192px] lg:w-[192px]">
                      <img
                        src={product.image}
                        alt={dupIdx === 0 ? product.name : ''}
                        loading="lazy"
                        className="h-full w-full rounded-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <span className="max-w-[148px] truncate font-display text-xs font-semibold tracking-[-0.01em] text-[#182415]/80 transition-colors group-hover:text-[#2F6E1E] sm:max-w-[172px] sm:text-[13px]">
                      {product.name}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Band 2: 2-Column Split Card (Founder Kitchen Portrait + Home Fresh Kitchen Card) */}
      <section className="relative mx-auto w-full max-w-[1160px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        {/* Soft decorative ambient accents in brand leaf green (matching reference soft blobs) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 -right-8 h-32 w-32 rounded-full bg-[#468B2A]/16 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 -left-10 h-28 w-28 rounded-full bg-[#8AD469]/22 blur-2xl"
        />

        <div className="relative z-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Left: Sunlit Kitchen Portrait */}
          <div className="overflow-hidden rounded-[24px] border border-white/95 shadow-[0_22px_54px_-24px_rgba(24,36,21,0.18)]">
            <img
              src="/src/assets/images/about_founder_kitchen_1798633948868.jpg"
              alt="Jog & Eat kitchen chef holding a freshly made overnight oat and berry bowl"
              referrerPolicy="no-referrer"
              className="h-full min-h-[320px] w-full object-cover object-top"
            />
          </div>

          {/* Right: Frosted Soft-Sage Details Card */}
          <div className="glass-panel flex flex-col justify-center rounded-[24px] bg-[#F6FAF4]/90 p-8 sm:p-10 lg:p-12">
            <h2 className="font-display text-[30px] font-bold leading-[1.12] tracking-[-0.025em] text-[#182415] sm:text-[36px] [text-wrap:balance]">
              Fresh Morning
              <br />
              <span className="text-[#2F6E1E]">Kitchen</span>
            </h2>

            <p className="mt-5 text-[14.5px] leading-[1.7] text-[#182415]/74 sm:text-[15px]">
              Jog &amp; Eat began with a simple promise: real healthy food should be waiting fresh
              when your workout or morning walk wraps up. Every bowl, sando, toast, salad, and
              pressed juice is prepared in small daily batches using whole grains, crisp produce,
              and clean home-style recipes.
            </p>

            {/* Opening Hours matching reference layout */}
            <div className="mt-7">
              <h3 className="font-display text-[15px] font-bold text-[#182415]">
                Opening Hours
              </h3>
              <dl className="mt-3 space-y-2 text-[13.5px]">
                <div className="flex items-center justify-between gap-4 border-b border-[#182415]/8 pb-2">
                  <dt className="text-[#182415]/72">Monday – Friday</dt>
                  <dd className="font-semibold text-[#2F6E1E] tabular-nums">06:00 – 13:00</dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-[#182415]/8 pb-2">
                  <dt className="text-[#182415]/72">Saturday – Sunday</dt>
                  <dd className="font-semibold text-[#2F6E1E] tabular-nums">06:00 – 14:30</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#182415]/72">Society Morning Drops</dt>
                  <dd className="font-semibold text-[#2F6E1E] tabular-nums">06:30 – 10:30</dd>
                </div>
              </dl>
            </div>

            {/* Social / Contact Icon Row matching reference circle icons */}
            <div className="mt-7 flex items-center gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Jog & Eat on Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6E1E] text-white transition-colors hover:bg-[#245616]"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="mailto:hello@jogandeat.com"
                aria-label="Email Jog & Eat"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6E1E] text-white transition-colors hover:bg-[#245616]"
              >
                <Mail className="h-4 w-4" />
              </a>
              <a
                href="tel:+919876543210"
                aria-label="Call Jog & Eat"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6E1E] text-white transition-colors hover:bg-[#245616]"
              >
                <Phone className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={onViewWhyUs}
                aria-label="See Why Choose Us videos"
                className="ml-1 inline-flex items-center gap-1 text-xs font-semibold text-[#2F6E1E] hover:underline"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Watch Stories</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: Full-Width Soft Mint Band ("Freshly Prepared Every Morning") */}
      <section className="relative w-full overflow-hidden bg-[#F3F8F1]">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,46%)_minmax(0,54%)] lg:gap-12 lg:px-8 lg:py-0">
          {/* Left Narrative */}
          <div className="flex flex-col justify-center lg:py-20">
            <h2 className="font-display text-[32px] font-bold leading-[1.1] tracking-[-0.025em] text-[#182415] sm:text-[40px] [text-wrap:balance]">
              Freshly Prepared
              <br />
              <span className="text-[#2F6E1E]">Every Morning</span>
            </h2>

            <p className="mt-5 max-w-[52ch] text-[14.5px] leading-[1.7] text-[#182415]/74 sm:text-[15.5px]">
              Before the first joggers hit the park, our kitchen is soaking whole oats, grinding
              fresh mint chutney, steaming fluffy millet idlis, and cold-pressing crisp apple,
              beetroot, carrot, and amla juices with zero preservatives.
            </p>

            <p className="mt-4 max-w-[52ch] text-[14.5px] leading-[1.7] text-[#182415]/74 sm:text-[15.5px]">
              Every meal box is packed clean right before dispatch so your food stays vibrant,
              balanced, and effortless to enjoy — whether at home with family, after the gym, or
              between meetings at your desk.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex items-center gap-2 rounded-full bg-[#2F6E1E] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#245616] whitespace-nowrap"
              >
                <span>Visit Menu</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onViewWhyUs}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#182415]/14 bg-white/85 px-5 py-3 text-xs font-semibold text-[#182415] transition-colors hover:border-[#2F6E1E]/40 hover:text-[#2F6E1E] whitespace-nowrap"
              >
                <span>Why Choose Us</span>
              </button>
            </div>
          </div>

          {/* Right Circular Moving Menu Showcase matching BMI & Calories page */}
          <div className="relative h-full w-full">
            <OrbitalDishSlider
              products={PRODUCTS}
              activeId={morningDishId}
              onActiveChange={(product) => setMorningDishId(product.id)}
              variant="editorial"
            />
          </div>
        </div>
      </section>

      {/* Band 4: Scroll-animated frosted glassmorphism Benefits Showcase */}
      <section
        ref={benefitsRef}
        className="relative mx-auto w-full max-w-[1260px] overflow-x-clip px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
      >
        {/* Subtle ambient frosted-green light halos so glass blur visibly refracts depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[8%] h-[320px] w-[320px] -translate-y-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(70,139,42,0.14) 0%, rgba(232,243,228,0.42) 48%, rgba(255,255,255,0) 76%)',
            filter: 'blur(42px)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[8%] h-[320px] w-[320px] -translate-y-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(138,212,105,0.16) 0%, rgba(236,245,233,0.42) 48%, rgba(255,255,255,0) 76%)',
            filter: 'blur(42px)',
          }}
        />

        {/* Animated Heading */}
        <div
          style={{
            opacity: benefitsVisible ? 1 : 0,
            transform: benefitsVisible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 22px, 0)',
          }}
          className="relative z-10 mx-auto max-w-2xl text-center transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          <h2 className="font-display text-[32px] font-bold leading-[1.12] tracking-[-0.025em] text-[#182415] sm:text-[40px]">
            Benefits Of <span className="text-[#2F6E1E]">Jog &amp; Eat</span>
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[#182415]/65 sm:text-[15.5px]">
            Thoughtfully crafted daily meals designed around real ingredients, steady energy, and
            effortless freshness.
          </p>
        </div>

        <div className="relative z-10 mt-12 grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,330px)_minmax(0,1fr)] lg:gap-8">
          {/* Left 3 Frosted Glass Cards sliding in from the left */}
          <div className="flex flex-col gap-4">
            {LEFT_BENEFITS.map((item, idx) => {
              const isSelected = activeBenefit === item.title;
              const slideX = benefitsVisible ? -Math.abs(drift) * 0.25 : -42;
              return (
                <div
                  key={item.title}
                  onMouseEnter={() => setActiveBenefit(item.title)}
                  onMouseLeave={() => setActiveBenefit(null)}
                  onClick={() => setActiveBenefit(isSelected ? null : item.title)}
                  style={{
                    opacity: benefitsVisible ? 1 : 0,
                    transform: `translate3d(${slideX}px, ${drift * (idx === 1 ? -0.35 : 0.22)}px, 0px)`,
                    transitionDelay: benefitsVisible ? `${idx * 90}ms` : '0ms',
                    willChange: 'transform, opacity',
                  }}
                  className={`group relative overflow-hidden rounded-[22px] p-5 transition-[transform,opacity,box-shadow,border-color] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-6 ${
                    isSelected ? 'glass-card-active' : 'glass-card hover:-translate-y-0.5'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="glass-specular pointer-events-none absolute inset-0 rounded-[22px]"
                  />
                  <div className="relative z-10 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">
                    <h3 className="font-display text-[17px] font-bold text-[#182415] transition-colors group-hover:text-[#2F6E1E]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#182415]/70">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center Rotating Plate with smooth cross-spinning bowl item swaps */}
          <div className="flex flex-col items-center justify-center py-4">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setPlateIndex((prev) => (prev + 1) % ROTATING_PLATE_ITEMS.length)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPlateIndex((prev) => (prev + 1) % ROTATING_PLATE_ITEMS.length);
                }
              }}
              onMouseEnter={() => setPlateHovered(true)}
              onMouseLeave={() => setPlateHovered(false)}
              aria-label={`Currently showing ${activePlateItem.name}. Click to cycle to the next bowl.`}
              style={{
                opacity: benefitsVisible ? 1 : 0,
                transform: `scale(${benefitsVisible ? bowlScale : 0.88})`,
                willChange: 'transform, opacity',
              }}
              className="group relative flex h-[288px] w-[288px] cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white/60 p-4 shadow-[0_28px_64px_-22px_rgba(47,110,30,0.26),inset_0_2px_0_rgba(255,255,255,1),inset_0_-10px_24px_rgba(24,36,21,0.06)] backdrop-blur-xl transition-opacity duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[324px] sm:w-[324px]"
            >
              {/* Rotating ceramic-glass outer rim ticks so plate rotation reads clearly */}
              <svg
                aria-hidden="true"
                viewBox="0 0 320 320"
                className="plate-rotate-ring pointer-events-none absolute inset-0 h-full w-full"
              >
                <circle
                  cx="160"
                  cy="160"
                  r="150"
                  fill="none"
                  stroke="#2F6E1E"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                  strokeDasharray="10 18"
                  strokeLinecap="round"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="138"
                  fill="none"
                  stroke="#182415"
                  strokeOpacity="0.08"
                  strokeWidth="1"
                />
                {/* Tiny botanical cardinal markers turning with the plate */}
                <circle cx="160" cy="10" r="3.2" fill="#468B2A" fillOpacity="0.7" />
                <circle cx="310" cy="160" r="2.6" fill="#8AD469" fillOpacity="0.85" />
                <circle cx="160" cy="310" r="3.2" fill="#468B2A" fillOpacity="0.7" />
                <circle cx="10" cy="160" r="2.6" fill="#8AD469" fillOpacity="0.85" />
              </svg>

              {/* Rotating inner plate well containing smoothly swapping stacked bowls */}
              <div className="plate-rotate-ring relative h-full w-full overflow-hidden rounded-full bg-white shadow-[inset_0_0_24px_rgba(24,36,21,0.06)]">
                {ROTATING_PLATE_ITEMS.map((item, idx) => {
                  const isActive = idx === plateIndex;
                  const isPrev =
                    idx ===
                    (plateIndex - 1 + ROTATING_PLATE_ITEMS.length) %
                      ROTATING_PLATE_ITEMS.length;
                  return (
                    <img
                      key={item.id}
                      src={item.image}
                      alt={isActive ? item.name : ''}
                      aria-hidden={!isActive}
                      referrerPolicy="no-referrer"
                      style={{
                        opacity: isActive ? 1 : 0,
                        transform: isActive
                          ? 'scale(1) rotate(0deg)'
                          : isPrev
                            ? 'scale(0.82) rotate(36deg)'
                            : 'scale(0.82) rotate(-36deg)',
                        filter: isActive ? 'blur(0px)' : 'blur(6px)',
                        transition:
                          'opacity 760ms cubic-bezier(0.22, 1, 0.36, 1), transform 820ms cubic-bezier(0.22, 1, 0.36, 1), filter 680ms ease',
                        willChange: 'transform, opacity, filter',
                      }}
                      className="product-cutout-mask pointer-events-none absolute inset-0 h-full w-full rounded-full object-contain p-1 mix-blend-multiply"
                    />
                  );
                })}
              </div>

              {/* Subtle stationary glass specular glare across top-left of the rotating plate */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.06) 36%, rgba(255,255,255,0) 62%, rgba(255,255,255,0.22) 100%)',
                }}
              />
            </div>

            {/* Subtle dish caption & selector dots below the rotating plate */}
            <div className="mt-4 flex flex-col items-center gap-2 text-center">
              <div className="min-h-[34px]">
                <p
                  key={activePlateItem.id}
                  className="font-display text-sm font-bold text-[#182415] transition-opacity duration-500"
                >
                  {activePlateItem.name}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2F6E1E]">
                  {activePlateItem.tag}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {ROTATING_PLATE_ITEMS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPlateIndex(idx)}
                    aria-label={`Show ${item.name}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === plateIndex
                        ? 'w-5 bg-[#2F6E1E]'
                        : 'w-1.5 bg-[#182415]/20 hover:bg-[#2F6E1E]/55'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right 3 Frosted Glass Cards sliding in from the right */}
          <div className="flex flex-col gap-4">
            {RIGHT_BENEFITS.map((item, idx) => {
              const isSelected = activeBenefit === item.title;
              const slideX = benefitsVisible ? Math.abs(drift) * 0.25 : 42;
              return (
                <div
                  key={item.title}
                  onMouseEnter={() => setActiveBenefit(item.title)}
                  onMouseLeave={() => setActiveBenefit(null)}
                  onClick={() => setActiveBenefit(isSelected ? null : item.title)}
                  style={{
                    opacity: benefitsVisible ? 1 : 0,
                    transform: `translate3d(${slideX}px, ${drift * (idx === 1 ? -0.35 : 0.22)}px, 0px)`,
                    transitionDelay: benefitsVisible ? `${idx * 90}ms` : '0ms',
                    willChange: 'transform, opacity',
                  }}
                  className={`group relative overflow-hidden rounded-[22px] p-5 transition-[transform,opacity,box-shadow,border-color] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-6 ${
                    isSelected ? 'glass-card-active' : 'glass-card hover:-translate-y-0.5'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="glass-specular pointer-events-none absolute inset-0 rounded-[22px]"
                  />
                  <div className="relative z-10 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-1">
                    <h3 className="font-display text-[17px] font-bold text-[#182415] transition-colors group-hover:text-[#2F6E1E]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#182415]/70">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Centered clean domain mark matching reference */}
        <p
          style={{
            opacity: benefitsVisible ? 1 : 0,
            transform: benefitsVisible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
          }}
          className="relative z-10 mt-12 text-center font-display text-[17px] font-bold tracking-[-0.01em] text-[#182415] transition-[transform,opacity] delay-300 duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          www.<span className="text-[#2F6E1E]">jogandeat</span>.com
        </p>
      </section>
    </div>
  );
};
