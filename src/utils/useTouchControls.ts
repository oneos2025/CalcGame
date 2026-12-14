import { useEffect, useState } from 'react';

function detectTouchOrCompact(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const anyCoarse = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;
  const hasTouchPoints = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  const hasTouchEvent = 'ontouchstart' in window;
  return coarse || anyCoarse || hasTouchPoints || hasTouchEvent || window.innerWidth < 1280;
}

export function useTouchControlsState(): [boolean, () => void] {
  const [override, setOverride] = useState<boolean | null>(null);
  const [autoDetected, setAutoDetected] = useState<boolean>(() => detectTouchOrCompact());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(pointer: coarse)');
    const anyMq = window.matchMedia?.('(any-pointer: coarse)');

    const update = () => {
      setAutoDetected(detectTouchOrCompact());
    };
    const onFirstTouch = () => {
      setAutoDetected(true);
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('touchstart', onFirstTouch, { passive: true });
    mq?.addEventListener?.('change', update);
    anyMq?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('touchstart', onFirstTouch);
      mq?.removeEventListener?.('change', update);
      anyMq?.removeEventListener?.('change', update);
    };
  }, []);

  const enabled = override !== null ? override : autoDetected;
  const toggle = () => {
    setOverride((prev) => {
      const current = prev !== null ? prev : autoDetected;
      return !current;
    });
  };

  return [enabled, toggle];
}
