import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Shield, Lock, Unlock, Clock, Plus, Trash2, Edit, Users, CheckCircle2,
  XCircle, AlertTriangle, Sparkles, Eye, Play, ChevronRight,
  ChevronLeft, ChevronDown, ChevronUp, Ban, KeyRound, FileCheck2, RefreshCw,
  Timer, ClipboardList, BookOpen, Calendar, RotateCcw, Award, Search, Check, Shuffle, Flag
} from 'lucide-react';
import {
  CategoryName,
  CATEGORIES,
  OfficialExam,
  ExamSubmission,
  QuizQuestion,
  SubmittedAnswerDetail,
  AssessmentType,
  GradingMethod,
  QuestionKind,
  ExamAnswerValue,
  MatchingPair
} from '../types.js';

type ActiveExamQuestion = Omit<QuizQuestion, 'answer' | 'explanation' | 'matchingPairs'> & {
  answer?: number;
  explanation?: string;
  matchingPrompts?: string[];
  matchingPairs?: MatchingPair[];
};

interface OfficialExamListItem extends Omit<OfficialExam, 'questions'> {
  questions: ActiveExamQuestion[];
  questionCount?: number;
  submissionCount?: number;
  hasAccessCode?: boolean;
  hasSubmitted?: boolean;
  attemptsUsed?: number;
  attemptsRemaining?: number | null;
  attempts?: Array<Partial<ExamSubmission>>;
  finalGradePercent?: number | null;
  totalMarks?: number;
  userSubmission?: Partial<ExamSubmission>;
  activeSession?: {
    id: string;
    examId: string;
    userId: string;
    attemptNumber?: number;
    startedAt: string;
    expiresAt: string;
    status: string;
    tabSwitchCount?: number;
    flaggedQuestions?: string[];
  };
  remainingSeconds?: number;
  isNotOpenedYet?: boolean;
  isDeadlinePassed?: boolean;
  canAttempt?: boolean;
  expiredOrSubmittedHidden?: boolean;
}

interface ReviewResponseData {
  submission: ExamSubmission;
  exam: {
    id: string;
    title: string;
    category: string;
    unitTitle?: string;
    assessmentType?: AssessmentType;
    gradingMethod?: GradingMethod;
    passingScorePercent?: number;
    maxAttempts?: number;
  };
  finalGradePercent: number | null;
}

interface OfficialExamsHubProps {
  userId: string;
  userRole?: string;
  userEmail?: string;
  username?: string;
  isAdmin: boolean;
  documents: { id: string; name: string; category: string }[];
  darkMode: boolean;
  onExamSubmitted: () => void;
  defaultSubView?: 'take' | 'manage';
  initialExamId?: string;
}

function createEmptyQuestion(idx: number, category: CategoryName): QuizQuestion {
  return {
    id: `eq_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    question: '',
    questionKind: 'mcq',
    options: ['', '', '', ''],
    answer: 0,
    marks: 1,
    explanation: '',
    topicTag: category
  };
}

function getInitials(name?: string): string {
  const parts = String(name || 'Student').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isQuestionAnswered(q: ActiveExamQuestion, val: ExamAnswerValue | undefined): boolean {
  if (val === undefined || val === null) return false;
  if (q.questionKind === 'matching') {
    if (typeof val !== 'object' || Array.isArray(val)) return false;
    const totalPrompts = (q.matchingPrompts || q.matchingPairs || []).length;
    const filled = Object.values(val).filter(v => String(v || '').trim().length > 0).length;
    return totalPrompts > 0 ? filled > 0 : false;
  }
  return typeof val === 'number' && Number.isFinite(val);
}

function formatAssessmentTypeLabel(type?: AssessmentType): string {
  if (type === 'cat') return 'CAT';
  if (type === 'formative') return 'Topic / Formative Assessment';
  return 'Official Exam';
}

function formatGradingMethodLabel(method?: GradingMethod): string {
  if (method === 'latest') return 'Latest attempt';
  if (method === 'average') return 'Average grade';
  return 'Highest grade';
}

function formatRpDateTime(iso?: string | null): string {
  if (!iso) return 'Not specified';
  try {
    return new Date(iso).toLocaleString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return String(iso);
  }
}

function formatDurationVerbose(totalSeconds?: number): string {
  const secs = Math.max(0, Math.round(totalSeconds || 0));
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs} ${hrs === 1 ? 'hour' : 'hours'}`);
  if (mins > 0) parts.push(`${mins} ${mins === 1 ? 'min' : 'mins'}`);
  if (remSecs > 0 || parts.length === 0) parts.push(`${remSecs} ${remSecs === 1 ? 'sec' : 'secs'}`);
  return parts.join(' ');
}

function formatGradeNumber(val?: number | null): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  return Number(val).toFixed(1);
}

export default function OfficialExamsHub({
  userId,
  userRole,
  userEmail,
  username,
  isAdmin,
  documents,
  darkMode,
  onExamSubmitted,
  defaultSubView = 'take',
  initialExamId
}: OfficialExamsHubProps) {
  const [exams, setExams] = useState<OfficialExamListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error' | 'info' | 'warning'; text: string } | null>(null);
  const [subView, setSubView] = useState<'list' | 'builder'>(isAdmin && defaultSubView === 'manage' ? 'builder' : 'list');

  // Filter controls for assessment list
  const [typeFilter, setTypeFilter] = useState<'all' | AssessmentType>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // RP-style Assessment Overview & Attempt Review view
  const [selectedExamId, setSelectedExamId] = useState<string | null>(initialExamId || null);
  const [reviewData, setReviewData] = useState<ReviewResponseData | null>(null);
  const [loadingReviewId, setLoadingReviewId] = useState<string | null>(null);

  useEffect(() => {
    setSubView(isAdmin && defaultSubView === 'manage' ? 'builder' : 'list');
    if (defaultSubView === 'manage') {
      setSelectedExamId(null);
      setReviewData(null);
    }
  }, [defaultSubView, isAdmin]);

  useEffect(() => {
    if (initialExamId) {
      setSelectedExamId(initialExamId);
      setReviewData(null);
    }
  }, [initialExamId]);

  // PIN unlock dialog state per exam card
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [startingExamId, setStartingExamId] = useState<string | null>(null);

  // Active exam-taking session state (student)
  const [activeExam, setActiveExam] = useState<OfficialExamListItem | null>(null);
  const [activeSessionMeta, setActiveSessionMeta] = useState<{ attemptNumber: number } | null>(null);
  const [activeAnswers, setActiveAnswers] = useState<Record<string, ExamAnswerValue>>({});
  const [activeFlagged, setActiveFlagged] = useState<string[]>([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);
  const [activeShowAllPages, setActiveShowAllPages] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [violationsCount, setViolationsCount] = useState<number>(0);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);
  const [submittingExam, setSubmittingExam] = useState<boolean>(false);
  const [reviewQuestionPage, setReviewQuestionPage] = useState<number>(0);
  const [reviewShowAllPages, setReviewShowAllPages] = useState<boolean>(false);
  const [reviewFlagged, setReviewFlagged] = useState<string[]>([]);
  const [completedBanner, setCompletedBanner] = useState<{
    examTitle: string;
    autoSubmitted: boolean;
    reason?: string;
    showResults: boolean;
    submission?: Partial<ExamSubmission>;
  } | null>(null);

  // Refs to guarantee zero stale closures in countdown & tab-switch listeners
  const activeExamRef = useRef<OfficialExamListItem | null>(null);
  const activeAnswersRef = useRef<Record<string, ExamAnswerValue>>({});
  const activeFlaggedRef = useRef<string[]>([]);
  const violationsRef = useRef<number>(0);
  const submittingRef = useRef<boolean>(false);
  const lastViolationTsRef = useRef<number>(0);

  useEffect(() => { activeExamRef.current = activeExam; }, [activeExam]);
  useEffect(() => { activeAnswersRef.current = activeAnswers; }, [activeAnswers]);
  useEffect(() => { activeFlaggedRef.current = activeFlagged; }, [activeFlagged]);
  useEffect(() => { violationsRef.current = violationsCount; }, [violationsCount]);
  useEffect(() => { submittingRef.current = submittingExam; }, [submittingExam]);

  // Admin Builder state
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAssessmentType, setFormAssessmentType] = useState<AssessmentType>('formative');
  const [formCategory, setFormCategory] = useState<CategoryName>('Networking');
  const [formDocId, setFormDocId] = useState('');
  const [formUnitTitle, setFormUnitTitle] = useState('');
  const [formDurationMinutes, setFormDurationMinutes] = useState<number>(30);
  const [formAvailableFrom, setFormAvailableFrom] = useState<string>('');
  const [formAvailableUntil, setFormAvailableUntil] = useState<string>('');
  const [formMaxAttempts, setFormMaxAttempts] = useState<number>(3);
  const [formGradingMethod, setFormGradingMethod] = useState<GradingMethod>('highest');
  const [formShuffleQuestions, setFormShuffleQuestions] = useState<boolean>(true);
  const [formShuffleOptions, setFormShuffleOptions] = useState<boolean>(true);
  const [formAllowReview, setFormAllowReview] = useState<boolean>(true);
  const [formIsPublished, setFormIsPublished] = useState<boolean>(true);
  const [formIsLocked, setFormIsLocked] = useState<boolean>(false);
  const [formAccessCode, setFormAccessCode] = useState<string>('');
  const [formPreventTabSwitch, setFormPreventTabSwitch] = useState<boolean>(true);
  const [formMaxTabSwitches, setFormMaxTabSwitches] = useState<number>(1);
  const [formPreventCopyPaste, setFormPreventCopyPaste] = useState<boolean>(true);
  const [formRequireFullscreen, setFormRequireFullscreen] = useState<boolean>(false);
  const [formHideAfterSubmitOrExpiry, setFormHideAfterSubmitOrExpiry] = useState<boolean>(true);
  const [formPassingScore, setFormPassingScore] = useState<number>(70);
  const [formShowResults, setFormShowResults] = useState<boolean>(true);
  const [formQuestions, setFormQuestions] = useState<QuizQuestion[]>([createEmptyQuestion(1, 'Networking')]);
  const [savingExam, setSavingExam] = useState<boolean>(false);
  const [aiDraftCount, setAiDraftCount] = useState<number>(5);
  const [aiDraftLoading, setAiDraftLoading] = useState<boolean>(false);
  const [showBulkPasteModal, setShowBulkPasteModal] = useState<boolean>(false);
  const [bulkPasteText, setBulkPasteText] = useState<string>('');

  // Admin Delete Confirmation & Submissions Modal State
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [submissionsModalExam, setSubmissionsModalExam] = useState<OfficialExamListItem | null>(null);
  const [examSubmissions, setExamSubmissions] = useState<ExamSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState<boolean>(false);
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);

  // Admin All-Submissions Drawer (Official Exams & Practice Quizzes)
  const [allSubmissionsOpen, setAllSubmissionsOpen] = useState<boolean>(false);
  const [allSubmissions, setAllSubmissions] = useState<ExamSubmission[]>([]);
  const [loadingAllSubmissions, setLoadingAllSubmissions] = useState<boolean>(false);
  const [expandedAllSubId, setExpandedAllSubId] = useState<string | null>(null);

  const authHeaders = useCallback(() => ({
    'Content-Type': 'application/json',
    'x-user-id': userId || '',
    'x-user-email': userEmail || '',
    'x-user-role': userRole || ''
  }), [userId, userEmail, userRole]);

  const fetchExams = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/exams?userId=${encodeURIComponent(userId)}&userEmail=${encodeURIComponent(userEmail || '')}`,
        {
          headers: {
            'x-user-id': userId || '',
            'x-user-email': userEmail || '',
            'x-user-role': userRole || ''
          }
        }
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.exams)) {
        setExams(data.exams);
      }
    } catch (err) {
      console.error('Failed to load official assessments:', err);
    } finally {
      setLoading(false);
    }
  }, [userId, userEmail, userRole]);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  // Core submit handler (shared by manual click, non-pausable timer expiry, and tab-switch lock)
  const submitActiveExam = useCallback(async (
    autoSubmitted: boolean,
    reason: 'manual' | 'time_expired' | 'tab_switch_violation' | 'deadline_passed'
  ) => {
    const currentExam = activeExamRef.current;
    if (!currentExam || submittingRef.current) return;

    submittingRef.current = true;
    setSubmittingExam(true);

    try {
      const res = await fetch(`/api/exams/${currentExam.id}/submit`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          userId,
          username,
          userEmail,
          answers: activeAnswersRef.current,
          autoSubmitted,
          autoSubmitReason: reason,
          tabSwitchCount: violationsRef.current
        })
      });
      const data = await res.json();

      if (typeof document !== 'undefined' && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }

      // Close active timed attempt and land cleanly back on that assessment's RP Summary & Attempts page
      const finishedExamId = currentExam.id;
      setActiveExam(null);
      activeExamRef.current = null;
      setActiveSessionMeta(null);
      setActiveAnswers({});
      activeAnswersRef.current = {};
      setActiveFlagged([]);
      activeFlaggedRef.current = [];
      setActiveShowAllPages(false);
      setSecondsLeft(0);
      setSecurityWarning(null);
      setSelectedExamId(finishedExamId);

      setCompletedBanner({
        examTitle: currentExam.title,
        autoSubmitted,
        reason,
        showResults: Boolean(data.showResults),
        submission: data.submission
      });

      onExamSubmitted();
      await fetchExams();
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err?.message || 'Could not submit assessment. Please check connection and try again.'
      });
    } finally {
      submittingRef.current = false;
      setSubmittingExam(false);
    }
  }, [authHeaders, fetchExams, onExamSubmitted, userEmail, userId, username]);

  // Non-pausable countdown tick loop while taking assessment
  useEffect(() => {
    if (!activeExam) return;

    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          void submitActiveExam(true, 'time_expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [activeExam, submitActiveExam]);

  // Sync draft answers & flags immediately + on pagehide/beforeunload via sendBeacon
  const flushDraftToServer = useCallback((
    examId: string,
    answersSnapshot: Record<string, ExamAnswerValue>,
    flaggedSnapshot?: string[]
  ) => {
    fetch(`/api/exams/${examId}/draft`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        userId,
        answers: answersSnapshot,
        flaggedQuestions: flaggedSnapshot ?? activeFlaggedRef.current
      })
    }).catch(() => {});
  }, [authHeaders, userId]);

  useEffect(() => {
    if (!activeExam) return;
    const flushViaBeacon = () => {
      const current = activeExamRef.current;
      if (!current || submittingRef.current) return;
      const payload = JSON.stringify({
        userId,
        answers: activeAnswersRef.current,
        flaggedQuestions: activeFlaggedRef.current
      });
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(`/api/exams/${current.id}/draft`, blob);
      } else {
        fetch(`/api/exams/${current.id}/draft`, {
          method: 'POST',
          headers: authHeaders(),
          body: payload,
          keepalive: true
        }).catch(() => {});
      }
    };
    window.addEventListener('pagehide', flushViaBeacon);
    window.addEventListener('beforeunload', flushViaBeacon);
    return () => {
      window.removeEventListener('pagehide', flushViaBeacon);
      window.removeEventListener('beforeunload', flushViaBeacon);
    };
  }, [activeExam, authHeaders, userId]);

  // Anti-tab-switch & fullscreen-exit proctoring
  useEffect(() => {
    if (!activeExam || !activeExam.preventTabSwitch) return;

    const handleLeaveAttempt = async (source: string) => {
      if (!activeExamRef.current || submittingRef.current) return;
      const now = Date.now();
      if (now - lastViolationTsRef.current < 1300) return;
      lastViolationTsRef.current = now;

      try {
        const res = await fetch(`/api/exams/${activeExamRef.current.id}/violation`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ userId })
        });
        const data = await res.json();
        const count = Number(data.tabSwitchCount || violationsRef.current + 1);
        const maxAllowed = Number(data.maxTabSwitches || activeExamRef.current.maxTabSwitches || 1);
        setViolationsCount(count);
        violationsRef.current = count;

        if (data.shouldAutoSubmit || count >= maxAllowed) {
          setSecurityWarning(`Tab switch limit reached (${source}). Assessment auto-submitted & locked!`);
          await submitActiveExam(true, 'tab_switch_violation');
        } else {
          setSecurityWarning(
            `Security Alert (${count}/${maxAllowed}): Tab or window switching is locked for this assessment. Reaching ${maxAllowed} violation(s) will auto-submit your attempt.`
          );
        }
      } catch {
        const nextLocal = violationsRef.current + 1;
        setViolationsCount(nextLocal);
        violationsRef.current = nextLocal;
        const maxAllowed = activeExamRef.current.maxTabSwitches || 1;
        if (nextLocal >= maxAllowed) {
          await submitActiveExam(true, 'tab_switch_violation');
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) void handleLeaveAttempt('Switched browser tab');
    };
    const onWindowBlur = () => {
      void handleLeaveAttempt('Window focus lost');
    };
    const onFullscreenChange = () => {
      if (activeExamRef.current?.requireFullscreen && !document.fullscreenElement) {
        void handleLeaveAttempt('Exited fullscreen lock');
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [activeExam, authHeaders, submitActiveExam, userId]);

  // Anti-Copy/Cut/Paste/Context-Menu & Shortcut Guard
  useEffect(() => {
    if (!activeExam || !activeExam.preventCopyPaste) return;

    const blockClipboard = (e: Event) => {
      e.preventDefault();
      setSecurityWarning('Copy, cut, paste, and right-click are disabled during this assessment.');
    };

    const blockKeys = (e: KeyboardEvent) => {
      const keyLower = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a', 'u', 's', 'p'].includes(keyLower)) {
        e.preventDefault();
        setSecurityWarning('Keyboard copy/paste/print shortcuts are disabled during this assessment.');
      }
      if (e.key === 'F12' || e.key === 'PrintScreen') {
        e.preventDefault();
      }
    };

    document.addEventListener('copy', blockClipboard);
    document.addEventListener('cut', blockClipboard);
    document.addEventListener('paste', blockClipboard);
    document.addEventListener('contextmenu', blockClipboard);
    window.addEventListener('keydown', blockKeys);

    return () => {
      document.removeEventListener('copy', blockClipboard);
      document.removeEventListener('cut', blockClipboard);
      document.removeEventListener('paste', blockClipboard);
      document.removeEventListener('contextmenu', blockClipboard);
      window.removeEventListener('keydown', blockKeys);
    };
  }, [activeExam]);

  const handleStartExam = async (exam: OfficialExamListItem) => {
    setStartingExamId(exam.id);
    setStatusBanner(null);
    setCompletedBanner(null);
    setReviewData(null);
    setSelectedExamId(null);

    try {
      const res = await fetch(`/api/exams/${exam.id}/start`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          userId,
          accessCode: pinInputs[exam.id] || ''
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not start assessment.');
      }

      if (data.exam?.requireFullscreen && typeof document !== 'undefined') {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }

      setActiveExam(data.exam);
      activeExamRef.current = data.exam;
      setActiveSessionMeta({ attemptNumber: Number(data.session?.attemptNumber || (exam.attemptsUsed || 0) + 1) });
      const savedDraft = data.session?.answersDraft || {};
      setActiveAnswers(savedDraft);
      activeAnswersRef.current = savedDraft;
      const savedFlags = Array.isArray(data.session?.flaggedQuestions) ? data.session.flaggedQuestions : [];
      setActiveFlagged(savedFlags);
      activeFlaggedRef.current = savedFlags;
      setActiveQuestionIdx(0);
      setActiveShowAllPages(false);
      setSecondsLeft(Number(data.remainingSeconds || (data.exam.durationMinutes || 30) * 60));
      const vCount = Number(data.session?.tabSwitchCount || 0);
      setViolationsCount(vCount);
      violationsRef.current = vCount;
      setSecurityWarning(null);
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: err.message || 'Unable to start assessment.' });
      await fetchExams();
    } finally {
      setStartingExamId(null);
    }
  };

  const handleOpenAttemptReview = async (examId: string, subId: string) => {
    setLoadingReviewId(subId);
    setStatusBanner(null);
    try {
      const res = await fetch(
        `/api/exams/${examId}/attempts/${subId}/review?userId=${encodeURIComponent(userId)}`,
        { headers: authHeaders() }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Review is not permitted for this assessment.');
      }
      setReviewData(data);
      setReviewQuestionPage(0);
      setReviewShowAllPages(false);
      try {
        const storedFlags = localStorage.getItem(`rp_review_flags_${subId}`);
        setReviewFlagged(storedFlags ? JSON.parse(storedFlags) : []);
      } catch {
        setReviewFlagged([]);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: err.message || 'Could not open attempt review.' });
    } finally {
      setLoadingReviewId(null);
    }
  };

  const toggleReviewFlag = (qId: string) => {
    setReviewFlagged(prev => {
      const next = prev.includes(qId) ? prev.filter(id => id !== qId) : [...prev, qId];
      if (reviewData?.submission?.id) {
        try {
          localStorage.setItem(`rp_review_flags_${reviewData.submission.id}`, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  };

  // Admin builder helpers
  const resetBuilderForm = () => {
    setEditingExamId(null);
    setFormTitle('');
    setFormDescription('');
    setFormAssessmentType('formative');
    setFormCategory('Networking');
    setFormDocId('');
    setFormUnitTitle('');
    setFormDurationMinutes(30);
    setFormAvailableFrom('');
    setFormAvailableUntil('');
    setFormMaxAttempts(3);
    setFormGradingMethod('highest');
    setFormShuffleQuestions(true);
    setFormShuffleOptions(true);
    setFormAllowReview(true);
    setFormIsPublished(true);
    setFormIsLocked(false);
    setFormAccessCode('');
    setFormPreventTabSwitch(true);
    setFormMaxTabSwitches(1);
    setFormPreventCopyPaste(true);
    setFormRequireFullscreen(false);
    setFormHideAfterSubmitOrExpiry(true);
    setFormPassingScore(70);
    setFormShowResults(true);
    setFormQuestions([createEmptyQuestion(1, 'Networking')]);
  };

  const handleEditExam = (exam: OfficialExamListItem) => {
    setEditingExamId(exam.id);
    setFormTitle(exam.title);
    setFormDescription(exam.description || '');
    setFormAssessmentType(exam.assessmentType || 'exam');
    setFormCategory(exam.category as CategoryName);
    setFormDocId(exam.docId || '');
    setFormUnitTitle(exam.unitTitle || '');
    setFormDurationMinutes(exam.durationMinutes || 30);
    setFormAvailableFrom(exam.availableFrom ? exam.availableFrom.slice(0, 16) : '');
    setFormAvailableUntil(exam.availableUntil ? exam.availableUntil.slice(0, 16) : '');
    setFormMaxAttempts(typeof exam.maxAttempts === 'number' ? exam.maxAttempts : (exam.allowRetake ? 0 : 1));
    setFormGradingMethod(exam.gradingMethod || 'highest');
    setFormShuffleQuestions(exam.shuffleQuestions !== false);
    setFormShuffleOptions(exam.shuffleOptions !== false);
    setFormAllowReview(exam.allowReviewAfterSubmit !== false);
    setFormIsPublished(exam.isPublished);
    setFormIsLocked(exam.isLocked);
    setFormAccessCode(exam.accessCode && exam.accessCode !== 'PROTECTED' ? exam.accessCode : '');
    setFormPreventTabSwitch(exam.preventTabSwitch);
    setFormMaxTabSwitches(exam.maxTabSwitches || 1);
    setFormPreventCopyPaste(exam.preventCopyPaste);
    setFormRequireFullscreen(Boolean(exam.requireFullscreen));
    setFormHideAfterSubmitOrExpiry(exam.hideAfterSubmitOrExpiry !== false);
    setFormPassingScore(exam.passingScorePercent || 70);
    setFormShowResults(exam.showResultsAfterSubmit !== false);
    setFormQuestions(
      (exam.questions || []).map((q, idx) => ({
        id: q.id || `eq_${idx}`,
        question: q.question,
        questionKind: q.questionKind || 'mcq',
        options:
          q.questionKind === 'true_false'
            ? ['True', 'False']
            : Array.isArray(q.options) && q.options.length >= 2
            ? q.options
            : ['', '', '', ''],
        answer: typeof q.answer === 'number' ? q.answer : 0,
        matchingPairs: Array.isArray(q.matchingPairs) && q.matchingPairs.length >= 2
          ? q.matchingPairs
          : [
              { prompt: '', match: '' },
              { prompt: '', match: '' }
            ],
        marks: typeof q.marks === 'number' && q.marks > 0 ? q.marks : 1,
        explanation: q.explanation || '',
        topicTag: q.topicTag || exam.category
      }))
    );
    setSelectedExamId(null);
    setReviewData(null);
    setSubView('builder');
  };

  const handleAiDraftQuestions = async () => {
    setAiDraftLoading(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/ai/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: formCategory,
          docId: formDocId || undefined,
          userId,
          questionCount: aiDraftCount,
          difficulty: 'national_exam',
          questionType: 'mixed',
          topic: formUnitTitle.trim() || formTitle.trim() || undefined
        })
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.quiz?.questions)) {
        throw new Error(data.error || 'Could not draft questions.');
      }
      const drafted: QuizQuestion[] = data.quiz.questions.map((q: any, idx: number) => ({
        id: `eq_${Date.now()}_${idx + 1}`,
        question: q.question,
        options: q.options || ['Option A', 'Option B', 'Option C', 'Option D'],
        answer: typeof q.answer === 'number' ? q.answer : 0,
        marks: 1,
        explanation: q.explanation || '',
        topicTag: q.topicTag || formUnitTitle || formCategory
      }));
      setFormQuestions(drafted);
      setStatusBanner({
        type: 'success',
        text: `Drafted ${drafted.length} questions from curriculum notes. Set marks per question and save when ready.`
      });
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: err.message || 'Failed to draft questions.' });
    } finally {
      setAiDraftLoading(false);
    }
  };

  const handleBulkParseQuestions = () => {
    if (!bulkPasteText.trim()) {
      setStatusBanner({ type: 'error', text: 'Please paste exam text first.' });
      return;
    }
    try {
      const rawBlocks = bulkPasteText.split(/(?=\b(?:Q\d+|\d+[\.\)]\s*|Question\s+\d+))/i).filter(b => b.trim());
      const blocksToParse = rawBlocks.length > 0 ? rawBlocks : [bulkPasteText];
      const parsed: QuizQuestion[] = [];

      for (let i = 0; i < blocksToParse.length; i++) {
        const block = blocksToParse[i];
        const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length === 0) continue;

        let qText = lines[0].replace(/^(?:Q\d+|\d+[\.\)]\s*|Question\s+\d+[:\s]*)/i, '').trim();
        let options: string[] = ['Option A', 'Option B', 'Option C', 'Option D'];
        let answerIdx = 0;
        let qKind: QuestionKind = 'mcq';
        let matchingPairs: MatchingPair[] = [{ prompt: '', match: '' }, { prompt: '', match: '' }];

        const optionLines = lines.slice(1);
        const lowerBlock = block.toLowerCase();

        if (lowerBlock.includes('true') && lowerBlock.includes('false') && !lowerBlock.includes('->')) {
          qKind = 'true_false';
          options = ['True', 'False'];
          if (lowerBlock.includes('answer: false') || lowerBlock.includes('correct: false') || lowerBlock.includes('b. false')) {
            answerIdx = 1;
          } else {
            answerIdx = 0;
          }
        } else if (lowerBlock.includes('->') || lowerBlock.includes('match')) {
          qKind = 'matching';
          const pairs: MatchingPair[] = [];
          for (const l of optionLines) {
            if (l.includes('->')) {
              const parts = l.split('->').map(s => s.trim());
              if (parts.length === 2) {
                pairs.push({ prompt: parts[0], match: parts[1] });
              }
            }
          }
          if (pairs.length >= 2) {
            matchingPairs = pairs;
            options = pairs.map(p => p.match);
          } else {
            matchingPairs = [
              { prompt: 'Item 1', match: 'Match A' },
              { prompt: 'Item 2', match: 'Match B' }
            ];
            options = ['Match A', 'Match B'];
          }
        } else {
          qKind = 'mcq';
          const extractedOpts: string[] = [];
          for (const l of optionLines) {
            if (/^[a-e][\.\)]/i.test(l)) {
              extractedOpts.push(l.replace(/^[a-e][\.\)]\s*/i, '').trim());
            }
          }
          if (extractedOpts.length >= 2) {
            options = extractedOpts;
          } else {
            const generic = optionLines.filter(l => !l.toLowerCase().startsWith('answer') && !l.toLowerCase().startsWith('correct')).slice(0, 5);
            if (generic.length >= 2) options = generic;
          }

          const ansLine = optionLines.find(l => l.toLowerCase().startsWith('answer') || l.toLowerCase().startsWith('correct') || l.toLowerCase().startsWith('ans'));
          if (ansLine) {
            const matchLetter = ansLine.match(/[a-e]/i);
            if (matchLetter) {
              const charCode = matchLetter[0].toUpperCase().charCodeAt(0) - 65;
              if (charCode >= 0 && charCode < options.length) {
                answerIdx = charCode;
              }
            }
          }
        }

        parsed.push({
          id: `eq_bulk_${Date.now()}_${i + 1}`,
          question: qText || `Question ${i + 1}`,
          questionKind: qKind,
          options: options.length > 0 ? options : ['', '', '', ''],
          answer: answerIdx,
          matchingPairs: qKind === 'matching' ? matchingPairs : undefined,
          marks: 1,
          explanation: '',
          topicTag: formUnitTitle || formCategory
        });
      }

      if (parsed.length > 0) {
        setFormQuestions(parsed);
        setBulkPasteText('');
        setShowBulkPasteModal(false);
        setStatusBanner({
          type: 'success',
          text: `Successfully pasted and structured ${parsed.length} exam questions instantly!`
        });
      } else {
        setStatusBanner({ type: 'error', text: 'Could not parse exam text. Please ensure questions are numbered (e.g. 1. , 2. ) with options (a., b., c., d.).' });
      }
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: 'Bulk parse error: ' + err.message });
    }
  };

  const handleSaveOfficialExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setStatusBanner({ type: 'error', text: 'Please enter an assessment title.' });
      return;
    }
    const validQuestions = formQuestions.filter(q => {
      if (!q.question.trim()) return false;
      if (q.questionKind === 'matching') {
        return (q.matchingPairs || []).filter(p => p.prompt.trim() && p.match.trim()).length >= 2;
      }
      if (q.questionKind === 'true_false') return true;
      return q.options.filter(o => o.trim().length > 0).length >= 2;
    });
    if (validQuestions.length === 0) {
      setStatusBanner({ type: 'error', text: 'Please add at least one complete question (with >=2 options or matching pairs).' });
      return;
    }

    setSavingExam(true);
    setStatusBanner(null);
    try {
      const payload = {
        userId,
        userEmail,
        userRole,
        title: formTitle.trim(),
        description: formDescription.trim(),
        assessmentType: formAssessmentType,
        category: formCategory,
        docId: formDocId || undefined,
        unitTitle: formUnitTitle.trim() || undefined,
        durationMinutes: formDurationMinutes,
        availableFrom: formAvailableFrom ? new Date(formAvailableFrom).toISOString() : undefined,
        availableUntil: formAvailableUntil ? new Date(formAvailableUntil).toISOString() : undefined,
        maxAttempts: Math.max(0, Math.floor(Number(formMaxAttempts) || 0)),
        allowRetake: formMaxAttempts !== 1,
        gradingMethod: formGradingMethod,
        shuffleQuestions: formShuffleQuestions,
        shuffleOptions: formShuffleOptions,
        allowReviewAfterSubmit: formAllowReview,
        isPublished: formIsPublished,
        isLocked: formIsLocked,
        accessCode: formAccessCode.trim() || undefined,
        preventTabSwitch: formPreventTabSwitch,
        maxTabSwitches: formMaxTabSwitches,
        preventCopyPaste: formPreventCopyPaste,
        requireFullscreen: formRequireFullscreen,
        hideAfterSubmitOrExpiry: formHideAfterSubmitOrExpiry,
        passingScorePercent: formPassingScore,
        showResultsAfterSubmit: formShowResults,
        questions: validQuestions.map(q => {
          if (q.questionKind === 'matching') {
            const cleanPairs = (q.matchingPairs || [])
              .filter(p => p.prompt.trim() && p.match.trim())
              .map(p => ({ prompt: p.prompt.trim(), match: p.match.trim() }));
            return {
              ...q,
              questionKind: 'matching' as QuestionKind,
              marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
              matchingPairs: cleanPairs,
              options: Array.from(new Set(cleanPairs.map(p => p.match)))
            };
          }
          if (q.questionKind === 'true_false') {
            return {
              ...q,
              questionKind: 'true_false' as QuestionKind,
              marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
              options: ['True', 'False'],
              answer: q.answer === 1 ? 1 : 0
            };
          }
          return {
            ...q,
            questionKind: 'mcq' as QuestionKind,
            marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
            options: q.options.map(o => o.trim() || 'Option')
          };
        })
      };

      const url = editingExamId ? `/api/exams/${editingExamId}` : '/api/exams';
      const method = editingExamId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save assessment.');

      setStatusBanner({
        type: 'success',
        text: editingExamId
          ? `Updated "${data.exam.title}" and synced assessment rules.`
          : `Published "${data.exam.title}" (${formatAssessmentTypeLabel(data.exam.assessmentType)})!`
      });
      resetBuilderForm();
      setSubView('list');
      await fetchExams();
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: err.message || 'Could not save assessment.' });
    } finally {
      setSavingExam(false);
    }
  };

  const handleToggleExamField = async (exam: OfficialExamListItem, field: 'isLocked' | 'isPublished') => {
    try {
      const res = await fetch(`/api/exams/${exam.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          userId,
          userEmail,
          userRole,
          [field]: !exam[field]
        })
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Update failed');
      }
      await fetchExams();
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: err.message || 'Failed to update assessment settings.' });
    }
  };

  const handleDeleteExam = async (examId: string) => {
    try {
      const res = await fetch(`/api/exams/${examId}?userId=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (!res.ok) throw new Error('Delete failed');
      setConfirmDeleteId(null);
      if (selectedExamId === examId) setSelectedExamId(null);
      setStatusBanner({ type: 'success', text: 'Assessment deleted cleanly.' });
      await fetchExams();
    } catch (err: any) {
      setStatusBanner({ type: 'error', text: err.message || 'Could not delete assessment.' });
    }
  };

  const handleOpenSubmissions = async (exam: OfficialExamListItem) => {
    setSubmissionsModalExam(exam);
    setExpandedSubId(null);
    setLoadingSubmissions(true);
    try {
      const res = await fetch(`/api/exams/${exam.id}/submissions?userId=${encodeURIComponent(userId)}`, {
        headers: authHeaders()
      });
      const data = await res.json();
      setExamSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
    } catch {
      setExamSubmissions([]);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleOpenAllSubmissions = async () => {
    setAllSubmissionsOpen(true);
    setExpandedAllSubId(null);
    setLoadingAllSubmissions(true);
    try {
      const res = await fetch(
        `/api/admin/submissions?userId=${encodeURIComponent(userId)}&userEmail=${encodeURIComponent(userEmail || '')}`,
        { headers: authHeaders() }
      );
      const data = await res.json();
      setAllSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
    } catch {
      setAllSubmissions([]);
    } finally {
      setLoadingAllSubmissions(false);
    }
  };

  const handleResetSubmission = async (examId: string, subId: string) => {
    try {
      const res = await fetch(`/api/exams/${examId}/submissions/${subId}?userId=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (res.ok) {
        setExamSubmissions(prev => prev.filter(s => s.id !== subId));
        setAllSubmissions(prev => prev.filter(s => s.id !== subId));
        await fetchExams();
      }
    } catch {}
  };

  const resolveAnswerRows = (sub: ExamSubmission, fallbackExam?: OfficialExamListItem | null): SubmittedAnswerDetail[] => {
    if (Array.isArray(sub.answerDetails) && sub.answerDetails.length > 0) {
      return sub.answerDetails;
    }
    const qList = fallbackExam?.questions || [];
    if (qList.length > 0) {
      return qList.map((q, idx) => {
        const sel = sub.answers ? sub.answers[q.id] : undefined;
        const selectedIndex = typeof sel === 'number' ? sel : null;
        const correctIndex = typeof q.answer === 'number' ? q.answer : 0;
        const mp = Number(q.marks) > 0 ? Number(q.marks) : 1;
        const ok = selectedIndex !== null && selectedIndex === correctIndex;
        return {
          questionId: q.id || `q_${idx + 1}`,
          questionKind: q.questionKind || 'mcq',
          question: q.question,
          options: q.options || [],
          selectedOptionIndex: selectedIndex,
          selectedOptionText:
            selectedIndex !== null && q.options?.[selectedIndex] !== undefined
              ? q.options[selectedIndex]
              : 'Not answered',
          correctOptionIndex: correctIndex,
          correctOptionText:
            q.options?.[correctIndex] !== undefined ? q.options[correctIndex] : 'Option A',
          isCorrect: ok,
          marksPossible: mp,
          marksEarned: ok ? mp : 0
        };
      });
    }
    return Object.entries(sub.answers || {}).map(([qId, sel], idx) => ({
      questionId: qId,
      question: `Question ${idx + 1} (${qId})`,
      options: [],
      selectedOptionIndex: typeof sel === 'number' ? sel : null,
      selectedOptionText: typeof sel === 'number' ? `Option ${String.fromCharCode(65 + sel)}` : 'Recorded',
      correctOptionIndex: 0,
      correctOptionText: 'Recorded',
      isCorrect: false,
      marksPossible: 1,
      marksEarned: 0
    }));
  };

  const formatClock = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const toggleActiveFlag = (qId: string) => {
    if (!activeExam) return;
    const nextFlags = activeFlaggedRef.current.includes(qId)
      ? activeFlaggedRef.current.filter(id => id !== qId)
      : [...activeFlaggedRef.current, qId];
    activeFlaggedRef.current = nextFlags;
    setActiveFlagged(nextFlags);
    flushDraftToServer(activeExam.id, activeAnswersRef.current, nextFlags);
  };

  // =========================================================
  // 1. ACTIVE NON-PAUSABLE TIMED ASSESSMENT SCREEN (MOODLE 2-COL)
  // =========================================================
  if (activeExam) {
    const qList = activeExam.questions || [];
    const safeIdx = Math.max(0, Math.min(qList.length - 1, activeQuestionIdx));
    const visibleItems = activeShowAllPages
      ? qList.map((q, idx) => ({ q, idx }))
      : qList[safeIdx]
      ? [{ q: qList[safeIdx], idx: safeIdx }]
      : [];
    const answeredCount = qList.filter(q => isQuestionAnswered(q, activeAnswers[q.id])).length;
    const isCriticalTime = secondsLeft <= 60;
    const studentInitials = getInitials(username);

    return (
      <div
        className={`rounded-3xl border p-5 sm:p-7 space-y-6 animate-fade-in text-left ${
          activeExam.preventCopyPaste ? 'select-none' : ''
        } ${darkMode ? 'bg-[#0b131e] border-white/10 text-gray-100' : 'bg-white border-gray-200 text-gray-900 shadow-xl'}`}
        onCopy={activeExam.preventCopyPaste ? (e) => e.preventDefault() : undefined}
        onCut={activeExam.preventCopyPaste ? (e) => e.preventDefault() : undefined}
        onPaste={activeExam.preventCopyPaste ? (e) => e.preventDefault() : undefined}
        onContextMenu={activeExam.preventCopyPaste ? (e) => e.preventDefault() : undefined}
      >
        {/* Top Security & Non-Pausable Countdown Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-500/20">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-0.5 rounded-md bg-sky-600/15 text-sky-400 border border-sky-500/30 uppercase">
                {formatAssessmentTypeLabel(activeExam.assessmentType)} • Attempt {activeSessionMeta?.attemptNumber || 1}
              </span>
              {activeExam.shuffleQuestions !== false && (
                <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 flex items-center gap-1">
                  <Shuffle className="w-3 h-3" /> Randomized per student
                </span>
              )}
              {activeExam.preventTabSwitch && (
                <span className="px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Tab Lock ({violationsCount}/{activeExam.maxTabSwitches || 1})
                </span>
              )}
              {activeExam.preventCopyPaste && (
                <span className="px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                  <Ban className="w-3 h-3" /> Copy/Paste Locked
                </span>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-black">{activeExam.title}</h2>
          </div>

          {/* Non-Pausable Countdown */}
          <div className={`px-5 py-3 rounded-2xl border flex items-center gap-3 font-mono tabular-nums ${
            isCriticalTime
              ? 'bg-red-500/15 border-red-500/50 text-red-400 animate-pulse'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
          }`}>
            <Timer className="w-5 h-5" />
            <div>
              <span className="block text-[9px] uppercase tracking-wider opacity-75">Time left (Cannot pause)</span>
              <span className="text-xl font-black tracking-widest">{formatClock(secondsLeft)}</span>
            </div>
          </div>
        </div>

        {/* Security Warning Banner */}
        {securityWarning && (
          <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs font-bold flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{securityWarning}</span>
          </div>
        )}

        {/* Two-Column Moodle Workspace: Questions Left + Quiz Navigation Right */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
          {/* LEFT: Question Cards */}
          <div className="space-y-5">
            {visibleItems.map(({ q, idx }) => {
              const kind = q.questionKind || 'mcq';
              const answered = isQuestionAnswered(q, activeAnswers[q.id]);
              const isFlagged = activeFlagged.includes(q.id);
              const qMarks = Number(q.marks) > 0 ? Number(q.marks) : 1;
              const promptItems = q.matchingPrompts || (q.matchingPairs ? q.matchingPairs.map(p => p.prompt) : []);
              const currentMatchingMap =
                typeof activeAnswers[q.id] === 'object' && !Array.isArray(activeAnswers[q.id])
                  ? (activeAnswers[q.id] as Record<string, string>)
                  : {};

              return (
                <div
                  key={q.id}
                  id={`active-q-card-${idx}`}
                  className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-3 items-start"
                >
                  {/* Moodle Left Question Meta Box */}
                  <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    darkMode ? 'bg-white/[0.03] border-white/10 text-gray-300' : 'bg-[#f8f9fa] border-[#dee2e6] text-gray-700'
                  }`}>
                    <div className="font-bold text-sm text-sky-600 dark:text-sky-400">
                      Question {idx + 1}
                    </div>
                    <div className={answered ? 'text-emerald-500 font-semibold' : 'text-gray-400'}>
                      {answered ? 'Answer saved' : 'Not yet answered'}
                    </div>
                    <div className="text-[11px] font-mono text-gray-400">
                      Marked out of {qMarks.toFixed(2)}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleActiveFlag(q.id)}
                      className={`pt-1 flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
                        isFlagged ? 'text-rose-500' : 'text-sky-600 dark:text-sky-400 hover:underline'
                      }`}
                    >
                      <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-rose-500 text-rose-500' : ''}`} />
                      <span>{isFlagged ? 'Remove flag' : 'Flag question'}</span>
                    </button>
                  </div>

                  {/* Moodle Soft-Blue Question Body */}
                  <div className={`p-5 rounded-xl border space-y-4 ${
                    darkMode
                      ? 'bg-sky-950/30 border-sky-500/25 text-gray-100'
                      : 'bg-[#e7f3f5] border-[#cce5ea] text-slate-900'
                  }`}>
                    <h3 className="text-sm sm:text-base font-medium leading-relaxed whitespace-pre-wrap">
                      {q.question}
                    </h3>

                    {kind === 'matching' && promptItems.length > 0 ? (
                      <div className="space-y-2.5">
                        {promptItems.map((promptText, pIdx) => {
                          const selectedChoice = currentMatchingMap[String(pIdx)] || '';
                          return (
                            <div
                              key={pIdx}
                              className="grid grid-cols-1 sm:grid-cols-[1fr_240px] gap-2 sm:gap-4 items-center p-2.5 rounded-lg bg-white/60 dark:bg-black/30 border border-black/5 dark:border-white/10"
                            >
                              <span className="text-xs sm:text-sm font-medium">{promptText}</span>
                              <select
                                value={selectedChoice}
                                onChange={e => {
                                  const nextMap = { ...currentMatchingMap, [String(pIdx)]: e.target.value };
                                  const nextAnswers = { ...activeAnswersRef.current, [q.id]: nextMap };
                                  activeAnswersRef.current = nextAnswers;
                                  setActiveAnswers(nextAnswers);
                                  flushDraftToServer(activeExam.id, nextAnswers);
                                }}
                                className={`px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                                  darkMode
                                    ? 'bg-[#0b131e] border-white/20 text-white'
                                    : 'bg-white border-gray-300 text-gray-900'
                                }`}
                              >
                                <option value="">Choose...</option>
                                {(q.options || []).map((choice, cIdx) => (
                                  <option key={cIdx} value={choice}>{choice}</option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    ) : kind === 'true_false' ? (
                      <div className="space-y-2 pt-1">
                        {['True', 'False'].map((optLabel, oIdx) => {
                          const selected = activeAnswers[q.id] === oIdx;
                          return (
                            <label
                              key={oIdx}
                              className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer text-xs sm:text-sm transition-all ${
                                selected
                                  ? darkMode
                                    ? 'bg-sky-600/25 border-sky-400 font-bold text-white'
                                    : 'bg-white border-sky-600 font-bold text-slate-900 shadow-xs'
                                  : darkMode
                                  ? 'bg-black/20 border-white/10 hover:border-white/25 text-gray-200'
                                  : 'bg-white/70 border-transparent hover:bg-white text-slate-800'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`active_tf_${q.id}`}
                                checked={selected}
                                onChange={() => {
                                  const nextAnswers = { ...activeAnswersRef.current, [q.id]: oIdx };
                                  activeAnswersRef.current = nextAnswers;
                                  setActiveAnswers(nextAnswers);
                                  flushDraftToServer(activeExam.id, nextAnswers);
                                }}
                                className="accent-sky-600 cursor-pointer"
                              />
                              <span>{optLabel}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-2 pt-1">
                        {(q.options || []).map((opt, oIdx) => {
                          const selected = activeAnswers[q.id] === oIdx;
                          return (
                            <label
                              key={oIdx}
                              className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer text-xs sm:text-sm transition-all ${
                                selected
                                  ? darkMode
                                    ? 'bg-sky-600/25 border-sky-400 font-bold text-white'
                                    : 'bg-white border-sky-600 font-bold text-slate-900 shadow-xs'
                                  : darkMode
                                  ? 'bg-black/20 border-white/10 hover:border-white/25 text-gray-200'
                                  : 'bg-white/70 border-transparent hover:bg-white text-slate-800'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`active_mcq_${q.id}`}
                                checked={selected}
                                onChange={() => {
                                  const nextAnswers = { ...activeAnswersRef.current, [q.id]: oIdx };
                                  activeAnswersRef.current = nextAnswers;
                                  setActiveAnswers(nextAnswers);
                                  flushDraftToServer(activeExam.id, nextAnswers);
                                }}
                                className="accent-sky-600 cursor-pointer"
                              />
                              <span className="font-mono text-xs opacity-75">
                                {String.fromCharCode(97 + oIdx)}.
                              </span>
                              <span className="flex-1">{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Bottom Navigation Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {!activeShowAllPages ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeIdx === 0}
                    onClick={() => setActiveQuestionIdx(prev => Math.max(0, prev - 1))}
                    className="px-4 py-2 rounded-lg border border-gray-500/25 text-xs font-bold disabled:opacity-30 cursor-pointer flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous page
                  </button>
                  <button
                    type="button"
                    disabled={safeIdx >= qList.length - 1}
                    onClick={() => setActiveQuestionIdx(prev => Math.min(qList.length - 1, prev + 1))}
                    className="px-4 py-2 rounded-lg border border-gray-500/25 text-xs font-bold disabled:opacity-30 cursor-pointer flex items-center gap-1"
                  >
                    Next page <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="text-xs font-mono text-gray-400">
                  Showing all {qList.length} questions ({answeredCount} answered)
                </div>
              )}

              <button
                type="button"
                disabled={submittingExam}
                onClick={() => void submitActiveExam(false, 'manual')}
                className="px-6 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer flex items-center gap-2 shadow-lg disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submittingExam ? 'Submitting...' : 'Submit all and finish'}</span>
              </button>
            </div>
          </div>

          {/* RIGHT: Moodle Quiz Navigation Panel */}
          <div className={`p-4 rounded-2xl border space-y-4 lg:sticky lg:top-4 ${
            darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-[#f8f9fa] border-gray-200'
          }`}>
            <div className="font-display font-bold text-sm border-b border-gray-500/15 pb-2">
              Quiz navigation
            </div>

            <div className="flex items-center gap-2.5 text-xs">
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold flex items-center justify-center shrink-0">
                {studentInitials}
              </div>
              <span className="font-semibold truncate">{username || 'Student'}</span>
            </div>

            <div className="grid grid-cols-6 gap-1.5 tabular-nums">
              {qList.map((q, idx) => {
                const answered = isQuestionAnswered(q, activeAnswers[q.id]);
                const flagged = activeFlagged.includes(q.id);
                const isCurrent = !activeShowAllPages && idx === safeIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      if (activeShowAllPages) {
                        document.getElementById(`active-q-card-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else {
                        setActiveQuestionIdx(idx);
                      }
                    }}
                    className={`relative h-10 rounded border text-[11px] font-bold flex flex-col items-center justify-between pt-0.5 pb-1 overflow-hidden cursor-pointer transition-all ${
                      isCurrent
                        ? 'ring-2 ring-slate-900 dark:ring-white border-slate-900 dark:border-white'
                        : darkMode
                        ? 'border-white/15 bg-black/30 text-gray-200'
                        : 'border-gray-300 bg-white text-gray-800'
                    }`}
                  >
                    {flagged && (
                      <span
                        className="absolute top-0 right-0 w-3 h-3 bg-rose-600"
                        style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }}
                        title="Flagged"
                      />
                    )}
                    <span>{idx + 1}</span>
                    <span className={`w-full h-3 mt-auto ${
                      answered
                        ? 'bg-sky-600/35'
                        : darkMode ? 'bg-white/5' : 'bg-gray-100'
                    }`} />
                  </button>
                );
              })}
            </div>

            <div className="pt-1 space-y-2.5 text-xs">
              <div className="text-[11px] text-gray-400 font-mono">
                Answered: {answeredCount} / {qList.length}
              </div>
              <button
                type="button"
                onClick={() => setActiveShowAllPages(prev => !prev)}
                className="text-sky-600 dark:text-sky-400 hover:underline font-semibold cursor-pointer block text-left"
              >
                {activeShowAllPages ? 'Show one page at a time' : 'Show all questions on one page'}
              </button>
              <button
                type="button"
                disabled={submittingExam}
                onClick={() => void submitActiveExam(false, 'manual')}
                className="w-full py-2.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
              >
                {submittingExam ? 'Submitting...' : 'Finish attempt ...'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // 2. RP-STYLE ATTEMPT REVIEW SCREEN (ANSWERS + MARKS + QUIZ NAV)
  // =========================================================
  if (reviewData) {
    const { submission: revSub, exam: revExam, finalGradePercent } = reviewData;
    const rows = revSub.answerDetails || [];
    const safeRevPage = Math.max(0, Math.min(rows.length - 1, reviewQuestionPage));
    const visibleReviewRows = reviewShowAllPages
      ? rows.map((row, idx) => ({ row, idx }))
      : rows[safeRevPage]
      ? [{ row: rows[safeRevPage], idx: safeRevPage }]
      : [];
    const reviewUserName = revSub.username || username || 'Student';
    const reviewInitials = getInitials(reviewUserName);

    return (
      <div className="space-y-6 animate-fade-in text-left">
        {/* Top Breadcrumb & Title Card */}
        <div className={`p-5 sm:p-6 rounded-3xl border space-y-5 ${
          darkMode ? 'bg-elegant-card border-white/10' : 'bg-white border-gray-200 shadow-sm'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-gray-400">
              <button
                type="button"
                onClick={() => setReviewData(null)}
                className="text-sky-600 dark:text-sky-400 hover:underline font-bold cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Back to {revExam.title}
              </button>
              <span>/</span>
              <span>Attempt {revSub.attemptNumber || 1} review ({rows.length} questions)</span>
            </div>

            <button
              type="button"
              onClick={() => setReviewData(null)}
              className="px-4 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
            >
              Finish review
            </button>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-black">{revExam.title}</h2>

          {/* RP Moodle Summary Info Table (matches Video 2 cleanly) */}
          <div className={`rounded-xl border overflow-hidden text-xs max-w-2xl ${
            darkMode ? 'border-white/10 bg-black/25' : 'border-gray-200 bg-gray-50/70'
          }`}>
            <div className="divide-y divide-gray-500/15 tabular-nums">
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] px-4 py-2">
                <span className="font-bold text-gray-500 dark:text-gray-400">Status</span>
                <span className="font-medium">
                  Finished{revSub.autoSubmitted ? ` (Auto-submitted: ${revSub.autoSubmitReason})` : ''}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] px-4 py-2">
                <span className="font-bold text-gray-500 dark:text-gray-400">Started</span>
                <span className="font-medium">{formatRpDateTime(revSub.startedAt || revSub.submittedAt)}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] px-4 py-2">
                <span className="font-bold text-gray-500 dark:text-gray-400">Completed</span>
                <span className="font-medium">{formatRpDateTime(revSub.submittedAt)}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] px-4 py-2">
                <span className="font-bold text-gray-500 dark:text-gray-400">Duration</span>
                <span className="font-medium">{formatDurationVerbose(revSub.timeTakenSeconds)}</span>
              </div>
              {typeof revSub.overdueSeconds === 'number' && revSub.overdueSeconds > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] px-4 py-2">
                  <span className="font-bold text-gray-500 dark:text-gray-400">Overdue</span>
                  <span className="font-medium text-amber-500">{formatDurationVerbose(revSub.overdueSeconds)}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] px-4 py-2">
                <span className="font-bold text-gray-500 dark:text-gray-400">Marks</span>
                <span className="font-mono font-bold">
                  {Number(revSub.score).toFixed(1)}/{Number(revSub.maxScore).toFixed(1)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] px-4 py-2">
                <span className="font-bold text-gray-500 dark:text-gray-400">Grade</span>
                <span className="font-medium">
                  <strong className={revSub.passed ? 'text-emerald-500' : 'text-rose-400'}>
                    {Number(revSub.percentage).toFixed(1)}
                  </strong>{' '}
                  out of 100.0
                  {finalGradePercent !== null && (
                    <span className="ml-2 text-gray-400">
                      (Overall {formatGradingMethodLabel(revExam.gradingMethod)}: {formatGradeNumber(finalGradePercent)}/100.0)
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Two-Column Moodle Review Layout: Question Area Left + Quiz Navigation Right */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
          {/* LEFT COLUMN: Paginated or All Questions */}
          <div className="space-y-6">
            {visibleReviewRows.map(({ row, idx }) => {
              const marksPossible = typeof row.marksPossible === 'number' ? row.marksPossible : 1;
              const marksEarned = typeof row.marksEarned === 'number' ? row.marksEarned : (row.isCorrect ? marksPossible : 0);
              const isFlagged = reviewFlagged.includes(row.questionId);
              const statusLabel = row.isCorrect
                ? 'Correct'
                : row.isPartial
                ? 'Partially correct'
                : row.selectedOptionIndex === null && (!row.matchingResults || row.matchingResults.every(m => !m.selectedMatch))
                ? 'Not answered'
                : 'Incorrect';

              return (
                <div
                  key={`${row.questionId}_${idx}`}
                  id={`review-q-${idx}`}
                  className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-3 items-start"
                >
                  {/* Moodle Question Info Sidebar */}
                  <div className={`p-3.5 rounded-xl border text-xs space-y-2 tabular-nums ${
                    darkMode ? 'bg-white/[0.03] border-white/10 text-gray-300' : 'bg-[#f8f9fa] border-[#dee2e6] text-gray-700'
                  }`}>
                    <div className="font-bold text-sm text-sky-600 dark:text-sky-400">
                      Question {idx + 1}
                    </div>
                    <div className={`font-semibold ${
                      row.isCorrect ? 'text-emerald-600 dark:text-emerald-400' : row.isPartial ? 'text-amber-500' : 'text-rose-500'
                    }`}>
                      {statusLabel}
                    </div>
                    <div className="text-[11px]">
                      Mark {marksEarned.toFixed(1)} out of {marksPossible.toFixed(1)}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleReviewFlag(row.questionId)}
                      className={`pt-1 flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
                        isFlagged ? 'text-rose-500' : 'text-sky-600 dark:text-sky-400 hover:underline'
                      }`}
                    >
                      <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-rose-500 text-rose-500' : ''}`} />
                      <span>{isFlagged ? 'Flagged' : 'Flag question'}</span>
                    </button>
                  </div>

                  {/* Right Stack: Blue Question Card + Peach Answer Feedback Card */}
                  <div className="space-y-2.5">
                    <div className={`p-5 rounded-xl border space-y-4 ${
                      darkMode
                        ? 'bg-sky-950/30 border-sky-500/25 text-gray-100'
                        : 'bg-[#e7f3f5] border-[#cce5ea] text-slate-900'
                    }`}>
                      <p className="text-sm sm:text-base font-medium leading-relaxed whitespace-pre-wrap">
                        {row.question}
                      </p>

                      {row.questionKind === 'matching' && Array.isArray(row.matchingResults) ? (
                        <div className="space-y-2">
                          {row.matchingResults.map((mr, mIdx) => (
                            <div
                              key={mIdx}
                              className="grid grid-cols-1 sm:grid-cols-[1fr_240px] gap-2 sm:gap-4 items-center p-2.5 rounded-lg bg-white/75 dark:bg-black/30 border border-black/10 dark:border-white/10 text-xs sm:text-sm"
                            >
                              <span className="font-medium">{mr.prompt}</span>
                              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded border bg-white dark:bg-[#0b131e] border-gray-300 dark:border-white/15">
                                <span className={mr.isCorrect ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-500 font-semibold'}>
                                  {mr.selectedMatch || 'Not selected'}
                                </span>
                                {mr.isCorrect ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : row.questionKind === 'true_false' ? (
                        <div className="space-y-2">
                          {(row.options && row.options.length > 0 ? row.options : ['True', 'False']).map((opt, oIdx) => {
                            const isStudentChoice = row.selectedOptionIndex === oIdx;
                            const isCorrectOpt = row.correctOptionIndex === oIdx;
                            return (
                              <div key={oIdx} className="flex items-center gap-2.5 text-xs sm:text-sm py-0.5">
                                <input type="radio" readOnly checked={isStudentChoice} className="accent-sky-600" />
                                <span className={isStudentChoice ? 'font-bold' : ''}>{opt}</span>
                                {isStudentChoice && isCorrectOpt && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                                {isStudentChoice && !isCorrectOpt && (
                                  <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : row.options && row.options.length > 0 ? (
                        <div className="space-y-2">
                          {row.options.map((opt, oIdx) => {
                            const isStudentChoice = row.selectedOptionIndex === oIdx;
                            const isCorrectOpt = row.correctOptionIndex === oIdx;
                            return (
                              <div key={oIdx} className="flex items-center gap-2.5 text-xs sm:text-sm py-0.5">
                                <input type="radio" readOnly checked={isStudentChoice} className="accent-sky-600" />
                                <span className="font-mono text-xs opacity-75">{String.fromCharCode(97 + oIdx)}.</span>
                                <span className={isStudentChoice ? 'font-bold' : ''}>{opt}</span>
                                {isStudentChoice && isCorrectOpt && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                                {isStudentChoice && !isCorrectOpt && (
                                  <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>

                    {/* Warm Peach Moodle Feedback Box */}
                    <div className={`p-4 rounded-xl border text-xs sm:text-sm space-y-1.5 ${
                      darkMode
                        ? 'bg-amber-950/30 border-amber-500/30 text-amber-200'
                        : 'bg-[#fcefdc] border-[#f2d6ae] text-[#7c4a15]'
                    }`}>
                      {row.explanation && (
                        <p className="leading-relaxed">{row.explanation}</p>
                      )}
                      <p className="font-semibold">
                        The correct answer is:{' '}
                        {row.questionKind === 'true_false'
                          ? `'${row.correctOptionText}'`
                          : row.correctOptionText}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Bottom Page Controls / Finish Review */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {!reviewShowAllPages ? (
                <>
                  <button
                    type="button"
                    disabled={safeRevPage === 0}
                    onClick={() => {
                      setReviewQuestionPage(prev => Math.max(0, prev - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-4 py-2 rounded-lg text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline disabled:opacity-30 cursor-pointer flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous page
                  </button>

                  {safeRevPage < rows.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewQuestionPage(prev => Math.min(rows.length - 1, prev + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      Next page <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReviewData(null)}
                      className="px-5 py-2.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Finish review
                    </button>
                  )}
                </>
              ) : (
                <div className="ml-auto">
                  <button
                    type="button"
                    onClick={() => setReviewData(null)}
                    className="px-5 py-2.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Finish review
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Quiz Navigation Grid */}
          <div className={`p-4 rounded-2xl border space-y-4 lg:sticky lg:top-4 ${
            darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-[#f8f9fa] border-gray-200'
          }`}>
            <div className="font-display font-bold text-sm border-b border-gray-500/15 pb-2">
              Quiz navigation
            </div>

            <div className="flex items-center gap-2.5 text-xs">
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold flex items-center justify-center shrink-0">
                {reviewInitials}
              </div>
              <span className="font-semibold truncate">{reviewUserName}</span>
            </div>

            <div className="grid grid-cols-6 gap-1.5 tabular-nums">
              {rows.map((r, idx) => {
                const isFlagged = reviewFlagged.includes(r.questionId);
                const isCurrent = !reviewShowAllPages && idx === safeRevPage;
                const statusStripClass = r.isCorrect
                  ? 'bg-emerald-600 text-white'
                  : r.isPartial
                  ? 'bg-amber-500 text-white'
                  : 'bg-rose-600 text-white';

                return (
                  <button
                    key={`${r.questionId}_nav_${idx}`}
                    type="button"
                    onClick={() => {
                      setReviewQuestionPage(idx);
                      if (reviewShowAllPages) {
                        document.getElementById(`review-q-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className={`relative h-10 rounded border text-[11px] font-bold flex flex-col items-center justify-between overflow-hidden cursor-pointer transition-all ${
                      isCurrent
                        ? 'ring-2 ring-slate-900 dark:ring-white border-slate-900 dark:border-white'
                        : darkMode
                        ? 'border-white/15 bg-black/30 text-gray-200'
                        : 'border-gray-300 bg-white text-gray-800'
                    }`}
                  >
                    {isFlagged && (
                      <span
                        className="absolute top-0 right-0 w-3 h-3 bg-rose-600"
                        style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }}
                        title="Flagged"
                      />
                    )}
                    <span className="pt-0.5 leading-none">{idx + 1}</span>
                    <span className={`w-full h-4 flex items-center justify-center ${statusStripClass}`}>
                      {r.isCorrect ? (
                        <Check className="w-2.5 h-2.5" />
                      ) : r.isPartial ? (
                        <span className="text-[9px] leading-none">~</span>
                      ) : (
                        <XCircle className="w-2.5 h-2.5" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-1 space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => setReviewShowAllPages(prev => !prev)}
                className="text-sky-600 dark:text-sky-400 hover:underline font-semibold cursor-pointer block text-left"
              >
                {reviewShowAllPages ? 'Show one page at a time' : 'Show all questions on one page'}
              </button>
              <button
                type="button"
                onClick={() => setReviewData(null)}
                className="w-full py-2.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
              >
                Finish review
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // 3. RP-STYLE ASSESSMENT LANDING & ATTEMPTS OVERVIEW PAGE
  // =========================================================
  const viewingExam = selectedExamId ? exams.find(e => e.id === selectedExamId) || null : null;

  if (viewingExam && subView === 'list') {
    const attempts = viewingExam.attempts || [];
    const maxAttempts = typeof viewingExam.maxAttempts === 'number' ? viewingExam.maxAttempts : (viewingExam.allowRetake ? 0 : 1);
    const attemptsUsed = viewingExam.attemptsUsed ?? attempts.length;
    const hasFinished = attemptsUsed > 0;
    const hasActiveSession = Boolean(viewingExam.activeSession && viewingExam.activeSession.status === 'active');
    const allowReview = viewingExam.allowReviewAfterSubmit !== false;
    const showScores = viewingExam.showResultsAfterSubmit !== false;
    const passGrade = viewingExam.passingScorePercent || 50;
    const finalGrade = viewingExam.finalGradePercent ?? null;
    const hasPassed = finalGrade !== null && finalGrade >= passGrade;
    const totalMarks = viewingExam.totalMarks || viewingExam.questionCount || 1;
    const attemptsExhausted = maxAttempts > 0 && attemptsUsed >= maxAttempts && !hasActiveSession;

    return (
      <div className="space-y-6 animate-fade-in text-left">
        {/* Status / Submit Banners */}
        {statusBanner && (
          <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            statusBanner.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
          }`}>
            <span>{statusBanner.text}</span>
            <button type="button" onClick={() => setStatusBanner(null)} className="text-xs font-bold underline cursor-pointer">Dismiss</button>
          </div>
        )}

        {completedBanner && (
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            completedBanner.autoSubmitted
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
          }`}>
            <div className="flex items-center gap-2 text-xs font-bold">
              <FileCheck2 className="w-4 h-4 shrink-0" />
              <span>
                {completedBanner.autoSubmitted
                  ? `Assessment "${completedBanner.examTitle}" auto-submitted (${completedBanner.reason}).`
                  : `Attempt recorded for "${completedBanner.examTitle}".`}
              </span>
            </div>
            <button type="button" onClick={() => setCompletedBanner(null)} className="text-xs underline cursor-pointer">Close</button>
          </div>
        )}

        {/* Main RP Assessment Overview Card */}
        <div className={`p-6 sm:p-8 rounded-3xl border space-y-6 ${
          darkMode ? 'bg-elegant-card border-white/10' : 'bg-white border-gray-200 shadow-sm'
        }`}>
          {/* Breadcrumb */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5 text-gray-400">
              <button
                type="button"
                onClick={() => { setSelectedExamId(null); setCompletedBanner(null); }}
                className="text-indigo-400 hover:underline font-bold cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> All Assessments
              </button>
              <span>/</span>
              <span>{viewingExam.category}</span>
              {viewingExam.unitTitle && (
                <>
                  <span>/</span>
                  <span>{viewingExam.unitTitle}</span>
                </>
              )}
              <span>/</span>
              <span className={darkMode ? 'text-gray-200 font-semibold' : 'text-gray-800 font-semibold'}>
                {viewingExam.title}
              </span>
            </div>

            {isAdmin && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEditExam(viewingExam)}
                  className="px-3 py-1.5 rounded-xl border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/15 font-bold cursor-pointer flex items-center gap-1"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit Settings
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenSubmissions(viewingExam)}
                  className="px-3 py-1.5 rounded-xl border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/15 font-bold cursor-pointer flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" /> Submissions ({viewingExam.submissionCount || 0})
                </button>
              </div>
            )}
          </div>

          {/* Assessment Icon + Title + Completion Badges */}
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <ClipboardList className="w-6 h-6" />
              </div>
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 uppercase">
                    {formatAssessmentTypeLabel(viewingExam.assessmentType)}
                  </span>
                  {viewingExam.unitTitle && (
                    <span className="px-2.5 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/25">
                      {viewingExam.unitTitle}
                    </span>
                  )}
                  {viewingExam.isLocked && (
                    <span className="px-2.5 py-0.5 rounded-md bg-red-500/15 text-red-400 border border-red-500/30 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight">
                  {viewingExam.title}
                </h1>
              </div>
            </div>

            {/* RP Completion Requirements Pills */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-500">
                Done: View
              </span>
              <span className={`px-3 py-1 rounded-lg border ${
                hasFinished
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                  : darkMode ? 'bg-white/5 border-white/10 text-gray-400' : 'bg-gray-100 border-gray-200 text-gray-600'
              }`}>
                {hasFinished ? 'Done: Make attempts (1)' : 'To do: Make attempts: 1'}
              </span>
              <span className={`px-3 py-1 rounded-lg border ${
                hasFinished && showScores
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                  : darkMode ? 'bg-white/5 border-white/10 text-gray-400' : 'bg-gray-100 border-gray-200 text-gray-600'
              }`}>
                {hasFinished ? 'Done: Receive a grade' : 'To do: Receive a grade'}
              </span>
              {hasFinished && showScores && finalGrade !== null && (
                <span className={`px-3 py-1 rounded-lg border ${
                  hasPassed
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                    : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                }`}>
                  {hasPassed ? 'Done: Receive a passing grade' : `Pass threshold: ${passGrade.toFixed(1)}/100.0`}
                </span>
              )}
            </div>

            {viewingExam.description && (
              <p className={`text-sm leading-relaxed ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                {viewingExam.description}
              </p>
            )}
          </div>

          {/* Opened / Closed Window Block */}
          <div className={`p-4 rounded-2xl border text-xs space-y-1.5 tabular-nums ${
            darkMode ? 'bg-black/25 border-white/10 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-700'
          }`}>
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <strong>Opened:</strong>
              <span>{formatRpDateTime(viewingExam.availableFrom || viewingExam.createdAt)}</span>
            </div>
            {viewingExam.availableUntil && (
              <div className="flex flex-wrap items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-rose-400" />
                <strong>Closed:</strong>
                <span>{formatRpDateTime(viewingExam.availableUntil)}</span>
              </div>
            )}
          </div>

          {/* CTA Button + Rules Metadata */}
          <div className={`p-5 rounded-2xl border space-y-4 ${
            darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-slate-50 border-slate-200'
          }`}>
            {/* Primary Action Area */}
            <div className="flex flex-wrap items-center gap-3">
              {viewingExam.hasAccessCode && !viewingExam.isLocked && (viewingExam.canAttempt || isAdmin) && (
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
                  <input
                    type="password"
                    value={pinInputs[viewingExam.id] || ''}
                    onChange={e => setPinInputs(prev => ({ ...prev, [viewingExam.id]: e.target.value }))}
                    placeholder="Access PIN..."
                    className={`px-3 py-2.5 rounded-xl border text-xs ${
                      darkMode ? 'bg-black/40 border-white/10 text-white' : 'bg-white border-gray-300'
                    }`}
                  />
                </div>
              )}

              {viewingExam.isLocked && !isAdmin ? (
                <span className="px-5 py-2.5 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 text-xs font-bold flex items-center gap-2">
                  <Lock className="w-4 h-4" /> Locked by Administrator
                </span>
              ) : viewingExam.isNotOpenedYet && !isAdmin ? (
                <span className="px-5 py-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-bold">
                  Not open yet (Opens {formatRpDateTime(viewingExam.availableFrom)})
                </span>
              ) : viewingExam.isDeadlinePassed && !isAdmin ? (
                <span className="px-5 py-2.5 rounded-xl bg-gray-500/15 text-gray-400 border border-gray-500/30 text-xs font-bold">
                  Assessment is closed
                </span>
              ) : attemptsExhausted && !isAdmin ? (
                <span className="px-5 py-2.5 rounded-xl bg-gray-500/15 text-gray-400 border border-gray-500/30 text-xs font-bold">
                  No more attempts are allowed ({attemptsUsed}/{maxAttempts} used)
                </span>
              ) : (
                <button
                  type="button"
                  disabled={startingExamId === viewingExam.id}
                  onClick={() => handleStartExam(viewingExam)}
                  className="px-6 py-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs sm:text-sm font-bold cursor-pointer shadow-md flex items-center gap-2 transition-all disabled:opacity-50"
                  id="btn-rp-start-or-reattempt"
                >
                  {hasActiveSession ? (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Continue attempt ({formatClock(viewingExam.remainingSeconds || 0)} left)</span>
                    </>
                  ) : hasFinished ? (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>
                        {startingExamId === viewingExam.id
                          ? 'Starting Re-attempt...'
                          : maxAttempts > 0
                          ? `Re-attempt quiz (${attemptsUsed} of ${maxAttempts} used)`
                          : 'Re-attempt quiz'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>{startingExamId === viewingExam.id ? 'Starting Attempt...' : 'Start attempt'}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* RP Rules Lines */}
            <div className="space-y-1 text-xs tabular-nums text-gray-400">
              <p>
                <strong className={darkMode ? 'text-gray-200' : 'text-gray-800'}>Attempts allowed:</strong>{' '}
                {maxAttempts === 0 ? 'Unlimited' : maxAttempts}
              </p>
              <p>
                <strong className={darkMode ? 'text-gray-200' : 'text-gray-800'}>Time limit:</strong>{' '}
                {formatDurationVerbose((viewingExam.durationMinutes || 30) * 60)} (timer cannot be paused once started)
              </p>
              <p>
                <strong className={darkMode ? 'text-gray-200' : 'text-gray-800'}>Grading method:</strong>{' '}
                {formatGradingMethodLabel(viewingExam.gradingMethod)}
              </p>
              <p>
                <strong className={darkMode ? 'text-gray-200' : 'text-gray-800'}>Grade to pass:</strong>{' '}
                {Number(passGrade).toFixed(1)} out of 100.0
              </p>
              {viewingExam.shuffleQuestions !== false && (
                <p className="text-[11px] flex items-center gap-1.5 text-indigo-400 pt-1">
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Questions are randomized individually per student for every attempt.</span>
                </p>
              )}
            </div>
          </div>

          {/* Summary of Previous Attempts */}
          {attempts.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display font-black text-base sm:text-lg">
                Summary of your previous attempts
              </h3>

              <div className="overflow-x-auto rounded-2xl border border-gray-500/20">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className={darkMode ? 'bg-black/40 text-gray-300' : 'bg-gray-100 text-gray-700'}>
                    <tr>
                      <th className="py-3 px-4 font-bold">Attempt</th>
                      <th className="py-3 px-4 font-bold">State</th>
                      {showScores && <th className="py-3 px-4 font-bold">Marks / {Number(totalMarks).toFixed(1)}</th>}
                      {showScores && <th className="py-3 px-4 font-bold">Grade / 100.0</th>}
                      <th className="py-3 px-4 font-bold text-right">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-500/15">
                    {attempts.map((att, idx) => {
                      const subId = att.id || '';
                      const attemptNum = att.attemptNumber || (idx + 1);
                      return (
                        <tr key={subId || idx} className={darkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-gray-50'}>
                          <td className="py-3.5 px-4 font-bold">Attempt {attemptNum}</td>
                          <td className="py-3.5 px-4 space-y-0.5">
                            <span className="font-bold block text-emerald-500">
                              Finished{att.autoSubmitted ? ` (${att.autoSubmitReason})` : ''}
                            </span>
                            <span className="text-[11px] text-gray-400 block">
                              Submitted {formatRpDateTime(att.submittedAt)}
                            </span>
                            {att.timeTakenSeconds !== undefined && (
                              <span className="text-[11px] text-gray-400 block">
                                Duration: {formatDurationVerbose(att.timeTakenSeconds)}
                              </span>
                            )}
                          </td>
                          {showScores && (
                            <td className="py-3.5 px-4 font-mono font-bold">
                              {typeof att.score === 'number' && typeof att.maxScore === 'number'
                                ? `${Number(att.score).toFixed(1)} / ${Number(att.maxScore).toFixed(1)}`
                                : '—'}
                            </td>
                          )}
                          {showScores && (
                            <td className="py-3.5 px-4 font-mono font-bold">
                              {typeof att.percentage === 'number' ? (
                                <span className={att.passed ? 'text-emerald-500' : 'text-rose-400'}>
                                  {Number(att.percentage).toFixed(1)}
                                </span>
                              ) : '—'}
                            </td>
                          )}
                          <td className="py-3.5 px-4 text-right">
                            {allowReview && subId ? (
                              <button
                                type="button"
                                disabled={loadingReviewId === subId}
                                onClick={() => handleOpenAttemptReview(viewingExam.id, subId)}
                                className="px-3.5 py-1.5 rounded-xl bg-sky-700/15 hover:bg-sky-700 text-sky-400 hover:text-white border border-sky-500/30 font-bold cursor-pointer transition-all"
                              >
                                {loadingReviewId === subId ? 'Loading...' : 'Review'}
                              </button>
                            ) : (
                              <span className="text-[11px] font-semibold text-gray-400 italic">
                                Review not permitted
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Final Grade Callout (matches RP Moodle "Your final grade for this quiz is ...") */}
              {showScores && finalGrade !== null && (
                <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                  hasPassed
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                }`}>
                  <div className="flex items-center gap-2.5 text-sm sm:text-base font-black tabular-nums">
                    <Award className="w-5 h-5 shrink-0" />
                    <span>
                      Your final grade for this assessment is {formatGradeNumber(finalGrade)}/100.0.
                    </span>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-lg bg-black/15">
                    {hasPassed ? 'Passed' : `Below Pass (${passGrade.toFixed(1)}%)`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================
  // 4. MAIN ASSESSMENTS HUB (ADMIN BUILDER + ASSESSMENTS LIST)
  // =========================================================
  const filteredExams = exams.filter(e => {
    const eType = e.assessmentType || 'exam';
    if (typeFilter !== 'all' && eType !== typeFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.unitTitle || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const builderTotalMarks = formQuestions.reduce((acc, q) => acc + (Number(q.marks) > 0 ? Number(q.marks) : 1), 0);

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Header Toolbar */}
      <div className={`p-5 rounded-3xl border flex flex-wrap items-center justify-between gap-4 ${
        darkMode ? 'bg-elegant-card border-white/10' : 'bg-white border-gray-200 shadow-sm'
      }`}>
        <div>
          <h2 className="font-display text-lg sm:text-xl font-black flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span>Course Exams, CATs & Topic Assessments</span>
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {isAdmin
              ? 'Prepare Exams, CATs, or Topic Formative Assessments with attempt limits, marks, per-student question shuffling, and review permissions.'
              : 'Open any published Exam, CAT, or Topic Assessment to check attempts, start the live non-pausable timer, and review your marks.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={fetchExams}
            className="px-3 py-2 rounded-xl border border-gray-500/25 text-xs font-bold hover:bg-white/5 cursor-pointer flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setSubView('list')}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  subView === 'list'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'border border-gray-500/25 text-gray-400 hover:text-white'
                }`}
              >
                All Assessments ({exams.length})
              </button>
              <button
                type="button"
                onClick={handleOpenAllSubmissions}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-600 hover:text-white cursor-pointer transition-all flex items-center gap-1.5"
              >
                <ClipboardList className="w-3.5 h-3.5" /> All Submitted Answers
              </button>
              <button
                type="button"
                onClick={() => {
                  resetBuilderForm();
                  setSubView('builder');
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 ${
                  subView === 'builder'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-indigo-600/15 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-600 hover:text-white'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> Prepare Assessment
              </button>
            </>
          )}
        </div>
      </div>

      {/* Status Banner */}
      {statusBanner && (
        <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
          statusBanner.type === 'error'
            ? 'bg-red-500/10 border-red-500/30 text-red-400'
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
        }`}>
          <span>{statusBanner.text}</span>
          <button type="button" onClick={() => setStatusBanner(null)} className="text-xs font-bold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* ADMIN ASSESSMENT BUILDER */}
      {isAdmin && subView === 'builder' ? (
        <form
          onSubmit={handleSaveOfficialExam}
          className={`p-6 rounded-3xl border space-y-6 ${
            darkMode ? 'bg-elegant-card border-white/10' : 'bg-white border-gray-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between border-b border-gray-500/20 pb-3">
            <h3 className="font-display text-base font-black">
              {editingExamId ? 'Edit Assessment & Grading Rules' : 'Prepare Exam, CAT, or Topic Formative Assessment'}
            </h3>
            <button
              type="button"
              onClick={() => { resetBuilderForm(); setSubView('list'); }}
              className="text-xs text-gray-400 hover:text-white cursor-pointer"
            >
              Cancel & Back
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5 lg:col-span-2">
              <label className="font-bold text-gray-400 block">Assessment Title *</label>
              <input
                type="text"
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
                placeholder="e.g., Topic Assessment 5 — Routing & VLANs"
                className={`w-full px-3.5 py-2.5 rounded-xl border ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Assessment Type</label>
              <select
                value={formAssessmentType}
                onChange={e => setFormAssessmentType(e.target.value as AssessmentType)}
                className={`w-full px-3.5 py-2.5 rounded-xl border font-bold ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <option value="formative">Topic / Formative Assessment</option>
                <option value="cat">CAT (Continuous Assessment Test)</option>
                <option value="exam">Official End-of-Module Exam</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Course / Subject Category</label>
              <select
                value={formCategory}
                onChange={e => setFormCategory(e.target.value as CategoryName)}
                className={`w-full px-3.5 py-2.5 rounded-xl border ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Attach to Course Note (Optional)</label>
              <select
                value={formDocId}
                onChange={e => setFormDocId(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <option value="">General Course Hub (No specific note)</option>
                {documents.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.category})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Topic / Unit / Learning Outcome (Optional)</label>
              <input
                type="text"
                value={formUnitTitle}
                onChange={e => setFormUnitTitle(e.target.value)}
                placeholder="e.g., Learning Outcome 2: Configure OSPF"
                className={`w-full px-3.5 py-2.5 rounded-xl border ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              />
            </div>

            <div className="space-y-1.5 md:col-span-2 lg:col-span-3">
              <label className="font-bold text-gray-400 block">Instructions / Summary (Visible on Assessment Page)</label>
              <textarea
                rows={2}
                value={formDescription}
                onChange={e => setFormDescription(e.target.value)}
                placeholder="Rules, syllabus topics covered, and attempt expectations..."
                className={`w-full px-3.5 py-2 rounded-xl border ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Time Limit (Minutes)</label>
              <input
                type="number"
                min={1}
                max={360}
                value={formDurationMinutes}
                onChange={e => setFormDurationMinutes(Math.max(1, Number(e.target.value) || 1))}
                className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Attempts Allowed (0 = Unlimited)</label>
              <select
                value={[0, 1, 2, 3, 5].includes(formMaxAttempts) ? String(formMaxAttempts) : 'custom'}
                onChange={e => {
                  const val = e.target.value;
                  if (val !== 'custom') setFormMaxAttempts(Number(val));
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <option value="1">1 attempt only</option>
                <option value="2">2 attempts</option>
                <option value="3">3 attempts</option>
                <option value="5">5 attempts</option>
                <option value="0">Unlimited attempts</option>
                {![0, 1, 2, 3, 5].includes(formMaxAttempts) && (
                  <option value="custom">{formMaxAttempts} attempts</option>
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Grading Method</label>
              <select
                value={formGradingMethod}
                onChange={e => setFormGradingMethod(e.target.value as GradingMethod)}
                className={`w-full px-3.5 py-2.5 rounded-xl border ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <option value="highest">Highest grade</option>
                <option value="latest">Latest attempt</option>
                <option value="average">Average grade</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Opened Date / Time (Optional)</label>
              <input
                type="datetime-local"
                value={formAvailableFrom}
                onChange={e => setFormAvailableFrom(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Closed Date / Time (Optional)</label>
              <input
                type="datetime-local"
                value={formAvailableUntil}
                onChange={e => setFormAvailableUntil(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Grade to Pass (out of 100.0)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={formPassingScore}
                onChange={e => setFormPassingScore(Math.max(1, Math.min(100, Number(e.target.value) || 50)))}
                className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-gray-400 block">Optional Unlock PIN / Code</label>
              <input
                type="text"
                value={formAccessCode}
                onChange={e => setFormAccessCode(e.target.value)}
                placeholder="Blank = open, or e.g. 4019"
                className={`w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-gray-50 border-gray-200'
                }`}
              />
            </div>
          </div>

          {/* RP Review, Shuffling & Proctoring Switches */}
          <div className={`p-4 rounded-2xl border space-y-3 text-xs ${
            darkMode ? 'bg-black/25 border-white/10' : 'bg-gray-50 border-gray-200'
          }`}>
            <h4 className="font-display font-bold text-sm flex items-center gap-2 text-indigo-400">
              <Lock className="w-4 h-4" />
              <span>Shuffling, Review Permissions & Security Locks</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formShuffleQuestions} onChange={e => setFormShuffleQuestions(e.target.checked)} className="accent-indigo-500" />
                <span><strong>Shuffle Questions per Student</strong> (different order per examinee)</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formShuffleOptions} onChange={e => setFormShuffleOptions(e.target.checked)} className="accent-indigo-500" />
                <span><strong>Shuffle Answer Options</strong></span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formAllowReview} onChange={e => setFormAllowReview(e.target.checked)} className="accent-emerald-500" />
                <span><strong>Allow Answer Review</strong> (unchecked = "Review not permitted")</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formShowResults} onChange={e => setFormShowResults(e.target.checked)} className="accent-emerald-500" />
                <span><strong>Show Marks &amp; Grade After Finish</strong></span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formIsPublished} onChange={e => setFormIsPublished(e.target.checked)} className="accent-emerald-500" />
                <span><strong>Publish Assessment</strong></span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formIsLocked} onChange={e => setFormIsLocked(e.target.checked)} className="accent-rose-500" />
                <span><strong>Lock Now</strong> (pause entry until unlocked)</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formPreventTabSwitch} onChange={e => setFormPreventTabSwitch(e.target.checked)} className="accent-rose-500" />
                <span><strong>Prevent Tab Switching</strong></span>
              </label>

              {formPreventTabSwitch && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-rose-500/25 bg-rose-500/5">
                  <span className="font-semibold">Max Tab Leaves:</span>
                  <select
                    value={formMaxTabSwitches}
                    onChange={e => setFormMaxTabSwitches(Number(e.target.value))}
                    className={`px-2 py-1 rounded-lg border font-mono ${
                      darkMode ? 'bg-black/40 border-white/15 text-white' : 'bg-white border-gray-300'
                    }`}
                  >
                    <option value={1}>1 (Instant Lock)</option>
                    <option value={2}>2 (1 Warning)</option>
                    <option value={3}>3 (2 Warnings)</option>
                  </select>
                </div>
              )}

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formPreventCopyPaste} onChange={e => setFormPreventCopyPaste(e.target.checked)} className="accent-amber-500" />
                <span><strong>Disable Copy, Cut, Paste</strong></span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formRequireFullscreen} onChange={e => setFormRequireFullscreen(e.target.checked)} className="accent-indigo-500" />
                <span><strong>Require Fullscreen</strong></span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-xl border border-gray-500/15">
                <input type="checkbox" checked={formHideAfterSubmitOrExpiry} onChange={e => setFormHideAfterSubmitOrExpiry(e.target.checked)} className="accent-amber-500" />
                <span><strong>Close Questions After Exhausted</strong></span>
              </label>
            </div>
          </div>

          {/* Optional AI Question Auto-Drafter */}
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
            darkMode ? 'bg-indigo-500/5 border-indigo-500/20' : 'bg-indigo-50 border-indigo-200'
          }`}>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span className="font-bold">AI Question Draft Helper:</span>
              <select
                value={aiDraftCount}
                onChange={e => setAiDraftCount(Number(e.target.value))}
                className={`px-2.5 py-1.5 rounded-xl border font-mono ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-white border-gray-300'
                }`}
              >
                {[3, 5, 10, 15, 20].map(n => <option key={n} value={n}>{n} Questions</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowBulkPasteModal(true)}
                className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <span>📋 Bulk Paste Exam Text</span>
              </button>
              <button
                type="button"
                disabled={aiDraftLoading}
                onClick={handleAiDraftQuestions}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiDraftLoading ? 'Drafting...' : 'Auto-Draft Questions to Edit'}</span>
              </button>
            </div>
          </div>

          {/* Bulk Paste Modal */}
          {showBulkPasteModal && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className={`w-full max-w-2xl p-6 rounded-3xl border space-y-4 shadow-2xl animate-fade-in ${
                darkMode ? 'bg-[#0e1622] border-white/15 text-white' : 'bg-white border-gray-200 text-gray-900'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-gray-500/20">
                  <h3 className="font-display font-black text-lg">Bulk Paste Exam Questions</h3>
                  <button
                    type="button"
                    onClick={() => setShowBulkPasteModal(false)}
                    className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-xs text-gray-400">
                  Paste your entire exam text below. The parser will automatically detect question numbers (e.g. 1., Q1), options (A, B, C, D), True/False, or Matching pairs (`Prompt &gt; Match`) and add them instantly!
                </p>
                <textarea
                  rows={10}
                  value={bulkPasteText}
                  onChange={e => setBulkPasteText(e.target.value)}
                  placeholder={`Example format:\n1. What is the default gateway?\nA. IP Router\nB. Switch\nC. Hub\nD. Bridge\nAnswer: A\n\n2. DHCP runs on UDP port 67. True or False?\nTrue\nFalse\nAnswer: True`}
                  className={`w-full p-3 rounded-xl border text-xs font-mono ${
                    darkMode ? 'bg-black/40 border-white/15 text-white' : 'bg-gray-50 border-gray-300'
                  }`}
                />
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkPasteModal(false)}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkParseQuestions}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shadow-md"
                  >
                    Parse & Add All Questions
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Questions Composer with Per-Question Marks */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display font-bold text-sm">
                Questions ({formQuestions.length}) • Total Marks:{' '}
                <span className="font-mono text-emerald-400">{builderTotalMarks.toFixed(1)}</span>
              </h4>
              <button
                type="button"
                onClick={() => setFormQuestions(prev => [...prev, createEmptyQuestion(prev.length + 1, formCategory)])}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>

            {formQuestions.map((q, qIdx) => {
              const qKind = q.questionKind || 'mcq';
              const pairs = q.matchingPairs && q.matchingPairs.length > 0
                ? q.matchingPairs
                : [{ prompt: '', match: '' }, { prompt: '', match: '' }];

              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-2xl border space-y-3 text-xs ${
                    darkMode ? 'bg-black/25 border-white/10' : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-indigo-400">QUESTION {qIdx + 1}</span>
                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={qKind}
                        onChange={e => {
                          const nextKind = e.target.value as QuestionKind;
                          setFormQuestions(prev => prev.map((item, i) => {
                            if (i !== qIdx) return item;
                            if (nextKind === 'true_false') {
                              return { ...item, questionKind: 'true_false', options: ['True', 'False'], answer: 0 };
                            }
                            if (nextKind === 'matching') {
                              const basePairs: MatchingPair[] =
                                item.matchingPairs && item.matchingPairs.length >= 2
                                  ? item.matchingPairs
                                  : [{ prompt: '', match: '' }, { prompt: '', match: '' }];
                              return { ...item, questionKind: 'matching', matchingPairs: basePairs };
                            }
                            return {
                              ...item,
                              questionKind: 'mcq',
                              options: item.options.length >= 4 ? item.options : ['', '', '', ''],
                              answer: 0
                            };
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-lg border font-bold ${
                          darkMode ? 'bg-black/40 border-white/15 text-white' : 'bg-white border-gray-300'
                        }`}
                      >
                        <option value="mcq">Multiple Choice (a–d)</option>
                        <option value="true_false">True / False</option>
                        <option value="matching">Matching Dropdowns</option>
                      </select>

                      <label className="flex items-center gap-1.5 font-mono text-gray-400">
                        <span>Marks:</span>
                        <input
                          type="number"
                          min={0.5}
                          max={100}
                          step={0.5}
                          value={q.marks ?? 1}
                          onChange={e => {
                            const val = Math.max(0.5, Number(e.target.value) || 1);
                            setFormQuestions(prev => prev.map((item, i) => i === qIdx ? { ...item, marks: val } : item));
                          }}
                          className={`w-16 px-2 py-1 rounded-lg border text-center font-bold ${
                            darkMode ? 'bg-black/40 border-white/15 text-white' : 'bg-white border-gray-300'
                          }`}
                        />
                      </label>
                      {formQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFormQuestions(prev => prev.filter((_, i) => i !== qIdx))}
                          className="text-red-400 hover:text-red-300 text-xs font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={q.question}
                    onChange={e => {
                      const val = e.target.value;
                      setFormQuestions(prev => prev.map((item, i) => i === qIdx ? { ...item, question: val } : item));
                    }}
                    placeholder={
                      qKind === 'matching'
                        ? 'e.g., Match each budgeting rule with what it recommends.'
                        : 'Enter question prompt...'
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-black/40 border-white/10 text-white' : 'bg-white border-gray-300'
                    }`}
                  />

                  {qKind === 'true_false' ? (
                    <div className="flex items-center gap-4 pt-1">
                      {['True', 'False'].map((tfOpt, tfIdx) => (
                        <label key={tfIdx} className="flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl border border-gray-500/20">
                          <input
                            type="radio"
                            name={`correct_tf_${q.id}`}
                            checked={q.answer === tfIdx}
                            onChange={() => setFormQuestions(prev => prev.map((item, i) => i === qIdx ? { ...item, options: ['True', 'False'], answer: tfIdx } : item))}
                            className="accent-emerald-500 cursor-pointer"
                          />
                          <span className={q.answer === tfIdx ? 'font-bold text-emerald-400' : ''}>{tfOpt} (Correct)</span>
                        </label>
                      ))}
                    </div>
                  ) : qKind === 'matching' ? (
                    <div className="space-y-2">
                      {pairs.map((pair, pIdx) => (
                        <div key={pIdx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center">
                          <input
                            type="text"
                            value={pair.prompt}
                            onChange={e => {
                              const val = e.target.value;
                              setFormQuestions(prev => prev.map((item, i) => {
                                if (i !== qIdx) return item;
                                const nextPairs = [...pairs];
                                nextPairs[pIdx] = { ...nextPairs[pIdx], prompt: val };
                                return { ...item, matchingPairs: nextPairs };
                              }));
                            }}
                            placeholder={`Left item ${pIdx + 1}`}
                            className={`px-3 py-1.5 rounded-xl border ${
                              darkMode ? 'bg-black/40 border-white/10 text-white' : 'bg-white border-gray-300'
                            }`}
                          />
                          <input
                            type="text"
                            value={pair.match}
                            onChange={e => {
                              const val = e.target.value;
                              setFormQuestions(prev => prev.map((item, i) => {
                                if (i !== qIdx) return item;
                                const nextPairs = [...pairs];
                                nextPairs[pIdx] = { ...nextPairs[pIdx], match: val };
                                return {
                                  ...item,
                                  matchingPairs: nextPairs,
                                  options: nextPairs.map(np => np.match).filter(Boolean)
                                };
                              }));
                            }}
                            placeholder={`Correct match ${pIdx + 1}`}
                            className="px-3 py-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/5"
                          />
                          {pairs.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setFormQuestions(prev => prev.map((item, i) => {
                                if (i !== qIdx) return item;
                                const nextPairs = pairs.filter((_, pi) => pi !== pIdx);
                                return { ...item, matchingPairs: nextPairs };
                              }))}
                              className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFormQuestions(prev => prev.map((item, i) => {
                          if (i !== qIdx) return item;
                          return { ...item, matchingPairs: [...pairs, { prompt: '', match: '' }] };
                        }))}
                        className="px-3 py-1 rounded-lg border border-indigo-500/30 text-indigo-400 font-bold cursor-pointer"
                      >
                        + Add Matching Pair
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct_${q.id}`}
                            checked={q.answer === oIdx}
                            onChange={() => setFormQuestions(prev => prev.map((item, i) => i === qIdx ? { ...item, answer: oIdx } : item))}
                            title="Mark as correct option"
                            className="accent-emerald-500 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={e => {
                              const val = e.target.value;
                              setFormQuestions(prev => prev.map((item, i) => {
                                if (i !== qIdx) return item;
                                const nextOpts = [...item.options];
                                nextOpts[oIdx] = val;
                                return { ...item, options: nextOpts };
                              }));
                            }}
                            placeholder={`Option ${String.fromCharCode(97 + oIdx)}`}
                            className={`flex-1 px-3 py-1.5 rounded-xl border ${
                              q.answer === oIdx
                                ? 'border-emerald-500/60 bg-emerald-500/5'
                                : darkMode ? 'bg-black/40 border-white/10 text-white' : 'bg-white border-gray-300'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <input
                    type="text"
                    value={q.explanation || ''}
                    onChange={e => {
                      const val = e.target.value;
                      setFormQuestions(prev => prev.map((item, i) => i === qIdx ? { ...item, explanation: val } : item));
                    }}
                    placeholder="Optional explanation / rationale shown in student Review..."
                    className={`w-full px-3 py-1.5 rounded-xl border text-[11px] ${
                      darkMode ? 'bg-black/30 border-white/10 text-gray-300' : 'bg-white border-gray-200 text-gray-700'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={savingExam}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shadow-lg disabled:opacity-50"
            >
              {savingExam ? 'Saving Assessment...' : editingExamId ? 'Save Changes & Sync Rules' : 'Save & Publish Assessment'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Filter Pills & Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              {[
                { id: 'all', label: 'All Types' },
                { id: 'formative', label: 'Topic / Formative' },
                { id: 'cat', label: 'CATs' },
                { id: 'exam', label: 'Official Exams' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id as any)}
                  className={`px-3.5 py-2 rounded-xl border transition-all cursor-pointer ${
                    typeFilter === tab.id
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                      : darkMode
                      ? 'bg-white/5 border-white/10 text-gray-300 hover:text-white'
                      : 'bg-white border-gray-200 text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search assessment or topic..."
                className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-black/30 border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900'
                }`}
              />
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-xs text-gray-400">Loading assessments...</div>
          ) : filteredExams.length === 0 ? (
            <div className={`p-12 rounded-3xl border text-center space-y-3 ${
              darkMode ? 'bg-elegant-card border-white/10' : 'bg-white border-gray-200'
            }`}>
              <Lock className="w-8 h-8 text-gray-500 mx-auto" />
              <h3 className="font-display font-bold text-base">No Published Assessments Found</h3>
              <p className="text-xs text-gray-400 max-w-md mx-auto">
                {isAdmin
                  ? 'Click "Prepare Assessment" above to create an Exam, CAT, or Topic Formative Assessment.'
                  : 'Your instructor has not published assessments in this filter yet.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredExams.map(exam => {
                const qCount = exam.questionCount || exam.questions?.length || 0;
                const maxAtt = typeof exam.maxAttempts === 'number' ? exam.maxAttempts : (exam.allowRetake ? 0 : 1);
                const attUsed = exam.attemptsUsed ?? (exam.attempts?.length || 0);
                const hasActive = Boolean(exam.activeSession && exam.activeSession.status === 'active');

                return (
                  <div
                    key={exam.id}
                    className={`p-5 rounded-3xl border space-y-4 flex flex-col justify-between ${
                      darkMode ? 'bg-elegant-card border-white/10' : 'bg-white border-gray-200 shadow-sm'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/30 uppercase">
                            {exam.assessmentType === 'cat' ? 'CAT' : exam.assessmentType === 'formative' ? 'Formative' : 'Exam'}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                            {exam.category}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {!exam.isPublished && (
                            <span className="px-2 py-0.5 rounded-md bg-gray-500/20 text-gray-300">Draft</span>
                          )}
                          {exam.isLocked ? (
                            <span className="px-2 py-0.5 rounded-md bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center gap-1">
                              <Unlock className="w-3 h-3" /> Open
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-display font-black text-base">{exam.title}</h3>
                        {exam.unitTitle && (
                          <p className="text-[11px] text-sky-400 font-semibold mt-0.5 flex items-center gap-1">
                            <BookOpen className="w-3 h-3" /> {exam.unitTitle}
                          </p>
                        )}
                        {exam.description && (
                          <p className="text-xs text-gray-400 mt-1 line-clamp-2">{exam.description}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-gray-400 tabular-nums">
                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-emerald-400" /> {exam.durationMinutes} min</span>
                        <span>•</span>
                        <span>{qCount} Qs</span>
                        <span>•</span>
                        <span>Attempts: {attUsed}{maxAtt > 0 ? `/${maxAtt}` : ' (∞)'}</span>
                        {exam.showResultsAfterSubmit && exam.finalGradePercent !== null && exam.finalGradePercent !== undefined && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-500 font-bold">
                              Grade: {formatGradeNumber(exam.finalGradePercent)}/100.0
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Footer Action Row */}
                    {isAdmin ? (
                      <div className="pt-3 border-t border-gray-500/20 space-y-3">
                        {confirmDeleteId === exam.id && (
                          <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between text-xs text-red-300">
                            <span>Delete "{exam.title}" permanently?</span>
                            <div className="flex items-center gap-2">
                              <button type="button" onClick={() => handleDeleteExam(exam.id)} className="px-2.5 py-1 rounded bg-red-600 text-white font-bold cursor-pointer">Delete</button>
                              <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-2 py-1 rounded bg-white/10 cursor-pointer">Cancel</button>
                            </div>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => setSelectedExamId(exam.id)}
                            className="px-3.5 py-1.5 rounded-xl font-bold bg-sky-700 hover:bg-sky-600 text-white cursor-pointer flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Open NIT View
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleExamField(exam, 'isLocked')}
                            className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer flex items-center gap-1 ${
                              exam.isLocked
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                                : 'bg-red-500/15 border-red-500/30 text-red-400'
                            }`}
                          >
                            {exam.isLocked ? <><Unlock className="w-3.5 h-3.5" /> Unlock</> : <><Lock className="w-3.5 h-3.5" /> Lock</>}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleEditExam(exam)}
                            className="px-3 py-1.5 rounded-xl font-bold border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/15 cursor-pointer flex items-center gap-1"
                          >
                            <Edit className="w-3.5 h-3.5" /> Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenSubmissions(exam)}
                            className="px-3 py-1.5 rounded-xl font-bold border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/15 cursor-pointer flex items-center gap-1"
                          >
                            <Users className="w-3.5 h-3.5" /> Submissions ({exam.submissionCount || 0})
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(exam.id)}
                            className="ml-auto px-2.5 py-1.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/20 cursor-pointer"
                            title="Delete Assessment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-gray-500/20 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold">
                          {exam.hasSubmitted ? (
                            <span className="text-emerald-500 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {attUsed} Attempt{attUsed === 1 ? '' : 's'} Recorded
                            </span>
                          ) : hasActive ? (
                            <span className="text-amber-400">Attempt in progress</span>
                          ) : (
                            <span className="text-gray-400">Not attempted yet</span>
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedExamId(exam.id);
                            setCompletedBanner(null);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-sm"
                        >
                          <span>
                            {hasActive
                              ? 'Continue / View'
                              : exam.hasSubmitted && exam.canAttempt
                              ? 'Attempts & Re-attempt'
                              : exam.hasSubmitted
                              ? 'View Grade & Review'
                              : 'Open Assessment'}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ADMIN SUBMISSIONS & VIOLATION INSPECTOR MODAL */}
      {submissionsModalExam && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-3xl max-h-[85vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
            darkMode ? 'bg-[#0f1722] border-white/10 text-gray-100' : 'bg-white border-gray-200 text-gray-900'
          }`}>
            <div className="p-5 border-b border-gray-500/20 flex items-center justify-between">
              <div>
                <h3 className="font-display font-black text-base">
                  Student Attempts: {submissionsModalExam.title}
                </h3>
                <p className="text-xs text-gray-400">
                  Attempt numbers, weighted marks, grades out of 100.0, and tab-switch tracking
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmissionsModalExam(null)}
                className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {loadingSubmissions ? (
                <p className="text-xs text-gray-400 text-center py-8">Loading submissions...</p>
              ) : examSubmissions.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-8">No student has submitted this assessment yet.</p>
              ) : (
                examSubmissions.map(sub => {
                  const answerRows = resolveAnswerRows(sub, submissionsModalExam);
                  const isExpanded = expandedSubId === sub.id;
                  return (
                    <div
                      key={sub.id}
                      className={`p-4 rounded-2xl border space-y-3 text-xs ${
                        darkMode ? 'bg-black/30 border-white/10' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="font-bold text-sm">
                            {sub.username} {sub.userEmail ? <span className="text-gray-400 font-normal text-xs">({sub.userEmail})</span> : null}
                            <span className="ml-2 text-[11px] font-mono text-indigo-400">Attempt {sub.attemptNumber || 1}</span>
                          </div>
                          <div className="text-[11px] font-mono text-gray-400 flex flex-wrap gap-2">
                            <span>Submitted: {new Date(sub.submittedAt).toLocaleString()}</span>
                            <span>• Duration: {formatDurationVerbose(sub.timeTakenSeconds)}</span>
                            <span>• Tab Switches: <strong className={sub.tabSwitchCount > 0 ? 'text-rose-400' : 'text-emerald-400'}>{sub.tabSwitchCount}</strong></span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-3 py-1.5 rounded-xl font-mono font-black tabular-nums ${
                            sub.passed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                          }`}>
                            {Number(sub.score).toFixed(1)}/{Number(sub.maxScore).toFixed(1)} ({Number(sub.percentage).toFixed(1)}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                            className="px-3 py-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold cursor-pointer flex items-center gap-1"
                          >
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            <span>{isExpanded ? 'Hide Answers' : `View Answers (${answerRows.length})`}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetSubmission(submissionsModalExam.id, sub.id)}
                            className="px-3 py-1.5 rounded-xl border border-amber-500/30 text-amber-400 hover:bg-amber-500/15 text-xs font-bold cursor-pointer"
                            title="Delete this attempt record"
                          >
                            Delete Attempt
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-3 border-t border-gray-500/20 space-y-2">
                          {answerRows.length === 0 ? (
                            <p className="text-xs text-gray-400">No question answers were recorded for this attempt.</p>
                          ) : (
                            answerRows.map((ans, qIdx) => (
                              <div
                                key={`${sub.id}_${ans.questionId}_${qIdx}`}
                                className={`p-3 rounded-xl border space-y-1.5 ${
                                  ans.isCorrect
                                    ? 'bg-emerald-500/5 border-emerald-500/25'
                                    : ans.isPartial
                                    ? 'bg-amber-500/5 border-amber-500/25'
                                    : 'bg-rose-500/5 border-rose-500/25'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="font-bold text-xs">
                                    Q{qIdx + 1}. {ans.question}
                                  </p>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                                    ans.isCorrect
                                      ? 'bg-emerald-500/20 text-emerald-400'
                                      : ans.isPartial
                                      ? 'bg-amber-500/20 text-amber-400'
                                      : 'bg-rose-500/20 text-rose-400'
                                  }`}>
                                    {typeof ans.marksEarned === 'number' ? `${ans.marksEarned}/${ans.marksPossible ?? 1} • ` : ''}
                                    {ans.isCorrect ? 'Correct' : ans.isPartial ? 'Partial' : 'Incorrect'}
                                  </span>
                                </div>
                                <div className="text-[11px] flex flex-wrap gap-x-4 gap-y-1">
                                  <span>
                                    Student Answer:{' '}
                                    <strong className={ans.isCorrect ? 'text-emerald-400' : ans.isPartial ? 'text-amber-400' : 'text-rose-400'}>
                                      {ans.questionKind !== 'matching' && ans.questionKind !== 'true_false' && ans.selectedOptionIndex !== null
                                        ? `${String.fromCharCode(65 + ans.selectedOptionIndex)}. `
                                        : ''}
                                      {ans.selectedOptionText}
                                    </strong>
                                  </span>
                                  {!ans.isCorrect && (
                                    <span>
                                      Correct Answer:{' '}
                                      <strong className="text-emerald-400">
                                        {ans.questionKind !== 'matching' && ans.questionKind !== 'true_false'
                                          ? `${String.fromCharCode(65 + ans.correctOptionIndex)}. `
                                          : ''}
                                        {ans.correctOptionText}
                                      </strong>
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN ALL SUBMITTED ANSWERS MODAL */}
      {allSubmissionsOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-4xl max-h-[88vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
            darkMode ? 'bg-[#0f1722] border-white/10 text-gray-100' : 'bg-white border-gray-200 text-gray-900'
          }`}>
            <div className="p-5 border-b border-gray-500/20 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-black text-base flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-emerald-400" />
                  <span>All Submitted Student Answers</span>
                </h3>
                <p className="text-xs text-gray-400">
                  Every attempt submitted across Official Exams, CATs, Topic Assessments &amp; Practice Quizzes.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenAllSubmissions}
                  className="px-3 py-1.5 rounded-xl border border-gray-500/25 text-xs font-bold cursor-pointer"
                >
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setAllSubmissionsOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {loadingAllSubmissions ? (
                <p className="text-xs text-gray-400 text-center py-8">Loading all student answers...</p>
              ) : allSubmissions.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-8">No student answers submitted yet.</p>
              ) : (
                allSubmissions.map(sub => {
                  const matchedExam = exams.find(e => e.id === sub.examId) || null;
                  const answerRows = resolveAnswerRows(sub, matchedExam);
                  const isExpanded = expandedAllSubId === sub.id;
                  return (
                    <div
                      key={sub.id}
                      className={`p-4 rounded-2xl border space-y-3 text-xs ${
                        darkMode ? 'bg-black/30 border-white/10' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              sub.sourceType === 'practice_quiz'
                                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                                : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            }`}>
                              {sub.sourceType === 'practice_quiz' ? 'Practice Quiz' : formatAssessmentTypeLabel(sub.assessmentType)}
                            </span>
                            <span className="font-bold text-sm">{sub.examTitle}</span>
                            {sub.attemptNumber && (
                              <span className="text-[11px] font-mono text-indigo-400">Attempt {sub.attemptNumber}</span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-gray-400 flex flex-wrap gap-2">
                            <span className="text-gray-200 font-semibold">
                              {sub.username} {sub.userEmail ? `(${sub.userEmail})` : ''}
                            </span>
                            <span>• {new Date(sub.submittedAt).toLocaleString()}</span>
                            <span>• Mode: {sub.autoSubmitted ? `Auto (${sub.autoSubmitReason})` : 'Manual'}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-3 py-1.5 rounded-xl font-mono font-black tabular-nums ${
                            sub.passed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                          }`}>
                            {Number(sub.score).toFixed(1)}/{Number(sub.maxScore).toFixed(1)} ({Number(sub.percentage).toFixed(1)}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedAllSubId(isExpanded ? null : sub.id)}
                            className="px-3 py-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold cursor-pointer flex items-center gap-1"
                          >
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            <span>{isExpanded ? 'Hide Answers' : `Inspect Answers (${answerRows.length})`}</span>
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-3 border-t border-gray-500/20 space-y-2">
                          {answerRows.map((ans, qIdx) => (
                            <div
                              key={`${sub.id}_all_${ans.questionId}_${qIdx}`}
                              className={`p-3 rounded-xl border space-y-1 ${
                                ans.isCorrect
                                  ? 'bg-emerald-500/5 border-emerald-500/25'
                                  : ans.isPartial
                                  ? 'bg-amber-500/5 border-amber-500/25'
                                  : 'bg-rose-500/5 border-rose-500/25'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-bold text-xs">Q{qIdx + 1}. {ans.question}</p>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                                  ans.isCorrect
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : ans.isPartial
                                    ? 'bg-amber-500/20 text-amber-400'
                                    : 'bg-rose-500/20 text-rose-400'
                                }`}>
                                  {ans.isCorrect ? 'Correct' : ans.isPartial ? 'Partial' : 'Incorrect'}
                                </span>
                              </div>
                              <div className="text-[11px] flex flex-wrap gap-x-4 gap-y-1">
                                <span>
                                  Student Answer:{' '}
                                  <strong className={ans.isCorrect ? 'text-emerald-400' : ans.isPartial ? 'text-amber-400' : 'text-rose-400'}>
                                    {ans.questionKind !== 'matching' && ans.questionKind !== 'true_false' && ans.selectedOptionIndex !== null
                                      ? `${String.fromCharCode(65 + ans.selectedOptionIndex)}. `
                                      : ''}
                                    {ans.selectedOptionText}
                                  </strong>
                                </span>
                                {!ans.isCorrect && (
                                  <span>
                                    Correct Answer:{' '}
                                    <strong className="text-emerald-400">
                                      {ans.questionKind !== 'matching' && ans.questionKind !== 'true_false'
                                        ? `${String.fromCharCode(65 + ans.correctOptionIndex)}. `
                                        : ''}
                                      {ans.correctOptionText}
                                    </strong>
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
