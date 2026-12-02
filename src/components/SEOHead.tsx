import { useEffect } from 'react';
import { CategoryName } from '../types';

interface SEOHeadProps {
  activeTab: string;
  categoryFilter?: CategoryName;
  activeDocTitle?: string;
}

const TAB_SEO_MAP: Record<string, { title: string; description: string }> = {
  dashboard: {
    title: 'JoshNet Elearning | JoshNet Learning Platform',
    description: 'JoshNet Elearning (JoshNet Learning), founded by Uwizeyimana Joshua, empowers students in Networking and Internet Technology, Linux, Windows Server, and Cyber Security.'
  },
  documents: {
    title: 'Curriculum Library & Study Notes | JoshNet Elearning',
    description: 'Explore Networking and Internet Technology course notes, diagrams, learning outcomes, and indicative content on JoshNet Elearning (JoshNet Learning).'
  },
  linux_sim: {
    title: 'Linux Terminal & Shell Simulator | JoshNet Elearning',
    description: 'Practice real Bash terminal commands, file permissions, systemd daemons, and package management in the JoshNet Elearning (JoshNet Learning) Linux sandbox.'
  },
  python_sim: {
    title: 'Python Code Sandbox & Lab | JoshNet Elearning',
    description: 'Write, run, and experiment with Python code in a real-time browser environment on JoshNet Elearning (JoshNet Learning).'
  },
  exams: {
    title: 'Official Timed Exams & Practice | JoshNet Elearning',
    description: 'Prepare for Networking, CCNA, Linux+, and Windows Server assessments with timed exams and instant explanations on JoshNet Elearning (JoshNet Learning).'
  },
  flashcards: {
    title: 'Technical Study Flashcards | JoshNet Elearning',
    description: 'Review technical definitions, acronyms, ports, commands, and core networking concepts with study flashcards on JoshNet Elearning (JoshNet Learning).'
  },
  chats: {
    title: 'AI Technical Study Assistant | JoshNet Elearning',
    description: 'Ask questions, get syllabus explanations with verified citations, and troubleshoot commands with the AI tutor on JoshNet Elearning (JoshNet Learning).'
  },
  analytics: {
    title: 'Student Progress & Lab Analytics | JoshNet Elearning',
    description: 'Track course module completion, quiz scores, strengths, and study milestones across JoshNet Elearning (JoshNet Learning).'
  }
};

export default function SEOHead({ activeTab, categoryFilter, activeDocTitle }: SEOHeadProps) {
  useEffect(() => {
    let title = TAB_SEO_MAP[activeTab]?.title || 'JoshNet Elearning | JoshNet Learning Platform';
    let description = TAB_SEO_MAP[activeTab]?.description || 'JoshNet Elearning (JoshNet Learning) is a Networking and Internet Technology platform founded by Uwizeyimana Joshua.';

    if (activeDocTitle) {
      title = `${activeDocTitle} – JoshNet Elearning Syllabus`;
      description = `Study ${activeDocTitle} on JoshNet Elearning (JoshNet Learning). Includes learning outcomes, indicative content, diagrams, and self-assessment questions.`;
    } else if (categoryFilter) {
      title = `${categoryFilter} Notes & Curriculum | JoshNet Elearning`;
      description = `Browse all official study materials, practical labs, and revision guides for ${categoryFilter} on JoshNet Elearning (JoshNet Learning).`;
    }

    // Update document title
    document.title = title;

    // Update meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);

    // Update OpenGraph title and description
    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);

    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', description);

    // Update Twitter title and description
    let twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) twTitle.setAttribute('content', title);

    let twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) twDesc.setAttribute('content', description);

    // Update Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', window.location.origin + window.location.pathname);
  }, [activeTab, categoryFilter, activeDocTitle]);

  return null;
}
