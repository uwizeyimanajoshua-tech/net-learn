import React, { useState, useEffect } from 'react';
import { 
  Sparkles, BookOpen, Brain, GraduationCap, Layers, MessageSquare, 
  Shield, LogOut, LayoutGrid, Sun, Moon, AlertCircle, FileText, 
  Menu, X, Landmark, ChevronDown, ChevronRight, Bookmark, Play, HelpCircle,
  Terminal, Code2
} from 'lucide-react';
import AuthModal, { GoogleIcon } from './components/AuthModal.js';
import Dashboard from './components/Dashboard.js';
import DocumentViewer from './components/DocumentViewer.js';
import AIChat from './components/AIChat.js';
import TeacherPanel from './components/TeacherPanel.js';
import ExamSimulator from './components/ExamSimulator.js';
import FlashcardsViewer from './components/FlashcardsViewer.js';
import AdminAnalytics from './components/AdminAnalytics.js';
import CommunityForum from './components/CommunityForum.js';
import CertificatesShowcase from './components/CertificatesShowcase.js';
import AboutUs from './components/AboutUs.js';
import LinuxSimulator from './components/LinuxSimulator.js';
import PythonSimulator from './components/PythonSimulator.js';
import CProgrammingIDE from './components/CProgrammingIDE.js';
import VideoLectures from './components/VideoLectures.js';
import { collection, getDocs } from 'firebase/firestore';
import { db as firestoreDb, ensureFirestoreOnline, handleFirestoreError, OperationType, signOutFirebase } from './firebase.js';
import { Document, StudentProgress, CategoryName, CATEGORIES } from './types.js';
import { SIDEBAR_CATEGORIES } from './data/chapters.js';
import joshnetLogo from './assets/images/joshnet_logo.png';
import SplashLoader from './components/SplashLoader.js';
import {
  GUEST_USER,
  GUEST_TOKEN,
  getStoredSession,
  saveSession,
  clearSessionAndCookies,
  isExplicitlyLoggedOut
} from './utils/session.js';

export default function App() {
  const darkMode = false;
  const [initialSession] = useState(() => getStoredSession());
  const [user, setUser] = useState<any>(() => initialSession.user);
  const [token, setToken] = useState<string>(() => initialSession.token);
  const [showAuthOverlay, setShowAuthOverlay] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'google' | 'standard'>('google');
  const [showSplash, setShowSplash] = useState(false);
  
  // Navigation
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Scoping triggers
  const [navFilterCategory, setNavFilterCategory] = useState<CategoryName | undefined>(undefined);
  const [navFilterDocId, setNavFilterDocId] = useState<string | undefined>(undefined);
  const [navSearchQuery, setNavSearchQuery] = useState<string | undefined>(undefined);
  const [navFilterExamId, setNavFilterExamId] = useState<string | undefined>(undefined);

  // Collapsible left sidebar states
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    'Networking': true,
    'Linux': false
  });

  // Core Datasets synced from DB
  const [documents, setDocuments] = useState<Document[]>([]);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isReadingDocument, setIsReadingDocument] = useState(false);

  // Sync effect for light/dark mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Ensure that when app is opened or refreshed, it reads URL search params and syncs with history
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      const catParam = params.get('category');
      const docParam = params.get('docId');
      const searchParam = params.get('search');
      const examParam = params.get('examId');

      if (tabParam) {
        setActiveTab(tabParam);
      } else if (examParam) {
        setActiveTab('exams');
      } else if (docParam || catParam) {
        setActiveTab('documents');
      }

      if (catParam) setNavFilterCategory(catParam as CategoryName);
      if (docParam) setNavFilterDocId(docParam);
      if (searchParam) setNavSearchQuery(searchParam);
      if (examParam) setNavFilterExamId(examParam);
    } catch (e) {
      console.warn('URL params init notice:', e);
    }

    const handlePopState = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const t = params.get('tab') || 'dashboard';
        const c = params.get('category');
        const d = params.get('docId');
        const s = params.get('search');
        const ex = params.get('examId');
        setActiveTab(t);
        setNavFilterCategory(c ? (c as CategoryName) : undefined);
        setNavFilterDocId(d || undefined);
        setNavSearchQuery(s || undefined);
        setNavFilterExamId(ex || undefined);
      } catch (err) {
        console.warn('PopState notice:', err);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync server session cookie on boot (respecting explicit logout)
  useEffect(() => {
    if (isExplicitlyLoggedOut()) {
      clearSessionAndCookies();
      fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
      return;
    }

    if (!initialSession.isAuthenticated) {
      fetch('/api/auth/session', { credentials: 'include', cache: 'no-store' })
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          if (data?.authenticated && data.user && data.user.id !== GUEST_USER.id && !isExplicitlyLoggedOut()) {
            const restoredToken = data.token || `jwt_${data.user.id}`;
            saveSession(data.user, restoredToken);
            setUser(data.user);
            setToken(restoredToken);
          }
        })
        .catch(() => {});
    }
  }, [initialSession.isAuthenticated]);

  // When active tab, category, or document changes, update title, meta description, and canonical URL dynamically for SEO
  useEffect(() => {
    let pageTitle = 'JoshNet Elearning | JoshNet Learning Platform';
    let pageDesc = 'JoshNet Elearning (JoshNet Learning), founded by Uwizeyimana Joshua, is a Networking and Internet Technology platform with course notes, virtual labs, and exams.';

    const matchedDoc = navFilterDocId ? documents.find(d => d.id === navFilterDocId) : null;

    if (matchedDoc) {
      pageTitle = `${matchedDoc.name} – ${matchedDoc.category} | JoshNet Elearning`;
      pageDesc = `Study ${matchedDoc.name} in ${matchedDoc.category} on JoshNet Elearning (JoshNet Learning), founded by Uwizeyimana Joshua. Interactive notes, code labs, and practice exams.`;
    } else if (navFilterCategory) {
      pageTitle = `${navFilterCategory} Notes & Labs | JoshNet Elearning`;
      pageDesc = `Explore comprehensive ${navFilterCategory} notes and practical labs for Networking and Internet Technology on JoshNet Elearning (JoshNet Learning).`;
    } else {
      const titles: Record<string, { title: string; desc: string }> = {
        dashboard: {
          title: 'JoshNet Elearning | JoshNet Learning Platform',
          desc: 'JoshNet Elearning (JoshNet Learning), founded by Uwizeyimana Joshua, offers Networking, Wide Area Network, Linux, Windows Server, Cyber Security, C, and Python labs.'
        },
        c_ide: {
          title: 'C Programming IDE & GCC Compiler | JoshNet Elearning',
          desc: 'Online C development environment on JoshNet Elearning (JoshNet Learning) with native GCC compiler, assembly view, and systems programming labs.'
        },
        documents: {
          title: 'Curriculum & Notes Library | JoshNet Elearning',
          desc: `Browse ${CATEGORIES.length} Networking and Internet Technology domains, course notes, and practice exercises on JoshNet Elearning (JoshNet Learning).`
        },
        exams: {
          title: 'Official Timed Exams & Practice | JoshNet Elearning',
          desc: 'Take official timed and locked assessments and CCNA/Linux certification quizzes on JoshNet Elearning (JoshNet Learning).'
        },
        ai_chat: {
          title: 'Technical AI Tutor & Mentorship | JoshNet Elearning',
          desc: 'Consult your intelligent AI technical tutor on JoshNet Elearning (JoshNet Learning) grounded in Networking and Internet Technology courses.'
        },
        linux_sim: {
          title: 'Linux OS Terminal Simulator | JoshNet Elearning',
          desc: 'Interactive Ubuntu Linux bash terminal simulator on JoshNet Elearning (JoshNet Learning) with real command execution and system diagnostics.'
        },
        python_sim: {
          title: 'Python 3 & Machine Learning Lab | JoshNet Elearning',
          desc: 'Write and run Python 3 scripts with NumPy and train machine learning models on JoshNet Elearning (JoshNet Learning).'
        },
        flashcards: {
          title: 'Technical Flashcards & Recall Deck | JoshNet Elearning',
          desc: 'Master Networking and Internet Technology concepts with interactive study flashcards on JoshNet Elearning (JoshNet Learning).'
        },
        videos: {
          title: 'Video Tutorials & Practical Labs | JoshNet Elearning',
          desc: 'Watch technical video tutorials and systems engineering tutorials on JoshNet Elearning (JoshNet Learning).'
        },
        community: {
          title: 'Student Community Forum | JoshNet Elearning',
          desc: 'Collaborate with Networking and Internet Technology students and instructors on JoshNet Elearning (JoshNet Learning).'
        },
        certificates: {
          title: 'Verified Course Certificates | JoshNet Elearning',
          desc: 'Verify student achievements and JoshNet Elearning credentials founded by Uwizeyimana Joshua.'
        },
        about: {
          title: 'About JoshNet Elearning | JoshNet Learning',
          desc: 'Learn about JoshNet Elearning (JoshNet Learning), founded by Uwizeyimana Joshua for Networking and Internet Technology learners.'
        },
        admin: {
          title: 'Administrator Portal | JoshNet Elearning',
          desc: 'Administrative controls for course materials, exams, and analytics on JoshNet Elearning.'
        }
      };

      if (titles[activeTab]) {
        pageTitle = titles[activeTab].title;
        pageDesc = titles[activeTab].desc;
      }
    }

    document.title = pageTitle;

    // Update meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', pageDesc);
    }

    // Construct clean canonical URL (origin + allowed route params, without search noise)
    const canonicalOrigin = window.location.hostname.includes('localhost')
      ? window.location.origin
      : 'https://net-learn-psi.vercel.app';
    const currentParams = new URLSearchParams(window.location.search);
    const cleanParams = new URLSearchParams();
    const tabParam = currentParams.get('tab');
    const catParam = currentParams.get('category');
    const docParam = currentParams.get('docId');
    if (tabParam && tabParam !== 'dashboard') cleanParams.set('tab', tabParam);
    if (catParam) cleanParams.set('category', catParam);
    if (docParam) cleanParams.set('docId', docParam);
    const cleanQuery = cleanParams.toString();
    const canonicalUrl = `${canonicalOrigin}/${cleanQuery ? `?${cleanQuery}` : ''}`;

    // Update OpenGraph tags
    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', pageTitle);

    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', pageDesc);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);

    // Update Twitter tags
    let twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) twTitle.setAttribute('content', pageTitle);

    let twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) twDesc.setAttribute('content', pageDesc);

    // Update Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', canonicalUrl);
    }
  }, [activeTab, navFilterCategory, navFilterDocId, documents]);

  // When active tab changes, scroll back to the top smoothly and reset reading state
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    if (activeTab !== 'documents') {
      setIsReadingDocument(false);
    }
  }, [activeTab]);

  // Load documents and progress when user is authenticated
  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    setDocumentsError(null);
    let loadedDocs: Document[] | null = null;

    try {
      // Primary: Fetch lightweight document catalog from API
      const docRes = await fetch('/api/documents', { cache: 'no-store' });
      if (docRes.ok) {
        const docText = await docRes.text();
        const docData = JSON.parse(docText);
        if (docData && Array.isArray(docData.documents)) {
          loadedDocs = docData.documents;
        }
      }
    } catch (apiErr) {
      console.warn('API /api/documents failed, falling back to Firestore:', apiErr);
    }

    // Fallback: Direct Firebase Firestore read if API returned error or unavailable
    if (!loadedDocs) {
      try {
        const isOnline = await ensureFirestoreOnline();
        if (isOnline) {
          const snapshot = await Promise.race([
            getDocs(collection(firestoreDb, 'documents')),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Firestore fetch timeout')), 6000))
          ]);
          const fsDocs: Document[] = [];
          snapshot.forEach(docSnap => {
            fsDocs.push(docSnap.data() as Document);
          });
          loadedDocs = fsDocs;
        }
      } catch (fsErr: any) {
        try {
          handleFirestoreError(fsErr, OperationType.GET, 'documents');
        } catch (handledErr: any) {
          console.error('Firestore fallback failed:', handledErr);
        }
        setDocumentsError('Unable to reach document service. Please click Retry.');
      }
    }

    if (loadedDocs) {
      setDocuments(loadedDocs);
    }

    try {
      // Fetch student progress
      if (user?.id) {
        const progressRes = await fetch(`/api/student/progress?userId=${user.id}`, { cache: 'no-store' });
        if (progressRes.ok) {
          const progressText = await progressRes.text();
          try {
            const progressData = JSON.parse(progressText);
            if (progressData && progressData.progress) {
              setProgress(progressData.progress);
            }
          } catch (jsonErr) {
            console.warn('Could not parse student progress JSON:', jsonErr);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching student progress:', err);
    }
  };

  const handleAuthSuccess = (userData: any, userToken: string) => {
    saveSession(userData, userToken);
    setUser(userData);
    setToken(userToken);
    setShowAuthOverlay(false);
    if (userData.role === 'admin') {
      setActiveTab('admin');
    } else {
      setActiveTab('dashboard');
    }
  };

  const handleLogout = async () => {
    clearSessionAndCookies();
    setUser(GUEST_USER);
    setToken(GUEST_TOKEN);
    setProgress(null);
    setShowAuthOverlay(false);
    setMobileMenuOpen(false);
    setActiveTab('dashboard');
    await Promise.allSettled([
      signOutFirebase(),
      fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    ]);
  };

  const handleToggleBookmark = async (docId: string) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/documents/${docId}/bookmark`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      const data = await res.json();
      if (res.ok) {
        setDocuments(prev => prev.map(d => d.id === docId ? { ...d, bookmarks: data.document?.bookmarks || data.bookmarks || [] } : d));
      }
    } catch (err) {
      console.error('Bookmark toggle issue:', err);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user?.id || '',
          'x-user-role': user?.role || '',
          'x-user-email': user?.email || ''
        },
        body: JSON.stringify({ userId: user?.id })
      });
      if (res.ok) {
        setDocuments(prev => prev.filter(d => d.id !== docId));
        loadUserData();
      }
    } catch (err) {
      console.error('Delete document issue:', err);
    }
  };

  const handleNavigateToSection = (
    section: string,
    filterCategory?: CategoryName,
    filterDocId?: string,
    searchQuery?: string,
    pushHistory: boolean = true
  ) => {
    setNavFilterCategory(filterCategory);
    setNavFilterDocId(filterDocId);
    setNavSearchQuery(searchQuery);
    if (section !== 'exams') {
      setNavFilterExamId(undefined);
    }
    setActiveTab(section);
    setMobileMenuOpen(false);

    if (pushHistory) {
      try {
        const params = new URLSearchParams();
        if (section !== 'dashboard') params.set('tab', section);
        if (filterCategory) params.set('category', filterCategory);
        if (filterDocId) params.set('docId', filterDocId);
        if (searchQuery) params.set('search', searchQuery);

        const newQuery = params.toString();
        const targetSearch = newQuery ? `?${newQuery}` : window.location.pathname;
        if (window.location.search !== (newQuery ? `?${newQuery}` : '')) {
          window.history.pushState(
            { tab: section, category: filterCategory, docId: filterDocId, search: searchQuery },
            '',
            targetSearch
          );
        }
      } catch (historyErr) {
        console.warn('History push notice:', historyErr);
      }
    }
  };

  const handleOpenAssessment = (examId: string) => {
    setNavFilterExamId(examId);
    setActiveTab('exams');
    setMobileMenuOpen(false);
    try {
      const params = new URLSearchParams();
      params.set('tab', 'exams');
      params.set('examId', examId);
      const nextUrl = `?${params.toString()}`;
      window.history.pushState({ tab: 'exams', examId }, '', nextUrl);
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };



  const toggleCategory = (catName: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [catName]: !prev[catName]
    }));
  };

  // Map of active tab indicators for primary header items (JoshNet Elearning layout)
  const mainNavItems = [
    { id: 'dashboard', label: 'Home' },
    { id: 'documents', label: 'Learn' },
    { id: 'exams', label: 'Exams & Practice' },
    { id: 'ai_chat', label: 'NIT AI' },
    { id: 'community', label: 'Community' },
    { id: 'certificates', label: 'Certificates' },
    { id: 'about', label: 'About' }
  ];

  const handleTopMenuNavigate = (id: string) => {
    handleNavigateToSection(id);
  };

  return (
    <div className={`min-h-screen font-sans ${darkMode ? 'bg-[#0b1116] text-slate-200' : 'bg-gray-50 text-gray-900'} flex flex-col transition-colors duration-300`}>
      {showSplash && <SplashLoader onFinish={() => setShowSplash(false)} durationMs={4000} />}

      {/* 1. STICKY TOP NAVIGATION BAR */}
      <header className={`sticky top-0 z-50 h-16 border-b flex items-center justify-between px-3 sm:px-6 backdrop-blur-xl transition-all ${
        darkMode ? 'bg-[#0f171e]/90 border-white/[0.04]' : 'bg-white/95 border-gray-200 shadow-sm'
      }`}>
        
        {/* Brand identity (Left) */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2.5 cursor-pointer hover:opacity-90 transition-all shrink-0" onClick={() => handleNavigateToSection('dashboard')}>
            <img 
              src={joshnetLogo} 
              alt="JoshNet Elearning Logo" 
              className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 object-contain rounded-xl bg-white p-0.5 shadow-sm border border-slate-200/90"
              referrerPolicy="no-referrer"
              onError={(e) => {
                if (!e.currentTarget.dataset.fallback) {
                  e.currentTarget.dataset.fallback = '1';
                  e.currentTarget.src = '/logo.png';
                }
              }}
            />
            <div className="flex flex-col text-left">
              <span className={`font-display font-black text-base sm:text-lg tracking-tight whitespace-nowrap ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                JoshNet Elearning
              </span>
            </div>
          </div>

          <span className="hidden lg:inline text-gray-500/30">|</span>
          
          {/* Collapsible Left Sidebar Trigger Button (Desktop) */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`p-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer hidden lg:flex items-center gap-1 ${
              sidebarOpen 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                : 'bg-white/[0.02] dark:bg-black/15 text-gray-400 border-white/5'
            }`}
            title="Toggle Sidebar Curriculum"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{sidebarOpen ? 'Hide Syllabus Index' : 'Show Syllabus Index'}</span>
          </button>
        </div>

        {/* 3. STICKY TOP NAVIGATION LIST */}
        <nav className="hidden lg:flex items-center gap-0.5 bg-[#121b22]/30 p-1 rounded-xl border border-white/[0.03]">
          {mainNavItems.map(item => {
            let isActive = activeTab === item.id;
            if (item.id === 'courses' && activeTab === 'documents' && !navFilterDocId) isActive = true;
            if (item.id === 'documents' && activeTab === 'documents' && navFilterDocId) isActive = true;
            
            return (
              <button
                key={item.id}
                onClick={() => handleTopMenuNavigate(item.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-brand-primary text-white shadow-sm'
                    : darkMode
                      ? 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {user.role === 'admin' && (
            <button
              onClick={() => handleNavigateToSection('admin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border border-dashed ml-1 ${
                activeTab === 'admin'
                  ? 'bg-purple-500/15 text-purple-300 border-purple-500/30 shadow-sm'
                  : 'border-purple-500/15 text-purple-400 hover:text-white hover:bg-purple-500/5'
              }`}
            >
              Admin Controls
            </button>
          )}
        </nav>

        {/* Global Controls & Theme options (Right) */}
        <div className="flex items-center gap-3">
          {/* Sign in / Access Badge */}
          {user.id !== 'usr_student' ? (
            <div className="flex items-center gap-2">
              {user.role === 'admin' ? (
                <span className="hidden md:inline-flex px-2.5 py-1 rounded-lg text-[9px] font-bold bg-purple-500/10 border border-purple-500/25 text-purple-300 uppercase tracking-wider font-mono">
                  Admin: {user.username}
                </span>
              ) : (
                <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {user.username}
                </span>
              )}
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/15 flex items-center gap-1 cursor-pointer transition-colors"
                title="Sign out of session"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setAuthInitialTab('standard');
                  setShowAuthOverlay(true);
                }}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-brand-primary hover:bg-brand-primary-hover text-white shadow-md flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                id="btn-nav-standard-auth"
              >
                <Shield className="w-3.5 h-3.5 text-emerald-100" /> Sign In
              </button>
            </div>
          )}

          {/* Mobile hamburger menu */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 lg:hidden rounded-xl border border-white/10 text-gray-400 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* 2. SUB-HEADER HORIZONTAL SUBJECT NAV */}
      <div className="bg-[#1D2A35] text-white overflow-x-auto whitespace-nowrap border-b border-white/[0.04] py-1.5 px-6 text-xs font-semibold flex items-center justify-start gap-4 scrollbar-thin no-scrollbar">
        {[
          { name: 'HTML', category: 'Programming', docId: 'prog_1' },
          { name: 'CSS', category: 'Programming', docId: 'prog_1' },
          { name: 'JAVASCRIPT', category: 'Programming', docId: 'prog_1' },
          { name: 'C PROGRAMMING', category: 'C Programming', docId: 'c_prog_1', action: () => handleNavigateToSection('c_ide') },
          { name: 'PYTHON', category: 'Programming', docId: 'prog_1', action: () => handleNavigateToSection('python_sim') },
          { name: 'DATABASE', category: 'Database', docId: 'db_1' },
          { name: 'LINUX', category: 'Linux', docId: 'lin_1', action: () => handleNavigateToSection('linux_sim') },
          { name: 'NETWORKING', category: 'Networking', docId: 'net_1' },
          { name: 'WIDE AREA NETWORK', category: 'Wide Area Network', docId: 'wan_1' },
          { name: 'CYBER SECURITY', category: 'Cyber Security', docId: 'sec_1' },
          { name: 'WINDOW SERVER', category: 'Window Server', docId: 'win_1' },
          { name: 'CLOUD COMPUTING', category: 'Cloud Computing', docId: 'cloud_1' },
          { name: 'AI', category: 'AI', docId: 'ai_1' },
          { name: 'MACHINE LEARNING', category: 'Machine Learning', docId: 'ml_1', action: () => handleNavigateToSection('python_sim') },
          { name: 'FIBER OPTICS', category: 'Fiber Optics', docId: 'fib_1' },
          { name: 'WIRELESS INDOOR', category: 'Wireless Indoor', docId: 'win_indoor_1' },
          { name: 'WIRELESS OUTDOOR', category: 'Wireless Outdoor', docId: 'w_out_1' },
          { name: 'IOT SYSTEM DEVELOPMENT', category: 'IoT System Development', docId: 'iot_dev_1' },
          { name: 'IOT SYSTEM INSTALLATION', category: 'IoT System Installation', docId: 'iot_inst_1' },
          { name: 'VOIP', category: 'VoIP', docId: 'voip_1' },
          { name: 'ZERO CLIENT WITH N COMPUTING', category: 'Zero Client with NComputing', docId: 'zc_1' },
          { name: 'TECHNICAL DRAWING', category: 'Technical Drawing', docId: 'td_1' },
          { name: 'MATHEMATICS', category: 'Mathematics', docId: 'math_1' },
          { name: 'PHYSICS', category: 'Physics', docId: 'phys_1' },
          { name: 'ELECTRONICS', category: 'Electronics', docId: 'elec_1' },
          { name: 'ELECTRICITY', category: 'Electricity', docId: 'elct_1' },
        ].map((sub) => (
          <button
            key={sub.name}
            onClick={() => {
              if (sub.action) {
                sub.action();
              } else {
                handleNavigateToSection('documents', sub.category as any);
              }
            }}
            className="px-3 py-1 hover:bg-emerald-600/30 hover:text-emerald-400 rounded text-[11px] font-bold tracking-wide uppercase transition-colors duration-150 cursor-pointer"
          >
            {sub.name}
          </button>
        ))}
      </div>

      {/* 4. MOBILE DRAWER NAVIGATION */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/95 backdrop-blur-md lg:hidden pt-20 px-6 space-y-4 animate-fade-in text-left overflow-y-auto">
          <div className="flex items-center gap-3 border-b border-white/10 pb-3">
            <img
              src={joshnetLogo}
              alt="JoshNet Elearning Logo"
              className="w-11 h-11 shrink-0 object-contain rounded-xl bg-white p-0.5 shadow-sm"
            />
            <div className="text-[11px] font-mono font-bold text-teal-400 uppercase tracking-widest">JoshNet Elearning Sections</div>
          </div>
          {mainNavItems.map(item => (
            <button
              key={item.id}
              onClick={() => handleTopMenuNavigate(item.id)}
              className={`w-full p-3.5 rounded-xl text-sm font-bold flex items-center gap-3 ${
                activeTab === item.id ? 'bg-brand-primary text-white' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              <span>{item.label}</span>
            </button>
          ))}
          
          {user.role === 'admin' && (
            <button
              onClick={() => handleNavigateToSection('admin')}
              className={`w-full p-3.5 rounded-xl text-sm font-bold text-purple-400 ${
                activeTab === 'admin' ? 'bg-purple-600 text-white' : 'border border-dashed border-purple-500/20'
              }`}
            >
              Admin Analytics
            </button>
          )}

          <div className="border-t border-white/5 pt-4">
            {user.id !== 'usr_student' ? (
              <button
                onClick={handleLogout}
                className="w-full p-3 rounded-xl text-xs font-bold bg-red-500/10 text-red-400 flex items-center gap-2 justify-center cursor-pointer"
              >
                Logout ({user.username})
              </button>
            ) : (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuthInitialTab('google');
                  setShowAuthOverlay(true);
                }}
                className="w-full p-3 rounded-xl text-xs font-bold bg-white text-gray-800 hover:bg-gray-100 border border-gray-300 flex items-center gap-2 justify-center cursor-pointer shadow-lg"
              >
                <GoogleIcon className="w-4 h-4 shrink-0" />
                <span>Login or Sign Up with Google (Gmail)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 5. SIGN IN / REGISTRATION MODAL OVERLAY */}
      {showAuthOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md">
            <button
              onClick={() => setShowAuthOverlay(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-gray-400 hover:text-white hover:bg-slate-900 transition-all z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <AuthModal 
              darkMode={darkMode} 
              onSuccess={handleAuthSuccess} 
              onClose={() => setShowAuthOverlay(false)} 
              initialTab={authInitialTab}
            />
          </div>
        </div>
      )}

      {/* 6. COMPREHENSIVE SPLIT-VIEW (Sidebar + Content Workspace) */}
      <div className="flex-1 flex items-stretch w-full overflow-x-clip relative">
        
        {/* 6A. COLLAPSIBLE LEFT SIDEBAR (The 10 key categories + Syllabus domains) */}
        <aside className={`shrink-0 transition-all duration-300 border-r text-left overflow-y-auto relative z-30 ${
          sidebarOpen && !(activeTab === 'documents' && isReadingDocument)
            ? 'w-64 border-gray-200/50 dark:border-white/[0.04]' 
            : 'w-0 border-transparent overflow-hidden'
        } ${
          darkMode ? 'bg-[#0f171e]' : 'bg-white'
        } scrollbar-thin ${(activeTab === 'documents' && isReadingDocument) ? 'hidden' : 'hidden lg:block'}`}>
          <div className="p-4 flex flex-col space-y-4 h-full">
            
            {/* Part 1: The 10 Key Educational Resources (Collapsible/Reactive List) */}
            <div className="space-y-1">
              <span className={`text-[9px] font-mono font-bold uppercase tracking-widest pl-2.5 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Educational Resources
              </span>
              <div className="space-y-1 pt-1.5">
                {[
                  { id: 'dashboard', label: 'Study Hub', action: () => handleNavigateToSection('dashboard') },
                  { id: 'c_ide', label: '⚡ C Programming IDE', action: () => handleNavigateToSection('c_ide') },
                  { id: 'linux_sim', label: '🖥️ Linux OS Simulator', action: () => handleNavigateToSection('linux_sim') },
                  { id: 'python_sim', label: '🐍 Python & ML Runner', action: () => handleNavigateToSection('python_sim') },
                  { id: 'notes', label: 'Notes and Highlights', action: () => handleNavigateToSection('documents') },
                  { id: 'modules', label: 'Modules and Lessons', action: () => handleNavigateToSection('documents') },
                  { id: 'practice', label: 'Practice Questions', action: () => handleNavigateToSection('flashcards') },
                  { id: 'quizzes', label: 'Quizzes Mode', action: () => handleNavigateToSection('exams') },
                  { id: 'exams_sim', label: 'Exams Simulator', action: () => handleNavigateToSection('exams') },
                  { id: 'resources', label: 'Resources Library', action: () => handleNavigateToSection('documents') },
                  { id: 'videos_view', label: 'Video Tutorials', action: () => handleNavigateToSection('videos') },
                  { id: 'discussions', label: 'Peer Discussions', action: () => handleNavigateToSection('community') },
                  { id: 'ai_tutor_chat', label: 'NIT AI', action: () => handleNavigateToSection('ai_chat') },
                ].map((item) => {
                  let isCurrent = false;
                  if (item.id === 'dashboard' && activeTab === 'dashboard') isCurrent = true;
                  if (item.id === 'c_ide' && activeTab === 'c_ide') isCurrent = true;
                  if (item.id === 'linux_sim' && activeTab === 'linux_sim') isCurrent = true;
                  if (item.id === 'python_sim' && activeTab === 'python_sim') isCurrent = true;
                  if (item.id === 'modules' && activeTab === 'documents') isCurrent = true;
                  if (item.id === 'practice' && activeTab === 'flashcards') isCurrent = true;
                  if (item.id === 'quizzes' && activeTab === 'exams') isCurrent = true;
                  if (item.id === 'videos_view' && activeTab === 'videos') isCurrent = true;
                  if (item.id === 'discussions' && activeTab === 'community') isCurrent = true;
                  if (item.id === 'ai_tutor_chat' && activeTab === 'ai_chat') isCurrent = true;

                  return (
                    <button
                      key={item.id}
                      onClick={item.action}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                        isCurrent
                          ? (darkMode ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20 shadow-sm' : 'bg-teal-50 text-teal-750 border border-teal-200')
                          : (darkMode ? 'hover:bg-white/5 text-slate-400 hover:text-white' : 'hover:bg-gray-100 text-slate-700 hover:text-slate-900')
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Helper Widget Removed */}
          </div>
        </aside>

        {/* 6B. MAIN WORKSPACE / CONTENT COLUMN */}
        <main className={`flex-1 relative w-full min-w-0 ${
          (activeTab === 'documents' && isReadingDocument)
            ? 'max-w-full p-2 sm:p-4 lg:p-6'
            : 'max-w-7xl mx-auto p-5 sm:p-8'
        }`}>
          {activeTab === 'dashboard' && (
            <Dashboard 
              progress={progress} 
              documents={documents} 
              onNavigateToSection={handleNavigateToSection} 
              onRefresh={loadUserData} 
              darkMode={darkMode} 
              username={user.username} 
              onOpenAuth={() => {
                setAuthInitialTab('google');
                setShowAuthOverlay(true);
              }}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentViewer 
              documents={documents} 
              documentsError={documentsError}
              onRetryLoad={loadUserData}
              onUpload={loadUserData} 
              onDelete={handleDeleteDocument} 
              onToggleBookmark={handleToggleBookmark} 
              onNavigateToSection={handleNavigateToSection} 
              userId={user.id} 
              activeCategoryFilter={navFilterCategory}
              activeDocFilter={navFilterDocId}
              initialSearchQuery={navSearchQuery}
              darkMode={darkMode} 
              userRole={user.role}
              userEmail={user.email}
              sidebarOpen={sidebarOpen}
              onViewingDocChange={setIsReadingDocument}
              onOpenAssessment={handleOpenAssessment}
            />
          )}

          {activeTab === 'ai_chat' && (
            <AIChat 
              userId={user.id} 
              user={user}
              documents={documents} 
              initialDocId={navFilterDocId}
              darkMode={darkMode} 
              onNavigateToTab={(tab) => setActiveTab(tab)}
              onLogout={handleLogout}
            />
          )}

          {activeTab === 'teacher' && (
            <TeacherPanel 
              userId={user.id} 
              darkMode={darkMode} 
            />
          )}

          {activeTab === 'exams' && (
            <ExamSimulator 
              userId={user.id} 
              userRole={user.role}
              userEmail={user.email}
              username={user.username}
              documents={documents} 
              initialDocId={navFilterDocId}
              initialExamId={navFilterExamId}
              onQuizSubmit={loadUserData} 
              darkMode={darkMode} 
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardsViewer 
              userId={user.id} 
              documents={documents} 
              initialDocId={navFilterDocId}
              darkMode={darkMode} 
            />
          )}

          {activeTab === 'community' && (
            <CommunityForum 
              darkMode={darkMode} 
              userId={user.id} 
            />
          )}

          {activeTab === 'certificates' && (
            <CertificatesShowcase 
              darkMode={darkMode} 
              progress={progress} 
              documents={documents} 
              username={user.username} 
            />
          )}

          {activeTab === 'about' && (
            <AboutUs 
              darkMode={darkMode} 
            />
          )}

          {activeTab === 'c_ide' && (
            <CProgrammingIDE 
              darkMode={darkMode} 
              onNavigateToTab={handleNavigateToSection} 
              user={user}
              documents={documents}
            />
          )}

          {activeTab === 'linux_sim' && (
            <div className="space-y-5 animate-fade-in text-left">
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b ${
                darkMode ? 'border-slate-800' : 'border-slate-200'
              }`}>
                <div>
                  <h1 className={`font-display text-2xl font-bold tracking-tight ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    Linux OS Terminal Simulator
                  </h1>
                  <p className={`text-xs mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Interactive Ubuntu 24.04 shell with chained commands, pipelines, Nginx log inspection, and live GCC/Python execution
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigateToSection('documents', 'Linux')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-brand-primary text-white hover:bg-brand-primary-hover transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Open Linux Curriculum
                </button>
              </div>
              <LinuxSimulator
                darkMode={darkMode}
                documents={documents}
                onOpenLibrary={(cat, docId) => handleNavigateToSection('documents', cat || 'Linux', docId)}
              />
            </div>
          )}

          {activeTab === 'python_sim' && (
            <div className="space-y-5 animate-fade-in text-left">
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b ${
                darkMode ? 'border-slate-800' : 'border-slate-200'
              }`}>
                <div>
                  <h1 className={`font-display text-2xl font-bold tracking-tight ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    Python &amp; Machine Learning Simulator
                  </h1>
                  <p className={`text-xs mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Execute CPython 3 scripts, inspect live memory variables, train regression models, and render interactive charts
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigateToSection('documents', 'Machine Learning')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-brand-primary text-white hover:bg-brand-primary-hover transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Open ML Curriculum
                </button>
              </div>
              <PythonSimulator
                darkMode={darkMode}
                initialTemplateId="ml_regression"
                documents={documents}
                onOpenLibrary={(cat, docId) => handleNavigateToSection('documents', cat || 'Machine Learning', docId)}
              />
            </div>
          )}

          {activeTab === 'videos' && (
            <VideoLectures 
              darkMode={darkMode} 
              onNavigateToTab={handleNavigateToSection} 
              user={user} 
            />
          )}

          {activeTab === 'admin' && user.role === 'admin' && (
            <AdminAnalytics 
              userId={user.id} 
              userRole={user.role}
              userEmail={user.email}
              documents={documents} 
              onRefreshDocs={loadUserData} 
              darkMode={darkMode} 
            />
          )}

          {/* 404 Not Found Fallback */}
          {!['dashboard', 'documents', 'c_ide', 'linux_sim', 'python_sim', 'ai_chat', 'teacher', 'exams', 'flashcards', 'community', 'certificates', 'about', 'videos', 'admin'].includes(activeTab) && (
            <div className="py-20 text-center space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto text-2xl font-bold font-mono">
                404
              </div>
              <h1 className={`font-display text-2xl sm:text-3xl font-black ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Page Not Found
              </h1>
              <p className="text-xs text-gray-500 font-medium">
                The technical module, document, or simulator tab you requested does not exist or has been relocated.
              </p>
              <button
                onClick={() => handleNavigateToSection('dashboard')}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-brand-primary text-white hover:bg-brand-primary-hover shadow-sm transition cursor-pointer"
              >
                Return to Study Hub &gt;
              </button>
            </div>
          )}
        </main>

      </div>
    </div>
  );
}
