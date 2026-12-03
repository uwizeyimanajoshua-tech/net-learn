import React, { useEffect, useState } from 'react';
import joshnetLogo from '../assets/images/joshnet_logo.png';
import splashRingGif from '../assets/images/splash_ring.gif';

interface SplashLoaderProps {
  onFinish: () => void;
  durationMs?: number;
}

export default function SplashLoader({ onFinish, durationMs = 4000 }: SplashLoaderProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeDelay = Math.max(durationMs - 450, 2600);
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, fadeDelay);

    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, durationMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onFinish]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading JoshNet Elearning"
      className={`fixed inset-0 z-[100] bg-[#000011] flex flex-col items-center justify-center px-6 transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Swirling Multi-Color Ring GIF with JoshNet Elearning Logo Centered Inside */}
      <div className="relative w-60 h-60 sm:w-64 sm:h-64 flex items-center justify-center">
        <img
          src={splashRingGif}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none"
          referrerPolicy="no-referrer"
          onError={(e) => {
            if (!e.currentTarget.dataset.fallback) {
              e.currentTarget.dataset.fallback = '1';
              e.currentTarget.src = '/splash_ring.gif';
            }
          }}
        />

        {/* Crisp Circular Emblem Holding App Logo Inside the Ring */}
        <div className="relative z-10 w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-white flex items-center justify-center p-2.5 shadow-lg">
          <img
            src={joshnetLogo}
            alt="JoshNet Elearning Logo"
            className="w-full h-full object-contain select-none"
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (!e.currentTarget.dataset.fallback) {
                e.currentTarget.dataset.fallback = '1';
                e.currentTarget.src = '/logo.png?v=5';
              }
            }}
          />
        </div>
      </div>

      <div className="mt-5 text-center space-y-1.5">
        <h2 className="font-display font-bold text-xl sm:text-2xl tracking-wide text-white">
          JoshNet Elearning
        </h2>
        <p className="text-xs sm:text-sm font-medium text-slate-300 tracking-wide">
          Networking and Internet Technology
        </p>
      </div>
    </div>
  );
}
