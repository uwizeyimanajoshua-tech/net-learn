import React, { useEffect, useState } from 'react';
import joshnetLogo from '../assets/images/joshnet_logo.png';

interface SplashLoaderProps {
  onFinish: () => void;
  durationMs?: number;
}

export default function SplashLoader({ onFinish, durationMs = 1800 }: SplashLoaderProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeDelay = Math.max(durationMs - 350, 1200);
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
      className={`fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center px-4 transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Three-Color (Yellow, Green, Blue) Loading Animation Ring with JoshNet Elearning Logo Centered Inside */}
      <div className="relative w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center">
        {/* Outer Blue Ring */}
        <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" style={{ animationDuration: '1.5s' }} />
        
        {/* Middle Green Ring (reverse spin) */}
        <div className="absolute inset-2.5 rounded-full border-4 border-emerald-500/25 border-b-emerald-500 animate-spin" style={{ animationDuration: '2s', animationDirection: 'reverse' }} />

        {/* Inner Yellow Ring */}
        <div className="absolute inset-5 rounded-full border-4 border-amber-400/30 border-r-amber-400 animate-spin" style={{ animationDuration: '1.2s' }} />

        {/* Orbiting glowing dots in Yellow, Green, Blue */}
        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '2.5s' }}>
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-400 shadow-[0_0_10px_#fbbf24]" />
        </div>
        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s', animationDirection: 'reverse' }}>
          <div className="absolute bottom-2 left-1/4 w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_10px_#22c55e]" />
        </div>
        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '2.8s' }}>
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-blue-500 shadow-[0_0_10px_#3b82f6]" />
        </div>

        {/* App Logo Centered Inside Professional Glassmorphic Rounded Rectangle Badge to Prevent Text Cropping */}
        <div className="relative z-10 w-44 h-32 sm:w-52 sm:h-36 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950 border-2 border-blue-500/50 shadow-[0_0_45px_rgba(59,130,246,0.4)] flex items-center justify-center p-3.5 overflow-hidden">
          <div className="w-full h-full rounded-2xl bg-white/95 backdrop-blur-md flex items-center justify-center px-4 py-2 shadow-inner border border-white/20">
            <img
              src={joshnetLogo}
              alt="JoshNet Elearning Logo"
              className="w-full h-full object-contain select-none drop-shadow-sm"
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

      <div className="mt-6 text-center space-y-1.5 max-w-xs px-2">
        <h2 className="font-display font-bold text-xl sm:text-2xl tracking-tight text-white">
          JoshNet Elearning
        </h2>
        <p className="text-xs sm:text-sm font-medium text-slate-300 flex items-center justify-center gap-1.5 flex-wrap">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_6px_#fbbf24]"></span>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_6px_#22c55e]" style={{ animationDelay: '0.2s' }}></span>
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_6px_#3b82f6]" style={{ animationDelay: '0.4s' }}></span>
          <span className="ml-0.5 text-slate-300 font-medium">Networking & Internet Technology</span>
        </p>
      </div>
    </div>
  );
}


