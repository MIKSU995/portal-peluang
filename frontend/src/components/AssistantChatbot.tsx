'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  X,
  Send,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  MapPin,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/opportunities';

interface LinkCheckData {
  url: string;
  domain: string;
  verdict: 'AMAN' | 'PERLU_WASPADA' | 'INDIKASI_SCAM';
  score: number;
}

interface LocationCheckData {
  query: string;
  verdict: 'TERVERIFIKASI_DI_PETA' | 'ONLINE_PROGRAM' | 'PERLU_KONFIRMASI_ALAMAT';
  matchedDisplayName: string | null;
  mapsUrl: string;
}

interface SuggestedAction {
  label: string;
  type: 'OPEN_GPS' | 'CREATE_REMINDER' | 'OPEN_APPLY' | 'REPORT_FEEDBACK';
  href?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  linkCheck?: LinkCheckData | null;
  locationCheck?: LocationCheckData | null;
  suggestedActions?: SuggestedAction[];
}

interface AssistantChatbotProps {
  onOpenFeedback?: () => void;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome',
    role: 'assistant',
    text: 'Halo! Saya Asisten Keamanan KesempatanKita. Tempelkan link pendaftaran, pesan broadcast WA/IG, atau alamat lokasi offline untuk saya cek keasliannya.',
  },
];

const QUICK_PROMPTS = [
  {
    label: 'Cek Link Resmi',
    prompt: 'Tolong cek apakah link https://www.gotocompany.com/careers aman dan valid?',
  },
  {
    label: 'Cek Lokasi Offline',
    prompt: 'Pastikan apakah lokasi Jakarta Selatan untuk magang GoTo valid di peta.',
  },
  {
    label: 'Cek Broadcast WA',
    prompt: 'Cek pesan ini: Lowongan kerja tanpa seleksi, daftar via https://bit.ly/loker-cepat dan transfer uang jaminan.',
  },
];

export const AssistantChatbot: React.FC<AssistantChatbotProps> = ({ onOpenFeedback }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });

      const json = await res.json();
      if (!res.ok || !json?.data) {
        throw new Error(json?.message || 'Gagal memproses verifikasi.');
      }

      const data = json.data;
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Selesai diverifikasi.',
        linkCheck: data.linkCheck || null,
        locationCheck: data.locationCheck || null,
        suggestedActions: Array.isArray(data.suggestedActions) ? data.suggestedActions : [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            err?.message ||
            'Tidak dapat terhubung ke server verifikasi saat ini. Pastikan backend aktif.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const renderLinkBadge = (check: LinkCheckData) => {
    if (check.verdict === 'AMAN') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold">
          <ShieldCheck className="w-3 h-3" />
          AMAN ({check.score}/100)
        </span>
      );
    }
    if (check.verdict === 'INDIKASI_SCAM') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/30 text-[10px] font-semibold">
          <ShieldAlert className="w-3 h-3" />
          INDIKASI SCAM ({check.score}/100)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[10px] font-semibold">
        <AlertTriangle className="w-3 h-3" />
        PERLU WASPADA ({check.score}/100)
      </span>
    );
  };

  const renderLocationBadge = (loc: LocationCheckData) => {
    if (loc.verdict === 'TERVERIFIKASI_DI_PETA') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold">
          <MapPin className="w-3 h-3" />
          TERVERIFIKASI DI PETA
        </span>
      );
    }
    if (loc.verdict === 'ONLINE_PROGRAM') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.08] text-zinc-300 border border-white/[0.1] text-[10px] font-semibold">
          <MapPin className="w-3 h-3" />
          PROGRAM ONLINE
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[10px] font-semibold">
        <MapPin className="w-3 h-3" />
        KONFIRMASI ALAMAT
      </span>
    );
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Buka Asisten Verifikasi AI"
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 h-11 px-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs inline-flex items-center gap-2 btn-3d"
      >
        {isOpen ? <X className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
        <span className="hidden sm:inline">{isOpen ? 'Tutup AI' : 'Cek AI Anti-Scam'}</span>
      </button>

      {/* Popover Chat */}
      {isOpen && (
        <div className="fixed inset-x-3 bottom-16 sm:inset-auto sm:bottom-20 sm:right-6 sm:w-[390px] max-h-[75vh] z-40 card-3d border border-white/[0.12] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in-up">
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/[0.08] bg-[#161922]/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-400 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-zinc-100">Asisten Verifikasi AI</h3>
                <p className="text-[10px] text-zinc-400">
                  Cek link anti-scam &amp; lokasi offline
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3 py-2.5 space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-amber-400 text-zinc-950 font-medium'
                      : 'bg-[#161922] border border-white/[0.08] text-zinc-200'
                  }`}
                >
                  {(msg.linkCheck || msg.locationCheck) && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.linkCheck && renderLinkBadge(msg.linkCheck)}
                      {msg.locationCheck && renderLocationBadge(msg.locationCheck)}
                    </div>
                  )}

                  <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                  {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.suggestedActions.map((act, idx) =>
                        act.type === 'REPORT_FEEDBACK' ? (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              onOpenFeedback?.();
                            }}
                            className="px-2.5 py-1 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[10px] font-semibold"
                          >
                            {act.label}
                          </button>
                        ) : act.href ? (
                          <a
                            key={idx}
                            href={act.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-md bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-amber-300 text-[10px] font-semibold inline-flex items-center gap-1"
                          >
                            <span>{act.label}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ) : null
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="text-[11px] text-zinc-400 animate-pulse">
                Memeriksa keaslian link &amp; peta lokasi...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Chips */}
          <div className="px-3 py-2 border-t border-white/[0.06] bg-[#11131A] flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => sendMessage(q.prompt)}
                className="px-2.5 py-1 rounded-md bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-[10px] font-medium text-zinc-300 hover:text-amber-300 whitespace-nowrap flex-shrink-0"
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 border-t border-white/[0.08] bg-[#0C0D12] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tempel link, broadcast WA, atau alamat..."
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#161922] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 disabled:opacity-40 transition-colors"
              aria-label="Kirim"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
