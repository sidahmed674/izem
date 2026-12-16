import { useEffect } from 'react';
import { buildDirector, initSmoothScroll, RIG, VIEW } from './rig/rig';
import { FooterSection } from './components/FooterSection';
import { FlyToCartLayer } from './components/FlyToCartLayer';
import { HeroSection } from './components/HeroSection';
import { NavAndToast } from './components/NavAndToast';
import { PreloaderGate } from './components/PreloaderGate';
import { ProductFlightLayer } from './components/ProductFlightLayer';
import { RangeLineupSection } from './components/RangeLineupSection';
import { ScrollStages } from './components/ScrollStages';
import { SixPackBuilderSection } from './components/SixPackBuilderSection';
import { WebGLStage } from './components/WebGLStage';
import { clamp01, damp } from './utils/izemLogic';

export default function App() {
  useEffect(() => {
    const cleanupLenis = initSmoothScroll();

    const updateViewSize = () => {
      VIEW.width = window.innerWidth;
      VIEW.height = window.innerHeight;
    };
    updateViewSize();

    let resizeTimer = 0;
    let lastWidth = VIEW.width;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    const onResize = () => {
      const nextW = window.innerWidth;
      if (isTouch && nextW === lastWidth) return;
      lastWidth = nextW;
      updateViewSize();
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        buildDirector();
      }, 180);
    };
    window.addEventListener('resize', onResize);

    // Pointer parallax
    const onPointerMove = (e: PointerEvent) => {
      RIG.pointerX = (e.clientX / Math.max(1, VIEW.width)) * 2 - 1;
      RIG.pointerY = -((e.clientY / Math.max(1, VIEW.height)) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Velocity tracking + velocity-type skew/stretch (IntersectionObserver scoped)
    let observedEls = new Set<HTMLElement>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) observedEls.add(el);
          else observedEls.delete(el);
        });
      },
      { rootMargin: '25% 0px' }
    );

    const refreshObserved = () => {
      document.querySelectorAll<HTMLElement>('.velocity-type').forEach((el) => io.observe(el));
    };
    refreshObserved();

    let raf = 0;
    let lastTime = performance.now();
    let lastY = VIEW.y;
    let skew = 0;
    let tickCount = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const v = (VIEW.y - lastY) / dt;
      lastY = VIEW.y;
      RIG.vel = damp(RIG.vel, v, 10, dt);
      if (Math.abs(RIG.vel) < 0.5) RIG.vel = 0;

      const targetSkew = Math.max(-2.5, Math.min(2.5, RIG.vel * -0.0016));
      const nextSkew = damp(skew, targetSkew, 8, dt);
      if (Math.abs(nextSkew - skew) > 0.02) {
        skew = nextSkew;
        const stretch = Math.min(46, Math.abs(skew) * 18);
        observedEls.forEach((el) => {
          el.style.setProperty('--vskew', `${skew.toFixed(2)}deg`);
          el.style.setProperty('--vst', `${stretch.toFixed(1)}`);
        });
      }

      tickCount++;
      if (tickCount % 120 === 0) refreshObserved();

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // Build scroll director once fonts & layout settle
    document.fonts?.ready.then(() => {
      updateViewSize();
      buildDirector();
    });
    const initTimer = window.setTimeout(() => {
      updateViewSize();
      buildDirector();
    }, 350);

    // Suppress unused warning on clamp01 if needed
    void clamp01;

    return () => {
      window.clearTimeout(resizeTimer);
      window.clearTimeout(initTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(raf);
      io.disconnect();
      cleanupLenis();
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#f2ece1] text-[#16120e] selection:bg-[var(--accent)] selection:text-[#f2ece1]">
      {/* Preloader Gate */}
      <PreloaderGate />

      {/* Navigation, Mobile Menu, Cart Drawer & Toast */}
      <NavAndToast />

      {/* Fixed Real IZEM Product Photo Rig (z-20) */}
      <ProductFlightLayer />

      {/* Single Fixed Transparent WebGL Stage (z-24) */}
      <WebGLStage />

      {/* Fly-to-cart Bezier Token Layer */}
      <FlyToCartLayer />

      {/* Main Scroll Story */}
      <main>
        <HeroSection />
        <ScrollStages />
        <RangeLineupSection />
        <SixPackBuilderSection />
      </main>

      <FooterSection />

      {/* Subtle desktop film grain */}
      <div
        aria-hidden="true"
        className="hidden md:block fixed inset-0 pointer-events-none z-[50] opacity-[0.035] film-grain"
      />
    </div>
  );
}
