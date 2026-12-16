import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { FlyTokenRequest, useIzemStore } from '../state/useIzemStore';

function FlyingToken({ item }: { item: FlyTokenRequest }) {
  const tokenRef = useRef<HTMLDivElement>(null);
  const addToCart = useIzemStore((s) => s.addToCart);
  const dequeueFlyToken = useIzemStore((s) => s.dequeueFlyToken);
  const drink = IZEM_DRINKS[item.drinkIndex] ?? IZEM_DRINKS[0];

  useEffect(() => {
    const el = tokenRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || reduced) {
      addToCart(drink.id, 1, item.quiet);
      dequeueFlyToken(item.id);
      return;
    }

    const badge = document.querySelector('[data-cart-badge]');
    const targetRect = badge?.getBoundingClientRect() ?? {
      left: window.innerWidth - 90,
      top: 24,
      width: 60,
      height: 40,
    };

    const p0x = item.sourceRect.left + item.sourceRect.width * 0.5;
    const p0y = item.sourceRect.top + item.sourceRect.height * 0.5;
    const p2x = targetRect.left + targetRect.width * 0.5;
    const p2y = targetRect.top + targetRect.height * 0.5;
    const p1x = p0x + (p2x - p0x) * 0.35;
    const p1y = Math.min(p0y, p2y) - Math.min(200, Math.max(70, Math.abs(p2y - p0y) * 0.35 + 60));

    const anim = { t: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        addToCart(drink.id, 1, item.quiet);
        gsap.to(el, {
          opacity: 0,
          duration: 0.14,
          onComplete: () => dequeueFlyToken(item.id),
        });
      },
    });

    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.1 });
    tl.to(
      anim,
      {
        t: 1,
        duration: 0.78,
        ease: 'power2.in',
        onUpdate: () => {
          const t = anim.t;
          const u = 1 - t;
          const x = u * u * p0x + 2 * u * t * p1x + t * t * p2x;
          const y = u * u * p0y + 2 * u * t * p1y + t * t * p2y;
          const rot = 18 * Math.sin(Math.PI * t);
          const sc = 1 - 0.52 * t * t;
          el.style.transform = `translate3d(${x - 24}px, ${y - 44}px, 0) rotate(${rot}deg) scale(${sc})`;
        },
      },
      0
    );

    return () => {
      tl.kill();
    };
  }, [addToCart, dequeueFlyToken, drink.id, item]);

  return (
    <div
      ref={tokenRef}
      aria-hidden="true"
      className="fixed left-0 top-0 z-[75] w-12 h-22 pointer-events-none will-change-transform"
    >
      <img
        src={drink.imageSrc}
        alt=""
        className="w-full h-full object-contain drop-shadow-xl"
      />
    </div>
  );
}

export function FlyToCartLayer() {
  const flyQueue = useIzemStore((s) => s.flyQueue);
  return (
    <>
      {flyQueue.map((item) => (
        <FlyingToken key={item.id} item={item} />
      ))}
    </>
  );
}
