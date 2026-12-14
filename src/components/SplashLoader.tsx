import React, { useEffect, useState } from 'react';
import joshnetLogo from '../assets/images/joshnet_logo.png';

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
      className={`fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center px-6 transition-opacity duration-700 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Three-Color (Yellow, Green, Blue) Loading Animation Ring with JoshNet Elearning Logo Centered Inside */}
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
        {/* Outer Blue Ring */}
        <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" style={{ animationDuration: '2s' }} />
        
        {/* Middle Green Ring (reverse spin) */}
        <div className="absolute inset-3 rounded-full border-4 border-emerald-500/25 border-b-emerald-500 animate-spin" style={{ animationDuration: '2.5s', animationDirection: 'reverse' }} />

        {/* Inner Yellow Ring */}
        <div className="absolute inset-6 rounded-full border-4 border-amber-400/30 border-r-amber-400 animate-spin" style={{ animationDuration: '1.8s' }} />

        {/* Orbiting glowing dots in Yellow, Green, Blue */}
        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-amber-400 shadow-[0_0_12px_#fbbf24]" />
        </div>
        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s', animationDirection: 'reverse' }}>
          <div className="absolute bottom-3 left-1/4 w-3.5 h-3.5 rounded-full bg-emerald-500 shadow-[0_0_12px_#22c55e]" />
        </div>
        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3.5s' }}>
          <div className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-blue-500 shadow-[0_0_12px_#3b82f6]" />
        </div>

        {/* App Logo Centered Cleanly Inside the Rings */}
        <div className="relative z-10 w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-slate-900 border-2 border-blue-500/50 shadow-[0_0_40px_rgba(59,130,246,0.4)] flex items-center justify-center p-2 overflow-hidden">
          <div className="w-full h-full rounded-full bg-white flex items-center justify-center p-2.5 overflow-hidden shadow-inner">
            <img
              src={joshnetLogo}
              alt="JoshNet Elearning Logo"
              className="w-full h-full object-contain select-none scale-105"
              referrerPolicy="no-referrer"
              onError={(e) => {
                if (!e.currentTarget.dataset.fallback) {
                  e.currentTarget.dataset.fallback = '1';
                  e.currentTarget.src = '/logo.png';
                }
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-8 text-center space-y-2">
        <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white">
          JoshNet Elearning
        </h2>
        <p className="text-sm font-medium text-slate-300 flex items-center justify-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_#fbbf24]"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#22c55e]" style={{ animationDelay: '0.2s' }}></span>
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_#3b82f6]" style={{ animationDelay: '0.4s' }}></span>
          <span className="ml-1 text-slate-300 font-medium">Networking and Internet Technology</span>
        </p>
      </div>
    </div>
  );
}

