import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen, ChevronLeft, ChevronRight, Code2, ExternalLink, FileText, Play, Terminal, AlertTriangle
} from 'lucide-react';
import { CategoryName, Document } from '../types.js';
import { SIMULATOR_COURSE_NOTES, SimulatorTrack } from '../data/simulatorNotes.js';

interface SimulatorCourseNotesProps {
  simulatorType: SimulatorTrack;
  documents?: Document[];
  darkMode?: boolean;
  /** Force dark palette when embedded inside dark terminal/output containers (#080C12). */
  surfaceTheme?: 'dark' | 'auto';
  /** Use top selector strip instead of left sidebar for narrower output columns. */
  compactLayout?: boolean;
  onApplySnippet?: (codeOrCommand: string, language?: 'c' | 'cpp' | 'bash' | 'python') => void;
  onOpenLibrary?: (category?: CategoryName, docId?: string) => void;
}

export default function SimulatorCourseNotes({
  simulatorType,
  documents = [],
  darkMode = true,
  surfaceTheme = 'dark',
  compactLayout = false,
  onApplySnippet,
  onOpenLibrary
}: SimulatorCourseNotesProps) {
  const curriculum = SIMULATOR_COURSE_NOTES[simulatorType];
  const isDarkSurface = surfaceTheme === 'dark' ? true : darkMode;

  const [sourceMode, setSourceMode] = useState<'core' | 'syllabus'>('core');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(curriculum.chapters[0].id);

  // Relevant uploaded syllabus documents sorted with exact primary category first
  const matchingDocs = useMemo(() => {
    const allowed = new Set(curriculum.matchingCategories.map(c => c.toLowerCase()));
    const filtered = (documents || []).filter(doc =>
      allowed.has((doc.category || '').toLowerCase())
    );
    const primaryLower = curriculum.primaryCategory.toLowerCase();
    return [...filtered].sort((a, b) => {
      const aPrimary = (a.category || '').toLowerCase() === primaryLower ? 0 : 1;
      const bPrimary = (b.category || '').toLowerCase() === primaryLower ? 0 : 1;
      if (aPrimary !== bPrimary) return aPrimary - bPrimary;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [documents, curriculum.matchingCategories, curriculum.primaryCategory]);

  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [fullDocsCache, setFullDocsCache] = useState<Record<string, Document>>({});
  const [selectedSectionIdx, setSelectedSectionIdx] = useState<number>(0);
  const [loadingDoc, setLoadingDoc] = useState<boolean>(false);
  const [docError, setDocError] = useState<string>('');

  // Keep selected chapter valid if simulatorType changes
  useEffect(() => {
    setSelectedChapterId(SIMULATOR_COURSE_NOTES[simulatorType].chapters[0].id);
  }, [simulatorType]);

  // Select first matching document cleanly when documents arrive
  useEffect(() => {
    if (matchingDocs.length > 0 && !matchingDocs.some(d => d.id === selectedDocId)) {
      setSelectedDocId(matchingDocs[0].id);
      setSelectedSectionIdx(0);
    }
  }, [matchingDocs, selectedDocId]);

  // Fetch full document sections when user views Uploaded Syllabus tab
  useEffect(() => {
    if (sourceMode !== 'syllabus' || !selectedDocId) return;
    if (fullDocsCache[selectedDocId]) return;

    let cancelled = false;
    setLoadingDoc(true);
    setDocError('');

    fetch(`/api/documents/${encodeURIComponent(selectedDocId)}`)
      .then(async res => {
        if (!res.ok) throw new Error('Unable to load syllabus sections.');
        const data = await res.json();
        const docPayload: Document | undefined = data?.document || data;
        if (!cancelled && docPayload && docPayload.id) {
          setFullDocsCache(prev => ({ ...prev, [docPayload.id]: docPayload }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          const fallback = matchingDocs.find(d => d.id === selectedDocId);
          if (fallback) {
            setFullDocsCache(prev => ({ ...prev, [fallback.id]: fallback }));
          } else {
            setDocError('Could not retrieve course document details.');
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDoc(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sourceMode, selectedDocId, fullDocsCache, matchingDocs]);

  const activeChapterIdx = Math.max(
    0,
    curriculum.chapters.findIndex(c => c.id === selectedChapterId)
  );
  const activeChapter = curriculum.chapters[activeChapterIdx] || curriculum.chapters[0];

  const activeFullDoc =
    fullDocsCache[selectedDocId] || matchingDocs.find(d => d.id === selectedDocId) || null;
  const docSections = useMemo(() => {
    if (!activeFullDoc) return [];
    if (Array.isArray(activeFullDoc.splitContent) && activeFullDoc.splitContent.length > 0) {
      return activeFullDoc.splitContent;
    }
    if (activeFullDoc.textContent) {
      return [
        {
          id: `${activeFullDoc.id}-full`,
          title: activeFullDoc.name.replace(/\.[^/.]+$/, ''),
          content: activeFullDoc.textContent
        }
      ];
    }
    return [];
  }, [activeFullDoc]);

  const clampedSectionIdx = Math.min(selectedSectionIdx, Math.max(0, docSections.length - 1));
  const activeDocSection = docSections[clampedSectionIdx] || null;

  const borderMuted = isDarkSurface ? 'border-slate-800' : 'border-slate-200';
  const surfaceBase = isDarkSurface ? 'bg-[#080C12] text-slate-100' : 'bg-white text-slate-900';
  const surfacePanel = isDarkSurface ? 'bg-[#0D131D]' : 'bg-slate-50';
  const surfaceSubtle = isDarkSurface ? 'bg-slate-900/70' : 'bg-slate-100/80';
  const textMuted = isDarkSurface ? 'text-slate-400' : 'text-slate-600';
  const textHeading = isDarkSurface ? 'text-slate-100' : 'text-slate-900';

  return (
    <div className={`flex-1 flex flex-col overflow-hidden ${surfaceBase} font-sans`}>
      {/* Sub-Header: Track Title + Core Notes vs Uploaded Syllabus Switch */}
      <div className={`px-4 py-2.5 border-b ${borderMuted} ${isDarkSurface ? 'bg-[#0E141D]' : 'bg-slate-50'} flex flex-wrap items-center justify-between gap-2 shrink-0`}>
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className={`w-4 h-4 shrink-0 ${isDarkSurface ? 'text-cyan-400' : 'text-blue-700'}`} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-semibold truncate ${textHeading}`}>{curriculum.trackTitle}</span>
              <span aria-hidden="true" className={textMuted}>·</span>
              <span className={`text-[11px] whitespace-nowrap ${textMuted}`}>{curriculum.courseCode}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="Course notes source"
            className={`flex items-center p-0.5 rounded-lg border text-xs ${
              isDarkSurface ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'core'}
              onClick={() => setSourceMode('core')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'core'
                  ? (isDarkSurface ? 'bg-slate-800 text-cyan-300 font-semibold' : 'bg-slate-900 text-white font-semibold')
                  : (isDarkSurface ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              Core Study Notes ({curriculum.chapters.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'syllabus'}
              onClick={() => setSourceMode('syllabus')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'syllabus'
                  ? (isDarkSurface ? 'bg-slate-800 text-emerald-300 font-semibold' : 'bg-slate-900 text-white font-semibold')
                  : (isDarkSurface ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              Syllabus PDFs ({matchingDocs.length})
            </button>
          </div>

          {onOpenLibrary && (
            <button
              type="button"
              onClick={() => onOpenLibrary(curriculum.primaryCategory, activeFullDoc?.id)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDarkSurface
                  ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>Full Library</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Main Reader Area */}
      {sourceMode === 'core' ? (
        <div className={`flex-1 flex ${compactLayout ? 'flex-col' : 'flex-col md:flex-row'} overflow-hidden`}>
          {/* Chapter Navigator */}
          {compactLayout ? (
            <div className={`px-3 py-2 border-b ${borderMuted} ${surfacePanel} flex items-center gap-2 overflow-x-auto scrollbar-thin shrink-0`}>
              {curriculum.chapters.map(ch => {
                const isSelected = ch.id === activeChapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapterId(ch.id)}
                    className={`px-2.5 py-1.5 rounded-md border text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? (isDarkSurface ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200 font-semibold' : 'bg-blue-50 border-blue-300 text-blue-900 font-semibold')
                        : (isDarkSurface ? 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900')
                    }`}
                  >
                    <span className="font-mono tabular-nums mr-1.5 opacity-80">{ch.unit}.</span>
                    <span>{ch.title}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <aside className={`w-full md:w-64 lg:w-72 border-b md:border-b-0 md:border-r ${borderMuted} ${surfacePanel} p-3 overflow-y-auto shrink-0 space-y-1.5 scrollbar-thin`}>
              <div className={`px-2 pb-1.5 text-[11px] font-semibold ${textMuted}`}>
                Course Modules
              </div>
              {curriculum.chapters.map(ch => {
                const isSelected = ch.id === activeChapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapterId(ch.id)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? (isDarkSurface ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-100' : 'bg-blue-50 border-blue-300 text-blue-950')
                        : (isDarkSurface ? 'bg-transparent border-transparent hover:bg-slate-800/60 text-slate-300' : 'bg-transparent border-transparent hover:bg-slate-200/70 text-slate-700')
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className={`font-mono text-[11px] tabular-nums mt-0.5 ${isSelected ? (isDarkSurface ? 'text-cyan-300 font-semibold' : 'text-blue-700 font-semibold') : textMuted}`}>
                        {ch.unit}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug">{ch.title}</p>
                        <p className={`text-[11px] line-clamp-1 mt-0.5 ${textMuted}`}>{ch.subtitle}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </aside>
          )}

          {/* Active Note Reader */}
          <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-5 scrollbar-thin text-xs">
            {/* Module Header + Prev/Next */}
            <div className={`pb-3.5 border-b ${borderMuted} flex flex-wrap items-start justify-between gap-3`}>
              <div className="space-y-1 max-w-2xl">
                <div className={`text-[11px] font-medium flex items-center gap-2 ${textMuted}`}>
                  <span className="font-mono tabular-nums">Module {activeChapter.unit} of 0{curriculum.chapters.length}</span>
                  <span aria-hidden="true">·</span>
                  <span>{curriculum.primaryCategory}</span>
                </div>
                <h3 className={`font-display text-base sm:text-lg font-bold tracking-tight ${textHeading}`}>
                  {activeChapter.title}
                </h3>
                <p className={`text-xs leading-relaxed ${textMuted}`}>
                  {activeChapter.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={activeChapterIdx === 0}
                  onClick={() => setSelectedChapterId(curriculum.chapters[activeChapterIdx - 1].id)}
                  aria-label="Previous study module"
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isDarkSurface ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={activeChapterIdx >= curriculum.chapters.length - 1}
                  onClick={() => setSelectedChapterId(curriculum.chapters[activeChapterIdx + 1].id)}
                  aria-label="Next study module"
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isDarkSurface ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Concept Summary */}
            <div className="space-y-2">
              <h4 className={`text-xs font-semibold ${textHeading}`}>Core Overview</h4>
              <p className={`text-[13px] leading-relaxed ${isDarkSurface ? 'text-slate-300' : 'text-slate-700'}`}>
                {activeChapter.summary}
              </p>
            </div>

            {/* Key Definitions */}
            <div className="space-y-2.5">
              <h4 className={`text-xs font-semibold ${textHeading}`}>Key Concepts &amp; Terminology</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeChapter.keyConcepts.map(item => (
                  <div key={item.term} className={`p-3 rounded-lg border ${borderMuted} ${surfacePanel}`}>
                    <p className={`font-semibold text-xs ${isDarkSurface ? 'text-cyan-300' : 'text-blue-800'}`}>
                      {item.term}
                    </p>
                    <p className={`text-[12px] leading-relaxed mt-1 ${isDarkSurface ? 'text-slate-300' : 'text-slate-600'}`}>
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Syntax / Command Reference Table */}
            <div className="space-y-2.5">
              <h4 className={`text-xs font-semibold ${textHeading}`}>Essential Commands &amp; Syntax</h4>
              <div className={`rounded-lg border ${borderMuted} overflow-hidden ${surfacePanel}`}>
                <div className={`divide-y ${isDarkSurface ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
                  {activeChapter.syntaxReference.map(row => (
                    <div key={row.syntax} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <code className={`font-mono text-[11px] font-semibold ${isDarkSurface ? 'text-emerald-300' : 'text-emerald-800'}`}>
                        {row.syntax}
                      </code>
                      <span className={`text-[12px] sm:text-right ${textMuted}`}>{row.purpose}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Worked Runnable Example */}
            <div className={`rounded-lg border ${borderMuted} ${surfacePanel} overflow-hidden`}>
              <div className={`px-3.5 py-2.5 border-b ${borderMuted} flex flex-wrap items-center justify-between gap-2 ${surfaceSubtle}`}>
                <div className="flex items-center gap-2 min-w-0">
                  {activeChapter.example.language === 'bash' ? (
                    <Terminal className={`w-3.5 h-3.5 shrink-0 ${isDarkSurface ? 'text-emerald-400' : 'text-emerald-700'}`} />
                  ) : (
                    <Code2 className={`w-3.5 h-3.5 shrink-0 ${isDarkSurface ? 'text-cyan-400' : 'text-blue-700'}`} />
                  )}
                  <span className={`font-semibold text-xs truncate ${textHeading}`}>{activeChapter.example.title}</span>
                </div>

                {onApplySnippet && (
                  <button
                    type="button"
                    onClick={() => onApplySnippet(activeChapter.example.code, activeChapter.example.language)}
                    className="px-3 py-1 rounded-md bg-brand-primary hover:bg-brand-primary-hover text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{curriculum.applyActionLabel}</span>
                  </button>
                )}
              </div>

              <div className="p-3.5 space-y-2">
                <p className={`text-[11px] ${textMuted}`}>{activeChapter.example.description}</p>
                <pre className={`p-3 rounded-md font-mono text-[11px] leading-relaxed overflow-x-auto scrollbar-thin ${
                  isDarkSurface ? 'bg-[#06090F] text-slate-100 border border-slate-800/80' : 'bg-slate-900 text-slate-100'
                }`}>
                  {activeChapter.example.code}
                </pre>
              </div>
            </div>

            {/* Common Pitfalls */}
            <div className="space-y-2">
              <h4 className={`text-xs font-semibold flex items-center gap-1.5 ${isDarkSurface ? 'text-amber-300' : 'text-amber-800'}`}>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Common Lab &amp; Exam Mistakes</span>
              </h4>
              <ul className={`list-disc pl-5 space-y-1 text-[12px] leading-relaxed ${isDarkSurface ? 'text-slate-300' : 'text-slate-700'}`}>
                {activeChapter.commonMistakes.map((mistake, idx) => (
                  <li key={idx}>{mistake}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        /* Uploaded Syllabus PDFs & Curriculum Modules */
        <div className="flex-1 flex flex-col overflow-hidden">
          {matchingDocs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <FileText className={`w-8 h-8 ${textMuted}`} />
              <div className="space-y-1 max-w-md">
                <p className={`text-sm font-semibold ${textHeading}`}>No Uploaded Syllabus PDFs Found</p>
                <p className={`text-xs leading-relaxed ${textMuted}`}>
                  Use the Core Study Notes tab for interactive syntax and examples, or open the Course Library to browse or upload new {curriculum.primaryCategory} materials.
                </p>
              </div>
              {onOpenLibrary && (
                <button
                  type="button"
                  onClick={() => onOpenLibrary(curriculum.primaryCategory)}
                  className="px-4 py-2 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Open Course Library
                </button>
              )}
            </div>
          ) : (
            <div className={`flex-1 flex ${compactLayout ? 'flex-col' : 'flex-col md:flex-row'} overflow-hidden`}>
              {/* Document & Section Picker */}
              <aside className={`${compactLayout ? 'border-b max-h-44' : 'w-full md:w-64 lg:w-72 border-b md:border-b-0 md:border-r'} ${borderMuted} ${surfacePanel} p-3 overflow-y-auto shrink-0 space-y-3 scrollbar-thin`}>
                <div className="space-y-1">
                  <label htmlFor={`syllabus-doc-${simulatorType}`} className={`block text-[11px] font-semibold ${textMuted}`}>
                    Course Document
                  </label>
                  <select
                    id={`syllabus-doc-${simulatorType}`}
                    value={selectedDocId}
                    onChange={e => {
                      setSelectedDocId(e.target.value);
                      setSelectedSectionIdx(0);
                    }}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      isDarkSurface ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    {matchingDocs.map(doc => (
                      <option key={doc.id} value={doc.id}>
                        {doc.category} — {doc.name}
                      </option>
                    ))}
                  </select>
                </div>

                {docSections.length > 0 && (
                  <div className="space-y-1">
                    <div className={`text-[11px] font-semibold ${textMuted}`}>
                      Sections ({docSections.length})
                    </div>
                    <div className={compactLayout ? 'flex items-center gap-1.5 overflow-x-auto pb-1' : 'space-y-1'}>
                      {docSections.map((sec, idx) => {
                        const isSelected = idx === clampedSectionIdx;
                        return (
                          <button
                            key={sec.id || idx}
                            type="button"
                            onClick={() => setSelectedSectionIdx(idx)}
                            className={`${compactLayout ? 'whitespace-nowrap shrink-0 px-2.5 py-1' : 'w-full text-left px-2.5 py-2'} rounded-md border text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? (isDarkSurface ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 font-semibold' : 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold')
                                : (isDarkSurface ? 'bg-slate-900/50 border-transparent text-slate-300 hover:bg-slate-800/70' : 'bg-white border-transparent text-slate-700 hover:bg-slate-200/60')
                            }`}
                          >
                            <span className="font-mono text-[11px] tabular-nums mr-1.5 opacity-75">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="truncate">{sec.title || `Section ${idx + 1}`}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </aside>

              {/* Section Content Viewer */}
              <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 scrollbar-thin text-xs">
                {loadingDoc && !activeFullDoc?.splitContent?.length ? (
                  <div className={`py-8 text-center ${textMuted}`}>Loading syllabus notes...</div>
                ) : docError ? (
                  <div className="p-3 rounded-lg border border-red-500/30 bg-red-950/30 text-red-300">{docError}</div>
                ) : activeDocSection ? (
                  <>
                    <div className={`pb-3 border-b ${borderMuted} flex flex-wrap items-start justify-between gap-2`}>
                      <div className="space-y-1">
                        <div className={`text-[11px] flex items-center gap-2 ${textMuted}`}>
                          <span>{activeFullDoc?.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[260px]">{activeFullDoc?.name}</span>
                        </div>
                        <h3 className={`font-display text-base font-bold ${textHeading}`}>
                          {activeDocSection.title}
                        </h3>
                        {activeDocSection.learningOutcome && (
                          <p className={`text-[11px] ${isDarkSurface ? 'text-cyan-300' : 'text-blue-700'}`}>
                            {activeDocSection.learningOutcome}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={clampedSectionIdx === 0}
                          onClick={() => setSelectedSectionIdx(i => Math.max(0, i - 1))}
                          aria-label="Previous syllabus section"
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-40 ${
                            isDarkSurface ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={clampedSectionIdx >= docSections.length - 1}
                          onClick={() => setSelectedSectionIdx(i => Math.min(docSections.length - 1, i + 1))}
                          aria-label="Next syllabus section"
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-40 ${
                            isDarkSurface ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className={`whitespace-pre-wrap leading-relaxed text-[13px] ${isDarkSurface ? 'text-slate-200' : 'text-slate-800'}`}>
                      {activeDocSection.content}
                    </div>

                    {activeFullDoc?.summary?.overview && (
                      <div className={`p-3.5 rounded-lg border ${borderMuted} ${surfacePanel} space-y-1.5`}>
                        <p className={`font-semibold text-xs ${isDarkSurface ? 'text-emerald-300' : 'text-emerald-800'}`}>
                          Module Summary
                        </p>
                        <p className={`text-xs leading-relaxed ${isDarkSurface ? 'text-slate-300' : 'text-slate-700'}`}>
                          {activeFullDoc.summary.overview}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className={`py-8 text-center ${textMuted}`}>Select a module section to read notes.</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
