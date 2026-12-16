import { create } from 'zustand';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { shortestDirection, wrapIndex } from '../utils/izemLogic';

export interface FlyTokenRequest {
  id: number;
  drinkIndex: number;
  sourceRect: { left: number; top: number; width: number; height: number };
  quiet?: boolean;
}

interface IzemState {
  activeIndex: number;
  dir: 1 | -1;
  hoveredCard: number | null;
  openCard: number | null;
  ready: boolean;
  entered: boolean;
  logoDone: boolean;
  cart: Record<string, number>;
  cartDrawerOpen: boolean;
  mobileMenuOpen: boolean;
  toast: { id: number; text: string } | null;
  flyQueue: FlyTokenRequest[];

  setActive: (index: number, direction?: 1 | -1) => void;
  next: (delta?: 1 | -1) => void;
  setHoveredCard: (index: number | null) => void;
  tapCard: (index: number) => void;
  closeCard: () => void;
  setReady: (ready: boolean) => void;
  setEntered: (entered: boolean) => void;
  setLogoDone: (done: boolean) => void;
  setCartDrawerOpen: (open: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  addToCart: (drinkId: string, count?: number, quiet?: boolean, customToast?: string) => void;
  updateCartQty: (drinkId: string, delta: number) => void;
  clearCart: () => void;
  showToast: (text: string) => void;
  enqueueFlyToken: (req: Omit<FlyTokenRequest, 'id'>) => void;
  dequeueFlyToken: (id: number) => void;
}

let toastTimer: number | null = null;
let flySeq = 1;

export const useIzemStore = create<IzemState>((set, get) => ({
  activeIndex: 0,
  dir: 1,
  hoveredCard: null,
  openCard: null,
  ready: false,
  entered: false,
  logoDone: false,
  cart: {},
  cartDrawerOpen: false,
  mobileMenuOpen: false,
  toast: null,
  flyQueue: [],

  setActive: (index, direction) => {
    const total = IZEM_DRINKS.length;
    const nextIdx = wrapIndex(index, total);
    const prevIdx = get().activeIndex;
    if (nextIdx === prevIdx) return;
    const dir = direction ?? shortestDirection(prevIdx, nextIdx, total);
    set({ activeIndex: nextIdx, dir });
  },

  next: (delta = 1) => {
    const total = IZEM_DRINKS.length;
    const nextIdx = wrapIndex(get().activeIndex + delta, total);
    set({ activeIndex: nextIdx, dir: delta });
  },

  setHoveredCard: (index) => set({ hoveredCard: index }),

  tapCard: (index) =>
    set((s) => ({
      openCard: s.openCard === index ? null : index,
    })),

  closeCard: () => set({ openCard: null }),

  setReady: (ready) => set({ ready }),

  setEntered: (entered) => set({ entered }),

  setLogoDone: (logoDone) => set({ logoDone }),

  setCartDrawerOpen: (cartDrawerOpen) => set({ cartDrawerOpen }),

  setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),

  addToCart: (drinkId, count = 1, quiet = false, customToast) => {
    const drink = IZEM_DRINKS.find((d) => d.id === drinkId);
    set((s) => ({
      cart: {
        ...s.cart,
        [drinkId]: (s.cart[drinkId] ?? 0) + count,
      },
    }));
    if (!quiet) {
      get().showToast(
        customToast ??
          `Added IZEM ${drink?.name ?? ''} (${drink?.format ?? ''}) to cart`
      );
    }
  },

  updateCartQty: (drinkId, delta) => {
    set((s) => {
      const next = (s.cart[drinkId] ?? 0) + delta;
      const copy = { ...s.cart };
      if (next <= 0) {
        delete copy[drinkId];
      } else {
        copy[drinkId] = next;
      }
      return { cart: copy };
    });
  },

  clearCart: () => set({ cart: {} }),

  showToast: (text) => {
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    const id = Date.now();
    set({ toast: { id, text } });
    toastTimer = window.setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 2400);
  },

  enqueueFlyToken: (req) => {
    const id = flySeq++;
    set((s) => ({ flyQueue: [...s.flyQueue, { ...req, id }] }));
  },

  dequeueFlyToken: (id) => {
    set((s) => ({ flyQueue: s.flyQueue.filter((item) => item.id !== id) }));
  },
}));

// Sync root CSS custom properties outside React renders
if (typeof document !== 'undefined') {
  const applyBrandVars = (idx: number) => {
    const drink = IZEM_DRINKS[idx] ?? IZEM_DRINKS[0];
    document.documentElement.style.setProperty('--accent', drink.colors.accent);
    document.documentElement.style.setProperty('--deep', drink.colors.deep);
  };
  applyBrandVars(useIzemStore.getState().activeIndex);
  useIzemStore.subscribe((state, prevState) => {
    if (state.activeIndex !== prevState.activeIndex) {
      applyBrandVars(state.activeIndex);
    }
  });
}

export function getCartTotalCount(cart: Record<string, number>): number {
  return Object.values(cart).reduce((sum, n) => sum + n, 0);
}
