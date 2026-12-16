import { useEffect } from 'react';
import { Plus, RotateCw, X } from 'lucide-react';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { useIzemStore } from '../state/useIzemStore';
import { formatDzd } from '../utils/izemLogic';

export function RangeLineupSection() {
  const hoveredCard = useIzemStore((s) => s.hoveredCard);
  const openCard = useIzemStore((s) => s.openCard);
  const setHoveredCard = useIzemStore((s) => s.setHoveredCard);
  const tapCard = useIzemStore((s) => s.tapCard);
  const closeCard = useIzemStore((s) => s.closeCard);
  const enqueueFlyToken = useIzemStore((s) => s.enqueueFlyToken);

  // Close open card on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCard();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeCard]);

  return (
    <section
      id="section-range"
      data-testid="range-section"
      className="relative z-[15] w-full py-24 sm:py-32 px-4 sm:px-8 bg-[#f2ece1]"
    >
      <div className="max-w-[1320px] mx-auto">
        {/* Heading */}
        <div className="mb-10 sm:mb-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#16120e]/65 mb-2">
              06. The range
            </p>
            <h2 className="font-display text-4xl sm:text-7xl font-black tracking-tight text-[#16120e] leading-[0.92]">
              THE{' '}
              <span className="font-serif-accent italic font-medium text-[var(--accent)]">
                line-up
              </span>
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#16120e]/75 max-w-sm">
            Six real Algerian cans and bottles. Natural caffeine, wild guarana, zero synthetic taurine.
          </p>
        </div>

        {/* 6 Product Cards (2x3 on phone, 3x2 on tablet, 6-up row on desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {IZEM_DRINKS.map((drink, i) => {
            const isHovered = hoveredCard === i;
            const isOpen = openCard === i;
            const isDimmed = openCard !== null && !isOpen;

            return (
              <div
                key={drink.id}
                data-testid={`range-card-${drink.id}`}
                onMouseEnter={() => setHoveredCard(i)}
                onMouseLeave={() => setHoveredCard(null)}
                className={`relative perspective-1200 transition-opacity duration-300 ${
                  isDimmed ? 'opacity-45' : 'opacity-100'
                }`}
              >
                <div
                  className={`relative w-full aspect-[2/3] rounded-2xl preserve-3d transition-transform duration-700 ${
                    isOpen ? 'rotate-y-180 z-[35]' : isHovered ? '-translate-y-2' : ''
                  }`}
                >
                  {/* FRONT FACE */}
                  <div
                    className="absolute inset-0 rounded-2xl p-3 sm:p-4 flex flex-col justify-between backface-hidden overflow-hidden border border-[#16120e]/10 shadow-md"
                    style={{
                      background: `radial-gradient(circle at 50% 42%, ${drink.colors.cardGlow}45 0%, ${drink.colors.cardBg} 100%)`,
                    }}
                  >
                    {/* Dashed inner craft frame */}
                    <div className="absolute inset-2 rounded-xl border border-dashed border-[#f2ece1]/25 pointer-events-none" />

                    {/* Top: Name & Format (click area opens flip) */}
                    <button
                      type="button"
                      onClick={() => tapCard(i)}
                      aria-label={`Inspect IZEM ${drink.name} nutrition and notes`}
                      className="relative z-10 text-left w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2ece1] rounded-lg"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-[#f2ece1]/75">
                        <span>0{i + 1}</span>
                        <span>{drink.volume}</span>
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-black text-[#f2ece1] tracking-tight truncate">
                        {drink.name}
                      </h3>
                    </button>

                    {/* Reserved Can/Bottle Box where ProductFlightLayer lands the real photo */}
                    <button
                      type="button"
                      onClick={() => tapCard(i)}
                      aria-label={`Flip IZEM ${drink.name} card`}
                      className="relative flex-1 w-full flex items-center justify-center my-1 cursor-pointer"
                    >
                      <div
                        data-can-box={i}
                        className="w-[74%] h-[88%] relative flex items-center justify-center pointer-events-none"
                      />
                      {/* Peeking flavor badge on hover */}
                      {drink.badgeIconSrc && (
                        <img
                          src={drink.badgeIconSrc}
                          alt=""
                          className={`absolute right-0 bottom-2 w-10 h-10 object-contain transition-all duration-300 pointer-events-none ${
                            isHovered ? 'translate-x-1 opacity-100 scale-110' : 'translate-x-3 opacity-0 scale-75'
                          }`}
                        />
                      )}
                    </button>

                    {/* Bottom: Price + Round Add Button */}
                    <div className="relative z-20 flex items-center justify-between gap-2 pt-1">
                      <span className="font-display text-sm sm:text-base font-black tabular-nums text-[#f2ece1]">
                        {formatDzd(drink.priceDzd)}
                      </span>

                      <button
                        type="button"
                        data-testid={`range-add-${drink.id}`}
                        aria-label={`Add IZEM ${drink.name} to cart`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          enqueueFlyToken({
                            drinkIndex: i,
                            sourceRect: {
                              left: rect.left,
                              top: rect.top,
                              width: rect.width,
                              height: rect.height,
                            },
                          });
                        }}
                        className="w-9 h-9 rounded-full bg-[#f2ece1] text-[#16120e] flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  {/* BACK FACE (Specs & Tasting Notes) */}
                  <div
                    className="absolute inset-0 rounded-2xl p-4 flex flex-col justify-between backface-hidden rotate-y-180 bg-[#16120e] text-[#f2ece1] border border-[#f2ece1]/20 shadow-2xl"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="text-[10px] font-bold uppercase tracking-widest"
                          style={{ color: drink.colors.cardGlow }}
                        >
                          {drink.format}
                        </span>
                        <h3 className="font-display text-xl font-black">{drink.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => closeCard()}
                        aria-label={`Close ${drink.name} details`}
                        className="w-8 h-8 rounded-full border border-[#f2ece1]/20 flex items-center justify-center hover:bg-[#f2ece1]/10 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-[#f2ece1]/10">
                        <span className="text-[#f2ece1]/60">Caffeine</span>
                        <span className="font-mono font-bold tabular-nums">{drink.caffeine}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-[#f2ece1]/10">
                        <span className="text-[#f2ece1]/60">Vitamins</span>
                        <span className="font-mono font-bold">{drink.vitamins}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-[#f2ece1]/10">
                        <span className="text-[#f2ece1]/60">Serve</span>
                        <span className="font-mono font-bold tabular-nums">{drink.serveTempC}°C</span>
                      </div>
                      <p className="text-[11px] text-[#f2ece1]/75 leading-snug pt-1 line-clamp-3">
                        {drink.blurb}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          enqueueFlyToken({
                            drinkIndex: i,
                            sourceRect: {
                              left: rect.left,
                              top: rect.top,
                              width: rect.width,
                              height: rect.height,
                            },
                          });
                        }}
                        className="flex-1 py-2 px-3 rounded-full text-xs font-bold text-[#16120e] cursor-pointer"
                        style={{ backgroundColor: drink.colors.cardGlow }}
                      >
                        Add · {formatDzd(drink.priceDzd)}
                      </button>
                      <button
                        type="button"
                        onClick={() => closeCard()}
                        aria-label="Flip card back"
                        className="w-8 h-8 rounded-full border border-[#f2ece1]/20 flex items-center justify-center cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
