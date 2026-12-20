/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  BookText,
  FlaskConical,
  Languages,
  ListChecks,
  MessageSquare,
  Moon,
  Sigma,
  Sun,
} from 'lucide-react';
import { FormulaDrawer } from './components/FormulaDrawer';
import { GlossaryDrawer } from './components/GlossaryDrawer';
import { PracticeTab } from './components/PracticeTab';
import { SolverLabTab } from './components/SolverLabTab';
import { TextbookTab } from './components/TextbookTab';
import { TheoryTab } from './components/TheoryTab';
import { TutorTab } from './components/TutorTab';
import { LESSON_META, UI_STRINGS } from './data/lessonData';
import type { Lang, TabId, ThemeMode } from './types';
import type { RawMatrix } from './utils/gaussEngine';

const LANG_KEY = 'toan10_cd1_b1_lang';
const THEME_KEY = 'toan10_cd1_b1_theme';
const FONT_KEY = 'toan10_cd1_b1_fontscale';
const PROGRESS_KEY = 'toan10_cd1_b1_understood';

const TAB_ITEMS: { id: TabId; labelKey: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'theory', labelKey: 'tab1', icon: BookOpen },
  { id: 'lab', labelKey: 'tab2', icon: FlaskConical },
  { id: 'textbook', labelKey: 'tab3', icon: BookText },
  { id: 'practice', labelKey: 'tab4', icon: ListChecks },
  { id: 'tutor', labelKey: 'tab5', icon: MessageSquare },
];

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(FONT_KEY));
      return saved >= 0.85 && saved <= 1.3 ? saved : 1;
    } catch {
      return 1;
    }
  });

  const [activeTab, setActiveTab] = useState<TabId>('theory');
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  const [understoodIds, setUnderstoodIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(PROGRESS_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [gaussMatrixReq, setGaussMatrixReq] = useState<{
    matrix: RawMatrix;
    version: number;
  } | null>(null);
  const [tutorPrefill, setTutorPrefill] = useState<{
    text: string;
    version: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_KEY, String(fontScale));
    } catch {
      // ignore
    }
    document.documentElement.style.setProperty('--app-font-scale', String(fontScale));
  }, [fontScale]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(understoodIds));
    } catch {
      // ignore
    }
  }, [understoodIds]);

  const toggleUnderstood = (id: string) => {
    setUnderstoodIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAskTutor = (promptText: string) => {
    setTutorPrefill({ text: promptText, version: Date.now() });
    setActiveTab('tutor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGauss = (matrix: RawMatrix) => {
    setGaussMatrixReq({ matrix, version: Date.now() });
    setActiveTab('theory');
  };

  const adjustFont = (delta: number) => {
    setFontScale((prev) => {
      const next = Math.round((prev + delta) * 100) / 100;
      return Math.max(0.85, Math.min(1.25, next));
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#0F172A] dark:text-slate-100">
      {/* Compact Sticky Header (<= 15% mobile viewport height) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          {/* Title */}
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
              {LESSON_META.title[lang]}
            </h1>
          </div>

          {/* Utility Controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            {/* Language toggle VI | EN */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'vi' ? 'en' : 'vi'))}
              aria-label="Toggle language Vietnamese / English"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800 hover:bg-sky-100 whitespace-nowrap shrink-0 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'VI | EN' : 'EN | VI'}</span>
            </button>

            {/* Formula Drawer Button */}
            <button
              type="button"
              onClick={() => setFormulaOpen(true)}
              aria-label={UI_STRINGS.formulaSheet[lang]}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Sigma className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{UI_STRINGS.formulaSheet[lang]}</span>
            </button>

            {/* English-only Glossary button */}
            {lang === 'en' && (
              <button
                type="button"
                onClick={() => setGlossaryOpen(true)}
                aria-label="Open Glossary"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <span>Glossary</span>
              </button>
            )}

            {/* Font size A- / A+ */}
            <div className="hidden items-center overflow-hidden rounded-lg border border-slate-200 sm:inline-flex dark:border-slate-700">
              <button
                type="button"
                onClick={() => adjustFont(-0.08)}
                aria-label="Decrease font size"
                className="min-h-[36px] px-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => adjustFont(0.08)}
                aria-label="Increase font size"
                className="min-h-[36px] border-l border-slate-200 px-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                A+
              </button>
            </div>

            {/* Dark/Light Mode */}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main 5-Tab Navigation Bar */}
      <nav
        aria-label="Main lesson sections"
        className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="thin-scroll mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-1.5">
          {TAB_ITEMS.map(({ id, labelKey, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{UI_STRINGS[labelKey][lang]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {activeTab === 'theory' && (
          <TheoryTab lang={lang} gaussMatrixRequest={gaussMatrixReq} />
        )}
        {activeTab === 'lab' && (
          <SolverLabTab lang={lang} initialMatrix={gaussMatrixReq?.matrix ?? null} />
        )}
        {activeTab === 'textbook' && (
          <TextbookTab
            lang={lang}
            understoodIds={understoodIds}
            onToggleUnderstood={toggleUnderstood}
            onAskTutor={handleAskTutor}
            onOpenGauss={handleOpenGauss}
          />
        )}
        {activeTab === 'practice' && <PracticeTab lang={lang} />}
        {activeTab === 'tutor' && (
          <TutorTab lang={lang} prefillPrompt={tutorPrefill} />
        )}
      </main>

      {/* Slide-over Drawers */}
      <FormulaDrawer open={formulaOpen} onClose={() => setFormulaOpen(false)} lang={lang} />
      {lang === 'en' && (
        <GlossaryDrawer open={glossaryOpen} onClose={() => setGlossaryOpen(false)} lang={lang} />
      )}
    </div>
  );
}
