export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function damp(current: number, target: number, rate: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-rate * dt));
}

export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export function shortestDirection(from: number, to: number, total: number): 1 | -1 {
  const a = wrapIndex(from, total);
  const b = wrapIndex(to, total);
  if (a === b) return 1;
  const forward = (b - a + total) % total;
  const backward = (a - b + total) % total;
  return forward <= backward ? 1 : -1;
}

export function signedStepDelta(from: number, to: number, total: number): number {
  const a = wrapIndex(from, total);
  const b = wrapIndex(to, total);
  if (a === b) return 0;
  const forward = (b - a + total) % total;
  const backward = (a - b + total) % total;
  return forward <= backward ? forward : -backward;
}

/**
 * Six-pack pricing: 12% discount, rounded up to end in 9 DA (e.g., 900 -> 799 DA)
 */
export function calculateSixPackPrice(unitPrices: number[]): {
  rawTotal: number;
  packPrice: number;
  savings: number;
} {
  if (unitPrices.length === 0) {
    return { rawTotal: 0, packPrice: 0, savings: 0 };
  }
  const rawTotal = unitPrices.reduce((sum, p) => sum + p, 0);
  const discounted = rawTotal * 0.88;
  const packPrice = Math.ceil((discounted + 1) / 10) * 10 - 1;
  return {
    rawTotal,
    packPrice,
    savings: Math.max(0, rawTotal - packPrice),
  };
}

export function formatDzd(amount: number): string {
  return `${amount.toLocaleString('en-US')} DA`;
}

export interface PourMetrics {
  fill: number;
  head: number;
  flow: number;
}

export function computePourMetrics(pour: number): PourMetrics {
  const p = clamp01(pour);
  const fill = smoothstep(0.12, 0.8, p);
  const head = smoothstep(0.32, 0.96, p) * 0.12;
  const flowIn = smoothstep(0.06, 0.125, p);
  const flowOut = 1 - smoothstep(0.8, 0.88, p);
  const flow = flowIn * flowOut;
  return { fill, head, flow };
}

export interface ReadWordState {
  lit: number;
  hot: boolean;
}

export function computeReadWordStates(sectionProgress: number, wordCount: number): {
  readRatio: number;
  cursorWordFloat: number;
  wordsReadCount: number;
  words: ReadWordState[];
} {
  const r = clamp01(sectionProgress / 0.9);
  const d = clamp01((r - 0.1) / 0.76) * wordCount;
  const words: ReadWordState[] = [];
  for (let i = 0; i < wordCount; i++) {
    const lit = clamp01(d - i);
    const hot = Math.max(0, 1 - Math.abs(d - i - 0.5) * 0.9) > 0.35;
    words.push({ lit, hot });
  }
  return {
    readRatio: r,
    cursorWordFloat: d,
    wordsReadCount: Math.min(wordCount, Math.floor(d)),
    words,
  };
}

/**
 * Relative luminance for hex color -> returns accessible dark or cream ink
 */
export function getContrastTextColor(hex: string): '#16120e' | '#f2ece1' {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#f2ece1';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.45 ? '#16120e' : '#f2ece1';
}

/**
 * Live flagship store status in Africa/Algiers (UTC+1, no DST)
 * Open Sun-Thu 09:00-20:00, Sat 10:00-20:00, Fri 15:00-21:00
 */
export function computeAlgiersStatus(now: Date = new Date()): {
  isOpen: boolean;
  label: string;
} {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Algiers',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const dayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const mins = hour * 60 + minute;

  const schedule: Record<string, [number, number]> = {
    Sun: [9 * 60, 20 * 60],
    Mon: [9 * 60, 20 * 60],
    Tue: [9 * 60, 20 * 60],
    Wed: [9 * 60, 20 * 60],
    Thu: [9 * 60, 20 * 60],
    Fri: [15 * 60, 21 * 60],
    Sat: [10 * 60, 20 * 60],
  };

  const [openM, closeM] = schedule[dayStr] ?? [9 * 60, 20 * 60];
  if (mins >= openM && mins < closeM) {
    const closeHour = closeM / 60;
    const displayClose = closeHour > 12 ? `${closeHour - 12} pm` : `${closeHour} am`;
    return { isOpen: true, label: `Open now · till ${displayClose}` };
  }
  if (mins < openM) {
    const openHour = openM / 60;
    const displayOpen = openHour >= 12 ? `${openHour === 12 ? 12 : openHour - 12} pm` : `${openHour} am`;
    return { isOpen: false, label: `Opens today at ${displayOpen}` };
  }
  return { isOpen: false, label: 'Closed · opens tomorrow' };
}
