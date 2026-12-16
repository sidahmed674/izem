import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Menu, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { getLenis, getSectionTops, scrollToSection, VIEW } from '../rig/rig';
import { getCartTotalCount, useIzemStore } from '../state/useIzemStore';
import { formatDzd } from '../utils/izemLogic';

const NAV_LINKS = [
  { id: 'section-hero', label: 'Flavours' },
  { id: 'section-dive', label: 'Dive in' },
  { id: 'section-flavour', label: 'Story' },
  { id: 'section-sixpack', label: 'Shop' },
];

export function NavAndToast() {
  const cart = useIzemStore((s) => s.cart);
  const cartDrawerOpen = useIzemStore((s) => s.cartDrawerOpen);
  const setCartDrawerOpen = useIzemStore((s) => s.setCartDrawerOpen);
  const mobileMenuOpen = useIzemStore((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useIzemStore((s) => s.setMobileMenuOpen);
  const updateCartQty = useIzemStore((s) => s.updateCartQty);
  const clearCart = useIzemStore((s) => s.clearCart);
  const showToast = useIzemStore((s) => s.showToast);
  const toast = useIzemStore((s) => s.toast);

  const [activeNav, setActiveNav] = useState('section-hero');
  const [darkModeNav, setDarkModeNav] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState(false);

  const badgeRef = useRef<HTMLSpanElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const prevCountRef = useRef(0);

  const totalCount = getCartTotalCount(cart);

  // Pop cart badge when count increases
  useEffect(() => {
    if (totalCount !== prevCountRef.current) {
      prevCountRef.current = totalCount;
      if (badgeRef.current) {
        gsap.fromTo(
          badgeRef.current,
          { scale: 1.55 },
          { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.45)' }
        );
      }
      if (pillRef.current) {
        gsap.fromTo(
          pillRef.current,
          { scaleX: 1.07, scaleY: 0.92 },
          { scaleX: 1, scaleY: 1, duration: 0.4, ease: 'elastic.out(1, 0.5)' }
        );
      }
    }
  }, [totalCount]);

  // Track active nav section & dark glass state on scroll
  useEffect(() => {
    let raf = 0;
    let lastActive = 'section-hero';
    let lastDark = false;

    const tick = () => {
      const tops = getSectionTops();
      const threshold = VIEW.y + VIEW.height * 0.45;
      let current = 'section-hero';
      for (const s of tops) {
        if (s.top <= threshold) current = s.id;
      }
      if (current !== lastActive) {
        lastActive = current;
        setActiveNav(current);
      }

      const readEl = document.getElementById('section-read');
      const sixEl = document.getElementById('section-sixpack');
      const sy = window.scrollY;
      const readTop = readEl ? readEl.getBoundingClientRect().top + sy : 0;
      const sixTop = sixEl ? sixEl.getBoundingClientRect().top + sy : 0;
      const inRead = readEl
        ? VIEW.y >= readTop - VIEW.height * 0.4 &&
          VIEW.y <= readTop + readEl.offsetHeight - VIEW.height * 0.3
        : false;
      const inSix = sixEl
        ? VIEW.y >= sixTop - VIEW.height * 0.2 &&
          VIEW.y <= sixTop + sixEl.offsetHeight
        : false;
      const dark = inRead || inSix;
      if (dark !== lastDark) {
        lastDark = dark;
        setDarkModeNav(dark);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Lock Lenis scroll when mobile menu or cart drawer is open
  useEffect(() => {
    if (mobileMenuOpen || cartDrawerOpen) {
      getLenis()?.stop();
    } else if (useIzemStore.getState().entered) {
      getLenis()?.start();
    }
  }, [mobileMenuOpen, cartDrawerOpen]);

  const cartItems = IZEM_DRINKS.filter((d) => (cart[d.id] ?? 0) > 0).map((d) => ({
    drink: d,
    qty: cart[d.id],
  }));
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.drink.priceDzd * item.qty, 0);

  return (
    <>
      <header className="fixed top-2.5 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-20px)] max-w-[980px]">
        <div
          className={`h-[60px] px-4 md:px-6 rounded-full flex items-center justify-between gap-8 border transition-colors duration-300 shadow-lg ${
            darkModeNav
              ? 'bg-[#16120e]/90 border-[#f2ece1]/15 text-[#f2ece1]'
              : 'bg-[#f7f2e8]/92 border-[#16120e]/12 text-[#16120e]'
          }`}
        >
          {/* Zone 1: Single clean Brand wordmark + Logo */}
          <a
            href="#section-hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('section-hero');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-full"
          >
            <img
              src="/assets/izem/logo-izem.png"
              alt="IZEM"
              className="w-8 h-8 object-contain"
            />
            <span className="font-logo text-xl font-bold tracking-tight">IZEM</span>
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-2 text-sm font-semibold"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeNav === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className={`px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? darkModeNav
                        ? 'bg-[#f2ece1] text-[#16120e]'
                        : 'bg-[#16120e] text-[#f2ece1]'
                      : darkModeNav
                        ? 'text-[#f2ece1]/75 hover:text-[#f2ece1]'
                        : 'text-[#16120e]/75 hover:text-[#16120e]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Cart) + Mobile burger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              ref={pillRef}
              type="button"
              data-cart-badge
              onClick={() => {
                setOrderConfirmed(false);
                setCartDrawerOpen(true);
              }}
              aria-label={`Open cart, ${totalCount} items`}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold text-[#f2ece1] whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95 shadow-sm"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              <span
                ref={badgeRef}
                data-testid="cart-count"
                className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#16120e] text-[#f2ece1] text-xs font-bold inline-flex items-center justify-center tabular-nums"
              >
                {totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-10 h-10 rounded-full border border-current/20 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Toast Pill */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          data-testid="toast-banner"
          className="fixed top-[78px] left-1/2 -translate-x-1/2 z-[65] px-4 py-2 rounded-full bg-[#16120e] text-[#f2ece1] text-xs sm:text-sm font-medium shadow-xl border border-[#f2ece1]/15 flex items-center gap-2.5 max-w-[92vw] whitespace-nowrap"
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: 'var(--accent)' }}
          />
          <span className="truncate">{toast.text}</span>
        </div>
      )}

      {/* Mobile Full-Screen Menu */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-label="Mobile menu"
          className="fixed inset-0 z-[55] bg-[#16120e] text-[#f2ece1] flex flex-col justify-center px-8 pt-20 pb-10"
        >
          <nav className="flex flex-col gap-5">
            {NAV_LINKS.map((link, idx) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToSection(link.id);
                }}
                className="text-left flex items-baseline gap-4 group cursor-pointer"
              >
                <span className="text-sm font-mono text-[#f2ece1]/45 tabular-nums">
                  0{idx + 1}
                </span>
                <span className="font-display text-4xl font-black tracking-tight group-hover:text-[var(--accent)] transition-colors">
                  {link.label}
                </span>
              </button>
            ))}
          </nav>
          <p className="mt-12 text-xs text-[#f2ece1]/55">
            IZEM Energy by Ifri · Produced in Ighzer Amokrane, Béjaïa, Algeria
          </p>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      {cartDrawerOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex justify-end"
          onClick={() => setCartDrawerOpen(false)}
        >
          <aside
            role="dialog"
            aria-label="Your IZEM cart"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#f2ece1] text-[#16120e] p-6 flex flex-col justify-between shadow-2xl border-l border-[#16120e]/10 overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#16120e]/10">
                <h2 className="font-display text-2xl font-black tracking-tight">
                  Your IZEM Pack
                </h2>
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  aria-label="Close cart"
                  className="w-10 h-10 rounded-full border border-[#16120e]/15 flex items-center justify-center hover:bg-[#16120e]/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {orderConfirmed ? (
                <div className="mt-10 p-6 rounded-2xl bg-[#16120e] text-[#f2ece1] text-center">
                  <p className="font-display text-2xl font-black mb-2">
                    Order Reserved
                  </p>
                  <p className="text-sm text-[#f2ece1]/75">
                    Your chilled IZEM selection is ready for dispatch across Algeria.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderConfirmed(false);
                      setCartDrawerOpen(false);
                    }}
                    className="mt-5 px-5 py-2.5 rounded-full text-sm font-bold text-[#16120e] bg-[#f2ece1] cursor-pointer"
                  >
                    Continue exploring
                  </button>
                </div>
              ) : cartItems.length === 0 ? (
                <div className="py-16 text-center text-[#16120e]/60">
                  <p className="text-base font-medium">Your chiller is empty.</p>
                  <p className="text-sm mt-1">
                    Add cans or bottles from the slider, line-up, or 6-pack builder.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[#16120e]/10">
                  {cartItems.map(({ drink, qty }) => (
                    <li key={drink.id} className="py-4 flex items-center gap-4">
                      <img
                        src={drink.imageSrc}
                        alt={`IZEM ${drink.name}`}
                        className="w-12 h-20 object-contain shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-display font-bold text-base truncate">
                          IZEM {drink.name}
                        </p>
                        <p className="text-xs text-[#16120e]/60">
                          {drink.format} · {formatDzd(drink.priceDzd)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(drink.id, -1)}
                          aria-label={`Decrease ${drink.name} quantity`}
                          className="w-8 h-8 rounded-full border border-[#16120e]/20 flex items-center justify-center hover:bg-[#16120e]/5 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(drink.id, 1)}
                          aria-label={`Increase ${drink.name} quantity`}
                          className="w-8 h-8 rounded-full border border-[#16120e]/20 flex items-center justify-center hover:bg-[#16120e]/5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cartItems.length > 0 && !orderConfirmed && (
              <div className="pt-4 border-t border-[#16120e]/15 space-y-3">
                <div className="flex items-center justify-between text-base font-bold">
                  <span>Subtotal ({totalCount} items)</span>
                  <span className="tabular-nums">{formatDzd(cartSubtotal)}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={clearCart}
                    aria-label="Clear cart"
                    className="px-4 py-3 rounded-full border border-[#16120e]/20 text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#16120e]/5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearCart();
                      setOrderConfirmed(true);
                      showToast('IZEM order confirmed!');
                    }}
                    className="flex-1 py-3 px-5 rounded-full text-sm font-bold text-[#f2ece1] cursor-pointer transition-transform active:scale-95"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    Confirm Order · {formatDzd(cartSubtotal)}
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
