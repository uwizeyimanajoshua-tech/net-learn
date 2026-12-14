import React, { useState, useEffect } from 'react';
import {
  Layers,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Trash2,
  RotateCw,
  Shuffle
} from 'lucide-react';
import { Flashcard, CategoryName, CATEGORIES } from '../types.js';

interface FlashcardsViewerProps {
  userId: string;
  documents: { id: string; name: string; category: string }[];
  initialDocId?: string;
  darkMode: boolean;
}

export default function FlashcardsViewer({ userId, documents, initialDocId, darkMode }: FlashcardsViewerProps) {
  const localCacheKey = `joshnet_flashcards_${userId || 'guest'}`;

  const [cards, setCards] = useState<Flashcard[]>(() => {
    try {
      const cached = localStorage.getItem(localCacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [currentCategory, setCurrentCategory] = useState<CategoryName>('Networking');
  const [docId, setDocId] = useState<string>(initialDocId || '');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    loadFlashcards();
  }, [userId]);

  useEffect(() => {
    try {
      localStorage.setItem(localCacheKey, JSON.stringify(cards));
    } catch {}
  }, [cards, localCacheKey]);

  const sortNewestFirst = (list: Flashcard[]) =>
    [...list].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  const loadFlashcards = async () => {
    try {
      const res = await fetch(`/api/ai/flashcards?userId=${encodeURIComponent(userId)}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.flashcards)) {
        setCards(prev => {
          const merged = new Map<string, Flashcard>();
          prev.forEach(c => merged.set(c.id, c));
          data.flashcards.forEach((c: Flashcard) => merged.set(c.id, c));
          return sortNewestFirst(Array.from(merged.values()));
        });
      }
    } catch (err) {
      console.error('Error loading cards:', err);
    }
  };

  const handleGenerateCards = async () => {
    setLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsFlipped(false);
    setCurrentIndex(0);

    try {
      const res = await fetch('/api/ai/flashcards/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: currentCategory,
          docId: docId || undefined,
          userId
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to generate flashcards right now.');

      if (Array.isArray(data.flashcards) && data.flashcards.length > 0) {
        setCards(prev => {
          const merged = new Map<string, Flashcard>();
          data.flashcards.forEach((c: Flashcard) => merged.set(c.id, c));
          prev.forEach(c => {
            if (!merged.has(c.id)) merged.set(c.id, c);
          });
          return sortNewestFirst(Array.from(merged.values()));
        });
        setCurrentIndex(0);
        setIsFlipped(false);
        setStatusMessage(`Generated ${data.flashcards.length} new study cards for ${currentCategory}.`);
      } else {
        await loadFlashcards();
      }
    } catch (err: any) {
      console.error('Card compilation error:', err);
      setErrorMessage(err.message || 'Please retry compiling flashcards.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMastered = async (cardId: string, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, isMastered: nextStatus } : c));
    try {
      await fetch(`/api/ai/flashcards/${encodeURIComponent(cardId)}/master`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isMastered: nextStatus })
      });
    } catch (err) {
      console.error('Error mastering card:', err);
    }
  };

  const handleDeleteCard = async (cardId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filteredBefore = cards.filter(c => c.category === currentCategory);
    setCards(prev => prev.filter(c => c.id !== cardId));
    setIsFlipped(false);
    if (currentIndex >= filteredBefore.length - 1 && currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
    try {
      await fetch(`/api/ai/flashcards/${encodeURIComponent(cardId)}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Error deleting card:', err);
    }
  };

  const handleShuffleDeck = () => {
    const inCategory = cards.filter(c => c.category === currentCategory);
    if (inCategory.length < 2) return;
    const shuffled = [...inCategory].sort(() => Math.random() - 0.5);
    const others = cards.filter(c => c.category !== currentCategory);
    setCards([...shuffled, ...others]);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const filteredCards = cards.filter(c => c.category === currentCategory);
  const safeIndex = filteredCards.length > 0 ? Math.min(currentIndex, filteredCards.length - 1) : 0;
  const activeCard = filteredCards[safeIndex] || null;

  const totalFiltered = filteredCards.length;
  const masteredFilteredCount = filteredCards.filter(c => c.isMastered).length;

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <div className={`pb-3 border-b ${darkMode ? 'border-white/10' : 'border-slate-200'}`}>
        <h1 className={`font-display text-2xl sm:text-3xl font-black tracking-tight ${darkMode ? 'text-white' : 'text-slate-900'}`}>
          Technical Flashcards &amp; Active Recall Deck
        </h1>
        <p className={`text-xs font-medium mt-1 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
          Master networking, operating systems, and computing concepts with accessible interactive study flashcards
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: Setup Deck selection */}
        <div className="lg:col-span-1 space-y-6">
          <div className={`p-6 rounded-3xl border shadow-sm space-y-6 ${
            darkMode ? 'bg-slate-900/90 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div>
              <h2 className={`font-display font-bold text-lg ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                AI Flashcard Builder
              </h2>
              <p className={`text-xs mt-1 leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                Select a core syllabus field and compile smart study cards to review terminology and practical commands.
              </p>
            </div>

            <div className="space-y-4">
              {/* Category selection */}
              <div>
                <label
                  htmlFor="fc-category-select"
                  className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}
                >
                  Study Field
                </label>
                <select
                  value={currentCategory}
                  onChange={e => {
                    setCurrentCategory(e.target.value as CategoryName);
                    setCurrentIndex(0);
                    setIsFlipped(false);
                    setErrorMessage(null);
                    setStatusMessage(null);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all ${
                    darkMode
                      ? 'bg-slate-800 border-white/15 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                  id="fc-category-select"
                >
                  {CATEGORIES.map(c => {
                    const count = cards.filter(card => card.category === c).length;
                    return (
                      <option key={c} value={c}>
                        {count > 0 ? `${c} (${count})` : c}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Document scope selector */}
              <div>
                <label
                  htmlFor="fc-document-select"
                  className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}
                >
                  Restrict Scope (Optional Document RAG)
                </label>
                <select
                  value={docId}
                  onChange={e => setDocId(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all ${
                    darkMode
                      ? 'bg-slate-800 border-white/15 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                  id="fc-document-select"
                >
                  <option value="">No restriction (General Subject Knowledge)</option>
                  {documents.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className={`p-3 rounded-xl border text-xs font-semibold ${
                    darkMode
                      ? 'bg-red-950/50 border-red-500/40 text-red-200'
                      : 'bg-red-50 border-red-300 text-red-800'
                  }`}
                >
                  {errorMessage}
                </div>
              )}

              {statusMessage && !errorMessage && (
                <div
                  role="status"
                  className={`p-3 rounded-xl border text-xs font-semibold ${
                    darkMode
                      ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-200'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  }`}
                >
                  {statusMessage}
                </div>
              )}

              <button
                type="button"
                onClick={handleGenerateCards}
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-display font-bold text-sm shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                id="btn-generate-fc-submit"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Compiling flashcards...' : 'Compile Smart Study Cards'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* CENTER & RIGHT COLUMN: Active Flashcards Deck interface */}
        <div className="lg:col-span-2">
          <div className={`p-6 rounded-3xl border h-full min-h-[480px] flex flex-col justify-between shadow-sm ${
            darkMode ? 'bg-slate-900/90 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            {loading ? (
              <div className="py-24 text-center space-y-4 my-auto" role="status" aria-live="polite">
                <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mx-auto" />
                <p className={`text-xs font-semibold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Preparing your active study deck for {currentCategory}...
                </p>
              </div>
            ) : activeCard ? (
              <div className="space-y-5 w-full flex-1 flex flex-col justify-between">
                {/* Deck progress header */}
                <div className={`flex flex-wrap items-center justify-between gap-2 pb-4 border-b text-xs ${
                  darkMode ? 'border-white/10' : 'border-slate-200'
                }`}>
                  <div>
                    <span className={`px-2.5 py-1 rounded-lg border text-[11px] uppercase font-mono font-bold ${
                      darkMode
                        ? 'bg-indigo-500/20 border-indigo-400/30 text-indigo-200'
                        : 'bg-indigo-100 border-indigo-200 text-indigo-800'
                    }`}>
                      {activeCard.category}
                    </span>
                    <p className={`text-xs font-medium mt-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                      Mastered: <strong className={darkMode ? 'text-white' : 'text-slate-900'}>{masteredFilteredCount}</strong> of {totalFiltered} cards
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {totalFiltered > 1 && (
                      <button
                        type="button"
                        onClick={handleShuffleDeck}
                        aria-label="Shuffle flashcards in this category"
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          darkMode
                            ? 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
                            : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'
                        }`}
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Shuffle</span>
                      </button>
                    )}
                    <span className={`font-mono text-xs font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      Card {safeIndex + 1} of {totalFiltered}
                    </span>
                  </div>
                </div>

                {/* ACTIVE FLIPPABLE CARD (High Contrast & Keyboard Accessible) */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={isFlipped}
                  aria-label={
                    isFlipped
                      ? `Answer side: ${activeCard.back}. Activate to flip back to question.`
                      : `Question side: ${activeCard.front}. Activate to flip and reveal answer.`
                  }
                  onClick={() => setIsFlipped(prev => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsFlipped(prev => !prev);
                    } else if (e.key === 'ArrowLeft' && safeIndex > 0) {
                      e.preventDefault();
                      setCurrentIndex(prev => prev - 1);
                      setIsFlipped(false);
                    } else if (e.key === 'ArrowRight' && safeIndex < totalFiltered - 1) {
                      e.preventDefault();
                      setCurrentIndex(prev => prev + 1);
                      setIsFlipped(false);
                    }
                  }}
                  className={`flex-1 min-h-[250px] rounded-2xl p-6 sm:p-8 flex flex-col justify-between cursor-pointer border-2 transition-all duration-200 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isFlipped
                      ? (darkMode
                          ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-50 shadow-lg'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-950 shadow-sm')
                      : (darkMode
                          ? 'bg-slate-800/75 border-white/15 hover:border-indigo-400/50 text-white shadow-lg'
                          : 'bg-slate-50 border-slate-200 hover:border-indigo-300 text-slate-900 shadow-sm')
                  }`}
                  id="interactive-flippable-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] uppercase tracking-wider font-extrabold ${
                      isFlipped
                        ? (darkMode ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-600 text-white')
                        : (darkMode ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-600 text-white')
                    }`}>
                      {isFlipped ? 'Reverse (Answer)' : 'Front (Question)'}
                    </span>
                    <span className={`text-[11px] font-medium flex items-center gap-1 ${
                      darkMode ? 'text-slate-300' : 'text-slate-600'
                    }`}>
                      <RotateCw className="w-3 h-3" />
                      <span>{isFlipped ? 'Show Question' : 'Flip for Answer'}</span>
                    </span>
                  </div>

                  <div className="my-auto py-6 text-center px-2">
                    <p className={`font-display text-lg sm:text-xl font-bold leading-relaxed ${
                      isFlipped
                        ? (darkMode ? 'text-emerald-200' : 'text-emerald-950')
                        : (darkMode ? 'text-white' : 'text-slate-900')
                    }`}>
                      {isFlipped ? activeCard.back : activeCard.front}
                    </p>
                  </div>

                  <div className={`flex items-center justify-between text-xs pt-2 border-t ${
                    darkMode ? 'border-white/10 text-slate-300' : 'border-slate-200/80 text-slate-600'
                  }`}>
                    <span className="italic">Click or press Space/Enter to flip</span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCard(activeCard.id, e)}
                      aria-label="Delete this flashcard"
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                        darkMode
                          ? 'text-slate-300 hover:text-rose-400 hover:bg-white/10'
                          : 'text-slate-600 hover:text-rose-600 hover:bg-rose-50'
                      }`}
                      title="Delete card"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Controls: Mastering & Deck Navigation */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleToggleMastered(activeCard.id, activeCard.isMastered)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      activeCard.isMastered
                        ? (darkMode
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                            : 'bg-emerald-100 border-emerald-400 text-emerald-900')
                        : (darkMode
                            ? 'bg-slate-800 border-white/15 text-slate-200 hover:bg-slate-700'
                            : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200')
                    }`}
                    id="btn-master-card"
                  >
                    {activeCard.isMastered ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                    <span>{activeCard.isMastered ? 'Mastered' : 'Mark as Mastered'}</span>
                  </button>

                  {/* Left/Right deck traversers */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeIndex === 0}
                      onClick={() => { setCurrentIndex(prev => Math.max(0, prev - 1)); setIsFlipped(false); }}
                      aria-label="Previous flashcard"
                      className={`p-2.5 rounded-xl border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        darkMode
                          ? 'bg-slate-800 border-white/10 hover:bg-slate-700 text-white'
                          : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-900'
                      }`}
                      id="btn-fc-prev"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={safeIndex >= totalFiltered - 1}
                      onClick={() => { setCurrentIndex(prev => Math.min(totalFiltered - 1, prev + 1)); setIsFlipped(false); }}
                      aria-label="Next flashcard"
                      className={`p-2.5 rounded-xl border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        darkMode
                          ? 'bg-slate-800 border-white/10 hover:bg-slate-700 text-white'
                          : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-900'
                      }`}
                      id="btn-fc-next"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              // Empty State (Accessible in both Light and Dark Mode)
              <div className="py-24 text-center max-w-sm mx-auto space-y-4 my-auto">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto shadow-sm border ${
                  darkMode ? 'bg-slate-800 border-white/10 text-emerald-400' : 'bg-indigo-50 border-indigo-200 text-indigo-600'
                }`}>
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <h3 className={`font-display font-bold text-base ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    No study cards in {currentCategory}
                  </h3>
                  <p className={`text-xs mt-1.5 leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                    Click &ldquo;Compile Smart Study Cards&rdquo; on the left to generate active recall cards for this subject.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
