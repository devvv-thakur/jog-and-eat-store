import { ProductCategory } from './products';

export interface WhyChooseStory {
  id: string;
  indexLabel: string;
  tabLabel: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  tagline: string;
  highlights: string[];
  ctaLabel: string;
  targetCategory: 'ALL' | ProductCategory;
  videoSrc: string;
}

export const WHY_CHOOSE_STORIES: WhyChooseStory[] = [
  {
    id: 'societies',
    indexLabel: '01',
    tabLabel: 'Societies',
    titleLine1: 'Fresh mornings',
    titleLine2: 'Without rushing',
    description:
      'From sunrise jogs to balcony breakfasts, Jog & Eat delivers wholesome bowls, cold-pressed juices, and family-friendly meal boxes straight to your gated community — prepared fresh right as your morning begins.',
    tagline: 'Healthy Mornings. Happy Communities.',
    highlights: ['Morning doorstep drops', 'Family breakfast boxes', 'Fresh seasonal fruit'],
    ctaLabel: 'Explore the menu',
    targetCategory: 'ALL',
    videoSrc: '/assets/aistudio/Societies_8ca832d6.webm',
  },
  {
    id: 'athletes',
    indexLabel: '02',
    tabLabel: 'Athletes',
    titleLine1: 'Built to fuel',
    titleLine2: 'Peak performance',
    description:
      'Train hard on the track and recover smarter right after. Our macro-balanced oat bowls, crisp fruit sides, and energizing smoothies replenish clean carbs and hydration the moment your session wraps up.',
    tagline: 'Fuel Your Performance.',
    highlights: ['Post-run recovery bowls', 'Clean complex carbs', 'Natural hydration'],
    ctaLabel: 'View recovery bowls',
    targetCategory: 'BOWL',
    videoSrc: '/assets/aistudio/Atheletes_df8a3e85.webm',
  },
  {
    id: 'gym',
    indexLabel: '03',
    tabLabel: 'Gym',
    titleLine1: 'Eat smart after',
    titleLine2: 'Every single rep',
    description:
      'Skip heavy takeout and sugary shakes. Pair your daily workout with protein-rich overnight oats, grilled paneer options, and cold-blended avocado smoothies crafted to support lean, consistent strength.',
    tagline: 'Fuel Your Fitness. Eat Smart. Stay Strong.',
    highlights: ['High-protein pairings', 'Quick post-gym pickup', 'Blended green smoothies'],
    ctaLabel: 'See protein picks',
    targetCategory: 'SMOOTHIE',
    videoSrc: '/assets/aistudio/Gym_3638f948.webm',
  },
  {
    id: 'busy-people',
    indexLabel: '04',
    tabLabel: 'Busy People',
    titleLine1: 'Busy schedule',
    titleLine2: 'Healthy choices',
    description:
      'Tight deadlines should never decide what you eat. Tap once to receive desk-ready meal boxes and refreshing berry smoothies built for steady focus and clean energy throughout your workday.',
    tagline: 'Busy Schedule. Healthy Choices.',
    highlights: ['Desk-ready meal boxes', 'Steady all-day energy', 'Zero prep required'],
    ctaLabel: 'Browse salads & meals',
    targetCategory: 'SALAD',
    videoSrc: '/assets/aistudio/Busy_people_e498fc30.webm',
  },
];
