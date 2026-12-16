import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { RIG } from '../rig/rig';
import { useIzemStore } from '../state/useIzemStore';
import { clamp01, formatDzd } from '../utils/izemLogic';

export function HeroSection() {
  const activeIndex = useIzemStore((s) => s.activeIndex);
  const dir = useIzemStore((s) => s.dir);
  const next = useIzemStore((s) => s.next);
  const setActive = useIzemStore((s) => s.setActive);
  const enqueueFlyToken = useIzemStore((s) => s.enqueueFlyToken);

  const activeDrink = IZEM_DRINKS[activeIndex] ?? IZEM_DRINKS[0];
  const [prevBgColor, setPrevBgColor] = useState(activeDrink.colors.accent);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const splashRef = useRef<SVGSVGElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const buyBtnRef = useRef<HTMLButtonElement>(null);
  const prevIdxRef = useRef(activeIndex);

  // Touch & wheel horizontal gesture tracking on hero
  const dragStartX = useRef<number | null>(null);
  const wheelLockRef = useRef(0);

  // Animate hero name, paint splash, and copy when beer changes
  useEffect(() => {
    const prevIdx = prevIdxRef.current;
    if (prevIdx !== activeIndex) {
      setPrevBgColor(IZEM_DRINKS[prevIdx].colors.accent);
      prevIdxRef.current = activeIndex;

      if (bgLayerRef.current) {
        gsap.fromTo(
          bgLayerRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.75, ease: 'power2.out' }
        );
      }
      if (nameRef.current) {
        gsap.fromTo(
          nameRef.current,
          { x: dir * 90, scaleX: 1.18, opacity: 0 },
          { x: 0, scaleX: 1, opacity: 1, duration: 0.85, ease: 'power3.out' }
        );
      }
      if (splashRef.current) {
        gsap.fromTo(
          splashRef.current,
          { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: 0.7, delay: 0.12, ease: 'power3.out' }
        );
      }
      if (copyRef.current) {
        gsap.fromTo(
          copyRef.current,
          { x: dir * 28, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.55, delay: 0.2, ease: 'power3.out' }
        );
      }
    }
  }, [activeIndex, dir]);

  // Keyboard arrows while hero is visible
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (RIG.story > 0.25) return;
      if (e.key === 'ArrowRight') next(1);
      else if (e.key === 'ArrowLeft') next(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next]);

  // Fade hero bottom bar out early on scroll so it never lingers behind the fixed nav
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (copyRef.current) {
        const vis = clamp01(1 - RIG.story * 5);
        copyRef.current.style.opacity = String(vis);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleAddToCart = () => {
    const rect = buyBtnRef.current?.getBoundingClientRect();
    if (rect) {
      enqueueFlyToken({
        drinkIndex: activeIndex,
        sourceRect: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
      });
    } else {
      useIzemStore.getState().addToCart(activeDrink.id);
    }
  };

  return (
    <section
      id="section-hero"
      data-testid="hero-section"
      onPointerDown={(e) => {
        if (e.pointerType === 'touch') dragStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (dragStartX.current === null) return;
        const dx = e.clientX - dragStartX.current;
        dragStartX.current = null;
        if (Math.abs(dx) > 50) {
          next(dx < 0 ? 1 : -1);
        }
      }}
      onWheel={(e) => {
        if (RIG.story > 0.15) return;
        const now = performance.now();
        if (Math.abs(e.deltaX) > 35 && Math.abs(e.deltaX) > Math.abs(e.deltaY) && now > wheelLockRef.current) {
          wheelLockRef.current = now + 700;
          next(e.deltaX > 0 ? 1 : -1);
        }
      }}
      className="relative h-[100svh] w-full overflow-hidden flex flex-col justify-between pt-20 pb-5 sm:pb-8 px-4 sm:px-8 select-none"
    >
      {/* Cross-fading flavor backdrops (opacity only) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 48%, #ffffff 0%, #f2ece1 45%, ${prevBgColor}30 100%)`,
        }}
      />
      <div
        ref={bgLayerRef}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 48%, #ffffff 0%, #f2ece1 44%, ${activeDrink.colors.accent}34 100%)`,
        }}
      />

      {/* Top Mobile Pager */}
      <div className="relative z-[30] flex sm:hidden items-center justify-center gap-2 pt-1">
        {IZEM_DRINKS.map((drink, i) => (
          <button
            key={drink.id}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Select IZEM ${drink.name}`}
            className="h-2 rounded-full transition-all duration-300 cursor-pointer"
            style={{
              width: i === activeIndex ? 24 : 8,
              backgroundColor: i === activeIndex ? activeDrink.colors.accent : 'rgba(22,18,14,0.22)',
            }}
          />
        ))}
      </div>

      {/* Behind-can giant brushed name & paint splash (z-10, sits behind ProductFlightLayer z-20) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[29%] sm:top-1/2 -translate-y-1/2 z-[10] flex items-center justify-center pointer-events-none px-4"
      >
        <div className="relative w-full max-w-[1160px] flex items-center justify-center -rotate-[7deg]">
          {/* Four brush swipes + droplets */}
          <svg
            ref={splashRef}
            viewBox="0 0 900 320"
            className="absolute w-[92%] max-w-[820px] h-auto opacity-85"
          >
            <path
              d="M40 165 Q 250 110, 480 140 T 860 95"
              fill="none"
              stroke={activeDrink.colors.accent}
              strokeWidth="44"
              strokeLinecap="round"
              opacity="0.32"
            />
            <path
              d="M85 205 Q 320 155, 560 175 T 820 140"
              fill="none"
              stroke={activeDrink.colors.cardGlow}
              strokeWidth="26"
              strokeLinecap="round"
              opacity="0.45"
            />
            <path
              d="M140 120 Q 410 95, 760 115"
              fill="none"
              stroke={activeDrink.colors.accent}
              strokeWidth="16"
              strokeLinecap="round"
              opacity="0.6"
            />
            <circle cx="110" cy="85" r="7" fill={activeDrink.colors.accent} opacity="0.6" />
            <circle cx="775" cy="70" r="9" fill={activeDrink.colors.accent} opacity="0.6" />
            <circle cx="810" cy="215" r="6" fill={activeDrink.colors.cardGlow} opacity="0.7" />
            <circle cx="170" cy="245" r="5" fill={activeDrink.colors.accent} opacity="0.55" />
          </svg>

          {/* Giant brushed hero name */}
          <div
            ref={nameRef}
            className="relative font-brush text-center leading-[0.9] text-[#16120e] tracking-tight"
            style={{
              fontSize: 'clamp(4.2rem, 15vw, 13.5rem)',
              textShadow: `0 10px 30px ${activeDrink.colors.accent}25`,
            }}
          >
            {activeDrink.name}
          </div>
        </div>
      </div>

      {/* Center spacer + Left/Right slider arrows */}
      <div className="relative z-[30] flex-1 flex items-center justify-between pointer-events-none">
        <button
          type="button"
          onClick={() => next(-1)}
          aria-label="Previous flavour"
          className="pointer-events-auto w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#f7f2e8]/85 border border-[#16120e]/15 shadow-lg flex items-center justify-center text-[#16120e] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <button
          type="button"
          onClick={() => next(1)}
          aria-label="Next flavour"
          className="pointer-events-auto w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#f7f2e8]/85 border border-[#16120e]/15 shadow-lg flex items-center justify-center text-[#16120e] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Bottom Control Bar (Info left, Pager center, Buy right) */}
      <div
        ref={copyRef}
        className="relative z-[30] w-full max-w-[1280px] mx-auto grid grid-cols-2 sm:grid-cols-3 items-end gap-4"
      >
        {/* Bottom-left metadata */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#16120e]/70">
            <span
              className="tabular-nums font-mono text-sm font-black"
              style={{ color: activeDrink.colors.accent }}
            >
              0{activeIndex + 1}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeDrink.format}</span>
            <span aria-hidden="true">·</span>
            <span>{activeDrink.rangeName}</span>
          </div>
          <h1 className="font-serif-accent italic text-xl sm:text-2xl font-medium text-[#16120e]">
            IZEM {activeDrink.name}
          </h1>
          <p className="hidden sm:block text-sm text-[#16120e]/75 max-w-[34ch] leading-snug">
            {activeDrink.blurb}
          </p>
          <p className="text-[11px] sm:text-xs font-semibold text-[#16120e]/60 tabular-nums">
            {activeDrink.caffeine} · Guarana · {activeDrink.vitamins}
          </p>
        </div>

        {/* Bottom-center desktop pager */}
        <div className="hidden sm:flex flex-col items-center justify-end gap-2 pb-1">
          <div className="flex items-center gap-2">
            {IZEM_DRINKS.map((drink, i) => (
              <button
                key={drink.id}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Select IZEM ${drink.name}`}
                className="h-2.5 rounded-full transition-all duration-300 cursor-pointer"
                style={{
                  width: i === activeIndex ? 28 : 9,
                  backgroundColor:
                    i === activeIndex ? activeDrink.colors.accent : 'rgba(22,18,14,0.2)',
                }}
              />
            ))}
          </div>
          <span className="text-xs font-mono font-bold tabular-nums text-[#16120e]/60">
            0{activeIndex + 1} / 0{IZEM_DRINKS.length}
          </span>
        </div>

        {/* Bottom-right price + Add to Cart */}
        <div className="flex flex-col items-end justify-end gap-1.5">
          <span className="font-display text-xl sm:text-2xl font-black tabular-nums text-[#16120e]">
            {formatDzd(activeDrink.priceDzd)}
          </span>
          <button
            ref={buyBtnRef}
            type="button"
            data-testid="hero-add-to-cart"
            onClick={handleAddToCart}
            className="px-5 py-3 rounded-full text-xs sm:text-sm font-bold text-[#f2ece1] inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-lg hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer"
            style={{ backgroundColor: activeDrink.colors.accent }}
          >
            <span>ADD TO CART</span>
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
