import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  History,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SGK_ITEMS, TUTOR_CONTEXT, UI_STRINGS } from '../data/lessonData';
import type { Lang } from '../types';
import { RichText } from './MathText';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

interface TutorTabProps {
  lang: Lang;
  prefillPrompt?: { text: string; version: number } | null;
}

const STORAGE_KEY = 'toan10_cd1_b1_tutor_sessions_v1';

const SYMBOL_BUTTONS: { label: string; insert: string; cursorOffset?: number }[] = [
  { label: 'a/b', insert: '\\dfrac{}{}', cursorOffset: -3 },
  { label: '√', insert: '\\sqrt{}', cursorOffset: -1 },
  { label: 'xⁿ', insert: '^{}', cursorOffset: -1 },
  { label: 'xₙ', insert: '_{}', cursorOffset: -1 },
  { label: 'x²', insert: 'x^2' },
  { label: 'x₁', insert: 'x_1' },
  { label: '≥', insert: '\\ge ' },
  { label: '≤', insert: '\\le ' },
  { label: '≠', insert: '\\ne ' },
  { label: '∈', insert: '\\in ' },
  { label: '∉', insert: '\\notin ' },
  { label: 'ℝ', insert: '\\mathbb{R}' },
  { label: '\\', insert: '\\setminus ' },
  { label: '∞', insert: '\\infty' },
  { label: '[a;b]', insert: '[a; b]' },
  { label: '(a;b)', insert: '(a; b)' },
  { label: '∀', insert: '\\forall ' },
  { label: '⇒', insert: '\\Rightarrow ' },
  { label: '⇔', insert: '\\iff ' },
  { label: '∪', insert: '\\cup ' },
  { label: '∩', insert: '\\cap ' },
  { label: 'f(x)', insert: 'f(x)' },
  { label: '( )', insert: '()', cursorOffset: -1 },
  { label: '{ }', insert: '\\{\\}', cursorOffset: -2 },
  { label: '$ $', insert: '$$', cursorOffset: -1 },
];

const QUICK_CHIPS = [
  {
    vi: 'Giải thích phương pháp Gauss',
    en: 'Explain Gaussian elimination',
  },
  {
    vi: 'Làm sao biết hệ vô nghiệm hay vô số nghiệm?',
    en: 'How can I tell if a system has no solution or infinitely many?',
  },
  {
    vi: 'Kiểm tra giúp mình nghiệm này',
    en: 'Check my solution',
  },
  {
    vi: 'Giúp mình làm Bài tập 1.3',
    en: 'Help me with Exercise 1.3',
  },
];

/**
 * Converts casual plain-text math shortcuts typed outside $...$ into KaTeX LaTeX before sending.
 */
function autoConvertPlainMath(text: string): string {
  // Only transform segments NOT already inside $...$
  const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$]*\$)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // already LaTeX
      let p = part;
      p = p.replace(/sqrt\(([^)]+)\)/gi, (_m, inner) => `$\\sqrt{${inner}}$`);
      p = p.replace(/>=/g, '$\\ge$');
      p = p.replace(/<=/g, '$\\le$');
      p = p.replace(/!=/g, '$\\ne$');
      p = p.replace(/\b([xyz])(\^2|\^3)\b/g, (_m, v, exp) => `$${v}${exp}$`);
      return p;
    })
    .join('');
}

function createEmptySession(lang: Lang): ChatSession {
  const now = Date.now();
  return {
    id: `sess-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: lang === 'vi' ? 'Cuộc trò chuyện mới' : 'New conversation',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const TutorTab: React.FC<TutorTabProps> = ({ lang, prefillPrompt }) => {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = loadSessions();
    return saved.length > 0 ? saved : [createEmptySession(lang)];
  });
  const [activeId, setActiveId] = useState<string>(() => {
    const saved = loadSessions();
    return saved.length > 0 ? saved[0].id : '';
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [selectedSgkId, setSelectedSgkId] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Ensure activeId always points to a valid session
  useEffect(() => {
    if (!activeId || !sessions.some((s) => s.id === activeId)) {
      setActiveId(sessions[0]?.id ?? '');
    }
  }, [sessions, activeId]);

  // Persist sessions to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // ignore storage quota errors
    }
  }, [sessions]);

  // Receive prefilled prompt from Tab 3 "Ask tutor about this problem"
  useEffect(() => {
    if (prefillPrompt && prefillPrompt.text) {
      setInput(prefillPrompt.text);
      textareaRef.current?.focus();
    }
  }, [prefillPrompt]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeId) ?? sessions[0],
    [sessions, activeId]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length, loading]);

  const insertSymbol = (snippet: string, cursorOffset = 0) => {
    const el = textareaRef.current;
    if (!el) {
      setInput((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const next = input.slice(0, start) + snippet + input.slice(end);
    setInput(next);
    const nextPos = start + snippet.length + cursorOffset;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const sendMessage = async (rawText: string, requestFullSolution = false) => {
    const cleaned = autoConvertPlainMath(rawText.trim());
    if (!cleaned || loading || !activeSession) return;

    setErrorMsg(null);
    setLastFailedText(null);

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      text: cleaned,
      createdAt: Date.now(),
    };

    const nextMessages = [...activeSession.messages, userMsg];
    const autoTitle =
      activeSession.messages.length === 0
        ? cleaned.replace(/\$/g, '').slice(0, 42) + (cleaned.length > 42 ? '…' : '')
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: autoTitle, updatedAt: Date.now(), messages: nextMessages }
          : s
      )
    );
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          lang,
          scope: TUTOR_CONTEXT.scope[lang],
          outOfScopeNote: TUTOR_CONTEXT.outOfScopeNote[lang],
          requestFullSolution,
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string; message?: string };
      if (!resp.ok || !data.reply) {
        const friendly =
          data.error === 'QUOTA_EXCEEDED'
            ? lang === 'vi'
              ? 'Gia sư AI tạm hết lượt gọi (quota). Các tab Lý thuyết, SGK và Luyện tập vẫn dùng bình thường!'
              : 'AI tutor quota exceeded. Theory, Textbook, and Practice tabs continue to work normally.'
            : data.error === 'MISSING_API_KEY'
              ? lang === 'vi'
                ? 'Chưa cấu hình khoá GEMINI_API_KEY trên máy chủ.'
                : 'GEMINI_API_KEY is not configured on the server.'
              : lang === 'vi'
                ? 'Không kết nối được với gia sư AI. Vui lòng thử lại.'
                : 'Could not reach the AI tutor. Please try again.';
        setErrorMsg(friendly);
        setLastFailedText(rawText);
        return;
      }

      const aiMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        text: data.reply,
        createdAt: Date.now(),
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, updatedAt: Date.now(), messages: [...nextMessages, aiMsg] }
            : s
        )
      );
    } catch {
      setErrorMsg(
        lang === 'vi'
          ? 'Mất kết nối mạng. Vui lòng kiểm tra kết nối và thử lại.'
          : 'Network error. Please check your connection and retry.'
      );
      setLastFailedText(rawText);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    const fresh = createEmptySession(lang);
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setSidebarOpen(false);
    setErrorMsg(null);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (next.length === 0) {
        const fresh = createEmptySession(lang);
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) {
        setActiveId(next[0].id);
      }
      return next;
    });
  };

  const handleConfirmClearAll = () => {
    const fresh = createEmptySession(lang);
    setSessions([fresh]);
    setActiveId(fresh.id);
    setConfirmClearAll(false);
  };

  const handleExportTxt = () => {
    if (!activeSession) return;
    const lines = [
      `${activeSession.title}`,
      `Date: ${new Date(activeSession.createdAt).toLocaleString()}`,
      '----------------------------------------',
      ...activeSession.messages.map(
        (m) => `[${m.role === 'user' ? 'Student' : 'Tutor'}]\n${m.text}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gia-su-toan10-${activeSession.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyMsg = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const hasPreviewMath = input.includes('$');

  const historyListContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-3 dark:border-slate-800">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
          {lang === 'vi' ? 'Lịch sử hội thoại' : 'Chat history'}
        </span>
        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{lang === 'vi' ? 'Mới' : 'New'}</span>
        </button>
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {sessions.map((s) => {
          const isActive = s.id === activeSession?.id;
          const dateLabel = new Date(s.updatedAt).toLocaleDateString(
            lang === 'vi' ? 'vi-VN' : 'en-US'
          );
          return (
            <div
              key={s.id}
              className={`rounded-lg border p-2.5 transition-colors ${
                isActive
                  ? 'border-sky-300 bg-sky-50/80 dark:border-sky-700 dark:bg-sky-950/50'
                  : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {renamingId === s.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSessions((prev) =>
                      prev.map((x) =>
                        x.id === s.id ? { ...x, title: renameDraft.trim() || x.title } : x
                      )
                    );
                    setRenamingId(null);
                  }}
                  className="flex gap-1"
                >
                  <input
                    autoFocus
                    type="text"
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-sky-400 bg-white px-2 py-1 text-xs dark:bg-slate-900"
                  />
                  <button
                    type="submit"
                    className="rounded bg-sky-600 px-2 py-1 text-xs font-semibold text-white"
                  >
                    OK
                  </button>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(s.id);
                      setSidebarOpen(false);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {s.title}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {dateLabel} · {s.messages.length} {lang === 'vi' ? 'tin' : 'msgs'}
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(s.id);
                        setRenameDraft(s.title);
                      }}
                      aria-label={lang === 'vi' ? 'Đổi tên' : 'Rename'}
                      className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(s.id)}
                      aria-label={lang === 'vi' ? 'Xoá cuộc trò chuyện' : 'Delete chat'}
                      className="rounded p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-1.5 border-t border-slate-200 p-2.5 dark:border-slate-800">
        <button
          type="button"
          onClick={handleExportTxt}
          className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{lang === 'vi' ? 'Xuất ra file .txt' : 'Export .txt'}</span>
        </button>

        {confirmClearAll ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleConfirmClearAll}
              className="min-h-[34px] flex-1 rounded-lg bg-rose-600 px-2 text-xs font-semibold text-white"
            >
              {lang === 'vi' ? 'Xác nhận xoá' : 'Confirm'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold dark:border-slate-700"
            >
              {lang === 'vi' ? 'Huỷ' : 'Cancel'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{lang === 'vi' ? 'Xoá tất cả lịch sử' : 'Clear all history'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
      {/* Desktop History Sidebar */}
      <aside className="hidden h-[680px] overflow-hidden rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        {historyListContent}
      </aside>

      {/* Mobile History Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/50 lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="h-full w-72 max-w-[85vw] bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex justify-end border-b border-slate-100 p-2 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close history"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100%-53px)]">{historyListContent}</div>
          </div>
        </div>
      )}

      {/* Main Chat Container */}
      <section className="flex min-h-[580px] max-h-[760px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {/* Chat Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
            >
              <History className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'Lịch sử' : 'History'}</span>
            </button>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {UI_STRINGS.tab5[lang]}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'vi'
                  ? 'Gợi mở từng bước theo SGK Toán 10 KNTT · Lịch sử tự lưu trên thiết bị'
                  : 'Step-by-step guided tutoring · Chat history saved locally'}
              </p>
            </div>
          </div>

          {/* Quick SGK problem picker */}
          <select
            value={selectedSgkId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedSgkId(id);
              const found = SGK_ITEMS.find((x) => x.id === id);
              if (found) {
                setInput(
                  lang === 'vi'
                    ? `Giúp mình giải "${found.name.vi}":\n${found.problem.vi}`
                    : `Please help me solve "${found.name.en}":\n${found.problem.en}`
                );
                textareaRef.current?.focus();
              }
            }}
            aria-label={lang === 'vi' ? 'Chọn bài trong SGK' : 'Pick a textbook problem'}
            className="min-h-[36px] max-w-[200px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">
              {lang === 'vi' ? 'Chọn bài SGK…' : 'Pick textbook item…'}
            </option>
            {SGK_ITEMS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name[lang]}
              </option>
            ))}
          </select>
        </div>

        {/* Messages Area */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {activeSession?.messages.length === 0 && (
            <div className="space-y-4 py-6 text-center">
              <p className="mx-auto max-w-md text-sm text-slate-600 dark:text-slate-300">
                {lang === 'vi'
                  ? 'Hãy đặt câu hỏi về hệ phương trình bậc nhất ba ẩn, phương pháp Gauss, hoặc chọn một gợi ý nhanh bên dưới.'
                  : 'Ask anything about linear systems in three unknowns, Gaussian elimination, or pick a quick prompt below.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_CHIPS.map((c, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(c[lang])}
                    className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {c[lang]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSession?.messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`group relative max-w-[92%] rounded-2xl px-4 py-3 text-sm sm:max-w-[82%] ${
                  m.role === 'user'
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                <RichText text={m.text} />
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopyMsg(m.id, m.text)}
                    aria-label={lang === 'vi' ? 'Sao chép tin nhắn' : 'Copy message'}
                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      m.role === 'user'
                        ? 'text-sky-100 hover:bg-sky-700'
                        : 'text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700'
                    }`}
                  >
                    {copiedId === m.id ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedId === m.id ? (lang === 'vi' ? 'Đã chép' : 'Copied') : lang === 'vi' ? 'Chép' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                {lang === 'vi' ? 'Gia sư đang soạn gợi ý…' : 'Tutor is writing…'}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
              <span>{errorMsg}</span>
              {lastFailedText && (
                <button
                  type="button"
                  onClick={() => sendMessage(lastFailedText)}
                  className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white"
                >
                  {lang === 'vi' ? 'Thử lại' : 'Retry'}
                </button>
              )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Full Solution Helper Button */}
        {activeSession && activeSession.messages.length > 0 && !loading && (
          <div className="flex justify-start border-t border-slate-100 px-4 pt-2 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                sendMessage(
                  lang === 'vi'
                    ? 'Cho mình xem lời giải đầy đủ nhé.'
                    : 'Please show me the full solution.',
                  true
                )
              }
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {lang === 'vi' ? 'Cho mình xem lời giải' : 'Show me the full solution'}
              </span>
            </button>
          </div>
        )}

        {/* Composer */}
        <div className="space-y-2 border-t border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/80">
          {/* Math symbol toolbar */}
          <div className="thin-scroll flex gap-1 overflow-x-auto pb-1">
            {SYMBOL_BUTTONS.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => insertSymbol(btn.insert, btn.cursorOffset ?? 0)}
                className="min-h-[32px] shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Live KaTeX preview when typing $...$ */}
          {hasPreviewMath && (
            <div className="rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm dark:border-sky-800 dark:bg-slate-950">
              <div className="mb-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-400">
                {lang === 'vi' ? 'Xem trước công thức' : 'Live formula preview'}
              </div>
              <RichText text={input} />
            </div>
          )}

          {/* Textarea + Send */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-end gap-2"
          >
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder={
                lang === 'vi'
                  ? 'Nhập câu hỏi (vd: x^2, sqrt(x), hoặc công thức trong $...$)...'
                  : 'Ask a question (e.g. x^2, sqrt(x), or LaTeX inside $...$)...'
              }
              className="min-h-[52px] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label={lang === 'vi' ? 'Gửi' : 'Send'}
              className="inline-flex min-h-[52px] min-w-[52px] shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
