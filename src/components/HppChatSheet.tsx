import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Calculator,
  Check,
  Copy,
  Edit3,
  Percent,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Square,
  TrendingUp,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall.ts';
import { formatPercent, formatRupiah } from '../lib/format.ts';
import { getMarginHealth } from '../lib/hppCalculator.ts';
import {
  buildHppChatContextPayload,
  buildQuickPrompts,
  extractFollowUpSuggestions,
  findMentionedProducts,
  formatChatTime,
  parseChatBlocks,
  type ChatBlock,
  type HppChatMessage,
  type InlineSpan,
} from '../lib/hppChatContext.ts';
import type { ProfitLossReport } from '../lib/profitAnalyzer.ts';
import type { Ingredient, Product, StoreProfile } from '../types/business.ts';

interface HppChatSheetProps {
  open: boolean;
  isAuthenticated: boolean;
  userUid: string | null;
  profile: Pick<StoreProfile, 'businessName' | 'defaultMarginPercent'>;
  ingredients: Ingredient[];
  products: Product[];
  report?: ProfitLossReport | null;
  periodLabel?: string;
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
  onClose: () => void;
  onEditProduct?: (product: Product) => void;
  onRequestSignIn?: () => void;
}

const STORAGE_PREFIX = 'labaku_hpp_chat_v1_';
const MAX_STORED_MESSAGES = 30;
const STARTER_ICONS = [Calculator, ShoppingBag, Percent, TrendingUp] as const;

export function LabaBotAvatar({ className = 'h-8 w-8' }: { className?: string }) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0C213B" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="13" fill={`url(#${gradId})`} />
      {/* Antenna spark */}
      <line x1="20" y1="7.5" x2="20" y2="12" stroke="#93C5FD" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="20" cy="6.6" r="2.2" fill="#34D399" />
      {/* Robot head silhouette */}
      <rect
        x="8.5"
        y="12"
        width="23"
        height="18"
        rx="7.5"
        fill="#FFFFFF"
        fillOpacity="0.16"
        stroke="#BAE6FD"
        strokeWidth="1.5"
      />
      {/* Dark visor */}
      <rect x="12" y="15.5" width="16" height="9" rx="4.5" fill="#09192E" />
      {/* Expressive eyes */}
      <circle cx="16.5" cy="20" r="2.1" fill="#34D399" />
      <circle cx="23.5" cy="20" r="2.1" fill="#60A5FA" />
      {/* Subtle smile curve */}
      <path
        d="M17.2 26.8C18.1 27.6 21.9 27.6 22.8 26.8"
        stroke="#BAE6FD"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function readSessionMessages(storageKey: string): HppChatMessage[] {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is HppChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          typeof m.createdAtMs === 'number'
      )
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

function writeSessionMessages(storageKey: string, messages: HppChatMessage[]): void {
  try {
    const clean = messages.filter((m) => m.text.trim().length > 0).slice(-MAX_STORED_MESSAGES);
    if (clean.length === 0) {
      window.sessionStorage.removeItem(storageKey);
    } else {
      window.sessionStorage.setItem(storageKey, JSON.stringify(clean));
    }
  } catch {
    // ignore storage quota errors
  }
}

function makeMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function renderInlineSpans(spans: InlineSpan[]) {
  return spans.map((span, idx) => {
    if (span.type === 'bold') {
      return (
        <strong key={idx} className="font-bold text-[#0F172A] dark:text-white">
          {span.value}
        </strong>
      );
    }
    if (span.type === 'italic') {
      return (
        <em key={idx} className="italic text-slate-500 dark:text-slate-400">
          {span.value}
        </em>
      );
    }
    if (span.type === 'code') {
      return (
        <code
          key={idx}
          className="font-num rounded-md bg-slate-100 px-1.5 py-0.5 text-[12px] font-semibold text-[#0F2744] dark:bg-[#0B1728] dark:text-[#93C5FD]"
        >
          {span.value}
        </code>
      );
    }
    return <span key={idx}>{span.value}</span>;
  });
}

function renderChatBlock(block: ChatBlock, idx: number) {
  switch (block.type) {
    case 'heading':
      return (
        <p
          key={idx}
          className={`font-extrabold tracking-tight text-[#0F2744] dark:text-white ${
            idx > 0 ? 'mt-3' : ''
          } ${block.level <= 2 ? 'text-[14px]' : 'text-[13px]'}`}
        >
          {renderInlineSpans(block.spans)}
        </p>
      );
    case 'paragraph':
      return (
        <p key={idx} className={idx > 0 ? 'mt-2' : ''}>
          {renderInlineSpans(block.spans)}
        </p>
      );
    case 'ul':
      return (
        <ul key={idx} className={`list-disc space-y-1 pl-4 ${idx > 0 ? 'mt-2' : ''}`}>
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>{renderInlineSpans(item)}</li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol key={idx} className={`list-decimal space-y-1 pl-4 ${idx > 0 ? 'mt-2' : ''}`}>
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>{renderInlineSpans(item)}</li>
          ))}
        </ol>
      );
    case 'table':
      return (
        <div
          key={idx}
          className={`overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/80 ${
            idx > 0 ? 'mt-2.5' : ''
          }`}
        >
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] font-bold text-[#0F2744] dark:border-slate-700 dark:bg-[#0D1A2C] dark:text-slate-200">
                {block.headers.map((cell, cIdx) => (
                  <th key={cIdx} className="whitespace-nowrap px-2.5 py-2">
                    {renderInlineSpans(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="tabular whitespace-nowrap px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
                    >
                      {renderInlineSpans(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'rule':
      return <hr key={idx} className="my-2.5 border-slate-200 dark:border-slate-700" />;
  }
}

function ProductSnapshotCard({
  product,
  onEdit,
}: {
  product: Product;
  onEdit?: (product: Product) => void;
}) {
  const health = getMarginHealth(product.marginPercent);
  const badgeTone =
    health.level === 'SEHAT'
      ? 'bg-[#E6F4EF] text-[#0B6E4B] dark:bg-emerald-950/60 dark:text-emerald-300'
      : health.level === 'CUKUP'
        ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/60 dark:text-amber-300'
        : 'bg-[#FFE4E6] text-[#9F1239] dark:bg-rose-950/60 dark:text-rose-300';

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs dark:border-slate-700/80 dark:bg-[#0F1E33]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#0F172A] dark:text-white">
            {product.name}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Data katalog · {product.mode === 'RECIPE' ? 'Resep' : 'Beli-Jual'} / {product.unitLabel}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeTone}`}>
          {health.shortLabel} {formatPercent(product.marginPercent)}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#F8FAFC] p-2 text-[11px] dark:bg-[#0B1524]">
        <div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">HPP</p>
          <p className="font-num font-bold text-[#0F172A] dark:text-white">
            {formatRupiah(product.hppPerUnit)}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">Harga Jual</p>
          <p className="font-num font-bold text-[#0F172A] dark:text-white">
            {formatRupiah(product.sellingPrice)}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">Laba/unit</p>
          <p
            className={`font-num font-bold ${
              product.profitPerUnit >= 0
                ? 'text-[#0E8A5F] dark:text-emerald-400'
                : 'text-[#BE123C] dark:text-rose-400'
            }`}
          >
            {formatRupiah(product.profitPerUnit)}
          </p>
        </div>
      </div>

      {onEdit && (
        <button
          type="button"
          onClick={() => onEdit(product)}
          className="mt-2 inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-bold text-[#0F2744] transition hover:bg-[#F1F5F9] active:scale-[0.985] dark:border-slate-700 dark:bg-[#132136] dark:text-[#93C5FD] dark:hover:bg-[#1A2D48]"
        >
          <Edit3 className="h-3.5 w-3.5" />
          Buka di Kalkulator HPP
        </button>
      )}
    </div>
  );
}

export function HppChatSheet({
  open,
  isAuthenticated,
  userUid,
  profile,
  ingredients,
  products,
  report,
  periodLabel,
  initialPrompt,
  onConsumeInitialPrompt,
  onClose,
  onEditProduct,
  onRequestSignIn,
}: HppChatSheetProps) {
  const storageKey = `${STORAGE_PREFIX}${userUid ?? 'guest'}`;
  const isOnline = useOnlineStatus();
  const [messages, setMessages] = useState<HppChatMessage[]>(() => readSessionMessages(storageKey));
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openedAtMs] = useState(() => Date.now());

  const abortRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesRef = useRef<HppChatMessage[]>(messages);
  messagesRef.current = messages;

  // Switch stored conversation thread if active user changes
  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setMessages(readSessionMessages(storageKey));
  }, [storageKey]);

  // Persist settled messages inside sessionStorage
  useEffect(() => {
    if (!streaming) {
      writeSessionMessages(storageKey, messages);
    }
  }, [messages, streaming, storageKey]);

  // Cleanup active request & timers when unmounting
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Scroll smoothly to bottom as messages arrive
  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth' });
  }, [messages, open, streaming]);

  // Close with Escape and focus composer gently on tablet/desktop
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    if (window.innerWidth >= 768) {
      window.setTimeout(() => textareaRef.current?.focus(), 80);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const quickPrompts = useMemo(
    () => buildQuickPrompts({ isAuthenticated, products, ingredients }),
    [isAuthenticated, products, ingredients]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || streaming) return;

      if (!isOnline) {
        const now = Date.now();
        setMessages((prev) => [
          ...prev,
          { id: makeMessageId(), role: 'user', text: trimmed, createdAtMs: now },
          {
            id: makeMessageId(),
            role: 'model',
            text: '',
            createdAtMs: now + 1,
            error: 'Koneksi internet sedang terputus. Sambungkan kembali jaringan untuk mengirim chat.',
          },
        ]);
        setDraft('');
        return;
      }

      const matchedIds = isAuthenticated
        ? findMentionedProducts(trimmed, products, 3).map((p) => p.id)
        : [];

      const now = Date.now();
      const userMsg: HppChatMessage = {
        id: makeMessageId(),
        role: 'user',
        text: trimmed,
        createdAtMs: now,
      };
      const assistantId = makeMessageId();
      const placeholder: HppChatMessage = {
        id: assistantId,
        role: 'model',
        text: '',
        createdAtMs: now + 1,
        matchedProductIds: matchedIds.length > 0 ? matchedIds : undefined,
      };

      const historyPayload = [...messagesRef.current, userMsg]
        .filter((m) => m.text.trim().length > 0 && !m.error)
        .slice(-20)
        .map((m) => ({
          role: m.role,
          text: m.role === 'model' ? extractFollowUpSuggestions(m.text).visibleText : m.text,
        }))
        .filter((m) => m.text.trim().length > 0);

      const contextPayload = buildHppChatContextPayload({
        isAuthenticated,
        profile,
        ingredients,
        products,
        report,
        periodLabel,
      });

      setMessages((prev) => [...prev, userMsg, placeholder]);
      setDraft('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setStreaming(true);

      try {
        const response = await fetch('/api/chat-hpp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyPayload,
            context: contextPayload,
          }),
          signal: controller.signal,
        });

        const contentType = response.headers.get('content-type') ?? '';
        if (!response.ok || !contentType.includes('text/event-stream') || !response.body) {
          let errMsg = 'Maaf, LabaBot gagal memproses pertanyaan HPP. Silakan coba kembali.';
          try {
            const errJson = (await response.json()) as { error?: unknown };
            if (typeof errJson.error === 'string' && errJson.error.trim()) {
              errMsg = errJson.error.trim();
            }
          } catch {
            // keep default error text
          }
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, error: errMsg } : m))
          );
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        const applyFrame = (frame: string) => {
          const dataLines = frame
            .split('\n')
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());
          if (dataLines.length === 0) return;
          const payloadStr = dataLines.join('\n');
          let parsed: { delta?: string; done?: boolean; error?: string };
          try {
            parsed = JSON.parse(payloadStr) as { delta?: string; done?: boolean; error?: string };
          } catch {
            return;
          }
          if (typeof parsed.delta === 'string' && parsed.delta.length > 0) {
            const delta = parsed.delta;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, text: m.text + delta } : m))
            );
          }
          if (typeof parsed.error === 'string' && parsed.error.trim()) {
            const errText = parsed.error.trim();
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, error: errText } : m))
            );
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';
          for (const frame of frames) {
            if (frame.trim()) applyFrame(frame);
          }
        }
        const tail = buffer + decoder.decode();
        if (tail.trim()) applyFrame(tail);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId && !m.text.trim()
                ? { ...m, error: 'Pembuatan jawaban dihentikan.' }
                : m
            )
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    error: 'Tidak dapat terhubung ke LabaBot. Periksa koneksi lalu coba lagi.',
                  }
                : m
            )
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setStreaming(false);
      }
    },
    [streaming, isOnline, isAuthenticated, products, profile, ingredients, report, periodLabel]
  );

  // Auto-dispatch deep-linked prompt (e.g., tapping "Chat AI" on a product row)
  useEffect(() => {
    if (!open || !initialPrompt || streaming) return;
    const text = initialPrompt;
    onConsumeInitialPrompt?.();
    void sendMessage(text);
  }, [open, initialPrompt, streaming, onConsumeInitialPrompt, sendMessage]);

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleReset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setMessages([]);
    writeSessionMessages(storageKey, []);
  };

  const handleRegenerate = (assistantMsgId: string) => {
    if (streaming) return;
    const idx = messagesRef.current.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;
    const prevUser = messagesRef.current[idx - 1];
    if (prevUser.role !== 'user') return;
    const retryText = prevUser.text;
    const trimmedHistory = messagesRef.current.slice(0, idx - 1);
    messagesRef.current = trimmedHistory;
    setMessages(trimmedHistory);
    void sendMessage(retryText);
  };

  const handleCopyReply = async (msgId: string, plainMarkdown: string) => {
    const cleanText = plainMarkdown.replace(/\*\*/g, '').replace(/`/g, '').trim();
    if (!cleanText) return;
    try {
      await navigator.clipboard.writeText(cleanText);
      setCopiedId(msgId);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // clipboard blocked in restricted context
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(draft);
    }
  };

  const handleDraftChange = (value: string) => {
    setDraft(value.slice(0, 2000));
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }
  };

  if (!open) return null;

  const headerSubtitle = streaming
    ? 'Sedang mengetik jawaban...'
    : isAuthenticated
      ? products.length > 0 || ingredients.length > 0
        ? `Asisten AI · ${products.length} produk & ${ingredients.length} bahan`
        : 'Asisten AI · Siap hitung resep & margin'
      : 'Asisten AI HPP · Simulasi cepat';

  const greetingText =
    isAuthenticated && products.length > 0
      ? `Halo! Saya **LabaBot**, asisten AI HPP untuk **${profile.businessName || 'usaha Anda'}**. Semua ${products.length} produk dan ${ingredients.length} bahan baku sudah terbaca—mau cek modal produk yang mana hari ini?`
      : 'Halo! Saya **LabaBot**, asisten AI HPP Anda. Kirimkan daftar bahan beserta harganya atau modal kulakan, nanti saya hitungkan **HPP per unit**, **laba bersih**, dan **harga jual aman** dalam hitungan detik.';

  const greetingBlocks = parseChatBlocks(greetingText);

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hpp-chat-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up md:animate-drawer-in flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[#EEF2F7] text-[#0F172A] shadow-2xl md:h-full md:max-w-[468px] md:rounded-none md:rounded-l-[28px] dark:bg-[#09121F] dark:text-[#F1F5F9]">
        {/* AI Bot Header */}
        <header className="shrink-0 bg-gradient-to-r from-[#0B1E36] via-[#0F2744] to-[#173D6B] px-4 pt-2.5 pb-3.5 text-white shadow-sm md:px-5 md:pt-4 md:pb-4">
          <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-white/30 md:hidden" />
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <LabaBotAvatar className="h-10 w-10 shrink-0 rounded-[13px] shadow-md ring-1 ring-white/20" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2
                    id="hpp-chat-title"
                    className="truncate text-[15.5px] font-extrabold leading-tight tracking-tight"
                  >
                    LabaBot
                  </h2>
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#6EE7B7] ring-1 ring-emerald-300/30">
                    <Sparkles className="h-2.5 w-2.5" />
                    AI
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] font-medium text-slate-300">
                  {headerSubtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Mulai chat baru"
                  title="Obrolan baru"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/12 active:scale-95"
                >
                  <RotateCcw className="h-[18px] w-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup chat LabaBot"
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/12 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Offline Banner */}
        {!isOnline && (
          <div className="flex shrink-0 items-center gap-2 border-b border-amber-200 bg-[#FEF3C7] px-4 py-2 text-xs font-semibold text-[#92400E] dark:border-amber-900/50 dark:bg-amber-950/60 dark:text-amber-200">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Anda sedang offline. Sambungkan internet untuk chat dengan LabaBot.</span>
          </div>
        )}

        {/* Conversational Bot Thread */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 md:px-4">
          {/* Date pill */}
          <div className="mb-4 flex justify-center">
            <span className="rounded-full bg-slate-200/80 px-3 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:bg-slate-800/80 dark:text-slate-400">
              Hari ini
            </span>
          </div>

          <div className="space-y-4">
            {/* Authentic Opening Bot Greeting Bubble */}
            <div className="flex items-start gap-2.5">
              <LabaBotAvatar className="mt-0.5 h-8 w-8 shrink-0 rounded-[11px] shadow-xs" />
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex items-center gap-1.5 px-0.5">
                  <span className="text-[11.5px] font-bold text-[#0F2744] dark:text-slate-200">
                    LabaBot
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    {formatChatTime(openedAtMs)}
                  </span>
                </div>

                <div className="max-w-[96%] rounded-2xl rounded-tl-sm border border-slate-200/90 bg-white px-4 py-3 text-[13.5px] leading-relaxed text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-[#132136] dark:text-slate-200">
                  {greetingBlocks.map((block, bIdx) => renderChatBlock(block, bIdx))}

                  {!isAuthenticated && onRequestSignIn && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRequestSignIn();
                      }}
                      className="mt-3 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#EFF6FF] px-3 text-[11.5px] font-bold text-[#1D4ED8] transition hover:bg-[#DBEAFE] active:scale-95 dark:bg-[#1B314F] dark:text-[#93C5FD]"
                    >
                      <Sparkles className="h-3 w-3" />
                      Masuk Google agar katalog terbaca otomatis
                    </button>
                  )}
                </div>

                {/* Quick Reply Chips visible before first user turn */}
                {messages.length === 0 && (
                  <div className="space-y-3 pt-0.5">
                    {isAuthenticated && products.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="px-0.5 text-[10.5px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          Cek Cepat Produk
                        </p>
                        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                          {products.slice(0, 8).map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() =>
                                void sendMessage(
                                  `Cek rincian HPP, laba per ${p.unitLabel}, dan kesehatan margin ${p.name}.`
                                )
                              }
                              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0F2744] shadow-2xs transition hover:border-[#2563EB] active:scale-95 dark:border-slate-700 dark:bg-[#132136] dark:text-slate-100"
                            >
                              <span className="max-w-[130px] truncate">{p.name}</span>
                              <span className="font-num text-[11px] font-bold text-[#0E8A5F] dark:text-emerald-400">
                                {formatRupiah(p.hppPerUnit)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {quickPrompts.map((item, idx) => {
                        const Icon = STARTER_ICONS[idx % STARTER_ICONS.length];
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => void sendMessage(item.prompt)}
                            className="flex min-h-[46px] items-center gap-2.5 rounded-2xl border border-[#2563EB]/20 bg-white/95 px-3 py-2.5 text-left text-[12.5px] font-semibold leading-snug text-[#0F2744] shadow-2xs transition hover:border-[#2563EB]/60 hover:bg-[#F8FBFF] active:scale-[0.98] dark:border-slate-700/90 dark:bg-[#111F33] dark:text-slate-100 dark:hover:border-[#60A5FA]/60"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB] dark:bg-[#1B314F] dark:text-[#60A5FA]">
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="line-clamp-2">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Dynamic Conversation Turns */}
            {messages.map((msg, idx) => {
              const isLast = idx === messages.length - 1;
              const isActivelyStreaming = streaming && isLast && msg.role === 'model';

              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex flex-col items-end gap-1">
                    <div className="max-w-[84%] rounded-2xl rounded-br-sm bg-gradient-to-br from-[#0F2744] to-[#1A4070] px-4 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap text-white shadow-sm dark:from-[#2563EB] dark:to-[#1D4ED8]">
                      {msg.text}
                    </div>
                    <span className="px-1 text-[10px] font-medium text-slate-400">
                      Anda · {formatChatTime(msg.createdAtMs)}
                    </span>
                  </div>
                );
              }

              const { visibleText, suggestions } = extractFollowUpSuggestions(msg.text);
              const matchedProducts = (msg.matchedProductIds ?? [])
                .map((id) => productById.get(id))
                .filter((p): p is Product => Boolean(p));
              const blocks = visibleText ? parseChatBlocks(visibleText) : [];
              const showFollowUps =
                isLast && !isActivelyStreaming && !msg.error && suggestions.length > 0;
              const isCopied = copiedId === msg.id;

              return (
                <div key={msg.id} className="flex items-start gap-2.5">
                  <LabaBotAvatar className="mt-0.5 h-8 w-8 shrink-0 rounded-[11px] shadow-xs" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-1.5 px-0.5">
                      <span className="text-[11.5px] font-bold text-[#0F2744] dark:text-slate-200">
                        LabaBot
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">
                        {isActivelyStreaming ? 'mengetik...' : formatChatTime(msg.createdAtMs)}
                      </span>
                    </div>

                    <div className="inline-block max-w-[96%] rounded-2xl rounded-tl-sm border border-slate-200/90 bg-white px-4 py-3 text-[13.5px] leading-relaxed text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-[#132136] dark:text-slate-200">
                      {blocks.length > 0 ? (
                        <div>
                          {blocks.map((block, bIdx) => renderChatBlock(block, bIdx))}
                          {isActivelyStreaming && (
                            <span
                              aria-hidden="true"
                              className="ml-1 inline-block h-3.5 w-1.5 align-middle rounded-xs bg-[#2563EB] dark:bg-[#60A5FA]"
                            />
                          )}
                        </div>
                      ) : isActivelyStreaming ? (
                        <div className="flex items-center gap-2 py-0.5" aria-live="polite">
                          <span className="flex items-center gap-1" aria-hidden="true">
                            <span className="animate-bot-dot h-2 w-2 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]" />
                            <span className="animate-bot-dot-2 h-2 w-2 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]" />
                            <span className="animate-bot-dot-3 h-2 w-2 rounded-full bg-[#0E8A5F] dark:bg-[#34D399]" />
                          </span>
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Menghitung HPP...
                          </span>
                        </div>
                      ) : null}

                      {msg.error && (
                        <div
                          role="alert"
                          className={`flex flex-col gap-2 rounded-xl border border-rose-200 bg-[#FFE4E6]/80 px-3 py-2.5 text-xs font-medium text-[#9F1239] dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200 ${
                            blocks.length > 0 ? 'mt-3' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{msg.error}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRegenerate(msg.id)}
                            className="self-start rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#9F1239] shadow-2xs transition active:scale-95 dark:bg-rose-900/60 dark:text-rose-100"
                          >
                            Coba lagi
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Bot utility actions bar */}
                    {!isActivelyStreaming && visibleText.length > 0 && (
                      <div className="flex items-center gap-1 px-0.5">
                        <button
                          type="button"
                          onClick={() => void handleCopyReply(msg.id, visibleText)}
                          className="inline-flex min-h-[28px] items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-[#0F2744] active:scale-95 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3 w-3 text-[#0E8A5F] dark:text-emerald-400" />
                              <span className="text-[#0E8A5F] dark:text-emerald-400">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRegenerate(msg.id)}
                          className="inline-flex min-h-[28px] items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-[#0F2744] active:scale-95 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Hitung ulang</span>
                        </button>
                      </div>
                    )}

                    {/* Verified catalog HPP cards when product matches */}
                    {matchedProducts.length > 0 && !isActivelyStreaming && (
                      <div className="max-w-[96%] space-y-2">
                        {matchedProducts.map((product) => (
                          <ProductSnapshotCard
                            key={product.id}
                            product={product}
                            onEdit={
                              onEditProduct
                                ? (selected) => {
                                    onClose();
                                    onEditProduct(selected);
                                  }
                                : undefined
                            }
                          />
                        ))}
                      </div>
                    )}

                    {/* Contextual AI follow-up quick replies */}
                    {showFollowUps && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5" aria-label="Saran pertanyaan lanjutan">
                        {suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => void sendMessage(suggestion)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#2563EB]/30 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#0F2744] shadow-2xs transition hover:border-[#2563EB] hover:bg-[#EFF6FF] active:scale-95 dark:border-[#60A5FA]/35 dark:bg-[#122238] dark:text-[#BFDBFE] dark:hover:bg-[#19304E]"
                          >
                            <Sparkles className="h-3 w-3 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
                            <span>{suggestion}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={scrollEndRef} />
          </div>
        </div>

        {/* Sticky Bottom Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(draft);
          }}
          className="shrink-0 border-t border-slate-200/90 bg-white px-3 pt-2.5 pb-[calc(0.7rem+env(safe-area-inset-bottom,0px))] md:px-4 dark:border-slate-800 dark:bg-[#0E1A2B]"
        >
          <div className="flex items-end gap-2 rounded-3xl border border-slate-200 bg-[#F4F7FB] p-1.5 pl-4 transition focus-within:border-[#2563EB] focus-within:bg-white dark:border-slate-700 dark:bg-[#132136] dark:focus-within:border-[#60A5FA]">
            <label htmlFor="hpp-chat-input" className="sr-only">
              Kirim pesan ke LabaBot AI
            </label>
            <textarea
              id="hpp-chat-input"
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tanya LabaBot soal HPP atau margin..."
              className="max-h-[120px] min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[13.5px] leading-snug text-[#0F172A] placeholder:text-slate-400 focus:outline-none dark:text-white"
            />
            {streaming ? (
              <button
                type="button"
                onClick={handleStop}
                aria-label="Hentikan jawaban"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#BE123C] text-white shadow-xs transition active:scale-95"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Kirim pesan ke LabaBot"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#0F2744] text-white shadow-sm transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowUp className="h-5 w-5 stroke-[2.5]" />
              </button>
            )}
          </div>
          <p className="mt-1.5 text-center text-[10px] text-slate-400 dark:text-slate-500">
            LabaBot AI · Periksa kembali angka sebelum menetapkan harga jual
          </p>
        </form>
      </div>
    </div>
  );
}
