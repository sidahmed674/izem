import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { IZEM_DRINKS, IzemDrink } from '../data/izemDrinks';
import { RIG, VIEW, isMobileViewport } from '../rig/rig';
import { useIzemStore } from '../state/useIzemStore';
import { clamp01, damp, lerp } from '../utils/izemLogic';

interface CardBoxCache {
  x: number;
  docCenterY: number;
  s: number;
}

function getHeroPhotoHeightPx(): number {
  return RIG.pose.s * VIEW.height;
}

/**
 * Garnish floating badges & interactive character with cursor-tracking googly eyes + breath
 */
function GarnishLayer({ activeDrink }: { activeDrink: IzemDrink }) {
  const pupilsRef = useRef<HTMLDivElement>(null);
  const breathRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const characterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let px = 0;
    let py = 0;
    let nextBlink = performance.now() + 2600;
    let blinkEnd = 0;
    let nextBreath = performance.now() + 1600;
    let breathEnd = 0;

    const tick = (now: number) => {
      const heroVis = clamp01(1 - RIG.story * 2.2) * (useIzemStore.getState().entered ? 1 : 0);
      if (containerRef.current) {
        containerRef.current.style.opacity = String(heroVis);
        containerRef.current.style.transform = `scale(${1 + RIG.story * 0.4})`;
      }

      if (heroVis > 0.05) {
        px = damp(px, RIG.pointerX * 4.5, 10, 0.016);
        py = damp(py, -RIG.pointerY * 4.5, 10, 0.016);
        if (pupilsRef.current) {
          pupilsRef.current.style.transform = `translate3d(${px}px, ${py}px, 0)`;
        }

        // Blink
        if (now > nextBlink) {
          blinkEnd = now + 150;
          nextBlink = now + 2400 + Math.random() * 2400;
        }
        const isBlinking = now < blinkEnd;
        if (characterRef.current) {
          characterRef.current.dataset.blinking = isBlinking ? '1' : '0';
        }

        // Breath burst
        if (now > nextBreath) {
          breathEnd = now + 1100;
          nextBreath = now + 8500;
        }
        const breathing = now < breathEnd;
        if (breathRef.current) {
          breathRef.current.style.opacity = breathing ? '1' : '0';
          breathRef.current.style.transform = breathing
            ? `translate3d(${-40 - ((breathEnd - now) / 1100 < 0.5 ? 25 : 0)}px, -18px, 0) scale(${breathing ? 1.05 : 0.7})`
            : 'translate3d(0, 0, 0) scale(0.6)';
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activeDrink.id]);

  const breathSymbol =
    activeDrink.breathKind === 'lightning'
      ? '⚡'
      : activeDrink.breathKind === 'crimson'
        ? '✦'
        : activeDrink.breathKind === 'sunshine'
          ? '☀'
          : activeDrink.breathKind === 'frost'
            ? '❄'
            : activeDrink.breathKind === 'nectar'
              ? '💧'
              : '★';

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[22] transition-none"
    >
      {/* Top-left floating flavor emblem or citrus leaf */}
      <div
        className="hidden md:flex absolute items-center justify-center rounded-full shadow-lg border-2 border-[#16120e]/20"
        style={{
          left: 'calc(50% - 210px)',
          top: '28%',
          width: 74,
          height: 74,
          backgroundColor: activeDrink.colors.accent,
          transform: 'rotate(-14deg)',
        }}
      >
        {activeDrink.badgeIconSrc ? (
          <img
            src={activeDrink.badgeIconSrc}
            alt=""
            className="w-14 h-14 object-contain"
          />
        ) : (
          <span className="font-display text-xs font-black tracking-tight text-[#f2ece1]">
            GUARANA
          </span>
        )}
      </div>

      {/* Bottom-right interactive IZEM Flavor Character with cursor-tracking eyes */}
      <div
        ref={characterRef}
        className="hidden sm:flex absolute items-center justify-center group"
        style={{
          left: 'calc(50% + 145px)',
          top: '59%',
          width: 82,
          height: 82,
        }}
      >
        {/* Flavor breath puff */}
        <div
          ref={breathRef}
          className="absolute -left-24 -top-6 flex items-center gap-1.5 text-xl font-black transition-all duration-300"
          style={{ color: activeDrink.colors.accent, opacity: 0 }}
        >
          <span>{breathSymbol}</span>
          <span className="text-sm">{breathSymbol}</span>
          <span className="text-xs">{breathSymbol}</span>
        </div>

        {/* Character body */}
        <div
          className="relative w-full h-full rounded-full shadow-xl border-[3px] border-[#16120e] flex flex-col items-center justify-center"
          style={{
            background: `radial-gradient(circle at 32% 30%, ${activeDrink.colors.cardGlow}, ${activeDrink.colors.accent})`,
          }}
        >
          {/* Eyes */}
          <div className="flex items-center gap-2 mb-1">
            {[0, 1].map((eye) => (
              <div
                key={eye}
                className="w-5 h-5 rounded-full bg-[#f2ece1] border-2 border-[#16120e] flex items-center justify-center overflow-hidden"
              >
                <div
                  ref={eye === 0 ? pupilsRef : undefined}
                  className="w-2.5 h-2.5 rounded-full bg-[#16120e]"
                />
              </div>
            ))}
          </div>
          {/* Smile + cheeks */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-1 rounded-full bg-rose-400/70" />
            <div className="w-4 h-2 border-b-[2.5px] border-[#16120e] rounded-b-full" />
            <span className="w-2 h-1 rounded-full bg-rose-400/70" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductFlightLayer() {
  const activeIndex = useIzemStore((s) => s.activeIndex);
  const dir = useIzemStore((s) => s.dir);
  const entered = useIzemStore((s) => s.entered);
  const hoveredCard = useIzemStore((s) => s.hoveredCard);
  const openCard = useIzemStore((s) => s.openCard);

  const activeDrink = IZEM_DRINKS[activeIndex] ?? IZEM_DRINKS[0];

  // Refs for all 6 real IZEM product containers
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheenRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spotMaskRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frostRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardBoxesRef = useRef<CardBoxCache[]>(
    IZEM_DRINKS.map((_, i) => ({
      x: -0.35 + i * 0.14,
      docCenterY: 6400,
      s: 0.2,
    }))
  );

  // Per-drink damped pose + hero slide-off state
  const posesRef = useRef(
    IZEM_DRINKS.map(() => ({
      x: 0,
      y: 0.01,
      s: 0.62,
      rx: 0.04,
      ry: -0.1,
      rz: -0.07,
      off: 0,
      side: 1,
      spin: 0,
    }))
  );
  const prevActiveRef = useRef(activeIndex);

  // Hero switch choreography
  useEffect(() => {
    const prev = prevActiveRef.current;
    if (prev === activeIndex) return;
    prevActiveRef.current = activeIndex;

    const oldPose = posesRef.current[prev];
    const newPose = posesRef.current[activeIndex];

    oldPose.side = -dir;
    gsap.killTweensOf(oldPose);
    gsap.to(oldPose, {
      off: 1,
      duration: 0.65,
      ease: 'power3.in',
    });

    newPose.side = dir;
    newPose.off = 1;
    gsap.killTweensOf(newPose);
    gsap.to(newPose, {
      off: 0,
      duration: 1.05,
      delay: 0.22,
      ease: 'power4.out',
    });
  }, [activeIndex, dir]);

  // Measure [data-can-box] positions in RangeLineupSection
  useEffect(() => {
    const measureBoxes = () => {
      const vh = Math.max(400, VIEW.height);
      const vw = Math.max(320, VIEW.width);
      const sy = window.scrollY;

      IZEM_DRINKS.forEach((_, i) => {
        const box = document.querySelector<HTMLElement>(`[data-can-box="${i}"]`);
        if (!box) return;
        const rect = box.getBoundingClientRect();
        const docCenterY = rect.top + sy + rect.height * 0.5;
        const centerX = (rect.left + rect.width * 0.5 - vw * 0.5) / vw;
        const s = rect.height / vh;
        cardBoxesRef.current[i] = { x: centerX, docCenterY, s };
      });
    };

    measureBoxes();
    const ro = new ResizeObserver(measureBoxes);
    ro.observe(document.body);
    document.fonts?.ready.then(measureBoxes);
    window.addEventListener('resize', measureBoxes);
    const timer = window.setTimeout(measureBoxes, 450);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureBoxes);
      window.clearTimeout(timer);
    };
  }, []);

  // Main 60fps pose damping loop (writes directly to GPU transforms, zero React re-renders)
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const t = now / 1000;

      const store = useIzemStore.getState();
      const curActive = store.activeIndex;
      const curHover = store.hoveredCard;
      const curOpen = store.openCard;
      const vw = Math.max(320, VIEW.width);
      const vh = Math.max(400, VIEW.height);

      // Hide entire layer below Range section so footer/sixpack stay clean
      const pastRange = VIEW.y > RIG.rangeEnd + 0.15 * vh;

      for (let i = 0; i < IZEM_DRINKS.length; i++) {
        const el = itemRefs.current[i];
        if (!el) continue;

        if (!store.entered || pastRange) {
          el.style.opacity = '0';
          continue;
        }

        const p = posesRef.current[i];
        const isActive = i === curActive;

        // 1. Hero pose
        const mobile = isMobileViewport();
        const baseHero = mobile
          ? { x: 0, y: -0.04, s: 0.44, rx: 0.04, ry: -0.06, rz: -0.05 }
          : { x: 0, y: 0.01, s: 0.62, rx: 0.04, ry: -0.1, rz: -0.07 };

        const off = isActive ? p.off : Math.max(p.off, 1);
        const side = p.side;
        const heroPose = {
          x: baseHero.x + side * off * 0.25,
          y: baseHero.y - off * 1.1 + Math.sin(t * 0.9 + i) * 0.01 + (1 - clamp01(RIG.intro)) * 0.35,
          s: baseHero.s,
          rx: baseHero.rx + off * 0.35,
          ry: baseHero.ry + Math.sin(t * 0.65 + i) * 0.12 + side * off * 0.9,
          rz: baseHero.rz + side * off * 0.55,
        };

        // 2. Story pose
        const storyPose = isActive
          ? { ...RIG.pose }
          : { ...heroPose, y: heroPose.y - 1.2 };

        // 3. Range card pose (exact viewport-relative slot center)
        const box = cardBoxesRef.current[i];
        const isCardHovered = curHover === i;
        const isCardOpen = curOpen === i;
        const rangePoseY = (VIEW.y + vh * 0.5 - box.docCenterY) / vh;
        const rangePose = {
          x: box.x,
          y: rangePoseY + (isCardHovered ? 0.018 : 0),
          s: box.s * (isCardHovered ? 1.06 : 1),
          rx: 0,
          ry: isCardHovered ? Math.sin(t * 2.5) * 0.18 : 0,
          rz: isCardOpen ? 0.12 : isCardHovered ? -0.04 : 0,
        };

        // Blend Hero -> Story -> Range (all 6 finish landing cleanly before section-range locks)
        const storyMix = clamp01(RIG.story);
        const rangeMix = isActive
          ? clamp01(RIG.range * 1.25)
          : clamp01(RIG.range * 1.55 - 0.12 - 0.05 * i);

        const targetX = lerp(lerp(heroPose.x, storyPose.x, storyMix), rangePose.x, rangeMix);
        const targetY = lerp(lerp(heroPose.y, storyPose.y, storyMix), rangePose.y, rangeMix);
        const targetS = lerp(lerp(heroPose.s, storyPose.s, storyMix), rangePose.s, rangeMix);
        let targetRx = lerp(lerp(heroPose.rx, storyPose.rx, storyMix), rangePose.rx, rangeMix);
        let targetRy = lerp(lerp(heroPose.ry, storyPose.ry, storyMix), rangePose.ry, rangeMix);
        let targetRz = lerp(lerp(heroPose.rz, storyPose.rz, storyMix), rangePose.rz, rangeMix);

        // Pointer parallax & scroll lean when not in Range
        const activeWeight = 1 - rangeMix;
        const lean = clamp01(Math.abs(RIG.vel) / 1400) * Math.sign(RIG.vel) * 0.28 * activeWeight * (1 - RIG.lock);
        targetRy += lean + RIG.pointerX * 0.16 * activeWeight * (1 - RIG.lock);
        targetRx += RIG.pointerY * 0.08 * activeWeight * (1 - RIG.lock);
        targetRz -= lean * 0.25;

        // Visibility check (hide flying photo while its card is flipped to specs back)
        const heroVis = isActive ? clamp01((1 - off) * 18) : clamp01((1 - off) * 18);
        const rawVis = Math.max(heroVis * (1 - rangeMix), rangeMix);
        const totalVis = isCardOpen && rangeMix > 0.5 ? 0 : rawVis;

        if (totalVis < 0.02) {
          p.x = targetX;
          p.y = targetY;
          p.s = targetS;
          p.rx = targetRx;
          p.ry = targetRy;
          p.rz = targetRz;
          el.style.opacity = '0';
          continue;
        }

        p.x = damp(p.x, targetX, 9, dt);
        p.y = damp(p.y, targetY, 9, dt);
        p.s = damp(p.s, targetS, 9, dt);
        p.rx = damp(p.rx, targetRx, 9, dt);
        p.ry = damp(p.ry, targetRy, 9, dt);
        p.rz = damp(p.rz, targetRz, 9, dt);

        const px = p.x * vw;
        const py = -p.y * vh;
        const heightPx = p.s * vh;
        const widthPx = heightPx * IZEM_DRINKS[i].aspectRatio;

        el.style.opacity = String(totalVis);
        el.style.width = `${widthPx}px`;
        el.style.height = `${heightPx}px`;
        el.style.transform = `translate3d(calc(-50% + ${px}px), calc(-50% + ${py}px), 0) perspective(1100px) rotateX(${p.rx}rad) rotateY(${p.ry}rad) rotateZ(${p.rz}rad)`;

        // Specular metallic sheen sweep
        const sheen = sheenRefs.current[i];
        if (sheen) {
          const offset = 50 + p.ry * 42 + RIG.pointerX * 14;
          sheen.style.background = `linear-gradient(105deg, transparent ${offset - 18}%, rgba(255,255,255,0.22) ${offset}%, transparent ${offset + 18}%)`;
        }

        // Section 02 Reading spotlight band
        const spotOverlay = spotMaskRefs.current[i];
        if (spotOverlay) {
          const s = isActive ? RIG.spot * (1 - rangeMix) : 0;
          if (s > 0.02) {
            const bandPct = 18 + RIG.read * 64;
            spotOverlay.style.opacity = String(s);
            spotOverlay.style.background = `linear-gradient(180deg, rgba(10,8,6,0.88) ${Math.max(0, bandPct - 18)}%, rgba(255,175,90,0.06) ${bandPct}%, rgba(10,8,6,0.88) ${Math.min(100, bandPct + 18)}%)`;
          } else {
            spotOverlay.style.opacity = '0';
          }
        }

        // Section 04 Ice Cold frost shimmer
        const frostOverlay = frostRefs.current[i];
        if (frostOverlay) {
          const f = isActive ? RIG.frost * (1 - rangeMix) : 0;
          frostOverlay.style.opacity = String(f * 0.85);
        }

        // Contact floor shadow
        const shadowEl = shadowRefs.current[i];
        if (shadowEl) {
          const shOp = (1 - RIG.dive * 0.8) * (1 - RIG.spot * 0.7) * (1 - rangeMix) * totalVis * 0.45;
          shadowEl.style.opacity = String(clamp01(shOp));
          shadowEl.style.width = `${widthPx * 1.15}px`;
          shadowEl.style.transform = `translate3d(calc(-50% + ${px}px), calc(-50% + ${py + heightPx * 0.52}px), 0)`;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Intro landing rise once entered
  useEffect(() => {
    if (entered) {
      gsap.to(RIG, { intro: 1, duration: 1.5, ease: 'power3.out' });
    }
  }, [entered]);

  return (
    <>
      {entered && <GarnishLayer activeDrink={activeDrink} />}
      <div
        aria-hidden="true"
        data-testid="real-product-flight-layer"
        className="fixed inset-0 pointer-events-none z-[20] overflow-hidden"
      >
        {IZEM_DRINKS.map((drink, i) => (
          <div key={drink.id}>
            {/* Contact shadow */}
            <div
              ref={(el) => {
                shadowRefs.current[i] = el;
              }}
              className="fixed left-1/2 top-1/2 h-6 rounded-full pointer-events-none"
              style={{
                opacity: 0,
                background: 'radial-gradient(ellipse at center, rgba(16,12,8,0.6) 0%, transparent 72%)',
                filter: 'blur(4px)',
              }}
            />

            {/* Real IZEM product photo */}
            <div
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              className="fixed left-1/2 top-1/2 will-change-transform select-none"
              style={{ opacity: 0 }}
            >
              <img
                src={drink.imageSrc}
                alt={`IZEM ${drink.name} ${drink.format}`}
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_24px_32px_rgba(0,0,0,0.28)]"
              />

              {/* Masked specular sheen */}
              <div
                ref={(el) => {
                  sheenRefs.current[i] = el;
                }}
                className="absolute inset-0 pointer-events-none mix-blend-screen"
                style={{
                  WebkitMaskImage: `url(${drink.imageSrc})`,
                  maskImage: `url(${drink.imageSrc})`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                }}
              />

              {/* Masked Read-the-bottle spotlight shadow */}
              <div
                ref={(el) => {
                  spotMaskRefs.current[i] = el;
                }}
                className="absolute inset-0 pointer-events-none"
                style={{
                  opacity: 0,
                  WebkitMaskImage: `url(${drink.imageSrc})`,
                  maskImage: `url(${drink.imageSrc})`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                }}
              />

              {/* Masked Ice-Cold condensation & frost shimmer */}
              <div
                ref={(el) => {
                  frostRefs.current[i] = el;
                }}
                className="absolute inset-0 pointer-events-none mix-blend-screen"
                style={{
                  opacity: 0,
                  background:
                    'radial-gradient(circle at 25% 25%, rgba(224,242,254,0.65), transparent 55%), radial-gradient(circle at 75% 70%, rgba(186,230,253,0.55), transparent 50%), linear-gradient(180deg, rgba(255,255,255,0.4) 0%, transparent 45%, rgba(224,242,254,0.45) 100%)',
                  WebkitMaskImage: `url(${drink.imageSrc})`,
                  maskImage: `url(${drink.imageSrc})`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
