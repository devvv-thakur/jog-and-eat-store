import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { ProductCategory } from '../data/products';

interface SiteFooterProps {
  onNavigateHome: (event?: React.MouseEvent) => void;
  onNavigateAbout: (event?: React.MouseEvent) => void;
  onNavigateCalculator: (event?: React.MouseEvent) => void;
  onNavigateWhyUs: (event?: React.MouseEvent) => void;
  onOpenGrid: (event?: React.MouseEvent) => void;
  onSelectCategory: (category: 'ALL' | ProductCategory, event?: React.MouseEvent) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onNavigateHome,
  onNavigateAbout,
  onNavigateCalculator,
  onNavigateWhyUs,
  onOpenGrid,
  onSelectCategory,
}) => {
  return (
    <footer id="contact" className="bg-[#182415] text-white">
      <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {/* Column 1: Brand summary */}
          <div>
            <button
              type="button"
              onClick={(e) => onNavigateHome(e)}
              className="font-display text-2xl font-bold tracking-[-0.02em] text-white whitespace-nowrap"
            >
              Jog &amp; <span className="text-[#8AD469]">Eat</span>
            </button>
            <p className="mt-3 max-w-[28ch] text-[13.5px] leading-relaxed text-white/68">
              Freshly prepared morning bowls, millet breakfasts, sandos, toasts, salads, and
              cold-pressed drinks made for active communities.
            </p>
          </div>

          {/* Column 2: Our Store */}
          <div>
            <h3 className="font-display text-[15px] font-bold text-white">Our Store</h3>
            <ul className="mt-4 space-y-2.5 text-[13.5px] text-white/70">
              <li>
                <button
                  type="button"
                  onClick={(e) => onNavigateHome(e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => onNavigateAbout(e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => onNavigateWhyUs(e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  Why Choose Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => onNavigateCalculator(e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  BMI &amp; Calorie Calculator
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => onOpenGrid(e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  Full Menu Grid
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Menu Categories */}
          <div>
            <h3 className="font-display text-[15px] font-bold text-white">Categories</h3>
            <ul className="mt-4 space-y-2.5 text-[13.5px] text-white/70">
              <li>
                <button
                  type="button"
                  onClick={(e) => onSelectCategory('BREAKFAST', e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  Breakfast &amp; Oats
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => onSelectCategory('SANDO', e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  Sandos &amp; Toasts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => onSelectCategory('SMOOTHIE', e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  Smoothies &amp; Juices
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => onSelectCategory('SALAD', e)}
                  className="transition-colors hover:text-[#8AD469]"
                >
                  Fresh Salads
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Get In Touch */}
          <div>
            <h3 className="font-display text-[15px] font-bold text-white">Get In Touch</h3>
            <ul className="mt-4 space-y-3 text-[13.5px] text-white/72">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8AD469]" />
                <span>Fresh Kitchen Hub, Morning Society Delivery</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#8AD469]" />
                <span className="tabular-nums">+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#8AD469]" />
                <span>hello@jogandeat.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-white/50">
          <p>© 2026 Jog &amp; Eat Store · Fresh mornings, clean nutrition.</p>
        </div>
      </div>
    </footer>
  );
};
