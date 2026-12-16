import { FormEvent, useEffect, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check } from 'lucide-react';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { scrollToTop } from '../rig/rig';
import { useIzemStore } from '../state/useIzemStore';
import { computeAlgiersStatus } from '../utils/izemLogic';

const FOOTER_WORD = 'IZEM ENERGY';

export function FooterSection() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [algiersStatus, setAlgiersStatus] = useState(() => computeAlgiersStatus());

  const showToast = useIzemStore((s) => s.showToast);

  useEffect(() => {
    const id = window.setInterval(() => {
      setAlgiersStatus(computeAlgiersStatus());
    }, 60000);
    return () => window.clearInterval(id);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmailError('');
    setSubscribed(true);
    setEmail('');
    showToast('Welcome to the IZEM Pride list!');
  };

  return (
    <footer
      id="section-footer"
      className="relative z-[35] bg-[#16120e] text-[#f2ece1] overflow-hidden"
    >
      {/* 3px 6-flavour rainbow stripe */}
      <div className="h-[3px] w-full flex">
        {IZEM_DRINKS.map((d) => (
          <div
            key={d.id}
            className="flex-1 h-full"
            style={{ backgroundColor: d.colors.accent }}
          />
        ))}
      </div>

      <div className="max-w-[1320px] mx-auto px-6 sm:px-10 pt-16 pb-10 space-y-16">
        {/* Top Split: Newsletter + Showroom Hours */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-6 space-y-4">
            <p className="font-serif-accent italic text-sm text-[#f2ece1]/65">
              fresh drops, first
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-black tracking-tight leading-[0.95]">
              Get on the{' '}
              <span className="font-serif-accent italic font-medium text-[var(--accent)]">
                can list
              </span>
            </h2>

            {subscribed ? (
              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-lime-400/15 border border-lime-400/35 text-sm font-semibold text-lime-300">
                <Check className="w-4 h-4" />
                <span>You&apos;re on the list for new IZEM drops.</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-2 max-w-md" noValidate>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="izem-newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="izem-newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.dz"
                    className="flex-1 px-4 py-3 rounded-full bg-[#f2ece1]/10 border border-[#f2ece1]/20 text-sm text-[#f2ece1] placeholder:text-[#f2ece1]/40 focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-full text-sm font-bold text-[#f2ece1] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-95"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    JOIN →
                  </button>
                </div>
                {emailError && (
                  <p className="text-xs text-rose-400 pl-2">{emailError}</p>
                )}
              </form>
            )}
          </div>

          <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-8 text-sm">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#f2ece1]/50">
                Production &amp; Tasting Bar
              </p>
              <p className="font-semibold text-[#f2ece1]">
                Ifri · Ighzer Amokrane
              </p>
              <p className="text-[#f2ece1]/70">
                Zone Industrielle, Ouzellaguen, Béjaïa 06010, Algeria
              </p>
              <a
                href="https://www.izemenergybyifri.dz/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] hover:underline pt-1"
              >
                <span>izemenergybyifri.dz</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#f2ece1]/50">
                Algiers Flagship Hours
              </p>
              <p className="font-semibold text-[#f2ece1]">{algiersStatus.label}</p>
              <p className="text-[#f2ece1]/70">
                Sun – Thu: 9 am – 8 pm · Fri: 3 pm – 9 pm
              </p>
              <button
                type="button"
                onClick={scrollToTop}
                className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#f2ece1]/20 text-xs font-bold hover:bg-[#f2ece1]/10 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>BACK TO THE TOP</span>
              </button>
            </div>
          </div>
        </div>

        {/* Giant Cursor-Reactive IZEM ENERGY Wordmark */}
        <div
          aria-label="IZEM Energy"
          onMouseLeave={() => setHoverIdx(null)}
          className="flex items-center justify-between select-none pt-4 border-t border-[#f2ece1]/10 overflow-hidden"
        >
          {FOOTER_WORD.split('').map((ch, idx) => {
            const dist = hoverIdx === null ? 99 : Math.abs(hoverIdx - idx);
            const lift = dist === 0 ? -10 : dist === 1 ? -5 : 0;
            const color =
              dist <= 1
                ? IZEM_DRINKS[idx % IZEM_DRINKS.length].colors.cardGlow
                : '#f2ece1';
            return (
              <span
                key={idx}
                onMouseEnter={() => setHoverIdx(idx)}
                className="font-display font-black transition-all duration-200 leading-none"
                style={{
                  fontSize: 'clamp(2.4rem, 11.2vw, 9.8rem)',
                  transform: `translateY(${lift}px)`,
                  color,
                }}
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            );
          })}
        </div>

        {/* Bottom Legal & Real Photography Attribution */}
        <div className="pt-4 border-t border-[#f2ece1]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#f2ece1]/55">
          <p>
            IZEM Energy by Ifri — Natural caffeine &amp; guarana energy drink, Algeria.
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCreditsOpen(!creditsOpen)}
              className="underline hover:text-[#f2ece1] cursor-pointer"
            >
              {creditsOpen ? 'Hide product credits' : 'Product photography credits'}
            </button>
            <span>Enjoy chilled responsibly.</span>
          </div>
        </div>

        {creditsOpen && (
          <div className="p-4 rounded-2xl bg-[#f2ece1]/5 border border-[#f2ece1]/10 text-xs text-[#f2ece1]/70 space-y-1">
            <p>
              All bottle and can photography (Classic, Grenade, Tropical, Cerise, Mojito, Mangue,
              and the IZEM Lion Emblem) are real official product assets sourced from{' '}
              <span className="text-[#f2ece1]">izemenergybyifri.dz</span> (SARL Ifri, Algeria).
            </p>
          </div>
        )}
      </div>
    </footer>
  );
}
