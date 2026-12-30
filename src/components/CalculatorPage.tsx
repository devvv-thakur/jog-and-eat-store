import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  LayoutGrid,
  Menu,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORY_FILTERS, Product, ProductCategory, PRODUCTS } from '../data/products';
import { NutrientCardSlider } from './NutrientCardSlider';
import { OrbitalDishSlider, OrbitalDishSliderHandle } from './OrbitalDishSlider';
import {
  ACTIVITY_OPTIONS,
  ActivityLevel,
  calculateBmi,
  calculateCaloriePlan,
  getProductMacros,
  GOAL_OPTIONS,
  GoalType,
  SexType,
  UnitSystem,
} from '../utils/nutrition';

export interface LoggedMeal {
  product: Product;
  servings: number;
}

interface CalculatorPageProps {
  onAddToBag: (product: Product, quantity?: number) => void;
  onBackToMenu: () => void;
}

type SortOption = 'order' | 'cal-asc' | 'cal-desc' | 'protein-desc' | 'fiber-desc' | 'carbs-asc';
type DirectoryView = 'cards' | 'table';

// Default 5 hero rail spotlight picks spanning Jog & Eat's strongest categories
const DEFAULT_RAIL_IDS = [
  'chicken-keema-palak-roti',
  'avocado-smoothie-bowl',
  'paneer-salad',
  'chocolate-peanut-butter-smoothie',
  'millet-idly-mint-chutney',
];

const DIETARY_FILTERS: ('ALL' | 'Veg' | 'Egg' | 'Non-Veg')[] = ['ALL', 'Veg', 'Egg', 'Non-Veg'];

const BMI_TONE_COLOR: Record<string, string> = {
  info: 'text-[#2D6E8E]',
  healthy: 'text-[#2F6E1E]',
  caution: 'text-[#A06214]',
  alert: 'text-[#9E2F2F]',
};

const DIETARY_DOT_CLASS: Record<Product['dietary'], string> = {
  Veg: 'bg-[#2F6E1E]',
  Egg: 'bg-[#C48219]',
  'Non-Veg': 'bg-[#A63A2A]',
};

export const CalculatorPage: React.FC<CalculatorPageProps> = ({
  onAddToBag,
  onBackToMenu,
}) => {
  // === Body & Goal Calculator State ===
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const [sex, setSex] = useState<SexType>('male');
  const [age, setAge] = useState(26);
  const [heightCm, setHeightCm] = useState(174);
  const [weightKg, setWeightKg] = useState(69);
  const [activity, setActivity] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<GoalType>('maintain');

  // === Hero Spotlight & Right Rail State ===
  const [featuredId, setFeaturedId] = useState<string>(DEFAULT_RAIL_IDS[0]);
  const [railOffset, setRailOffset] = useState(0);
  const [heroLoggedFlash, setHeroLoggedFlash] = useState(false);
  const orbitalRef = useRef<OrbitalDishSliderHandle>(null);

  // === Daily Meal Log ===
  const [loggedMeals, setLoggedMeals] = useState<LoggedMeal[]>([
    { product: PRODUCTS[3], servings: 1 }, // Millet Idly
    { product: PRODUCTS[19], servings: 1 }, // Paneer Salad
  ]);

  // === 31-Item Nutrient Directory Filters ===
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ProductCategory>('ALL');
  const [dietaryFilter, setDietaryFilter] = useState<'ALL' | Product['dietary']>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('order');
  const [directoryView, setDirectoryView] = useState<DirectoryView>('cards');

  // === Computed BMI & Daily Calorie Targets ===
  const bmiResult = useMemo(() => calculateBmi(weightKg, heightCm), [weightKg, heightCm]);
  const plan = useMemo(
    () => calculateCaloriePlan(weightKg, heightCm, age, sex, activity, goal),
    [weightKg, heightCm, age, sex, activity, goal]
  );

  // Unit display helpers
  const totalInches = Math.round(heightCm / 2.54);
  const heightFeet = Math.floor(totalInches / 12);
  const heightInchesRem = totalInches % 12;
  const weightLbs = Math.round(weightKg * 2.20462);

  // Featured item & 5-slot rail slice
  const featuredProduct = useMemo(
    () => PRODUCTS.find((p) => p.id === featuredId) ?? PRODUCTS[0],
    [featuredId]
  );
  const featuredMacros = useMemo(() => getProductMacros(featuredProduct), [featuredProduct]);

  const railProducts = useMemo(() => {
    if (railOffset === 0) {
      const defaults = DEFAULT_RAIL_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(
        Boolean
      ) as Product[];
      if (defaults.some((p) => p.id === featuredId)) return defaults;
      return [featuredProduct, ...defaults.slice(0, 4)];
    }
    const list: Product[] = [];
    for (let i = 0; i < 5; i++) {
      list.push(PRODUCTS[(railOffset + i) % PRODUCTS.length]);
    }
    return list;
  }, [railOffset, featuredId, featuredProduct]);

  // === Logged Meals Totals ===
  const logTotals = useMemo(() => {
    return loggedMeals.reduce(
      (acc, entry) => {
        const m = getProductMacros(entry.product);
        acc.calories += m.calories * entry.servings;
        acc.protein += m.protein * entry.servings;
        acc.carbs += m.carbs * entry.servings;
        acc.fiber += m.fiber * entry.servings;
        acc.fat += m.estimatedFat * entry.servings;
        acc.items += entry.servings;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fiber: 0, fat: 0, items: 0 }
    );
  }, [loggedMeals]);

  const caloriePercent = Math.min(
    100,
    Math.round((logTotals.calories / Math.max(1, plan.targetCalories)) * 100)
  );
  const remainingCalories = plan.targetCalories - logTotals.calories;

  // === Directory Filtered & Sorted List (all 31 menu items) ===
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      const matchesCat =
        selectedCategory === 'ALL' ||
        p.category === selectedCategory ||
        (selectedCategory === 'BOWL' &&
          (p.category === 'BOWL' || p.category === 'PUDDING' || p.category === 'SPECIAL'));
      if (!matchesCat) return false;
      if (dietaryFilter !== 'ALL' && p.dietary !== dietaryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.highlights.some((h) => h.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'cal-asc':
        sorted.sort((a, b) => getProductMacros(a).calories - getProductMacros(b).calories);
        break;
      case 'cal-desc':
        sorted.sort((a, b) => getProductMacros(b).calories - getProductMacros(a).calories);
        break;
      case 'protein-desc':
        sorted.sort((a, b) => getProductMacros(b).protein - getProductMacros(a).protein);
        break;
      case 'fiber-desc':
        sorted.sort((a, b) => getProductMacros(b).fiber - getProductMacros(a).fiber);
        break;
      case 'carbs-asc':
        sorted.sort((a, b) => getProductMacros(a).carbs - getProductMacros(b).carbs);
        break;
      default:
        break;
    }
    return sorted;
  }, [searchQuery, selectedCategory, dietaryFilter, sortBy]);

  // === Handlers ===
  const handleLogMeal = (product: Product, fromHero = false) => {
    setLoggedMeals((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, servings: item.servings + 1 }
            : item
        );
      }
      return [...prev, { product, servings: 1 }];
    });
    if (fromHero) {
      setHeroLoggedFlash(true);
      window.setTimeout(() => setHeroLoggedFlash(false), 1100);
    }
  };

  const handleUpdateServings = (productId: string, delta: number) => {
    setLoggedMeals((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, servings: item.servings + delta }
            : item
        )
        .filter((item) => item.servings > 0)
    );
  };

  const handleRemoveLogged = (productId: string) => {
    setLoggedMeals((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleFeatureFromDirectory = (product: Product) => {
    orbitalRef.current?.spinToProductId(product.id);
    document.getElementById('bmi')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const cycleRail = (dir: -1 | 1) => {
    setRailOffset((prev) => {
      const base = prev === 0 ? 0 : prev;
      return (base + dir * 5 + PRODUCTS.length) % PRODUCTS.length;
    });
  };

  const handleResetCalculator = () => {
    setSex('male');
    setAge(26);
    setHeightCm(174);
    setWeightKg(69);
    setActivity('moderate');
    setGoal('maintain');
    setUnitSystem('metric');
  };

  return (
    <div className="flex flex-col">
      {/* === 1. SPLIT-TONE ARCHITECTURAL HERO (Mirrors attached reference in Jog & Eat palette) === */}
      <section
        aria-label="BMI and Calorie Spotlight"
        className="relative w-full overflow-x-clip bg-gradient-to-br from-[#E7F0E4] via-[#F2F6F0] to-[#DCE7D8] px-4 pt-8 pb-12 sm:px-6 lg:px-10 lg:pt-10 lg:pb-14"
      >
        <div className="relative mx-auto max-w-[1220px]">
          {/* Oversized left-edge circular action button straddling card border */}
          <button
            type="button"
            onClick={() => handleLogMeal(featuredProduct, true)}
            title={`Log ${featuredProduct.name} to daily calculator`}
            aria-label={`Log ${featuredProduct.name} to daily calorie log`}
            className={`group absolute top-1/2 -left-6 z-30 hidden h-[68px] w-[68px] -translate-y-1/2 items-center justify-center rounded-full shadow-[0_18px_36px_-10px_rgba(24,36,21,0.5)] transition-all duration-300 lg:flex ${
              heroLoggedFlash
                ? 'scale-105 bg-[#2F6E1E] text-white'
                : 'bg-[#182415] text-white hover:scale-105 hover:bg-[#2F6E1E]'
            }`}
          >
            {heroLoggedFlash ? (
              <Check className="h-7 w-7 stroke-[2.5]" />
            ) : (
              <Plus className="h-7 w-7 stroke-[2.2] transition-transform duration-300 group-hover:rotate-90" />
            )}
          </button>

          {/* Main Split-Tone Rounded Architectural Card */}
          <div className="relative min-h-[540px] rounded-[28px] bg-[#182415] shadow-[0_42px_90px_-34px_rgba(24,36,21,0.42)] lg:min-h-[600px]">
            {/* Clipped background surface so concentric rings & split gradient stay cleanly inside corners */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
              {/* Left luminous botanical sage half dissolving smoothly into deep forest #182415 */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(96deg, #E8F1E5 0%, #D9E6D4 38%, #4F684A 54%, #1C2A18 68%, #151F12 100%)',
                }}
              />
              {/* Subtle vertical tonal wash matching the reference atmosphere */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 38% 48%, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0) 56%)',
                }}
              />
              {/* Concentric hairline radar arcs centered behind the dish */}
              <div className="absolute top-1/2 left-[34%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/55 sm:h-[520px] sm:w-[520px]" />
              <div className="absolute top-1/2 left-[34%] h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/35 sm:h-[760px] sm:w-[760px]" />
              <div className="absolute top-1/2 left-[34%] h-[860px] w-[860px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#182415]/10 sm:h-[980px] sm:w-[980px]" />
            </div>

            {/* Inner Grid Layout */}
            <div className="relative z-10 flex min-h-[540px] flex-col justify-between p-6 sm:p-9 lg:min-h-[600px] lg:p-11">
              {/* Top Bar: Wordmark on left, Outlined Square Badges on right */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display text-xl font-bold tracking-[-0.02em] text-[#182415]">
                    Jog &amp; <span className="text-[#2F6E1E]">Eat</span>
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#182415]/60">
                    BMI &amp; Nutrition Studio
                  </p>
                </div>

                {/* Outlined square badges mirroring HD / 18+ / ☰ */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollToSection('bmi-engine')}
                    className="flex h-10 min-w-[44px] items-center justify-center rounded-md border border-white/35 bg-white/6 px-2.5 text-[11px] font-bold tracking-[0.06em] text-white backdrop-blur-sm transition-colors hover:border-[#8AD469] hover:text-[#8AD469]"
                  >
                    BMI
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('daily-log')}
                    className="flex h-10 min-w-[48px] items-center justify-center rounded-md border border-white/35 bg-white/6 px-2.5 text-[11px] font-bold tracking-[0.06em] text-white backdrop-blur-sm transition-colors hover:border-[#8AD469] hover:text-[#8AD469]"
                  >
                    KCAL
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('nutrient-directory')}
                    aria-label="Jump to all 31 menu items"
                    title="Jump to all 31 menu items"
                    className="flex h-10 w-10 items-center justify-center rounded-md border border-white/35 bg-white/10 text-white backdrop-blur-sm transition-colors hover:border-[#8AD469] hover:bg-[#2F6E1E]/60"
                  >
                    <Menu className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Middle Band: Left Stacked Headline + Center Dish Cutout + Right Edge-Breaking Rail */}
              <div className="relative my-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                {/* Left Column: Oversized Stacked Title & Live Dish Details (updates smoothly as active item takes main spotlight) */}
                <div
                  key={featuredProduct.id}
                  className="relative z-20 transition-all duration-300 lg:col-span-5"
                >
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#2F6E1E]">
                    <span className="tabular-nums">Item {featuredProduct.orderNumber}</span>
                    <span className="text-[#182415]/30">·</span>
                    <span>{featuredProduct.category}</span>
                    <span className="text-[#182415]/30">·</span>
                    <span className="inline-flex items-center gap-1 text-[#182415]/75">
                      <span
                        className={`h-2 w-2 rounded-full ${DIETARY_DOT_CLASS[featuredProduct.dietary]}`}
                      />
                      {featuredProduct.dietary}
                    </span>
                  </div>

                  <h1 className="mt-2 font-display text-[36px] font-extrabold uppercase leading-[0.94] tracking-[-0.03em] text-[#182415] sm:text-[48px] lg:text-[54px]">
                    {featuredProduct.name}
                  </h1>

                  <p className="mt-3 max-w-[38ch] text-[13.5px] leading-[1.58] text-[#182415]/82 sm:text-[14.5px]">
                    {featuredProduct.description}
                  </p>

                  {/* Crisp inline nutrient readout for featured dish */}
                  <div className="mt-5 grid max-w-[380px] grid-cols-4 gap-2 border-y border-[#182415]/14 py-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#182415]/55">
                        Energy
                      </p>
                      <p className="mt-0.5 font-display text-[17px] font-bold text-[#182415] tabular-nums">
                        {featuredMacros.calories}
                      </p>
                      <p className="text-[10px] text-[#182415]/55">kcal</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#182415]/55">
                        Protein
                      </p>
                      <p className="mt-0.5 font-display text-[17px] font-bold text-[#2F6E1E] tabular-nums">
                        {featuredMacros.protein}g
                      </p>
                      <p className="text-[10px] text-[#182415]/55">lean</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#182415]/55">
                        Carbs
                      </p>
                      <p className="mt-0.5 font-display text-[17px] font-bold text-[#182415] tabular-nums">
                        {featuredMacros.carbs}g
                      </p>
                      <p className="text-[10px] text-[#182415]/55">fuel</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#182415]/55">
                        Fiber
                      </p>
                      <p className="mt-0.5 font-display text-[17px] font-bold text-[#182415] tabular-nums">
                        {featuredMacros.fiber}g
                      </p>
                      <p className="text-[10px] text-[#182415]/55">gut</p>
                    </div>
                  </div>

                  {/* Mobile / quick action buttons */}
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleLogMeal(featuredProduct, true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#182415] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2F6E1E]"
                    >
                      {heroLoggedFlash ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#8AD469]" />
                          <span>Logged to Today</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5 text-[#8AD469]" />
                          <span>Log This Meal</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToBag(featuredProduct, 1)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#182415]/22 bg-white/70 px-4 py-2 text-xs font-semibold text-[#182415] backdrop-blur-sm transition-colors hover:border-[#2F6E1E] hover:bg-white"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 text-[#2F6E1E]" />
                      <span>Add to Bag</span>
                    </button>
                  </div>
                </div>

                {/* Center Focal Visual: Interactive Semicircular Round-Table Orbital Slider */}
                <OrbitalDishSlider
                  ref={orbitalRef}
                  products={PRODUCTS}
                  activeId={featuredId}
                  onActiveChange={(product) => setFeaturedId(product.id)}
                  targetCalories={plan.targetCalories}
                  variant="hero"
                />

                {/* Right Column: Stacked Numbered Selector Rail with edge-breaking thumbnails */}
                <div className="relative z-20 flex flex-col gap-2.5 lg:col-span-3 lg:-mr-[52px]">
                  <div className="mb-0.5 flex items-center justify-end gap-1.5 text-white/65">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">
                      Quick Picks ({railOffset === 0 ? 'Featured' : `${railOffset + 1}–${Math.min(PRODUCTS.length, railOffset + 5)}`})
                    </span>
                    <button
                      type="button"
                      onClick={() => cycleRail(-1)}
                      aria-label="Previous 5 menu items"
                      className="rounded border border-white/20 p-1 hover:border-[#8AD469] hover:text-[#8AD469]"
                    >
                      <ChevronUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleRail(1)}
                      aria-label="Next 5 menu items"
                      className="rounded border border-white/20 p-1 hover:border-[#8AD469] hover:text-[#8AD469]"
                    >
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </div>

                  {railProducts.map((item) => {
                    const active = item.id === featuredProduct.id;
                    const macros = getProductMacros(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => orbitalRef.current?.spinToProductId(item.id)}
                        className={`group flex items-center justify-end gap-3 rounded-lg p-1 text-right transition-all ${
                          active
                            ? 'bg-white/10 ring-1 ring-[#8AD469]/65'
                            : 'hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="min-w-0 flex-1 pl-2">
                          <p
                            className={`font-display text-xs font-bold leading-none tabular-nums ${
                              active ? 'text-[#8AD469]' : 'text-white/90'
                            }`}
                          >
                            {item.orderNumber}
                          </p>
                          <p className="mt-1 truncate text-[12px] font-semibold leading-tight text-white/92">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-[10.5px] font-medium text-white/60 tabular-nums">
                            {macros.calories} kcal · {macros.protein}g P
                          </p>
                        </div>
                        <div className="relative h-[54px] w-[86px] shrink-0 overflow-hidden rounded-[6px] border border-white/25 bg-white shadow-[0_10px_20px_-8px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.03]">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-contain p-0.5"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Bar: Giant Tabular BMI Readout + Daily Calorie Target Trigger */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <button
                  type="button"
                  onClick={() => scrollToSection('bmi-engine')}
                  className="group flex items-end gap-3 text-left"
                >
                  <span className="font-display text-[48px] font-extrabold leading-[0.85] tracking-[-0.04em] text-[#182415] tabular-nums sm:text-[62px]">
                    {bmiResult.bmi.toFixed(1)}
                  </span>
                  <div className="pb-1">
                    <p className={`text-[11px] font-bold uppercase tracking-[0.12em] ${BMI_TONE_COLOR[bmiResult.tone]}`}>
                      BMI · {bmiResult.label}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 font-display text-[14px] font-bold uppercase tracking-[0.04em] text-[#182415]">
                      <span className="tabular-nums">{plan.targetCalories.toLocaleString()} KCAL / DAY</span>
                      <ChevronRight className="h-4 w-4 text-[#2F6E1E] transition-transform group-hover:translate-x-0.5" />
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-3 text-xs font-medium text-white/75">
                  <span className="tabular-nums">
                    Logged: <strong className="text-[#8AD469]">{logTotals.calories}</strong> /{' '}
                    {plan.targetCalories} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() => scrollToSection('nutrient-directory')}
                    className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:border-[#8AD469] hover:text-[#8AD469]"
                  >
                    <span>All 31 Items</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === 2. INTERACTIVE BMI & CALORIE CALCULATOR + TODAY'S MEAL LOG === */}
      <section
        id="bmi-engine"
        style={{ scrollMarginTop: '72px' }}
        className="mx-auto w-full max-w-[1260px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2F6E1E]">
              Personalized Nutrition
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-[-0.025em] text-[#182415] sm:text-[36px]">
              BMI &amp; Daily Calorie Calculator
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="glass-panel flex rounded-full p-1">
              <button
                type="button"
                onClick={() => setUnitSystem('metric')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  unitSystem === 'metric'
                    ? 'bg-[#2F6E1E] text-white'
                    : 'text-[#182415]/65 hover:text-[#182415]'
                }`}
              >
                cm / kg
              </button>
              <button
                type="button"
                onClick={() => setUnitSystem('imperial')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  unitSystem === 'imperial'
                    ? 'bg-[#2F6E1E] text-white'
                    : 'text-[#182415]/65 hover:text-[#182415]'
                }`}
              >
                ft / lbs
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetCalculator}
              className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#182415]/75 transition-colors hover:text-[#2F6E1E]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Panel: Inputs */}
          <div className="glass-card rounded-[26px] p-6 sm:p-7 lg:col-span-6">
            {/* Sex selector */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#182415]/55">
                Biological Sex
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {(['male', 'female'] as SexType[]).map((s) => {
                  const active = sex === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSex(s)}
                      className={`rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition-all ${
                        active
                          ? 'border-[#2F6E1E] bg-[#2F6E1E] text-white'
                          : 'border-[#182415]/10 bg-white/80 text-[#182415]/75 hover:border-[#2F6E1E]/40'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Age, Height, Weight sliders & numeric inputs */}
            <div className="mt-6 space-y-5">
              {/* Age */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#182415]">
                  <span>Age</span>
                  <span className="font-display text-base font-bold text-[#2F6E1E] tabular-nums">
                    {age} yrs
                  </span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={85}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  aria-label="Age in years"
                  className="mt-2 w-full accent-[#2F6E1E]"
                />
              </div>

              {/* Height */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#182415]">
                  <span>Height</span>
                  <span className="font-display text-base font-bold text-[#2F6E1E] tabular-nums">
                    {unitSystem === 'metric'
                      ? `${heightCm} cm`
                      : `${heightFeet}' ${heightInchesRem}"`}
                  </span>
                </div>
                <input
                  type="range"
                  min={130}
                  max={215}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  aria-label="Height"
                  className="mt-2 w-full accent-[#2F6E1E]"
                />
              </div>

              {/* Weight */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#182415]">
                  <span>Weight</span>
                  <span className="font-display text-base font-bold text-[#2F6E1E] tabular-nums">
                    {unitSystem === 'metric' ? `${weightKg} kg` : `${weightLbs} lbs`}
                  </span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={150}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  aria-label="Weight"
                  className="mt-2 w-full accent-[#2F6E1E]"
                />
              </div>
            </div>

            {/* Activity Level */}
            <div className="mt-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#182415]/55">
                Weekly Activity
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ACTIVITY_OPTIONS.map((opt) => {
                  const active = activity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActivity(opt.id)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        active
                          ? 'border-[#2F6E1E] bg-[#EEF5EB]'
                          : 'border-[#182415]/10 bg-white/75 hover:border-[#2F6E1E]/35'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#182415]">{opt.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#182415]/60">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Goal */}
            <div className="mt-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#182415]/55">
                Daily Goal
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {GOAL_OPTIONS.map((opt) => {
                  const active = goal === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGoal(opt.id)}
                      className={`rounded-xl border px-3 py-2.5 text-center transition-all ${
                        active
                          ? 'border-[#182415] bg-[#182415] text-white'
                          : 'border-[#182415]/10 bg-white/75 text-[#182415]/80 hover:border-[#2F6E1E]/40'
                      }`}
                    >
                      <p className="text-xs font-bold">{opt.label}</p>
                      <p
                        className={`mt-0.5 text-[10px] ${
                          active ? 'text-[#8AD469]' : 'text-[#182415]/50'
                        }`}
                      >
                        {opt.delta === 0 ? 'Balanced' : opt.delta > 0 ? `+${opt.delta}` : opt.delta}{' '}
                        {opt.delta !== 0 ? 'kcal' : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Live BMI Readout + Macro Targets + Daily Meal Log */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            {/* Dark botanical results card matching split-tone identity */}
            <div className="rounded-[26px] bg-[#182415] p-6 text-white shadow-[0_28px_60px_-28px_rgba(24,36,21,0.45)] sm:p-7">
              <div className="grid grid-cols-2 gap-6 border-b border-white/12 pb-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8AD469]">
                    Your BMI
                  </p>
                  <p className="mt-1 font-display text-[44px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
                    {bmiResult.bmi.toFixed(1)}
                  </p>
                  <p className="mt-1.5 text-xs font-semibold text-white/80">{bmiResult.label}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8AD469]">
                    Daily Target
                  </p>
                  <p className="mt-1 font-display text-[44px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
                    {plan.targetCalories.toLocaleString()}
                  </p>
                  <p className="mt-1.5 text-xs text-white/65 tabular-nums">
                    kcal / day · BMR {plan.bmr} · TDEE {plan.tdee}
                  </p>
                </div>
              </div>

              {/* BMI Spectrum Gauge */}
              <div className="mt-5">
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#5B9BD5] via-[#8AD469] via-55% to-[#D96B43]">
                  <div
                    style={{ left: `${bmiResult.markerPercent}%` }}
                    className="absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_2px_#182415] transition-all duration-300"
                  />
                </div>
                <div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-white/55 tabular-nums">
                  <span>14</span>
                  <span>18.5</span>
                  <span>25</span>
                  <span>30</span>
                  <span>36</span>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-white/80">
                  {bmiResult.guidance}
                </p>
              </div>

              {/* Recommended Daily Macros */}
              <div className="mt-5 grid grid-cols-4 gap-2 border-t border-white/12 pt-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">
                    Protein
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-[#8AD469] tabular-nums">
                    {plan.proteinTargetG}g
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">
                    Carbs
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
                    {plan.carbsTargetG}g
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">
                    Fat
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
                    {plan.fatTargetG}g
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">
                    Fiber
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">
                    {plan.fiberTargetG}g
                  </p>
                </div>
              </div>
            </div>

            {/* Today's Logged Meals Tracker */}
            <div
              id="daily-log"
              style={{ scrollMarginTop: '80px' }}
              className="glass-card flex flex-1 flex-col rounded-[26px] p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#182415]">
                    Today&apos;s Calorie Log
                  </h3>
                  <p className="text-xs text-[#182415]/60 tabular-nums">
                    {logTotals.calories} kcal logged ·{' '}
                    {remainingCalories >= 0
                      ? `${remainingCalories} kcal remaining`
                      : `${Math.abs(remainingCalories)} kcal over goal`}
                  </p>
                </div>
                {loggedMeals.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setLoggedMeals([])}
                    className="text-xs font-semibold text-[#182415]/50 transition-colors hover:text-[#9E2F2F]"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#182415]/10">
                <div
                  style={{ width: `${caloriePercent}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    remainingCalories < 0 ? 'bg-[#C48219]' : 'bg-[#2F6E1E]'
                  }`}
                />
              </div>

              {/* Macro totals strip */}
              <div className="mt-3 flex flex-wrap gap-4 text-[11.5px] font-semibold text-[#182415]/70 tabular-nums">
                <span>
                  P: <strong className="text-[#2F6E1E]">{logTotals.protein}g</strong> /{' '}
                  {plan.proteinTargetG}g
                </span>
                <span>
                  C: <strong className="text-[#182415]">{logTotals.carbs}g</strong> /{' '}
                  {plan.carbsTargetG}g
                </span>
                <span>
                  F: <strong className="text-[#182415]">{logTotals.fat}g</strong> /{' '}
                  {plan.fatTargetG}g
                </span>
                <span>
                  Fiber: <strong className="text-[#182415]">{logTotals.fiber}g</strong> /{' '}
                  {plan.fiberTargetG}g
                </span>
              </div>

              {/* Logged rows */}
              <div className="slim-scroll mt-4 max-h-[210px] space-y-2 overflow-y-auto pr-1">
                {loggedMeals.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#182415]/15 py-7 text-center text-xs text-[#182415]/55">
                    Pick any dish from the hero or 31-item menu below to calculate your day.
                  </div>
                ) : (
                  loggedMeals.map(({ product, servings }) => {
                    const m = getProductMacros(product);
                    return (
                      <div
                        key={product.id}
                        className="flex items-center gap-3 rounded-xl border border-[#182415]/8 bg-white/85 p-2"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#182415]">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-[#182415]/60 tabular-nums">
                            {m.calories * servings} kcal · {m.protein * servings}g P ·{' '}
                            {m.carbs * servings}g C
                          </p>
                        </div>
                        <div className="flex items-center gap-1 rounded-full border border-[#182415]/12 bg-white px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateServings(product.id, -1)}
                            aria-label={`Decrease servings of ${product.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-[#182415]/8"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[18px] text-center text-xs font-bold tabular-nums">
                            {servings}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateServings(product.id, 1)}
                            aria-label={`Increase servings of ${product.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-[#182415]/8"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveLogged(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="p-1 text-[#182415]/40 hover:text-[#9E2F2F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {loggedMeals.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    loggedMeals.forEach(({ product, servings }) =>
                      onAddToBag(product, servings)
                    );
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2F6E1E] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#245616]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Add All Logged Meals ({logTotals.items}) to Bag</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* === 3. COMPLETE 31-ITEM MENU NUTRIENT DIRECTORY === */}
      <section
        id="nutrient-directory"
        style={{ scrollMarginTop: '72px' }}
        className="w-full border-t border-[#182415]/8 bg-[#F6F9F5] py-10 lg:py-12"
      >
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2F6E1E]">
                Complete Menu Nutrition
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold tracking-[-0.025em] text-[#182415] sm:text-[36px]">
                All {PRODUCTS.length} Menu Items &amp; Nutrients
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search */}
              <label className="glass-panel flex items-center rounded-full px-3.5 py-2 sm:w-[230px]">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#182415]/45" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search menu items..."
                  aria-label="Search menu items"
                  className="ml-2 w-full bg-transparent text-xs text-[#182415] placeholder:text-[#182415]/45 outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="text-[#182415]/45 hover:text-[#182415]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>

              {/* Sort dropdown */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort menu items"
                className="glass-panel rounded-full px-3.5 py-2 text-xs font-semibold text-[#182415] outline-none"
              >
                <option value="order">Sort: Menu Order</option>
                <option value="cal-asc">Lowest Calories</option>
                <option value="cal-desc">Highest Calories</option>
                <option value="protein-desc">Highest Protein</option>
                <option value="fiber-desc">Highest Fiber</option>
                <option value="carbs-asc">Lowest Carbs</option>
              </select>

              {/* View toggle */}
              <div className="glass-panel flex rounded-full p-1">
                <button
                  type="button"
                  onClick={() => setDirectoryView('cards')}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    directoryView === 'cards'
                      ? 'bg-[#2F6E1E] text-white'
                      : 'text-[#182415]/65 hover:text-[#182415]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDirectoryView('table')}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    directoryView === 'table'
                      ? 'bg-[#2F6E1E] text-white'
                      : 'text-[#182415]/65 hover:text-[#182415]'
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sheet</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category & Dietary Filter Row */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#182415]/8 pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_FILTERS.map((f) => {
                const active = selectedCategory === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedCategory(f.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#182415] text-white'
                        : 'border border-[#182415]/10 bg-white text-[#182415]/70 hover:border-[#2F6E1E]/40 hover:text-[#182415]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {DIETARY_FILTERS.map((d) => {
                const active = dietaryFilter === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietaryFilter(d)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#2F6E1E] text-white'
                        : 'border border-[#182415]/10 bg-white text-[#182415]/65 hover:text-[#182415]'
                    }`}
                  >
                    {d === 'ALL' ? 'All Diets' : d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-[#182415]/55">
            <span className="tabular-nums">
              Showing {filteredProducts.length} of {PRODUCTS.length} items
            </span>
            <button
              type="button"
              onClick={onBackToMenu}
              className="font-semibold text-[#2F6E1E] hover:underline"
            >
              Open Interactive Carousel Menu →
            </button>
          </div>

          {/* Compact Sliding Card Deck or Scrollable Nutrient Sheet */}
          {directoryView === 'cards' ? (
            <NutrientCardSlider
              products={filteredProducts}
              targetCalories={plan.targetCalories}
              loggedMeals={loggedMeals}
              onLogMeal={(product) => handleLogMeal(product)}
              onSpotlight={handleFeatureFromDirectory}
              onAddToBag={onAddToBag}
            />
          ) : (
            /* Compact side-by-side Nutrition Sheet for all 31 items */
            <div className="slim-scroll mt-4 max-h-[420px] overflow-auto rounded-[22px] border border-[#182415]/10 bg-white shadow-[0_14px_34px_-24px_rgba(24,36,21,0.2)]">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#182415]">
                  <tr className="border-b border-[#182415]/10 bg-[#182415] text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/85">
                    <th className="px-4 py-3.5">#</th>
                    <th className="px-4 py-3.5">Dish</th>
                    <th className="px-3 py-3.5">Diet</th>
                    <th className="px-3 py-3.5">Serving</th>
                    <th className="px-3 py-3.5 text-right">Calories</th>
                    <th className="px-3 py-3.5 text-right">Protein</th>
                    <th className="px-3 py-3.5 text-right">Carbs</th>
                    <th className="px-3 py-3.5 text-right">Fiber</th>
                    <th className="px-3 py-3.5 text-right">Fat*</th>
                    <th className="px-3 py-3.5 text-right">% Goal</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182415]/6">
                  {filteredProducts.map((product) => {
                    const m = getProductMacros(product);
                    const pct = Math.round((m.calories / Math.max(1, plan.targetCalories)) * 100);
                    const loggedEntry = loggedMeals.find((l) => l.product.id === product.id);
                    return (
                      <tr
                        key={product.id}
                        className="transition-colors hover:bg-[#F3F8F1]"
                      >
                        <td className="px-4 py-3 font-mono text-[11px] font-semibold text-[#182415]/45 tabular-nums">
                          {product.orderNumber}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-9 w-9 shrink-0 rounded-full border border-[#182415]/8 bg-white object-contain p-0.5"
                            />
                            <div>
                              <p className="font-display text-[13px] font-bold text-[#182415]">
                                {product.name}
                              </p>
                              <p className="text-[10.5px] text-[#182415]/55">{product.category}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#182415]/75">
                            <span
                              className={`h-2 w-2 rounded-full ${DIETARY_DOT_CLASS[product.dietary]}`}
                            />
                            {product.dietary}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-[#182415]/65 whitespace-nowrap">
                          {product.serving}
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-[#182415] tabular-nums">
                          {m.calories} kcal
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-[#2F6E1E] tabular-nums">
                          {m.protein} g
                        </td>
                        <td className="px-3 py-3 text-right font-medium text-[#182415]/80 tabular-nums">
                          {m.carbs} g
                        </td>
                        <td className="px-3 py-3 text-right font-medium text-[#182415]/80 tabular-nums">
                          {m.fiber} g
                        </td>
                        <td className="px-3 py-3 text-right font-medium text-[#182415]/65 tabular-nums">
                          {m.estimatedFat} g
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-[#2F6E1E] tabular-nums">
                          {pct}%
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleLogMeal(product)}
                              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                loggedEntry
                                  ? 'bg-[#EEF5EB] text-[#2F6E1E]'
                                  : 'bg-[#182415] text-white hover:bg-[#2F6E1E]'
                              }`}
                            >
                              {loggedEntry ? `+1 (${loggedEntry.servings})` : '+ Log'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onAddToBag(product, 1)}
                              aria-label={`Add ${product.name} to bag`}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#182415]/14 text-[#182415]/70 hover:border-[#2F6E1E] hover:text-[#2F6E1E]"
                            >
                              <ShoppingBag className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 text-[11px] text-[#182415]/48">
            *Fat grams are estimated from remaining caloric density after protein and carbohydrates
            (4 kcal/g) divided by 9 kcal/g. Daily targets use the Mifflin-St Jeor equation for
            general wellness guidance.
          </p>
        </div>
      </section>
    </div>
  );
};
