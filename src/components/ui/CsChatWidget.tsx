'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MessageSquareText,
  X,
  Send,
  RotateCcw,
  ArrowUpRight,
  Lock,
  Maximize2,
  Minimize2,
  GripHorizontal,
} from 'lucide-react';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';
import { useAspirationModal } from '@/components/aspirations/AspirationModalProvider';
import { scrollToSection } from '@/lib/scroll';

interface ChatAction {
  type: 'open-aspiration' | 'scroll' | 'track-ticket';
  target?: string;
  code?: string;
  label: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  action?: ChatAction;
}

const DEFAULT_WIDTH = 396;
const DEFAULT_HEIGHT = 530;
const EXPANDED_WIDTH = 560;
const EXPANDED_HEIGHT = 680;
const MIN_WIDTH = 320;
const MIN_HEIGHT = 380;
const MARGIN = 16;

const QUICK_PROMPTS = [
  'Profil 4 Senator Papua Barat Daya',
  'Tugas dan fungsi DPD RI',
  'Prosedur penyampaian aspirasi',
  'Alamat dan jam layanan kantor',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Selamat datang di **Layanan Informasi Publik Kantor Perwakilan DPD RI Provinsi Papua Barat Daya**.\n\nKami siap membantu informasi mengenai kelembagaan **DPD RI**, profil **4 Senator Dapil Papua Barat Daya**, jadwal dan lokasi kantor di Kota Sorong, serta panduan penyampaian aspirasi masyarakat. Silakan sampaikan pertanyaan Anda.',
};

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, i) => {
    if (!part) return null;

    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-navy underline decoration-gold underline-offset-2 hover:text-gold-dark transition-colors"
        >
          {linkMatch[1]}
        </a>
      );
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-navy-subtle text-navy font-mono text-[11px] font-bold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic text-ink-secondary">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <span key={i}>{part}</span>;
  });
}

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-surface-border my-2" />);
      i += 1;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(
        <div
          key={`h-${i}`}
          className={
            level === 1
              ? 'text-[14px] font-extrabold text-navy tracking-tight pt-1'
              : 'text-[13px] font-extrabold text-navy tracking-tight pt-0.5'
          }
        >
          {renderInlineMarkdown(headingMatch[2])}
        </div>
      );
      i += 1;
      continue;
    }

    // Blockquote (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="border-l-2 border-gold bg-surface-muted/80 px-3 py-2 rounded-r-lg text-[12px] text-ink-secondary leading-relaxed"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} className={qIdx > 0 ? 'mt-1' : ''}>
              {renderInlineMarkdown(ql)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered bullet list (-, *, •)
    if (/^(?:[-*•])\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^(?:[-*•])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(?:[-*•])\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="space-y-1.5 pl-1">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 leading-relaxed">
              <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
              <span className="min-w-0 flex-1">{renderInlineMarkdown(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered numbered list (1. ..., 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { num: string; content: string }[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)\.\s+(.+)$/);
        if (m) items.push({ num: m[1], content: m[2] });
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="space-y-1.5">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 leading-relaxed">
              <span className="mt-[1px] min-w-[20px] h-5 px-1 rounded bg-navy-subtle text-navy font-mono text-[10.5px] font-bold flex items-center justify-center shrink-0">
                {item.num}
              </span>
              <span className="min-w-0 flex-1">{renderInlineMarkdown(item.content)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Standard paragraph (join consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^---+$/.test(lines[i].trim()) &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^(?:[-*•])\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>
    );
  }

  return <div className="space-y-2">{blocks}</div>;
}

function clampRect(rect: { x: number; y: number; width: number; height: number }) {
  if (typeof window === 'undefined') return rect;
  const maxW = Math.max(MIN_WIDTH, window.innerWidth - MARGIN * 2);
  const maxH = Math.max(MIN_HEIGHT, window.innerHeight - MARGIN * 2);
  const width = Math.min(Math.max(rect.width, MIN_WIDTH), maxW);
  const height = Math.min(Math.max(rect.height, MIN_HEIGHT), maxH);
  const x = Math.min(Math.max(rect.x, MARGIN), Math.max(MARGIN, window.innerWidth - width - MARGIN));
  const y = Math.min(Math.max(rect.y, MARGIN), Math.max(MARGIN, window.innerHeight - height - MARGIN));
  return { x, y, width, height };
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se';

export function CsChatWidget() {
  const pathname = usePathname();
  const { openAspirationModal } = useAspirationModal();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);

  const [rect, setRect] = useState<{ x: number; y: number; width: number; height: number } | null>(
    null
  );

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  // Initialize panel neatly in bottom-right corner when opened
  function openPanel() {
    if (typeof window !== 'undefined') {
      const w = Math.min(DEFAULT_WIDTH, window.innerWidth - MARGIN * 2);
      const h = Math.min(DEFAULT_HEIGHT, window.innerHeight - MARGIN * 2);
      setRect(
        clampRect({
          x: window.innerWidth - w - MARGIN,
          y: window.innerHeight - h - MARGIN,
          width: w,
          height: h,
        })
      );
      setIsExpanded(false);
    }
    setOpen(true);
  }

  // Keep panel inside viewport if browser window resizes
  useEffect(() => {
    if (!open) return;
    const onResize = () => {
      setRect((prev) => (prev ? clampRect(prev) : prev));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  // Auto-scroll to newest message only after conversation starts (keep top of welcome visible initially)
  useEffect(() => {
    if (!open || messages.length <= 1) return;
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (pathname.startsWith('/admin')) return null;

  function handleStartDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!rect) return;
    // Ignore drag if clicking buttons inside header
    if ((e.target as HTMLElement).closest('button')) return;

    e.preventDefault();
    setIsInteracting(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const originX = rect.x;
    const originY = rect.y;

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      setRect((prev) => (prev ? clampRect({ ...prev, x: originX + dx, y: originY + dy }) : prev));
    };

    const onPointerUp = () => {
      setIsInteracting(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  function handleStartResize(dir: ResizeDir, e: React.PointerEvent<HTMLDivElement>) {
    if (!rect) return;
    e.preventDefault();
    e.stopPropagation();
    setIsInteracting(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const startRect = { ...rect };

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const maxW = Math.max(MIN_WIDTH, window.innerWidth - MARGIN * 2);
      const maxH = Math.max(MIN_HEIGHT, window.innerHeight - MARGIN * 2);

      let nextX = startRect.x;
      let nextY = startRect.y;
      let nextW = startRect.width;
      let nextH = startRect.height;

      if (dir.includes('e')) {
        nextW = Math.min(Math.max(startRect.width + dx, MIN_WIDTH), window.innerWidth - startRect.x - MARGIN);
      }
      if (dir.includes('s')) {
        nextH = Math.min(Math.max(startRect.height + dy, MIN_HEIGHT), window.innerHeight - startRect.y - MARGIN);
      }
      if (dir.includes('w')) {
        const rightEdge = startRect.x + startRect.width;
        const proposedW = Math.min(Math.max(startRect.width - dx, MIN_WIDTH), Math.min(maxW, rightEdge - MARGIN));
        nextW = proposedW;
        nextX = rightEdge - proposedW;
      }
      if (dir.includes('n')) {
        const bottomEdge = startRect.y + startRect.height;
        const proposedH = Math.min(Math.max(startRect.height - dy, MIN_HEIGHT), Math.min(maxH, bottomEdge - MARGIN));
        nextH = proposedH;
        nextY = bottomEdge - proposedH;
      }

      setRect(clampRect({ x: nextX, y: nextY, width: nextW, height: nextH }));
      setIsExpanded(nextW >= EXPANDED_WIDTH - 20 || nextH >= EXPANDED_HEIGHT - 20);
    };

    const onPointerUp = () => {
      setIsInteracting(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  function handleToggleExpand() {
    if (!rect || typeof window === 'undefined') return;
    const targetW = isExpanded ? DEFAULT_WIDTH : EXPANDED_WIDTH;
    const targetH = isExpanded ? DEFAULT_HEIGHT : EXPANDED_HEIGHT;
    const rightEdge = rect.x + rect.width;
    const bottomEdge = rect.y + rect.height;

    const next = clampRect({
      x: rightEdge - targetW,
      y: bottomEdge - targetH,
      width: targetW,
      height: targetH,
    });
    setRect(next);
    setIsExpanded(!isExpanded);
  }

  async function sendMessage(text: string) {
    const cleaned = text.trim();
    if (!cleaned || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: cleaned,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleaned,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const json = await res.json();
      const replyText =
        res.ok && json.reply
          ? String(json.reply)
          : String(json.error ?? 'Maaf, terjadi gangguan sementara. Silakan coba lagi.');

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: replyText,
          action: json.action as ChatAction | undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: 'Koneksi ke layanan informasi terputus. Silakan coba beberapa saat lagi.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleAction(action: ChatAction) {
    if (action.type === 'open-aspiration') {
      setOpen(false);
      openAspirationModal();
      return;
    }
    if (action.type === 'scroll' && action.target) {
      setOpen(false);
      scrollToSection(action.target);
      return;
    }
    if (action.type === 'track-ticket' && action.code) {
      setOpen(false);
      window.dispatchEvent(new CustomEvent('dpd:track-ticket', { detail: { code: action.code } }));
      window.setTimeout(() => scrollToSection('lacak'), 120);
    }
  }

  function handleReset() {
    setMessages([INITIAL_MESSAGE]);
    setInput('');
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <>
      {/* Draggable & Resizable Chat Panel */}
      <AnimatePresence>
        {open && rect && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: EASE_EXECUTIVE }}
            style={{
              left: rect.x,
              top: rect.y,
              width: rect.width,
              height: rect.height,
            }}
            role="dialog"
            aria-label="Layanan Informasi Publik DPD RI Provinsi Papua Barat Daya"
            className={`fixed z-50 bg-white rounded-2xl border border-surface-border shadow-elevated flex flex-col overflow-hidden ${
              isInteracting ? 'select-none' : ''
            }`}
          >
            {/* Interactive Edge & Corner Resize Handles */}
            <div
              onPointerDown={(e) => handleStartResize('nw', e)}
              title="Tarik untuk ubah ukuran"
              className="absolute top-0 left-0 w-4 h-4 cursor-nwse-resize z-30"
            />
            <div
              onPointerDown={(e) => handleStartResize('ne', e)}
              title="Tarik untuk ubah ukuran"
              className="absolute top-0 right-0 w-4 h-4 cursor-nesw-resize z-30"
            />
            <div
              onPointerDown={(e) => handleStartResize('sw', e)}
              title="Tarik untuk ubah ukuran"
              className="absolute bottom-0 left-0 w-4 h-4 cursor-nesw-resize z-30"
            />
            <div
              onPointerDown={(e) => handleStartResize('se', e)}
              title="Tarik untuk ubah ukuran"
              className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-30"
            />
            <div
              onPointerDown={(e) => handleStartResize('w', e)}
              className="absolute top-4 bottom-4 left-0 w-1.5 cursor-ew-resize z-20"
            />
            <div
              onPointerDown={(e) => handleStartResize('e', e)}
              className="absolute top-4 bottom-4 right-0 w-1.5 cursor-ew-resize z-20"
            />
            <div
              onPointerDown={(e) => handleStartResize('n', e)}
              className="absolute left-4 right-4 top-0 h-1.5 cursor-ns-resize z-20"
            />
            <div
              onPointerDown={(e) => handleStartResize('s', e)}
              className="absolute left-4 right-4 bottom-0 h-1.5 cursor-ns-resize z-20"
            />

            {/* Draggable Header Panel */}
            <div
              onPointerDown={handleStartDrag}
              title="Tahan & geser untuk memindahkan posisi jendela"
              className="bg-navy text-white px-4 py-3 flex items-center justify-between gap-3 shrink-0 cursor-grab active:cursor-grabbing select-none"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center">
                  <Image
                    src="/images/logo-dpd.png"
                    alt="Logo DPD RI"
                    width={28}
                    height={28}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13.5px] font-extrabold text-white truncate">
                      Layanan Informasi
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-gold text-[9px] font-extrabold uppercase tracking-wider text-white shrink-0">
                      DPD RI
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-stone-300 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    <span className="truncate">Kantor Perwakilan Papua Barat Daya</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <span
                  className="hidden sm:inline-flex p-1.5 text-stone-400"
                  aria-hidden="true"
                >
                  <GripHorizontal className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <button
                  type="button"
                  onClick={handleToggleExpand}
                  title={isExpanded ? 'Perkecil panel' : 'Perbesar panel'}
                  aria-label={isExpanded ? 'Perkecil panel' : 'Perbesar panel'}
                  className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {isExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Mulai percakapan baru"
                  aria-label="Mulai percakapan baru"
                  className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup jendela layanan informasi"
                  className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Topic Lock Notice Strip */}
            <div className="px-4 py-2 bg-surface-muted border-b border-surface-border flex items-center gap-2 text-[11px] text-ink-secondary shrink-0">
              <Lock className="w-3.5 h-3.5 text-gold-dark shrink-0" strokeWidth={1.75} />
              <span className="truncate">
                Khusus informasi kelembagaan DPD RI &amp; layanan aspirasi
              </span>
            </div>

            {/* Chat Messages Body (Scrollbar Hidden for Clean Look) */}
            <div
              ref={messagesContainerRef}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-surface-muted/35 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'bg-navy text-white rounded-br-sm shadow-sm'
                          : 'bg-white border border-surface-border text-ink-secondary rounded-bl-sm shadow-card'
                      }`}
                    >
                      {isUser ? msg.content : renderMarkdown(msg.content)}
                    </div>

                    {msg.action && (
                      <button
                        type="button"
                        onClick={() => handleAction(msg.action!)}
                        className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-subtle hover:bg-navy text-navy hover:text-white border border-surface-border text-xs font-bold transition-colors"
                      >
                        <span>{msg.action.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                );
              })}

              {/* Quick Starter Prompts on Initial State */}
              {messages.length === 1 && !loading && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-navy-subtle border border-surface-border text-xs font-semibold text-navy text-left transition-colors shadow-sm"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {loading && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white border border-surface-border shadow-card flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce" />
                  </div>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-3 bg-white border-t border-surface-border flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tulis pertanyaan seputar layanan DPD RI..."
                aria-label="Tulis pertanyaan seputar layanan DPD RI"
                className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-surface-muted/60 focus:bg-white border border-surface-border rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Kirim pesan"
                className="w-10 h-10 rounded-xl bg-navy hover:bg-navy-light disabled:opacity-45 text-white flex items-center justify-center shrink-0 transition-colors"
              >
                <Send className="w-4 h-4 text-[#E6CAA8]" strokeWidth={1.75} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button — Automatically Hidden While Chat Panel Is Open */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.18, ease: EASE_EXECUTIVE }}
            type="button"
            onClick={openPanel}
            aria-label="Buka Layanan Informasi DPD RI"
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-navy hover:bg-navy-light text-white shadow-elevated transition-colors duration-200 group"
          >
            <span className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-navy-dark">
              <MessageSquareText className="w-4 h-4 text-[#E6CAA8]" strokeWidth={1.85} />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-navy" />
            </span>
            <div className="text-left leading-tight hidden sm:block pr-1">
              <div className="text-xs font-extrabold text-white">Pusat Informasi</div>
              <div className="text-[10px] text-stone-300 font-medium">Layanan Publik PBD</div>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
