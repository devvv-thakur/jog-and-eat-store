import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  LayoutGrid,
  Mail,
  MapPin,
  Menu,
  Phone,
  Rows3,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { CATEGORY_FILTERS, Product, ProductCategory, PRODUCTS } from './data/products';
import { ProductCarousel } from './components/ProductCarousel';
import { ProductGrid } from './components/ProductGrid';
import { ProductDetailDrawer } from './components/ProductDetailDrawer';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { WhyChooseUsSection } from './components/WhyChooseUsSection';
import { AboutUsPage } from './components/AboutUsPage';
import { SiteFooter } from './components/SiteFooter';
import { ScrollJourneyHero } from './components/ScrollJourneyHero';
import { CalculatorPage } from './components/CalculatorPage';
import {
  GlassPageTransition,
  GlassTransitionSurface,
  useGlassTransition,
} from './components/GlassPageTransition';

type ViewMode = 'carousel' | 'grid';
type SectionId = 'home' | 'catalog' | 'services' | 'bmi' | 'about' | 'contact';

const PAGE_ORDER: SectionId[] = ['home', 'catalog', 'services', 'bmi', 'about', 'contact'];

const HASH_TO_SECTION: Record<string, { section: SectionId; heroStep?: number }> = {
  '': { section: 'home', heroStep: 0 },
  '#hero-journey': { section: 'home', heroStep: 0 },
  '#our-services': { section: 'home', heroStep: 1 },
  '#catalog': { section: 'catalog' },
  '#menu': { section: 'catalog' },
  '#services': { section: 'services' },
  '#why-choose-us': { section: 'services' },
  '#bmi': { section: 'bmi' },
  '#calculator': { section: 'bmi' },
  '#about': { section: 'about' },
  '#contact': { section: 'contact' },
};

const SECTION_META: Record<SectionId, { label: string; hash: string; subtitle: string }> = {
  home: { label: 'Home', hash: '', subtitle: 'Storefront & Story' },
  catalog: { label: 'Menu', hash: '#catalog', subtitle: '31 Fresh Daily Items' },
  services: { label: 'Why Choose Us', hash: '#services', subtitle: 'Built for How You Move' },
  bmi: { label: 'BMI & Calories', hash: '#bmi', subtitle: 'Nutrition Calculator' },
  about: { label: 'About Us', hash: '#about', subtitle: 'Our Morning Kitchen' },
  contact: { label: 'Contact Us', hash: '#contact', subtitle: 'Visit & Order Fresh' },
};

const NAV_ITEMS: { id: SectionId; label: string }[] = PAGE_ORDER.map((id) => ({
  id,
  label: SECTION_META[id].label,
}));

function getInitialSection(): SectionId {
  if (typeof window === 'undefined') return 'home';
  return HASH_TO_SECTION[window.location.hash]?.section ?? 'home';
}

export default function App() {
  return (
    <GlassPageTransition durationMs={920}>
      <AppShell />
    </GlassPageTransition>
  );
}

function AppShell() {
  const { triggerTransition, isTransitioning } = useGlassTransition();
  const [activeSection, setActiveSection] = useState<SectionId>(getInitialSection);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ProductCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('carousel');
  // Start centered on Millet Idly with Mint Chutney
  const [activeIndex, setActiveIndex] = useState(3);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [heroStepRequest, setHeroStepRequest] = useState<number | null>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#our-services') return 1;
    return null;
  });

  const edgeCooldownRef = useRef(0);
  const touchStartRef = useRef<{ y: number; x: number; atTop: boolean; atBottom: boolean; blocked: boolean } | null>(
    null
  );
  const activeSectionRef = useRef<SectionId>(activeSection);
  activeSectionRef.current = activeSection;

  // Browser Back / Forward & direct hash URL support
  useEffect(() => {
    const syncFromHash = () => {
      const mapped = HASH_TO_SECTION[window.location.hash] ?? { section: 'home', heroStep: 0 };
      setActiveSection(mapped.section);
      if (typeof mapped.heroStep === 'number') {
        setHeroStepRequest(mapped.heroStep);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  // Unified full-page Liquid Glass transition (ONLY fires on page changes — zero animation during normal scroll)
  const navigateToPage = useCallback(
    (
      nextSection: SectionId,
      options?: {
        event?: React.MouseEvent;
        origin?: { x: number; y: number };
        heroStep?: number;
        label?: string;
        durationMs?: number;
      }
    ) => {
      setMobileMenuOpen(false);
      const targetMeta = SECTION_META[nextSection];
      const samePage = activeSectionRef.current === nextSection && options?.heroStep === undefined;

      if (samePage) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Lock edge-scroll briefly so trackpad/touch inertia never double-skips pages
      edgeCooldownRef.current = Date.now() + 1250;

      triggerTransition(
        () => {
          const url = targetMeta.hash
            ? targetMeta.hash
            : window.location.pathname + window.location.search;
          if (window.location.hash !== targetMeta.hash) {
            window.history.pushState(null, '', url);
          }

          activeSectionRef.current = nextSection;
          setActiveSection(nextSection);
          if (typeof options?.heroStep === 'number') {
            setHeroStepRequest(options.heroStep);
          }

          // Bring the ENTIRE new page right to the top immediately behind the glass wave crest
          window.scrollTo({ top: 0, behavior: 'auto' });
        },
        {
          origin: options?.event ?? options?.origin ?? { x: 0.5, y: 0.5 },
          label: options?.label ?? targetMeta.label,
          durationMs: options?.durationMs ?? 900,
        }
      );
    },
    [triggerTransition]
  );

  // Edge-triggered smooth page-to-page navigation on desktop wheel & smartphone swipe
  useEffect(() => {
    const isInteractiveSwipeTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'input[type="range"], [data-orbit-product-id], [aria-roledescription="carousel"], .slim-scroll, .about-marquee-wrapper'
        )
      );
    };

    const getEdgeState = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const sh = document.documentElement.scrollHeight;
      return {
        atTop: y <= 10,
        atBottom: y + vh >= sh - 12,
      };
    };

    const onWheel = (e: WheelEvent) => {
      const current = activeSectionRef.current;
      // Home handles its own 2-step video scroll -> Menu
      if (current === 'home') return;
      if (selectedProduct || bagOpen || mobileMenuOpen || isTransitioning) return;
      if (Math.abs(e.deltaY) < 18) return;
      if (Date.now() < edgeCooldownRef.current) return;

      const idx = PAGE_ORDER.indexOf(current);
      const { atTop, atBottom } = getEdgeState();

      if (e.deltaY > 0 && atBottom && idx < PAGE_ORDER.length - 1) {
        e.preventDefault();
        navigateToPage(PAGE_ORDER[idx + 1], { origin: { x: 0.5, y: 0.88 } });
      } else if (e.deltaY < 0 && atTop && idx > 0) {
        e.preventDefault();
        navigateToPage(PAGE_ORDER[idx - 1], {
          origin: { x: 0.5, y: 0.14 },
          heroStep: PAGE_ORDER[idx - 1] === 'home' ? 1 : undefined,
        });
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      const current = activeSectionRef.current;
      if (current === 'home' || selectedProduct || bagOpen || mobileMenuOpen) {
        touchStartRef.current = null;
        return;
      }
      const touch = e.touches[0];
      if (!touch) return;
      const { atTop, atBottom } = getEdgeState();
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        atTop,
        atBottom,
        blocked: isInteractiveSwipeTarget(e.target),
      };
    };

    const onTouchEnd = (e: TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || start.blocked || isTransitioning) return;
      if (Date.now() < edgeCooldownRef.current) return;

      const current = activeSectionRef.current;
      if (current === 'home' || selectedProduct || bagOpen || mobileMenuOpen) return;

      const end = e.changedTouches[0];
      if (!end) return;

      const dy = start.y - end.clientY; // positive = swipe UP (scroll down)
      const dx = Math.abs(start.x - end.clientX);
      // Require intentional vertical swipe larger than horizontal motion
      if (Math.abs(dy) < 58 || Math.abs(dy) < dx * 1.35) return;

      const idx = PAGE_ORDER.indexOf(current);
      const nowEdges = getEdgeState();

      if (dy > 0 && start.atBottom && nowEdges.atBottom && idx < PAGE_ORDER.length - 1) {
        navigateToPage(PAGE_ORDER[idx + 1], { origin: { x: 0.5, y: 0.9 } });
      } else if (dy < 0 && start.atTop && nowEdges.atTop && idx > 0) {
        navigateToPage(PAGE_ORDER[idx - 1], {
          origin: { x: 0.5, y: 0.12 },
          heroStep: PAGE_ORDER[idx - 1] === 'home' ? 1 : undefined,
        });
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [bagOpen, isTransitioning, mobileMenuOpen, navigateToPage, selectedProduct]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      const matchesCategory =
        selectedCategory === 'ALL' ||
        product.category === selectedCategory ||
        (selectedCategory === 'BOWL' &&
          (product.category === 'BOWL' ||
            product.category === 'PUDDING' ||
            product.category === 'SPECIAL'));
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const bagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleCategoryChange = (cat: 'ALL' | ProductCategory) => {
    setSelectedCategory(cat);
    if (cat === 'ALL' && !searchQuery.trim()) {
      setActiveIndex(3);
    } else {
      setActiveIndex(0);
    }
  };

  const triggerToast = (message: string) => {
    setToastMessage(message);
    window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer);
    (window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(() => {
      setToastMessage(null);
    }, 2000);
  };

  const handleAddToBag = (product: Product, quantity = 1) => {
    setBagItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { product, quantity }];
    });
    triggerToast(`Added ${product.name}`);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemove = (productId: string) => {
    setBagItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const isOverHero = activeSection === 'home';
  const currentPageIdx = PAGE_ORDER.indexOf(activeSection);
  const prevPage = currentPageIdx > 0 ? PAGE_ORDER[currentPageIdx - 1] : null;
  const nextPage = currentPageIdx < PAGE_ORDER.length - 1 ? PAGE_ORDER[currentPageIdx + 1] : null;

  const navToneClass = isOverHero
    ? 'border-white/20 bg-[#0B150A]/28 text-white backdrop-blur-2xl backdrop-saturate-150 shadow-[0_12px_36px_-14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)]'
    : 'border-white/75 bg-white/62 text-[#182415] backdrop-blur-2xl backdrop-saturate-150 shadow-[0_12px_34px_-16px_rgba(24,36,21,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]';

  return (
    <div className="relative flex min-h-[100svh] flex-col bg-white text-[#182415]">
      {/* Fixed 3-zone Liquid Glassmorphism Header (Desktop + Smartphone Drawer) */}
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,color,box-shadow] duration-300 ${navToneClass}`}
      >
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#hero-journey"
            onClick={(e) => {
              e.preventDefault();
              handleCategoryChange('ALL');
              setSearchQuery('');
              setViewMode('carousel');
              navigateToPage('home', { event: e, heroStep: 0, label: 'Jog & Eat' });
            }}
            className="font-display text-[19px] font-bold tracking-[-0.02em] whitespace-nowrap shrink-0 sm:text-[20px]"
          >
            Jog &amp;{' '}
            <span className={isOverHero ? 'text-[#8AD469]' : 'text-[#2F6E1E]'}>Eat</span>
          </a>

          {/* Zone 2: Desktop single-line navigation in exact page order */}
          <nav
            aria-label="Primary navigation"
            className={`hidden items-center gap-6 text-[13.5px] font-medium md:flex ${
              isOverHero ? 'text-white/86' : 'text-[#182415]/68'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) =>
                    navigateToPage(item.id, {
                      event: e,
                      label: item.label,
                      heroStep: item.id === 'home' ? 0 : undefined,
                    })
                  }
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? isOverHero
                        ? 'font-semibold text-[#8AD469]'
                        : 'font-semibold text-[#2F6E1E]'
                      : isOverHero
                        ? 'hover:text-[#8AD469]'
                        : 'hover:text-[#2F6E1E]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full ${
                        isOverHero ? 'bg-[#8AD469]' : 'bg-[#2F6E1E]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Bag + Smartphone Hamburger Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:text-[13px] ${
                isOverHero
                  ? 'border border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-[#2F6E1E] hover:border-[#2F6E1E]'
                  : 'bg-[#2F6E1E] text-white hover:bg-[#245616]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="tabular-nums">Bag{bagCount > 0 ? ` (${bagCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors md:hidden ${
                isOverHero
                  ? 'border-white/28 bg-white/14 text-white backdrop-blur-md hover:bg-white/24'
                  : 'border-[#182415]/12 bg-white/75 text-[#182415] hover:border-[#2F6E1E]'
              }`}
            >
              {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Smartphone Frosted Liquid-Glass Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[60] bg-[#0B150A]/45 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <nav
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-4 top-[76px] overflow-hidden rounded-[26px] border border-white/75 bg-white/88 p-3 text-[#182415] shadow-[0_28px_70px_-16px_rgba(12,24,10,0.45)] backdrop-blur-2xl"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item, idx) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={(e) =>
                      navigateToPage(item.id, {
                        event: e,
                        label: item.label,
                        heroStep: item.id === 'home' ? 0 : undefined,
                      })
                    }
                    className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-left transition-colors ${
                      isActive
                        ? 'bg-[#182415] text-white'
                        : 'hover:bg-[#EEF5EB] text-[#182415]'
                    }`}
                  >
                    <div>
                      <p className="font-display text-[15px] font-bold leading-none">
                        {item.label}
                      </p>
                      <p
                        className={`mt-1 text-[11px] font-medium ${
                          isActive ? 'text-[#8AD469]' : 'text-[#182415]/55'
                        }`}
                      >
                        {SECTION_META[item.id].subtitle}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-bold tabular-nums ${
                        isActive ? 'text-[#8AD469]' : 'text-[#182415]/35'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      {/* Active Page Rendered Alone Inside Liquid Glass Transition Surface (Zero Lag, Locked 60fps!) */}
      <GlassTransitionSurface>
        {activeSection === 'home' && (
          <ScrollJourneyHero
            onDiscoverStory={(e) =>
              navigateToPage('about', { event: e, label: 'About Us' })
            }
            onEnterMenu={(e) =>
              navigateToPage('catalog', {
                event: e,
                label: 'Fresh Menu',
                durationMs: 900,
              })
            }
            requestedStep={heroStepRequest}
            onStepHandled={() => setHeroStepRequest(null)}
          />
        )}

        {activeSection === 'catalog' && (
          <main className="flex min-h-[100svh] flex-col justify-between pt-16">
            <section
              id="catalog"
              aria-label="Fresh Menu"
              className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-center px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
            >
              {/* Compact toolbar */}
              <div className="mb-3 flex flex-col gap-3 sm:mb-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#182415] sm:text-[26px]">
                    Fresh Menu
                  </h1>
                  <span className="text-xs font-medium text-[#182415]/50 tabular-nums">
                    {filteredProducts.length}{' '}
                    {filteredProducts.length === 1 ? 'product' : 'products'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <label className="glass-panel relative flex flex-1 items-center rounded-full px-3.5 py-1.5 sm:w-[220px] sm:flex-none">
                    <Search className="h-3.5 w-3.5 shrink-0 text-[#182415]/45" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setActiveIndex(0);
                      }}
                      placeholder="Search dishes..."
                      aria-label="Search products"
                      className="ml-2 w-full bg-transparent text-[13px] text-[#182415] placeholder:text-[#182415]/42 outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="ml-1 text-[#182415]/45 hover:text-[#182415]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </label>

                  <div
                    className="glass-panel flex items-center rounded-full p-1 shrink-0"
                    role="group"
                    aria-label="Layout view"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode('carousel')}
                      aria-pressed={viewMode === 'carousel'}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                        viewMode === 'carousel'
                          ? 'bg-[#2F6E1E] text-white'
                          : 'text-[#182415]/65 hover:text-[#182415]'
                      }`}
                    >
                      <Rows3 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Carousel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-pressed={viewMode === 'grid'}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                        viewMode === 'grid'
                          ? 'bg-[#2F6E1E] text-white'
                          : 'text-[#182415]/65 hover:text-[#182415]'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Grid</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Mobile category filter strip */}
              <div className="slim-scroll mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 md:hidden">
                {CATEGORY_FILTERS.map((filter) => {
                  const active = selectedCategory === filter.id;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => handleCategoryChange(filter.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#2F6E1E] text-white'
                          : 'border border-[#182415]/10 bg-white text-[#182415]/70 hover:text-[#182415]'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>

              {/* Showcase Stage */}
              <div className="flex flex-1 flex-col justify-center">
                {viewMode === 'carousel' ? (
                  <ProductCarousel
                    products={filteredProducts}
                    activeIndex={activeIndex}
                    onChangeIndex={setActiveIndex}
                    onSelectProduct={setSelectedProduct}
                    onQuickAdd={(product) => handleAddToBag(product, 1)}
                  />
                ) : (
                  <ProductGrid
                    products={filteredProducts}
                    onSelectProduct={setSelectedProduct}
                    onQuickAdd={(product) => handleAddToBag(product, 1)}
                  />
                )}
              </div>

              {/* Desktop category index */}
              {viewMode === 'carousel' && (
                <div className="mt-5 hidden items-center justify-center gap-6 border-t border-[#182415]/6 pt-4 text-xs font-medium text-[#182415]/55 md:flex">
                  {CATEGORY_FILTERS.map((filter) => {
                    const active = selectedCategory === filter.id;
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        onClick={() => handleCategoryChange(filter.id)}
                        className={`transition-colors whitespace-nowrap shrink-0 ${
                          active ? 'font-semibold text-[#2F6E1E]' : 'hover:text-[#182415]'
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <PageAdvanceBar
              prevPage={prevPage}
              nextPage={nextPage}
              onPrev={(e) => prevPage && navigateToPage(prevPage, { event: e, heroStep: 1 })}
              onNext={(e) => nextPage && navigateToPage(nextPage, { event: e })}
            />
          </main>
        )}

        {activeSection === 'services' && (
          <main className="flex min-h-[100svh] flex-col pt-16">
            <div id="services" className="flex-1">
              <WhyChooseUsSection
                onExploreCategory={(category) => {
                  handleCategoryChange(category);
                  setSearchQuery('');
                  navigateToPage('catalog', {
                    label: `${category.charAt(0) + category.slice(1).toLowerCase()} Menu`,
                  });
                }}
                onReachTop={() => navigateToPage('catalog', { origin: { x: 0.5, y: 0.14 } })}
                onReachBottom={() => navigateToPage('bmi', { origin: { x: 0.5, y: 0.88 } })}
              />
            </div>

            <PageAdvanceBar
              prevPage={prevPage}
              nextPage={nextPage}
              onPrev={(e) => prevPage && navigateToPage(prevPage, { event: e })}
              onNext={(e) => nextPage && navigateToPage(nextPage, { event: e })}
            />
          </main>
        )}

        {activeSection === 'bmi' && (
          <main className="flex min-h-[100svh] flex-col pt-16">
            <div id="bmi" className="flex-1">
              <div id="calculator" aria-hidden="true" />
              <CalculatorPage
                onAddToBag={handleAddToBag}
                onBackToMenu={() => {
                  handleCategoryChange('ALL');
                  setSearchQuery('');
                  navigateToPage('catalog', { label: 'Fresh Menu' });
                }}
              />
            </div>

            <PageAdvanceBar
              prevPage={prevPage}
              nextPage={nextPage}
              onPrev={(e) => prevPage && navigateToPage(prevPage, { event: e })}
              onNext={(e) => nextPage && navigateToPage(nextPage, { event: e })}
            />
          </main>
        )}

        {activeSection === 'about' && (
          <main className="flex min-h-[100svh] flex-col pt-16">
            <div id="about" className="flex-1">
              <AboutUsPage
                onExploreMenu={() => {
                  handleCategoryChange('ALL');
                  setSearchQuery('');
                  navigateToPage('catalog', { label: 'Fresh Menu' });
                }}
                onViewWhyUs={() =>
                  navigateToPage('services', { label: 'Our Services' })
                }
              />
            </div>

            <PageAdvanceBar
              prevPage={prevPage}
              nextPage={nextPage}
              onPrev={(e) => prevPage && navigateToPage(prevPage, { event: e })}
              onNext={(e) => nextPage && navigateToPage(nextPage, { event: e })}
            />
          </main>
        )}

        {activeSection === 'contact' && (
          <main className="flex min-h-[100svh] flex-col justify-between bg-[#F3F8F1] pt-16">
            <section className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
              <div className="text-center">
                <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#2F6E1E]">
                  Contact Us
                </p>
                <h1 className="mt-2 font-display text-[36px] font-bold leading-[1.06] tracking-[-0.03em] text-[#182415] sm:text-[48px]">
                  Fresh Mornings, <span className="text-[#2F6E1E]">Every Day.</span>
                </h1>
                <p className="mx-auto mt-3 max-w-[50ch] text-[14.5px] leading-relaxed text-[#182415]/68 sm:text-[15.5px]">
                  Reach our morning kitchen for society drops, gym meal plans, or fresh daily bowls.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
                <div className="glass-card rounded-[24px] p-6 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#2F6E1E] text-white">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-display text-base font-bold text-[#182415]">Kitchen Hub</h2>
                  <p className="mt-1.5 text-[13px] text-[#182415]/68">
                    Fresh Kitchen Hub, Morning Society Delivery
                  </p>
                </div>

                <a
                  href="tel:+919876543210"
                  className="glass-card rounded-[24px] p-6 text-center transition-transform hover:-translate-y-0.5"
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#2F6E1E] text-white">
                    <Phone className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-display text-base font-bold text-[#182415]">Call Us</h2>
                  <p className="mt-1.5 text-[13px] font-semibold text-[#2F6E1E] tabular-nums">
                    +91 98765 43210
                  </p>
                </a>

                <a
                  href="mailto:hello@jogandeat.com"
                  className="glass-card rounded-[24px] p-6 text-center transition-transform hover:-translate-y-0.5"
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#2F6E1E] text-white">
                    <Mail className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-display text-base font-bold text-[#182415]">Email</h2>
                  <p className="mt-1.5 text-[13px] font-semibold text-[#2F6E1E]">
                    hello@jogandeat.com
                  </p>
                </a>
              </div>

              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={(e) => navigateToPage('about', { event: e, label: 'About Us' })}
                  className="inline-flex items-center gap-2 rounded-full border border-[#182415]/14 bg-white/80 px-4 py-2 text-xs font-semibold text-[#182415]/75 backdrop-blur-md transition-colors hover:border-[#2F6E1E] hover:text-[#2F6E1E]"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>Back to About Us</span>
                </button>
              </div>
            </section>

            <SiteFooter
              onNavigateHome={(e) => {
                handleCategoryChange('ALL');
                setSearchQuery('');
                navigateToPage('home', { event: e, heroStep: 0, label: 'Jog & Eat' });
              }}
              onNavigateAbout={(e) =>
                navigateToPage('about', { event: e, label: 'About Us' })
              }
              onNavigateCalculator={(e) =>
                navigateToPage('bmi', { event: e, label: 'BMI & Calories' })
              }
              onNavigateWhyUs={(e) =>
                navigateToPage('services', { event: e, label: 'Our Services' })
              }
              onOpenGrid={(e) => {
                handleCategoryChange('ALL');
                setViewMode('grid');
                navigateToPage('catalog', { event: e, label: 'Menu Grid' });
              }}
              onSelectCategory={(cat, e) => {
                handleCategoryChange(cat);
                setSearchQuery('');
                navigateToPage('catalog', {
                  event: e,
                  label: `${cat.charAt(0) + cat.slice(1).toLowerCase()} Menu`,
                });
              }}
            />
          </main>
        )}
      </GlassTransitionSurface>

      {/* Product Detail Drawer */}
      <ProductDetailDrawer
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={handleAddToBag}
      />

      {/* Shopping Bag Drawer */}
      <BagDrawer
        open={bagOpen}
        items={bagItems}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemove}
        onClearBag={() => setBagItems([])}
      />

      {/* Subtle frosted toast notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="glass-card-active pointer-events-none fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 rounded-full px-5 py-2.5 text-xs font-semibold text-[#182415] whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

interface PageAdvanceBarProps {
  prevPage: SectionId | null;
  nextPage: SectionId | null;
  onPrev: (e: React.MouseEvent) => void;
  onNext: (e: React.MouseEvent) => void;
}

const PageAdvanceBar: React.FC<PageAdvanceBarProps> = ({
  prevPage,
  nextPage,
  onPrev,
  onNext,
}) => {
  return (
    <div className="w-full border-t border-[#182415]/8 bg-[#F4F8F2]/85 px-4 py-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3">
        {prevPage ? (
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#182415]/12 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#182415]/75 transition-colors hover:border-[#2F6E1E] hover:text-[#2F6E1E]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>{SECTION_META[prevPage].label}</span>
          </button>
        ) : (
          <span />
        )}

        <span className="hidden text-[11px] font-medium text-[#182415]/48 sm:inline">
          Scroll at page edge or tap to switch with liquid glass transition
        </span>

        {nextPage ? (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#182415] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2F6E1E]"
          >
            <span>Next: {SECTION_META[nextPage].label}</span>
            <ArrowDown className="h-3.5 w-3.5 text-[#8AD469]" />
          </button>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
};
