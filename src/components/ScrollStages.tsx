import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { RIG } from '../rig/rig';
import { useIzemStore } from '../state/useIzemStore';
import { clamp01, computePourMetrics, computeReadWordStates, getContrastTextColor, lerp } from '../utils/izemLogic';

function Stage({
  id,
  heightClass,
  back,
  front,
}: {
  id: string;
  heightClass: string;
  back: ReactNode;
  front: ReactNode;
}) {
  return (
    <section id={id} className={`relative w-full ${heightClass}`}>
      {/* Sticky back panel (behind real IZEM photo z-20) */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden z-[8] pointer-events-none">
        {back}
      </div>
      {/* Sticky front panel (in front of WebGL z-24 & photo z-20) */}
      <div className="sticky top-0 -mt-[100svh] h-[100svh] w-full overflow-hidden z-[32] pointer-events-none">
        {front}
      </div>
    </section>
  );
}

/**
 * Generates deterministic organic SVG ink splat path
 */
function buildSplatPath(seed: number): string {
  const pts = 72;
  const spikes = Array.from({ length: 8 }, (_, k) => ({
    angle: (k / 8) * Math.PI * 2 + ((seed * 1.7 + k) % 0.6),
    amp: 12 + ((seed * 19 + k * 7) % 18),
    width: 0.14 + ((k * 3) % 5) * 0.025,
  }));

  const coords: string[] = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    let r = 82 + Math.sin(a * 3 + seed) * 6;
    for (const s of spikes) {
      let da = Math.abs(a - s.angle);
      if (da > Math.PI) da = Math.PI * 2 - da;
      r += s.amp * Math.exp(-(da * da) / (2 * s.width * s.width));
    }
    const x = 120 + Math.cos(a) * r;
    const y = 120 + Math.sin(a) * r;
    coords.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return coords.join(' ') + ' Z';
}

export function ScrollStages() {
  const activeIndex = useIzemStore((s) => s.activeIndex);
  const drink = IZEM_DRINKS[activeIndex] ?? IZEM_DRINKS[0];

  // Fixed room backdrops + live scroll-driven values updated cleanly
  const backLiquidRef = useRef<HTMLDivElement>(null);
  const darkRoomRef = useRef<HTMLDivElement>(null);
  const coldRoomRef = useRef<HTMLDivElement>(null);
  const taproomRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);

  const diveCopyRef = useRef<HTMLDivElement>(null);
  const chillCopyRef = useRef<HTMLDivElement>(null);
  const pourCopyRef = useRef<HTMLDivElement>(null);

  const chillMarqueeARef = useRef<HTMLDivElement>(null);
  const chillMarqueeBRef = useRef<HTMLDivElement>(null);
  const tempValRef = useRef<HTMLSpanElement>(null);
  const windValRef = useRef<HTMLSpanElement>(null);

  const pourWordRef = useRef<HTMLDivElement>(null);
  const pourFillPctRef = useRef<HTMLSpanElement>(null);
  const pourHeadCmRef = useRef<HTMLSpanElement>(null);
  const pourFillBarRef = useRef<HTMLDivElement>(null);

  const flavourTitleRef = useRef<HTMLDivElement>(null);
  const splatRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Section 02 Read the bottle state (only re-renders when word count integer changes)
  const [readOdometer, setReadOdometer] = useState(0);
  const [readRatioState, setReadRatioState] = useState(0);
  const words = useMemo(() => drink.description.split(' '), [drink.description]);

  // Precompute word -> mark index mapping
  const wordMarks = useMemo(() => {
    const map = new Array<number>(words.length).fill(-1);
    const lowerDesc = drink.description.toLowerCase();
    drink.marks.forEach((m, markIdx) => {
      const idx = lowerDesc.indexOf(m.phrase.toLowerCase());
      if (idx === -1) return;
      const beforeWords = drink.description.slice(0, idx).trim().split(/\s+/).filter(Boolean).length;
      const phraseWordCount = m.phrase.trim().split(/\s+/).length;
      for (let k = beforeWords; k < beforeWords + phraseWordCount && k < words.length; k++) {
        map[k] = markIdx;
      }
    });
    return map;
  }, [drink, words]);

  const splatPaths = useMemo(() => [buildSplatPath(11), buildSplatPath(29), buildSplatPath(47)], []);

  // Main lightweight sync loop for stage backdrops & live meters
  useEffect(() => {
    let raf = 0;
    let lastWordsRead = -1;
    let lastReadRatioBucket = -1;
    let lastWindUpdate = 0;

    const tick = (now: number) => {
      // 1. Back liquid sheet behind the real IZEM photo (matches WebGL front sheet surface!)
      if (backLiquidRef.current) {
        if (RIG.dive > 0.005) {
          const pct = clamp01((-0.08 + 1.14 * RIG.dive));
          backLiquidRef.current.style.opacity = String(clamp01(RIG.dive * 3));
          backLiquidRef.current.style.transform = `translate3d(0, ${(1 - pct) * 100}%, 0)`;
        } else {
          backLiquidRef.current.style.opacity = '0';
        }
      }

      if (diveCopyRef.current) {
        diveCopyRef.current.style.opacity = String(RIG.diveCopyOpacity);
      }

      // 2. Dark studio room (Read the bottle)
      if (darkRoomRef.current) {
        darkRoomRef.current.style.opacity = String(RIG.darkOpacity);
      }

      const readState = computeReadWordStates(RIG.read, words.length);
      if (readState.wordsReadCount !== lastWordsRead) {
        lastWordsRead = readState.wordsReadCount;
        setReadOdometer(readState.wordsReadCount);
      }
      const bucket = Math.round(readState.readRatio * 40);
      if (bucket !== lastReadRatioBucket) {
        lastReadRatioBucket = bucket;
        setReadRatioState(readState.readRatio);
      }

      // 3. Flavour storm typography & splats
      if (flavourTitleRef.current) {
        const shift = -RIG.orbit * 140;
        flavourTitleRef.current.style.transform = `translate3d(${shift}px, 0, 0)`;
      }
      splatRefs.current.forEach((el, idx) => {
        if (!el) return;
        const p = clamp01((RIG.burst - idx * 0.14) * 1.8);
        el.style.opacity = String(p);
        el.style.transform = `scale(${lerp(0.65, 1, p)})`;
      });
      if (windValRef.current && now - lastWindUpdate > 90) {
        lastWindUpdate = now;
        const w = 1 + Math.min(2.6, Math.abs(RIG.vel) / 650);
        const speedVal = (w * 24.4 + (Math.sin(now * 0.01) * 0.6)).toFixed(1);
        windValRef.current.textContent = speedVal;
      }

      // 4. Cold room circular clip & temperature countdown
      if (coldRoomRef.current) {
        const r = RIG.coldCircle * 78;
        coldRoomRef.current.style.clipPath = `circle(${r.toFixed(1)}% at 50% 50%)`;
        coldRoomRef.current.style.opacity = RIG.coldCircle > 0.01 ? '1' : '0';
      }
      if (chillCopyRef.current) {
        chillCopyRef.current.style.opacity = String(RIG.chillCopyOpacity);
      }
      if (chillMarqueeARef.current) {
        chillMarqueeARef.current.style.transform = `translate3d(${-RIG.bubbles * 140}px, 0, 0)`;
      }
      if (chillMarqueeBRef.current) {
        chillMarqueeBRef.current.style.transform = `translate3d(${RIG.bubbles * 140 - 120}px, 0, 0)`;
      }
      if (tempValRef.current) {
        const currentTemp = Math.round(lerp(24, drink.serveTempC, clamp01(RIG.frost * 1.15)));
        tempValRef.current.textContent = `${currentTemp}°C`;
      }

      // 5. Warm Taproom & Pour meters
      if (taproomRef.current) {
        taproomRef.current.style.opacity = String(RIG.taproomOpacity);
      }
      if (counterRef.current) {
        counterRef.current.style.transform = `translate3d(0, ${RIG.counterLift * 100}%, 0)`;
      }
      if (pourCopyRef.current) {
        pourCopyRef.current.style.opacity = String(RIG.pourCopyOpacity);
      }

      const { fill, head } = computePourMetrics(RIG.pour);
      if (pourWordRef.current) {
        pourWordRef.current.style.fontVariationSettings = `'wdth' ${Math.round(90 + fill * 35)}, 'wght' 900`;
      }
      if (pourFillPctRef.current) {
        pourFillPctRef.current.textContent = `${Math.round(fill * 100)}%`;
      }
      if (pourHeadCmRef.current) {
        pourHeadCmRef.current.textContent = `${(head * 14).toFixed(1)} cm`;
      }
      if (pourFillBarRef.current) {
        pourFillBarRef.current.style.height = `${Math.round(fill * 100)}%`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drink.serveTempC, words.length]);

  const readStateLive = computeReadWordStates(readRatioState * 0.9, words.length);

  return (
    <div>
      {/* FIXED BACKDROP ROOMS (behind real IZEM photo z-20) */}
      <div className="fixed inset-0 pointer-events-none z-[12] overflow-hidden">
        {/* Dive In back liquid sheet */}
        <div
          ref={backLiquidRef}
          style={{
            opacity: 0,
            background: `linear-gradient(180deg, ${drink.colors.foam} 0%, ${drink.colors.liquid} 6%, ${drink.colors.deep} 100%)`,
          }}
          className="absolute inset-0"
        />
      </div>

      <div className="fixed inset-0 pointer-events-none z-[5] overflow-hidden">
        {/* Read the Bottle dark studio room */}
        <div
          ref={darkRoomRef}
          style={{
            opacity: 0,
            background:
              'radial-gradient(circle at 72% 48%, rgba(255,148,56,0.22) 0%, rgba(22,18,14,0.96) 44%, #0b0907 100%)',
          }}
          className="absolute inset-0"
        />

        {/* Cold Room icy backdrop */}
        <div
          ref={coldRoomRef}
          style={{
            opacity: 0,
            clipPath: 'circle(0% at 50% 50%)',
            background:
              'radial-gradient(circle at 50% 45%, #e0f2fe 0%, #bae6fd 45%, #7dd3fc 100%)',
          }}
          className="absolute inset-0"
        />

        {/* Warm Taproom / Lounge backdrop */}
        <div
          ref={taproomRef}
          style={{
            opacity: 0,
            background: `radial-gradient(circle at 58% 42%, ${drink.colors.accent}35 0%, #241911 58%, #120c08 100%)`,
          }}
          className="absolute inset-0"
        >
          {/* Drifting bar bokeh lights */}
          <div className="absolute top-[18%] left-[14%] w-28 h-28 rounded-full bg-amber-300/15 blur-2xl" />
          <div className="absolute top-[28%] right-[16%] w-40 h-40 rounded-full bg-amber-400/10 blur-3xl" />
          {/* Polished wood counter */}
          <div
            ref={counterRef}
            className="absolute bottom-0 inset-x-0 h-[20svh] border-t border-amber-200/20"
            style={{
              background: 'linear-gradient(180deg, #4b2d18 0%, #2b180b 100%)',
              transform: 'translate3d(0, 100%, 0)',
            }}
          />
        </div>
      </div>

      {/* =========================================================
          SECTION 01: DIVE IN (300vh)
         ========================================================= */}
      <Stage
        id="section-dive"
        heightClass="h-[300vh]"
        back={
          <div className="h-full w-full flex flex-col items-center justify-center px-6">
            <div className="velocity-type ink-mask font-display text-center leading-[0.84] tracking-tighter text-[var(--accent)] select-none"
              style={{ fontSize: 'clamp(5.5rem, 23vw, 21rem)' }}
            >
              DIVE
            </div>
            <div className="font-serif-accent italic text-5xl sm:text-7xl text-[#16120e] -mt-3 sm:-mt-6">
              in.
            </div>
          </div>
        }
        front={
          <div className="h-full w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-24 flex flex-col justify-between">
            <p className="text-xs sm:text-sm font-bold tracking-wider uppercase text-[#16120e]/75">
              01. Dive in
            </p>

            <div
              ref={diveCopyRef}
              style={{ opacity: 0 }}
              className="max-w-md space-y-3 text-[#f2ece1] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
            >
              <p className="text-xs font-semibold uppercase tracking-widest text-[#f2ece1]/85">
                Natural caffeine · guarana · zero taurine
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-black leading-[0.95] text-balance">
                Ighzer Amokrane to chill in days
              </h2>
              <p className="text-sm sm:text-base text-[#f2ece1]/90 leading-relaxed">
                Crafted in Algeria by Ifri without artificial colorants or preservatives. IZEM{' '}
                {drink.name} delivers clean botanical energy inside crisp sparkling water.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold text-[#16120e]/70">
              <span className="inline-block w-8 h-[2px] bg-current" />
              <span>Keep scrolling — it&apos;s rising</span>
            </div>
          </div>
        }
      />

      {/* =========================================================
          SECTION 02: READ THE CAN / BOTTLE (320vh)
         ========================================================= */}
      <Stage
        id="section-read"
        heightClass="h-[320vh]"
        back={<div className="h-full w-full" />}
        front={
          <div className="h-full w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-24 flex flex-col justify-between text-[#f2ece1]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest text-amber-300">
                <RefreshCw className="w-4 h-4 animate-slow-spin" />
                <span>02. Read the {drink.format.includes('Bottle') ? 'bottle' : 'can'}</span>
              </div>

              <div className="text-xs font-mono tabular-nums text-[#f2ece1]/75">
                <span className="text-amber-300 font-bold">{readOdometer}</span> / {words.length}{' '}
                words read
              </div>
            </div>

            {/* Word-by-word illuminated formula prose */}
            <div className="max-w-xl space-y-6 my-auto">
              <p className="font-display text-2xl sm:text-4xl font-bold leading-[1.22] tracking-tight">
                {words.map((word, wi) => {
                  const ws = readStateLive.words[wi] ?? { lit: 0, hot: false };
                  const markIdx = wordMarks[wi];
                  const mark = markIdx >= 0 ? drink.marks[markIdx] : null;
                  return (
                    <span key={`${drink.id}-w-${wi}`} className="inline-block mr-[0.26em]">
                      <span
                        data-word={word}
                        data-hot={ws.hot ? '1' : '0'}
                        className={`read-word ${
                          mark?.style === 'underline' && ws.lit > 0.7
                            ? 'underline decoration-amber-400 decoration-2 underline-offset-4'
                            : mark?.style === 'highlight' && ws.lit > 0.7
                              ? 'bg-amber-400/20 px-1 rounded'
                              : mark?.style === 'ring' && ws.lit > 0.7
                                ? 'ring-1 ring-amber-300/70 px-1 rounded-full'
                                : ''
                        }`}
                        style={{ '--lit': ws.lit } as React.CSSProperties}
                      >
                        {word}
                      </span>
                    </span>
                  );
                })}
              </p>

              {/* Formulator notes appearing as reading passes each mark */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {drink.marks.map((m, idx) => {
                  const threshold = 0.25 + idx * 0.25;
                  const active = readRatioState >= threshold;
                  return (
                    <div
                      key={m.phrase}
                      className={`p-3 rounded-xl border transition-all duration-300 ${
                        active
                          ? 'opacity-100 translate-y-0 border-amber-300/40 bg-[#f2ece1]/8'
                          : 'opacity-20 translate-y-2 border-[#f2ece1]/10'
                      }`}
                    >
                      <p className="font-serif-accent italic text-xs text-amber-300 mb-1">
                        Note 0{idx + 1}
                      </p>
                      <p className="text-xs text-[#f2ece1]/85 leading-snug">{m.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fuse progress bar */}
            <div className="w-full max-w-xl h-1 rounded-full bg-[#f2ece1]/15 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-100"
                style={{ width: `${Math.round(readRatioState * 100)}%` }}
              />
            </div>
          </div>
        }
      />

      {/* =========================================================
          SECTION 03: FLAVOUR STORM (240vh)
         ========================================================= */}
      <Stage
        id="section-flavour"
        heightClass="h-[240vh]"
        back={
          <div className="h-full w-full flex items-center justify-center overflow-hidden">
            <div
              ref={flavourTitleRef}
              className="velocity-type ink-mask font-display font-black tracking-tighter text-[#16120e]/90 whitespace-nowrap"
              style={{ fontSize: 'clamp(5rem, 22vw, 19rem)' }}
            >
              FLAVOUR
            </div>
          </div>
        }
        front={
          <div className="h-full w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-24 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-6">
              <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#16120e]/75">
                03. Flavour profile
              </p>

              <div className="hidden md:block max-w-xs text-right">
                <p className="font-serif-accent italic text-sm text-[#16120e]/70">
                  Tastes like {drink.tastingNotes.map((t) => t.title.toLowerCase()).join(', ')}
                </p>
                <p className="text-xs font-bold mt-1" style={{ color: drink.colors.accent }}>
                  Best poured at {drink.serveTempC}°C →
                </p>
              </div>
            </div>

            {/* Three procedural ink splats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 my-auto">
              {drink.tastingNotes.map((note, idx) => {
                const txtColor = getContrastTextColor(note.color);
                return (
                  <div
                    key={note.title}
                    ref={(el) => {
                      splatRefs.current[idx] = el;
                    }}
                    style={{ opacity: 0 }}
                    className={`relative flex items-center justify-center p-6 ${
                      idx === 1 ? 'md:translate-y-12' : ''
                    }`}
                  >
                    <svg
                      viewBox="0 0 240 240"
                      className="w-56 h-56 sm:w-64 sm:h-64 drop-shadow-xl"
                    >
                      <path d={splatPaths[idx]} fill={note.color} />
                      <circle cx="32" cy="48" r="6" fill={note.color} />
                      <circle cx="206" cy="188" r="8" fill={note.color} />
                    </svg>
                    <div
                      className="absolute max-w-[170px] text-center"
                      style={{ color: txtColor }}
                    >
                      <h3 className="font-display text-lg font-black mb-1">{note.title}</h3>
                      <p className="text-xs leading-snug opacity-90">{note.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Wind speed gauge */}
            <div className="hidden sm:flex items-center justify-center gap-3 text-xs font-mono font-bold tracking-widest text-[#16120e]/75">
              <span>WIND SPEED</span>
              <span
                ref={windValRef}
                className="text-base font-black tabular-nums"
                style={{ color: drink.colors.accent }}
              >
                24.4
              </span>
              <span>{drink.leadUnit}</span>
            </div>
          </div>
        }
      />

      {/* =========================================================
          SECTION 04: SERVED ICE COLD (230vh)
         ========================================================= */}
      <Stage
        id="section-chill"
        heightClass="h-[230vh]"
        back={
          <div className="h-full w-full flex flex-col justify-center gap-4 overflow-hidden select-none">
            <div
              ref={chillMarqueeARef}
              className="font-display font-black whitespace-nowrap tracking-tighter"
              style={{
                fontSize: 'clamp(4rem, 13vw, 11rem)',
                color: drink.colors.accent,
              }}
            >
              CRACK ✦ CHILL ✦ ROAR ✦ CRACK ✦ CHILL ✦ ROAR ✦
            </div>
            <div
              ref={chillMarqueeBRef}
              className="font-display font-black whitespace-nowrap tracking-tighter text-transparent"
              style={{
                fontSize: 'clamp(4rem, 13vw, 11rem)',
                WebkitTextStroke: '2px #0f172a',
              }}
            >
              ICE COLD ✦ {drink.shortWord} ✦ ICE COLD ✦ {drink.shortWord} ✦
            </div>
          </div>
        }
        front={
          <div className="h-full w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-24 flex flex-col justify-between text-[#0f172a]">
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0f172a]/70">
              04. Served ice cold
            </p>

            <div
              ref={chillCopyRef}
              style={{ opacity: 0 }}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mt-auto"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-sky-900/70">
                  Ideal serve temperature
                </span>
                <div className="font-display text-6xl sm:text-8xl font-black tabular-nums leading-none text-[#0f172a]">
                  <span ref={tempValRef}>24°C</span>
                </div>
              </div>

              <div className="max-w-sm space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-black leading-tight text-balance">
                  Cold-conditioned. Never rushed.
                </h2>
                <p className="text-sm text-[#0f172a]/80 leading-relaxed">
                  Real condensation beads right across the brushed aluminium or chilled 33 cl PET
                  bottle—locking in pinpoint carbonation until the final drop.
                </p>
              </div>
            </div>
          </div>
        }
      />

      {/* =========================================================
          SECTION 05: THE PERFECT POUR (320vh)
         ========================================================= */}
      <Stage
        id="section-pour"
        heightClass="h-[320vh]"
        back={
          <div className="h-full w-full flex items-center justify-center overflow-hidden">
            <div
              ref={pourWordRef}
              className="font-display font-black tracking-tighter text-transparent select-none"
              style={{
                fontSize: 'clamp(6rem, 26vw, 22rem)',
                WebkitTextStroke: '2px rgba(242,236,225,0.22)',
              }}
            >
              POUR
            </div>
          </div>
        }
        front={
          <div className="h-full w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-24 flex flex-col justify-between text-[#f2ece1]">
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#f2ece1]/75">
              05. The perfect pour
            </p>

            <div
              ref={pourCopyRef}
              style={{ opacity: 0 }}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8 my-auto"
            >
              <div className="max-w-sm space-y-4">
                <h2 className="font-display text-3xl sm:text-5xl font-black leading-[0.95] text-balance">
                  Pour it like you mean it
                </h2>
                <ol className="space-y-2.5 text-sm text-[#f2ece1]/85">
                  <li className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-amber-300">01</span>
                    <span>Chill to {drink.serveTempC}°C before opening</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-amber-300">02</span>
                    <span>Tilt the pint glass to 45°</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-amber-300">03</span>
                    <span>Straighten up for crisp creamy foam</span>
                  </li>
                </ol>
              </div>

              {/* Vertical Fill Meter */}
              <div className="flex items-center gap-4 bg-[#16120e]/60 p-4 rounded-2xl border border-[#f2ece1]/15">
                <div className="w-3 h-32 rounded-full bg-[#f2ece1]/15 overflow-hidden flex items-end">
                  <div
                    ref={pourFillBarRef}
                    className="w-full rounded-full transition-none"
                    style={{ height: '0%', backgroundColor: drink.colors.liquid }}
                  />
                </div>
                <div className="space-y-1.5 text-xs font-mono tabular-nums">
                  <div>
                    <span className="text-[#f2ece1]/55 block">FILL</span>
                    <span ref={pourFillPctRef} className="text-lg font-bold text-[#f2ece1]">
                      0%
                    </span>
                  </div>
                  <div>
                    <span className="text-[#f2ece1]/55 block">HEAD</span>
                    <span ref={pourHeadCmRef} className="text-sm font-bold text-amber-200">
                      0.0 cm
                    </span>
                  </div>
                  <p className="font-serif-accent italic text-xs text-amber-300 pt-1">
                    {drink.pourNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="text-xs text-[#f2ece1]/55">
              Scroll back smoothly to un-pour
            </div>
          </div>
        }
      />
    </div>
  );
}
