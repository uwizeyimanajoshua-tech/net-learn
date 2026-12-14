export interface User {
  id: string;
  email: string;
  username: string;
  password?: string;
  role: 'student' | 'admin' | 'teacher' | 'instructor';
  isVerified: boolean;
  verificationCode?: string;
  resetToken?: string;
  resetExpires?: number | null;
  avatar?: string;
  authProvider?: 'local' | 'google';
  createdAt: string;
}

export interface DocumentSection {
  id: string;
  title: string;
  content: string;
  learningOutcome?: string;
  images?: Array<{ url: string; caption?: string; alt?: string }>;
  pageNumber?: number;
  manualPage?: string;
  subsections?: any[];
}

export interface AISummary {
  title: string;
  overview: string;
  learningOutcomes: Array<{
    title: string;
    explanation: string;
    keyPoints: string[];
    importantDefinitions: Array<{ term: string; definition: string }>;
    examples: string[];
    examTips: string[];
    commonMistakes: string[];
    nationalExamQuestions: Array<{ question: string; answer: string }>;
    shortRevisionSummary: string;
  }>;
}

export interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  category: string;
  textContent: string;
  uploadedAt: string;
  userId: string; // who uploaded
  bookmarks: string[]; // array of userIds
  splitContent: DocumentSection[];
  summary?: AISummary;
  fileData?: string; // base64 data URI (data:application/pdf;base64,... or image)
  fileUrl?: string; // /api/documents/:id/file
  hasDrawings?: boolean;
  originalMimeType?: string;
  images?: Array<{ url: string; caption?: string; alt?: string; page?: number }>;
  filePath?: string;
  pageCount?: number;
  diagrams?: any[];
  downloadUrl?: string | null;
  fileKey?: string | null;
  createdAt?: string;
  bookmarked?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  isRag?: boolean; // indicates if RAG context was used
  sources?: string[]; // retrieved document section titles
  isError?: boolean; // indicates if the message is an error notification
  images?: Array<{ url: string; alt: string; prompt?: string; format?: string }>;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  category?: string;
  docId?: string; // if tied to a specific document
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export type QuestionKind = 'mcq' | 'true_false' | 'matching';

export interface MatchingPair {
  prompt: string;
  match: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  questionKind?: QuestionKind; // 'mcq' (default), 'true_false', or 'matching'
  options: string[]; // For mcq/true_false, or pool of choices for matching
  answer: number; // index of correct option (mcq / true_false)
  matchingPairs?: MatchingPair[]; // For questionKind === 'matching'
  explanation: string;
  hint?: string;
  topicTag?: string;
  difficulty?: string;
  marks?: number; // points awarded for this question (default 1)
}

export interface Quiz {
  id: string;
  title: string;
  category: string;
  docId?: string;
  difficulty?: string;
  questions: QuizQuestion[];
  createdAt: string;
}

export type AssessmentType = 'exam' | 'cat' | 'formative';
export type GradingMethod = 'highest' | 'latest' | 'average';

export interface OfficialExam {
  id: string;
  title: string;
  description?: string;
  category: string;
  docId?: string;
  unitTitle?: string; // Optional topic / unit / learning outcome title where assessment appears
  assessmentType?: AssessmentType; // Exam, CAT, or Formative / Topic Assessment
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  durationMinutes: number;
  availableFrom?: string | null; // Opened date/time ISO
  availableUntil?: string | null; // Closed date/time ISO
  isPublished: boolean;
  isLocked: boolean;
  accessCode?: string;
  allowRetake: boolean; // Kept for backwards compatibility (synced with maxAttempts !== 1)
  maxAttempts?: number; // 0 = Unlimited, >= 1 = exact attempt cap
  gradingMethod?: GradingMethod; // Highest grade (default), Latest attempt, Average
  shuffleQuestions?: boolean; // Randomize question order per student/attempt
  shuffleOptions?: boolean; // Randomize option order per student/attempt
  allowReviewAfterSubmit?: boolean; // Controls "Review" vs "Review not permitted"
  hideAfterSubmitOrExpiry: boolean;
  preventTabSwitch: boolean;
  maxTabSwitches: number;
  preventCopyPaste: boolean;
  requireFullscreen: boolean;
  passingScorePercent: number;
  showResultsAfterSubmit: boolean;
  questions: QuizQuestion[];
}

export type ExamAnswerValue = number | Record<string, string>;

export interface ExamSession {
  id: string;
  examId: string;
  userId: string;
  attemptNumber?: number;
  startedAt: string;
  expiresAt: string;
  tabSwitchCount: number;
  status: 'active' | 'submitted' | 'expired';
  answersDraft?: Record<string, ExamAnswerValue>;
  flaggedQuestions?: string[];
  questionOrder?: string[]; // Shuffled question IDs for this student attempt
  optionOrder?: Record<string, number[]>; // Map questionId -> array where [displayIdx] = canonicalIdx
  updatedAt?: string;
}

export interface MatchingAnswerResult {
  prompt: string;
  selectedMatch: string;
  correctMatch: string;
  isCorrect: boolean;
}

export interface SubmittedAnswerDetail {
  questionId: string;
  questionKind?: QuestionKind;
  question: string;
  options: string[];
  selectedOptionIndex: number | null;
  selectedOptionText: string;
  correctOptionIndex: number;
  correctOptionText: string;
  matchingResults?: MatchingAnswerResult[];
  isCorrect: boolean;
  isPartial?: boolean;
  marksEarned?: number;
  marksPossible?: number;
  explanation?: string;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  category: string;
  assessmentType?: AssessmentType;
  sourceType?: 'official_exam' | 'practice_quiz';
  userId: string;
  username: string;
  userEmail: string;
  attemptNumber?: number;
  startedAt?: string;
  answers: Record<string, ExamAnswerValue>;
  answerDetails?: SubmittedAnswerDetail[];
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
  autoSubmitted: boolean;
  autoSubmitReason?: 'manual' | 'time_expired' | 'tab_switch_violation' | 'deadline_passed';
  tabSwitchCount: number;
  timeTakenSeconds: number;
  overdueSeconds?: number;
}

export interface Flashcard {
  id: string;
  userId: string;
  category: string;
  docId?: string;
  front: string;
  back: string;
  isMastered: boolean;
  createdAt: string;
}

export interface QuizResult {
  quizId: string;
  quizTitle: string;
  category: string;
  score: number;
  maxScore: number;
  date: string;
}

export interface StudentProgress {
  userId: string;
  studiedModules: string[]; // document ids or topic titles
  weakTopics: string[];
  strongTopics: string[];
  quizScores: QuizResult[];
  aiUsageCount: number;
  lastActive: string;
}

export type CategoryName =
  | 'Networking'
  | 'Wide Area Network'
  | 'Linux'
  | 'Window Server'
  | 'Windows Server'
  | 'Cyber Security'
  | 'Fiber Optics'
  | 'Wireless Indoor'
  | 'Wireless Outdoor'
  | 'Wireless Networking'
  | 'IoT System Development'
  | 'IoT System Installation'
  | 'IoT'
  | 'VoIP'
  | 'Programming'
  | 'C Programming'
  | 'Database'
  | 'Databases'
  | 'Cloud Computing'
  | 'AI'
  | 'Artificial Intelligence'
  | 'Machine Learning'
  | 'Zero Client with NComputing'
  | 'Technical Drawing'
  | 'Mathematics'
  | 'Physics'
  | 'Electronics'
  | 'Electricity';

export const CATEGORIES: CategoryName[] = [
  'Networking',
  'Wide Area Network',
  'Linux',
  'Window Server',
  'Cyber Security',
  'Fiber Optics',
  'Wireless Indoor',
  'Wireless Outdoor',
  'IoT System Development',
  'IoT System Installation',
  'VoIP',
  'Programming',
  'C Programming',
  'Database',
  'Cloud Computing',
  'AI',
  'Machine Learning',
  'Zero Client with NComputing',
  'Technical Drawing',
  'Mathematics',
  'Physics',
  'Electronics',
  'Electricity'
];
