import React, { useEffect, useState } from 'react';
import joshnetLogo from '../assets/images/joshnet_logo.png';

interface SplashLoaderProps {
  onFinish: () => void;
  durationMs?: number;
}

const SPOKES = [
  { angle: 0, color: '#0000A8' },
  { angle: 30, color: '#B4F0FF' },
  { angle: 60, color: '#9AE4FF' },
  { angle: 90, color: '#7FD6FF' },
  { angle: 120, color: '#63C6FF' },
  { angle: 150, color: '#48B4FF' },
  { angle: 180, color: '#2F9BFF' },
  { angle: 210, color: '#1A7EFF' },
  { angle: 240, color: '#0A5EFF' },
  { angle: 270, color: '#0033FF' },
  { angle: 300, color: '#0019FA' },
  { angle: 330, color: '#0008D6' },
];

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

  const handleSkip = () => {
    setFadingOut(true);
    window.setTimeout(onFinish, 220);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading JoshNet Elearning"
      className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-6 transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
        {/* 12-Spoke Blue Gradient Radial Ring */}
        <svg
          viewBox="0 0 220 220"
          className="absolute inset-0 w-full h-full joshnet-radial-spin"
          aria-hidden="true"
        >
          {SPOKES.map((spoke) => (
            <rect
              key={spoke.angle}
              x="100"
              y="8"
              width="20"
              height="44"
              rx="10"
              ry="10"
              fill={spoke.color}
              transform={`rotate(${spoke.angle} 110 110)`}
            />
          ))}
        </svg>

        {/* App Logo Centered Inside Ring */}
        <div className="relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white flex items-center justify-center p-2">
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

      <div className="mt-6 text-center space-y-1.5">
        <h2 className="font-display font-bold text-xl sm:text-2xl tracking-tight text-slate-900">
          JoshNet Elearning
        </h2>
        <p className="text-xs sm:text-sm font-medium text-slate-500">
          Preparing your Networking &amp; IT learning workspace...
        </p>
      </div>

      <button
        type="button"
        onClick={handleSkip}
        className="mt-6 px-4 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
