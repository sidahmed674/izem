import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { getLenis } from '../rig/rig';
import { useIzemStore } from '../state/useIzemStore';

export function PreloaderGate() {
  const gateRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const liquidRef = useRef<HTMLDivElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const autostart = params.get('autostart') === '1' || reduced;

    if (autostart) {
      useIzemStore.getState().setReady(true);
      useIzemStore.getState().setLogoDone(true);
      useIzemStore.getState().setEntered(true);
      getLenis()?.start();
      if (gateRef.current) {
        gateRef.current.style.display = 'none';
      }
      return;
    }

    getLenis()?.stop();

    // Preload all 6 real IZEM product PNGs
    let loaded = 0;
    const total = IZEM_DRINKS.length + 1;
    const sources = ['/assets/izem/logo-izem.png', ...IZEM_DRINKS.map((d) => d.imageSrc)];

    const checkAllReady = () => {
      if (loaded >= total) {
        useIzemStore.getState().setReady(true);
      }
    };

    sources.forEach((src) => {
      const img = new Image();
      img.onload = img.onerror = () => {
        loaded++;
        checkAllReady();
      };
      img.src = src;
    });

    // Hard safety cap so gate never stalls longer than 2.2s
    const capTimer = window.setTimeout(() => {
      useIzemStore.getState().setReady(true);
    }, 1800);

    const counter = { val: 0 };
    const countTween = gsap.to(counter, {
      val: 86,
      duration: 1.1,
      ease: 'power2.out',
      onUpdate: () => {
        const rounded = Math.round(counter.val);
        if (pctRef.current) pctRef.current.textContent = `${rounded}%`;
        if (liquidRef.current) {
          liquidRef.current.style.transform = `translateY(${100 - rounded}%)`;
        }
      },
    });

    const unsub = useIzemStore.subscribe((state, prev) => {
      if (state.ready && !prev.ready) {
        countTween.kill();
        if (statusRef.current) statusRef.current.textContent = 'Cracking one open';

        gsap.to(counter, {
          val: 100,
          duration: 0.35,
          ease: 'power2.out',
          onUpdate: () => {
            const rounded = Math.round(counter.val);
            if (pctRef.current) pctRef.current.textContent = `${rounded}%`;
            if (liquidRef.current) {
              liquidRef.current.style.transform = `translateY(${100 - rounded}%)`;
            }
          },
          onComplete: () => {
            if (statusRef.current) statusRef.current.textContent = 'Saha! · Cheers!';
            if (emblemRef.current) {
              gsap.fromTo(
                emblemRef.current,
                { scale: 1 },
                { scale: 1.08, duration: 0.18, yoyo: true, repeat: 1, ease: 'back.out(2)' }
              );
            }
            window.setTimeout(() => {
              useIzemStore.getState().setLogoDone(true);
              useIzemStore.getState().setEntered(true);
              getLenis()?.start();
              if (gateRef.current) {
                gsap.to(gateRef.current, {
                  clipPath: 'inset(0% 0% 100% 0%)',
                  duration: 0.85,
                  ease: 'expo.inOut',
                  onComplete: () => {
                    if (gateRef.current) gateRef.current.style.display = 'none';
                  },
                });
              }
            }, 280);
          },
        });
      }
    });

    return () => {
      window.clearTimeout(capTimer);
      countTween.kill();
      unsub();
    };
  }, []);

  return (
    <div
      ref={gateRef}
      data-testid="preloader-gate"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#f2ece1] text-[#16120e]"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
    >
      <div
        ref={emblemRef}
        className="relative w-36 h-48 rounded-[28px] border-[3px] border-[#16120e] bg-[#f7f2e8] overflow-hidden shadow-2xl flex items-center justify-center mb-6"
      >
        {/* Rising energy liquid fill */}
        <div
          ref={liquidRef}
          className="absolute inset-0 bg-[#68b824]/25 transition-none"
          style={{ transform: 'translateY(100%)' }}
        >
          <div className="absolute top-0 inset-x-0 h-3 bg-[#68b824]/50" />
        </div>

        {/* Real official IZEM Lion crest */}
        <img
          src="/assets/izem/logo-izem.png"
          alt="IZEM Energy by Ifri"
          className="relative z-10 w-28 h-28 object-contain drop-shadow-md"
        />
      </div>

      <div className="flex items-baseline gap-1 font-logo">
        <span
          ref={pctRef}
          className="text-4xl font-bold tabular-nums tracking-tight text-[#16120e]"
        >
          0%
        </span>
      </div>

      <p
        ref={statusRef}
        className="mt-2 text-sm font-medium tracking-wide text-[#16120e]/70"
      >
        Chilling the cans
      </p>
    </div>
  );
}
