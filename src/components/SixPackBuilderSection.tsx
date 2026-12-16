import { useRef, useState } from 'react';
import gsap from 'gsap';
import { Check, Plus, Shuffle, Sparkles, Trash2 } from 'lucide-react';
import { IZEM_DRINKS, IzemDrink } from '../data/izemDrinks';
import { useIzemStore } from '../state/useIzemStore';
import { calculateSixPackPrice, formatDzd } from '../utils/izemLogic';

interface PackSlotItem {
  key: number;
  drink: IzemDrink;
  slot: number;
}

let packKeySeq = 1;

export function SixPackBuilderSection() {
  const [items, setItems] = useState<PackSlotItem[]>([]);
  const [packedDone, setPackedDone] = useState(false);

  const carrierRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const actionBtnRef = useRef<HTMLButtonElement>(null);

  const enqueueFlyToken = useIzemStore((s) => s.enqueueFlyToken);
  const showToast = useIzemStore((s) => s.showToast);

  const nudgeFull = () => {
    if (carrierRef.current) {
      gsap.fromTo(
        carrierRef.current,
        { x: -7 },
        { x: 0, duration: 0.4, ease: 'elastic.out(1.2, 0.35)' }
      );
    }
    if (actionBtnRef.current) {
      gsap.fromTo(
        actionBtnRef.current,
        { scale: 1.05 },
        { scale: 1, duration: 0.35, ease: 'elastic.out(1, 0.4)' }
      );
    }
  };

  const addDrink = (drink: IzemDrink) => {
    setPackedDone(false);
    setItems((prev) => {
      if (prev.length >= 6) {
        nudgeFull();
        return prev;
      }
      const used = new Set(prev.map((x) => x.slot));
      let freeSlot = 0;
      while (used.has(freeSlot) && freeSlot < 6) freeSlot++;
      return [...prev, { key: packKeySeq++, drink, slot: freeSlot }];
    });
  };

  const removeSlot = (slotIdx: number) => {
    setPackedDone(false);
    setItems((prev) => prev.filter((item) => item.slot !== slotIdx));
  };

  const handleOneOfEach = () => {
    setPackedDone(false);
    setItems((prev) => {
      const copy = [...prev];
      const existingIds = new Set(copy.map((x) => x.drink.id));
      const missing = IZEM_DRINKS.filter((d) => !existingIds.has(d.id));
      const pool = [...missing, ...IZEM_DRINKS];
      for (const candidate of pool) {
        if (copy.length >= 6) break;
        const used = new Set(copy.map((x) => x.slot));
        let freeSlot = 0;
        while (used.has(freeSlot) && freeSlot < 6) freeSlot++;
        copy.push({ key: packKeySeq++, drink: candidate, slot: freeSlot });
      }
      return copy;
    });
  };

  const handleSurpriseMe = () => {
    setPackedDone(false);
    const randomItems: PackSlotItem[] = Array.from({ length: 6 }, (_, slot) => ({
      key: packKeySeq++,
      drink: IZEM_DRINKS[Math.floor(Math.random() * IZEM_DRINKS.length)],
      slot,
    }));
    setItems(randomItems);
  };

  const handleEmpty = () => {
    setPackedDone(false);
    setItems([]);
  };

  const { rawTotal, packPrice, savings } = calculateSixPackPrice(
    items.map((item) => item.drink.priceDzd)
  );

  const handleCheckoutPack = () => {
    if (items.length < 6) {
      nudgeFull();
      showToast(`Pick ${6 - items.length} more to complete your six-pack`);
      return;
    }

    // Carrier celebratory hop
    if (carrierRef.current) {
      gsap.fromTo(
        carrierRef.current,
        { y: 0 },
        { y: -14, duration: 0.22, yoyo: true, repeat: 1, ease: 'power2.out' }
      );
    }

    items.forEach((item, k) => {
      const slotEl = slotRefs.current[item.slot];
      const rect = slotEl?.getBoundingClientRect() ??
        actionBtnRef.current?.getBoundingClientRect() ?? {
          left: window.innerWidth * 0.5,
          top: window.innerHeight * 0.5,
          width: 48,
          height: 80,
        };
      window.setTimeout(() => {
        enqueueFlyToken({
          drinkIndex: item.drink.index,
          sourceRect: {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          },
          quiet: true,
        });
      }, 120 + k * 75);
    });

    setPackedDone(true);
    showToast(`Your IZEM six-pack is in the cart: 6 items for ${formatDzd(packPrice)}`);
  };

  const countFor = (drinkId: string) =>
    items.filter((item) => item.drink.id === drinkId).length;

  const remaining = 6 - items.length;
  const ctaLabel = packedDone
    ? 'Packed! In your cart ✓'
    : items.length === 0
      ? 'Pick 6 cans or bottles'
      : remaining > 0
        ? `Pick ${remaining} more`
        : `Add the six-pack · ${formatDzd(packPrice)} →`;

  return (
    <section
      id="section-sixpack"
      data-testid="sixpack-section"
      className="relative z-[35] w-full px-3 sm:px-6 py-12 sm:py-20 bg-[#f2ece1]"
    >
      <div className="max-w-[1320px] mx-auto rounded-[28px] sm:rounded-[36px] bg-[#16120e] text-[#f2ece1] p-5 sm:p-10 lg:p-12 border border-[#f2ece1]/10 shadow-2xl overflow-hidden">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <p className="font-serif-accent italic text-sm sm:text-base text-[#f2ece1]/70">
              can&apos;t pick just one?
            </p>
            <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[0.95] mt-1">
              BUILD YOUR{' '}
              <span
                className="inline-flex items-center justify-center px-3 py-0.5 rounded-xl text-[#16120e] mx-1"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                6
              </span>{' '}
              PACK &amp; SAVE 12%
            </h2>
          </div>

          {/* Spinning stamp */}
          <div className="hidden md:flex items-center justify-center w-24 h-24 shrink-0 relative">
            <svg viewBox="0 0 100 100" className="w-full h-full animate-slow-spin">
              <defs>
                <path
                  id="sixpack-circle"
                  d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                />
              </defs>
              <text
                fill="#f2ece1"
                fontSize="9.5"
                fontWeight="700"
                letterSpacing="2.2"
              >
                <textPath href="#sixpack-circle">
                  ANY SIX ✦ ANY MIX ✦ IZEM ENERGY ✦
                </textPath>
              </text>
            </svg>
            <span className="absolute font-logo font-bold text-xs text-[var(--accent)]">
              -12%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* LEFT: 6 Flavor Tiles with Real IZEM Photos */}
          <div className="lg:col-span-6 grid grid-cols-3 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
            {IZEM_DRINKS.map((drink) => {
              const qty = countFor(drink.id);
              return (
                <button
                  key={drink.id}
                  type="button"
                  data-testid={`sixpack-tile-${drink.id}`}
                  onClick={() => addDrink(drink)}
                  className="group relative rounded-2xl p-2.5 sm:p-3.5 text-left flex flex-col justify-between bg-[#221c16] hover:bg-[#2a221b] border border-[#f2ece1]/10 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <p className="font-display text-xs sm:text-sm font-black truncate text-[#f2ece1]">
                        {drink.name}
                      </p>
                      <p className="text-[10px] text-[#f2ece1]/55 truncate">
                        {drink.volume} · {formatDzd(drink.priceDzd)}
                      </p>
                    </div>
                    {qty > 0 && (
                      <span
                        className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md text-[#16120e] tabular-nums shrink-0"
                        style={{ backgroundColor: drink.colors.cardGlow }}
                      >
                        ×{qty}
                      </span>
                    )}
                  </div>

                  <div className="my-2 h-24 sm:h-32 flex items-center justify-center">
                    <img
                      src={drink.imageSrc}
                      alt={`IZEM ${drink.name}`}
                      className="h-full w-auto object-contain group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>

                  <div className="flex items-center justify-end">
                    <span className="w-7 h-7 rounded-full bg-[#f2ece1]/10 group-hover:bg-[var(--accent)] text-[#f2ece1] flex items-center justify-center transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT: Kraft Cardboard Carrier "THE IZEM SIX" */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-5">
            <div
              ref={carrierRef}
              className="relative flex-1 rounded-2xl p-4 sm:p-6 flex flex-col justify-between border border-amber-900/40 shadow-inner"
              style={{
                background:
                  'linear-gradient(160deg, #b88b58 0%, #9b6f40 55%, #7d562e 100%)',
              }}
            >
              {/* Carrier Handle Cutout + Title */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#16120e]/20">
                <div>
                  <p className="font-display text-lg sm:text-xl font-black tracking-tight text-[#16120e]">
                    THE IZEM SIX
                  </p>
                  <p className="text-[11px] font-semibold text-[#16120e]/70">
                    Tap any filled slot to remove
                  </p>
                </div>
                <div className="w-16 h-5 rounded-full bg-[#16120e]/85 border border-amber-200/20 shadow-inner" />
              </div>

              {/* 6 Carrier Cells holding real IZEM photos */}
              <div className="grid grid-cols-3 gap-3 my-4">
                {Array.from({ length: 6 }, (_, slotIdx) => {
                  const occupant = items.find((item) => item.slot === slotIdx);
                  return (
                    <button
                      key={slotIdx}
                      ref={(el) => {
                        slotRefs.current[slotIdx] = el;
                      }}
                      type="button"
                      data-testid={`sixpack-slot-${slotIdx}`}
                      disabled={!occupant}
                      onClick={() => occupant && removeSlot(slotIdx)}
                      aria-label={
                        occupant
                          ? `Remove IZEM ${occupant.drink.name} from slot ${slotIdx + 1}`
                          : `Empty slot ${slotIdx + 1}`
                      }
                      className={`relative h-28 sm:h-36 rounded-xl border-2 flex flex-col items-center justify-center p-2 transition-all ${
                        occupant
                          ? 'bg-[#16120e]/15 border-[#16120e]/40 cursor-pointer hover:bg-[#16120e]/25'
                          : 'bg-[#16120e]/10 border-dashed border-[#16120e]/25 cursor-default'
                      }`}
                    >
                      {occupant ? (
                        <>
                          <img
                            src={occupant.drink.imageSrc}
                            alt={`IZEM ${occupant.drink.name}`}
                            className="h-[82%] w-auto object-contain drop-shadow-lg animate-[fadeIn_0.25s_ease-out]"
                          />
                          <span className="text-[10px] font-bold text-[#16120e] mt-0.5 truncate max-w-full">
                            {occupant.drink.name}
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-xs font-bold text-[#16120e]/40">
                          0{slotIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quick Fill Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  data-testid="sixpack-one-of-each"
                  onClick={handleOneOfEach}
                  className="px-3.5 py-1.5 rounded-full bg-[#16120e] text-[#f2ece1] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>One of each</span>
                </button>
                <button
                  type="button"
                  onClick={handleSurpriseMe}
                  className="px-3.5 py-1.5 rounded-full bg-[#16120e]/80 text-[#f2ece1] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#16120e] cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Surprise me</span>
                </button>
                <button
                  type="button"
                  onClick={handleEmpty}
                  className="px-3.5 py-1.5 rounded-full border border-[#16120e]/35 text-[#16120e] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#16120e]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Empty it</span>
                </button>
              </div>
            </div>

            {/* Bottom Progress Pips + Price + Checkout Button */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span
                      key={i}
                      className="w-5 h-1.5 rounded-full transition-colors"
                      style={{
                        backgroundColor:
                          i < items.length ? 'var(--accent)' : 'rgba(242,236,225,0.2)',
                      }}
                    />
                  ))}
                  <span className="ml-2 font-mono tabular-nums text-[#f2ece1]/70">
                    {items.length}/6
                  </span>
                </div>

                {items.length > 0 && (
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="line-through text-[#f2ece1]/40">{formatDzd(rawTotal)}</span>
                    <span className="font-bold text-[#f2ece1]">{formatDzd(packPrice)}</span>
                    <span className="text-[11px] font-semibold text-lime-400">
                      Save {formatDzd(savings)}
                    </span>
                  </div>
                )}
              </div>

              <button
                ref={actionBtnRef}
                type="button"
                data-testid="sixpack-checkout"
                onClick={handleCheckoutPack}
                className="w-full py-4 px-6 rounded-full font-display text-base sm:text-lg font-black text-[#f2ece1] flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer shadow-xl"
                style={{
                  backgroundColor: items.length === 6 ? 'var(--accent)' : '#2b241d',
                }}
              >
                {packedDone && <Check className="w-5 h-5" />}
                <span>{ctaLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
