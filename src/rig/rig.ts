import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { clamp01 } from '../utils/izemLogic';

gsap.registerPlugin(ScrollTrigger);

export interface Pose {
  x: number; // viewport fraction from center (-0.5..0.5)
  y: number; // viewport fraction from center (-0.5..0.5, + is up in rig, converted on render)
  s: number; // height as fraction of viewport height
  rx: number; // radians
  ry: number; // radians
  rz: number; // radians
}

export interface RigState {
  pose: Pose;
  intro: number;
  story: number;
  range: number;
  bubbles: number;
  dive: number;
  deep: number;
  spot: number;
  read: number;
  burst: number;
  orbit: number;
  frost: number;
  fizz: number;
  glass: number;
  lock: number;
  pour: number;
  gx: number;
  gy: number;
  gs: number;
  readY: number;
  vel: number;
  rangeTop: number;
  rangeEnd: number;
  pointerX: number;
  pointerY: number;
  coldCircle: number;
  darkOpacity: number;
  taproomOpacity: number;
  counterLift: number;
  diveCopyOpacity: number;
  chillCopyOpacity: number;
  pourCopyOpacity: number;
}

export const VIEW = {
  y: 0,
  height: typeof window !== 'undefined' ? window.innerHeight : 900,
  width: typeof window !== 'undefined' ? window.innerWidth : 1440,
};

export const RIG: RigState = {
  pose: { x: 0, y: 0.01, s: 0.62, rx: 0.04, ry: -0.1, rz: -0.07 },
  intro: 0,
  story: 0,
  range: 0,
  bubbles: 0,
  dive: 0,
  deep: 0,
  spot: 0,
  read: 0,
  burst: 0,
  orbit: 0,
  frost: 0,
  fizz: 0,
  glass: 0,
  lock: 0,
  pour: 0,
  gx: 0.08,
  gy: -0.12,
  gs: 0.44,
  readY: 0.02,
  vel: 0,
  rangeTop: 6000,
  rangeEnd: 7200,
  pointerX: 0,
  pointerY: 0,
  coldCircle: 0,
  darkOpacity: 0,
  taproomOpacity: 0,
  counterLift: 1,
  diveCopyOpacity: 0,
  chillCopyOpacity: 0,
  pourCopyOpacity: 0,
};

interface PoseSet {
  hero: Pose;
  dive: { from: Pose; to: Pose };
  read: { from: Pose; to: Pose };
  tasting: { from: Pose; to: Pose };
  chill: { from: Pose; to: Pose };
  pour: { from: Pose; to: Pose };
}

const DESKTOP_POSES: PoseSet = {
  hero: { x: 0, y: 0.01, s: 0.62, rx: 0.04, ry: -0.1, rz: -0.07 },
  dive: {
    from: { x: 0, y: 0.01, s: 0.62, rx: 0.04, ry: -0.1, rz: -0.07 },
    to: { x: 0.22, y: -0.06, s: 0.56, rx: 0.08, ry: 0.16, rz: 0.1 },
  },
  read: {
    from: { x: 0.23, y: -0.14, s: 0.84, rx: 0.03, ry: -0.18, rz: -0.03 },
    to: { x: 0.23, y: 0.16, s: 0.84, rx: 0.02, ry: 0.14, rz: 0.02 },
  },
  tasting: {
    from: { x: 0.04, y: 0.02, s: 0.58, rx: 0.06, ry: -0.12, rz: -0.06 },
    to: { x: 0.08, y: 0.02, s: 0.58, rx: -0.04, ry: 0.18, rz: 0.06 },
  },
  chill: {
    from: { x: -0.04, y: 0.02, s: 0.64, rx: 0.02, ry: -0.08, rz: -0.04 },
    to: { x: -0.08, y: 0.02, s: 0.68, rx: 0.04, ry: 0.12, rz: 0.03 },
  },
  pour: {
    from: { x: -0.09, y: 0.19, s: 0.52, rx: 0.04, ry: 0.06, rz: 0.42 },
    to: { x: -0.09, y: 0.19, s: 0.52, rx: 0.04, ry: 0.1, rz: 1.76 },
  },
};

const MOBILE_POSES: PoseSet = {
  hero: { x: 0, y: -0.04, s: 0.44, rx: 0.04, ry: -0.06, rz: -0.05 },
  dive: {
    from: { x: 0, y: -0.04, s: 0.44, rx: 0.04, ry: -0.06, rz: -0.05 },
    to: { x: 0.1, y: -0.08, s: 0.42, rx: 0.06, ry: 0.12, rz: 0.08 },
  },
  read: {
    from: { x: 0.12, y: 0.08, s: 0.54, rx: 0.02, ry: -0.12, rz: -0.02 },
    to: { x: 0.12, y: 0.24, s: 0.54, rx: 0.02, ry: 0.12, rz: 0.02 },
  },
  tasting: {
    from: { x: 0, y: 0.02, s: 0.44, rx: 0.05, ry: -0.1, rz: -0.05 },
    to: { x: 0, y: 0.02, s: 0.44, rx: -0.03, ry: 0.14, rz: 0.05 },
  },
  chill: {
    from: { x: 0, y: 0.04, s: 0.48, rx: 0.02, ry: -0.06, rz: -0.03 },
    to: { x: 0, y: 0.04, s: 0.5, rx: 0.03, ry: 0.08, rz: 0.03 },
  },
  pour: {
    from: { x: -0.16, y: 0.19, s: 0.38, rx: 0.03, ry: 0.05, rz: 0.42 },
    to: { x: -0.16, y: 0.19, s: 0.38, rx: 0.03, ry: 0.08, rz: 1.7 },
  },
};

const MOBILE_SHORT_POSES: PoseSet = {
  ...MOBILE_POSES,
  hero: { x: 0, y: -0.03, s: 0.4, rx: 0.04, ry: -0.06, rz: -0.05 },
  read: {
    from: { x: 0.14, y: 0.1, s: 0.48, rx: 0.02, ry: -0.12, rz: -0.02 },
    to: { x: 0.14, y: 0.22, s: 0.48, rx: 0.02, ry: 0.12, rz: 0.02 },
  },
};

export function isMobileViewport(): boolean {
  return VIEW.width < 768 || VIEW.width / Math.max(1, VIEW.height) < 0.8;
}

export function choosePoseSet(): PoseSet {
  if (!isMobileViewport()) return DESKTOP_POSES;
  if (VIEW.height / Math.max(1, VIEW.width) < 1.95) return MOBILE_SHORT_POSES;
  return MOBILE_POSES;
}

let lenisInstance: Lenis | null = null;
let directorTimeline: gsap.core.Timeline | null = null;
let mainTrigger: ScrollTrigger | null = null;
let sectionTops: { id: string; top: number }[] = [];

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function getSectionTops() {
  return sectionTops;
}

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenisInstance) {
    lenisInstance.scrollTo(el, { duration: 1.25 });
  } else {
    el.scrollIntoView({ behavior: 'smooth' });
  }
}

export function scrollToTop() {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { duration: 1.35 });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function initSmoothScroll(): () => void {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const lenis = new Lenis({
    lerp: 0.085,
    wheelMultiplier: 0.95,
    smoothWheel: !isTouch,
  });
  lenisInstance = lenis;

  gsap.ticker.lagSmoothing(0);

  const onTick = (time: number) => {
    lenis.raf(time * 1000);
  };
  // Prepend Lenis raf so scroll position updates before any reader
  gsap.ticker.add(onTick, false, true);

  lenis.on('scroll', ({ scroll }: { scroll: number }) => {
    VIEW.y = scroll;
    ScrollTrigger.update();
  });

  // Fallback native scroll sync for programmatic scrollTo / hash jumps
  const onNativeScroll = () => {
    VIEW.y = window.scrollY;
    ScrollTrigger.update();
  };
  window.addEventListener('scroll', onNativeScroll, { passive: true });

  return () => {
    gsap.ticker.remove(onTick);
    window.removeEventListener('scroll', onNativeScroll);
    lenis.destroy();
    lenisInstance = null;
  };
}

export function buildDirector() {
  if (directorTimeline) {
    directorTimeline.kill();
    directorTimeline = null;
  }
  if (mainTrigger) {
    mainTrigger.kill();
    mainTrigger = null;
  }

  const getElTop = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return rect.top + window.scrollY;
  };

  const getElHeight = (id: string) => {
    const el = document.getElementById(id);
    return el ? el.offsetHeight : VIEW.height * 2.5;
  };

  const vh = Math.max(400, VIEW.height);
  const K = getElTop('section-dive');
  const Rd = getElTop('section-read');
  const T = getElTop('section-flavour');
  const C = getElTop('section-chill');
  const Po = getElTop('section-pour');
  const R = getElTop('section-range');
  const RHeight = getElHeight('section-range');

  sectionTops = [
    { id: 'section-hero', top: 0 },
    { id: 'section-dive', top: K },
    { id: 'section-flavour', top: T },
    { id: 'section-range', top: R },
    { id: 'section-sixpack', top: getElTop('section-sixpack') },
  ];

  RIG.rangeTop = R;
  RIG.rangeEnd = R + RHeight;
  RIG.gx = isMobileViewport() ? 0.18 : 0.1;

  const pin = (id: string) => Math.max(vh, getElHeight(id) - vh);
  const P = choosePoseSet();

  const maxScroll = Math.max(
    document.documentElement.scrollHeight - vh,
    R + vh
  );

  const tl = gsap.timeline({ paused: true });

  // Reset at t = 0
  tl.set(RIG, {
    story: 0,
    dive: 0,
    deep: 0,
    spot: 0,
    read: 0,
    burst: 0,
    orbit: 0,
    frost: 0,
    fizz: 0,
    glass: 0,
    lock: 0,
    pour: 0,
    range: 0,
    bubbles: 0,
    coldCircle: 0,
    darkOpacity: 0,
    taproomOpacity: 0,
    counterLift: 1,
    diveCopyOpacity: 0,
    chillCopyOpacity: 0,
    pourCopyOpacity: 0,
  }, 0);
  tl.set(RIG.pose, { ...P.hero }, 0);

  // Hero -> Solo flight
  if (K > 0) {
    tl.to(RIG, { story: 1, duration: K, ease: 'none' }, 0);
  }

  // 01. Dive in
  const divePin = pin('section-dive');
  tl.to(
    RIG,
    {
      dive: 1,
      duration: 0.3 * vh + 0.42 * divePin,
      ease: 'none',
    },
    Math.max(0, K - 0.3 * vh)
  );
  tl.to(
    RIG.pose,
    {
      ...P.dive.to,
      duration: 0.85 * divePin,
      ease: 'power2.inOut',
    },
    K + 0.1 * divePin
  );
  tl.to(
    RIG,
    {
      diveCopyOpacity: 1,
      duration: 0.25 * divePin,
      ease: 'power2.out',
    },
    K + 0.32 * divePin
  );
  tl.to(
    RIG,
    {
      deep: 1,
      duration: 0.38 * divePin + 0.1 * vh,
      ease: 'power1.in',
    },
    K + 0.62 * divePin
  );

  // 02. Read the bottle/can
  const readPin = pin('section-read');
  tl.to(
    RIG.pose,
    {
      ...P.read.from,
      duration: vh,
      ease: 'power2.inOut',
    },
    Math.max(0, Rd - vh)
  );
  tl.to(
    RIG,
    {
      spot: 1,
      darkOpacity: 1,
      diveCopyOpacity: 0,
      duration: 0.85 * vh,
      ease: 'power2.out',
    },
    Math.max(0, Rd - vh)
  );
  tl.to(
    RIG,
    {
      read: 1,
      duration: 0.9 * readPin,
      ease: 'none',
    },
    Rd
  );
  tl.to(
    RIG.pose,
    {
      ...P.read.to,
      duration: readPin,
      ease: 'none',
    },
    Rd
  );
  tl.to(
    RIG,
    {
      spot: 0,
      darkOpacity: 0,
      dive: 0,
      deep: 0,
      duration: 0.8 * vh,
      ease: 'power2.in',
    },
    Math.max(0, T - vh)
  );

  // 03. Flavour storm
  const tastingPin = pin('section-flavour');
  tl.to(
    RIG.pose,
    {
      ...P.tasting.from,
      duration: vh,
      ease: 'power2.inOut',
    },
    Math.max(0, T - vh)
  );
  tl.to(
    RIG,
    {
      burst: 1,
      duration: 0.8 * vh,
      ease: 'power3.out',
    },
    Math.max(0, T - 0.5 * vh)
  );
  tl.to(
    RIG.pose,
    {
      ...P.tasting.to,
      duration: tastingPin,
      ease: 'none',
    },
    T
  );
  tl.to(
    RIG,
    {
      orbit: 1,
      duration: tastingPin,
      ease: 'none',
    },
    T
  );
  tl.to(
    RIG,
    {
      burst: 0,
      duration: 0.6 * vh,
      ease: 'power2.in',
    },
    Math.max(0, C - vh)
  );

  // 04. Served ice cold
  const chillPin = pin('section-chill');
  tl.to(
    RIG,
    {
      coldCircle: 1,
      duration: 0.85 * vh,
      ease: 'power2.out',
    },
    Math.max(0, C - 0.9 * vh)
  );
  tl.to(
    RIG,
    {
      chillCopyOpacity: 1,
      duration: 0.6 * vh,
      ease: 'power2.out',
    },
    Math.max(0, C - 0.75 * vh)
  );
  tl.to(
    RIG.pose,
    {
      ...P.chill.from,
      duration: 0.9 * vh,
      ease: 'power2.inOut',
    },
    Math.max(0, C - 0.9 * vh)
  );
  tl.to(
    RIG,
    {
      frost: 1,
      duration: 0.9 * vh,
      ease: 'power2.out',
    },
    Math.max(0, C - 0.45 * vh)
  );
  tl.to(
    RIG,
    {
      fizz: 1,
      duration: 0.55 * chillPin,
      ease: 'power2.out',
    },
    C
  );
  tl.to(
    RIG.pose,
    {
      ...P.chill.to,
      duration: chillPin,
      ease: 'none',
    },
    C
  );
  tl.to(
    RIG,
    {
      bubbles: 1,
      duration: chillPin,
      ease: 'none',
    },
    C
  );

  // 05. The perfect pour
  const pourPin = pin('section-pour');
  tl.to(
    RIG.pose,
    {
      ...P.pour.from,
      duration: vh,
      ease: 'power2.inOut',
    },
    Math.max(0, Po - vh)
  );
  tl.to(
    RIG,
    {
      taproomOpacity: 1,
      counterLift: 0,
      chillCopyOpacity: 0,
      pourCopyOpacity: 1,
      duration: 0.85 * vh,
      ease: 'power2.out',
    },
    Math.max(0, Po - 0.9 * vh)
  );
  tl.to(
    RIG,
    {
      glass: 1,
      duration: 0.75 * vh,
      ease: 'power3.out',
    },
    Po
  );
  tl.to(
    RIG,
    {
      lock: 1,
      duration: 0.85 * vh,
      ease: 'power2.out',
    },
    Po
  );
  tl.to(
    RIG,
    {
      pour: 1,
      duration: 0.8 * pourPin,
      ease: 'none',
    },
    Po
  );
  tl.to(
    RIG.pose,
    {
      rz: P.pour.to.rz,
      ry: P.pour.to.ry,
      duration: 0.8 * pourPin,
      ease: 'none',
    },
    Po
  );

  // Clear pour glass & taproom cleanly BEFORE #section-range cards scroll into view
  const rangeExitStart = Math.max(0, R - 1.25 * vh);
  tl.to(
    RIG,
    {
      lock: 0,
      glass: 0,
      frost: 0,
      bubbles: 0,
      coldCircle: 0,
      taproomOpacity: 0,
      pourCopyOpacity: 0,
      duration: 0.65 * vh,
      ease: 'power2.inOut',
    },
    rangeExitStart
  );

  // 06. The line-up: land all 6 cans cleanly before #section-range hits top
  const rangeLandStart = Math.max(0, R - 1.05 * vh);
  tl.to(
    RIG,
    {
      range: 1,
      duration: 0.82 * vh,
      ease: 'power2.inOut',
    },
    rangeLandStart
  );

  // Pad timeline so duration === maxScroll
  tl.set({}, {}, maxScroll);

  directorTimeline = tl;

  mainTrigger = ScrollTrigger.create({
    start: 0,
    end: maxScroll,
    scrub: true,
    onUpdate: (self) => {
      const targetTime = clamp01(self.progress) * maxScroll;
      tl.time(targetTime);
    },
  });
  ScrollTrigger.refresh();
}
