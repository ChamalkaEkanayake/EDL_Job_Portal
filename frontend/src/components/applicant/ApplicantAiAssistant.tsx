import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowUpRight,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import aiRobotIcon from '../../assets/ai-robot-only.png';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSeasonalBranding } from '../../contexts/useSeasonalBranding';
import { ChatbotSeasonalOrnament } from '../common/SeasonalOrnaments';
import { apiClient } from '../../utils/apiClient';
import type { AppLanguage } from '../../i18n/types';

interface SuggestedLink {
  label: string;
  path: string;
}

interface AiChatResponse {
  reply: string;
  configured: boolean;
  model: string;
  suggestedLinks: SuggestedLink[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedLinks?: SuggestedLink[];
  isError?: boolean;
}

function formatMessageTime(date: Date = new Date()): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

const LAUNCHER_SIZE = 56;
const EDGE_MARGIN = 12;
const POSITION_STORAGE_KEY = 'edl_ai_launcher_pos';

interface LauncherPosition {
  x: number;
  y: number;
}

function clampPosition(x: number, y: number): LauncherPosition {
  if (typeof window === 'undefined') {
    return { x: 20, y: 20 };
  }
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - LAUNCHER_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - LAUNCHER_SIZE - EDGE_MARGIN);
  return {
    x: Math.min(Math.max(EDGE_MARGIN, x), maxX),
    y: Math.min(Math.max(EDGE_MARGIN, y), maxY),
  };
}

function getInitialLauncherPosition(): LauncherPosition {
  if (typeof window === 'undefined') {
    return { x: 20, y: 20 };
  }
  try {
    const raw = window.localStorage.getItem(POSITION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LauncherPosition>;
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return clampPosition(parsed.x, parsed.y);
      }
    }
  } catch {
    // ignore storage errors
  }
  return clampPosition(
    window.innerWidth - LAUNCHER_SIZE - 20,
    window.innerHeight - LAUNCHER_SIZE - 20
  );
}

function ShieldBackdropSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      shapeRendering="geometricPrecision"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="edlAiLeft" x1="0%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#26a3c4" />
          <stop offset="100%" stopColor="#094b66" />
        </linearGradient>
        <linearGradient id="edlAiRight" x1="15%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f4a21d" />
          <stop offset="100%" stopColor="#b84b06" />
        </linearGradient>
        <linearGradient id="edlAiStroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0a3b52" />
          <stop offset="50%" stopColor="#4f7c91" />
          <stop offset="100%" stopColor="#853504" />
        </linearGradient>
        <clipPath id="edlAiBadgeClip">
          <path d="M50 8 C72 8, 88 18, 91 38 C93 50, 93 50, 91 62 C88 82, 72 92, 50 92 C28 92, 12 82, 9 62 C7 50, 7 50, 9 38 C12 18, 28 8, 50 8 Z" />
        </clipPath>
      </defs>

      <g clipPath="url(#edlAiBadgeClip)">
        <rect x="0" y="0" width="100" height="100" fill="url(#edlAiLeft)" />
        <path
          d="M66 4 C54 34, 42 56, 20 96 L100 96 L100 4 Z"
          fill="url(#edlAiRight)"
        />
        <path
          d="M63 4 C50 32, 38 56, 16 96 L33 96 C54 62, 66 36, 78 4 Z"
          fill="#ffffff"
          opacity="0.96"
        />
        <path
          d="M12 36 C16 18, 32 12, 50 12"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.45"
        />
      </g>

      <path
        d="M50 8 C72 8, 88 18, 91 38 C93 50, 93 50, 91 62 C88 82, 72 92, 50 92 C28 92, 12 82, 9 62 C7 50, 7 50, 9 38 C12 18, 28 8, 50 8 Z"
        fill="none"
        stroke="url(#edlAiStroke)"
        strokeWidth="2.4"
      />
    </svg>
  );
}

const UI_COPY: Record<
  AppLanguage,
  {
    title: string;
    chattingWith: string;
    youLabel: string;
    resetTitle: string;
    buildWelcome: (name: string) => string;
    placeholder: string;
    prompts: string[];
    networkError: string;
  }
> = {
  en: {
    title: 'EDL Ai Assist',
    chattingWith: 'Chatting with EDL Ai Assist.',
    youLabel: 'You',
    resetTitle: 'Reset chat',
    buildWelcome: (name: string) =>
      `Hello ${name}! I'm EDL Ai Assist. How can I help you today with vacancies, application status, or documents?`,
    placeholder: 'Type your message',
    prompts: [
      'Open vacancies?',
      'My application status?',
      'Required documents?',
    ],
    networkError:
      'Cannot reach the backend AI service right now. Please make sure the Spring Boot server (port 8080) is running.',
  },
  si: {
    title: 'EDL Ai Assist',
    chattingWith: 'EDL Ai Assist සමඟ කතාබහ.',
    youLabel: 'ඔබ',
    resetTitle: 'Chat reset කරන්න',
    buildWelcome: (name: string) =>
      `Hello ${name}! මම EDL Ai Assist. අද ඔබට vacancies, application status, හෝ documents ගැන උදව් කළ හැක්කේ කෙසේද?`,
    placeholder: 'ඔබේ පණිවිඩය ටයිප් කරන්න',
    prompts: [
      'Open vacancies මොනවද?',
      'මගේ application status',
      'Upload කරන්න ඕන documents',
    ],
    networkError:
      'මේ මොහොතේ backend AI service එකට සම්බන්ධ වෙන්න බැහැ. Spring Boot server (port 8080) එක run වෙනවද කියලා බලන්න.',
  },
  ta: {
    title: 'EDL Ai Assist',
    chattingWith: 'EDL Ai Assist உடன் உரையாடுகிறீர்கள்.',
    youLabel: 'நீங்கள்',
    resetTitle: 'உரையாடலை மீட்டமை',
    buildWelcome: (name: string) =>
      `Hello ${name}! நான் EDL Ai Assist. வேலைவாய்ப்புகள், விண்ணப்ப நிலை, அல்லது ஆவணங்கள் குறித்து இன்று உங்களுக்கு எப்படி உதவலாம்?`,
    placeholder: 'உங்கள் செய்தியைத் தட்டச்சு செய்யவும்',
    prompts: [
      'திறந்த வேலைவாய்ப்புகள்?',
      'எனது விண்ணப்ப நிலை?',
      'தேவையான ஆவணங்கள்?',
    ],
    networkError:
      'தற்போது backend AI சேவையை அணுக முடியவில்லை. Spring Boot server (port 8080) இயங்குகிறதா எனச் சரிபார்க்கவும்.',
  },
};

function renderInlineBold(text: string): React.ReactNode {
  const clean = text.replace(/`/g, '');
  const parts = clean.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part.replace(/\*/g, '')}</React.Fragment>;
  });
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, lineIdx) => {
        const line = rawLine.trim();
        if (!line || /^[-*_]{3,}$/.test(line)) {
          return <div key={lineIdx} className="h-1" />;
        }

        // Heading lines (#, ##, ###) -> clean bold section title without #
        if (/^#{1,6}\s+/.test(line)) {
          const title = line.replace(/^#{1,6}\s+/, '').replace(/\*\*/g, '');
          return (
            <p key={lineIdx} className="font-semibold pt-1">
              {title}
            </p>
          );
        }

        // Bullet lines (•, -, *)
        if (/^(•|[-*]\s+)/.test(line)) {
          const itemText = line.replace(/^(•\s*|[-*]\s+)/, '');
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-0.5">
              <span className="text-sky-600 dark:text-sky-400 font-bold leading-5 select-none">•</span>
              <span className="flex-1 leading-relaxed">{renderInlineBold(itemText)}</span>
            </div>
          );
        }

        // Numbered lines (1., 2., ...)
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-0.5">
              <span className="font-semibold text-sky-700 dark:text-sky-400 min-w-[1.1rem] select-none">
                {numMatch[1]}
              </span>
              <span className="flex-1 leading-relaxed">{renderInlineBold(numMatch[2])}</span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="leading-relaxed">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}

export const ApplicantAiAssistant: React.FC = () => {
  const { currentUser } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const { effectivePreset, effectiveChatbotOrnamentEnabled } = useSeasonalBranding();
  const showChatbotOrnament = effectivePreset !== 'DEFAULT' && effectiveChatbotOrnamentEnabled;

  const copy = UI_COPY[language] || UI_COPY.en;

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [welcomeTime, setWelcomeTime] = useState<string>(() => formatMessageTime());
  const [isResetSpinning, setIsResetSpinning] = useState(false);
  const [position, setPosition] = useState<LauncherPosition>(() => getInitialLauncherPosition());
  const [isDragging, setIsDragging] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const chatDialogRef = useRef<HTMLDivElement | null>(null);
  const wasDraggedRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (chatDialogRef.current && !chatDialogRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => clampPosition(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (currentUser?.role !== 'APPLICANT') {
    return null;
  }

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: formatMessageTime(),
    };

    const historyPayload = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await apiClient.post<AiChatResponse>('/api/ai/applicant/chat', {
        message: trimmed,
        language,
        history: historyPayload,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: res.data.reply,
          timestamp: formatMessageTime(),
          suggestedLinks: res.data.suggestedLinks,
        },
      ]);
    } catch (err) {
      let errText = copy.networkError;
      if (axios.isAxiosError(err)) {
        const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
        if (serverMsg) {
          errText = serverMsg;
        }
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errText,
          timestamp: formatMessageTime(),
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const applicantFirstName =
    currentUser?.name?.trim().split(/\s+/)[0] || 'Applicant';
  const welcomeMessage = copy.buildWelcome(applicantFirstName);

  const handleReset = () => {
    if (isSending) return;
    setIsResetSpinning(true);
    setMessages([]);
    setWelcomeTime(formatMessageTime());
    window.setTimeout(() => setIsResetSpinning(false), 450);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleLauncherPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const originX = position.x;
    const originY = position.y;
    wasDraggedRef.current = false;

    const onPointerMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startX;
      const dy = moveEv.clientY - startY;
      if (!wasDraggedRef.current && Math.hypot(dx, dy) > 5) {
        wasDraggedRef.current = true;
        setIsDragging(true);
      }
      if (wasDraggedRef.current) {
        setPosition(clampPosition(originX + dx, originY + dy));
      }
    };

    const onPointerUp = (upEv: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      setIsDragging(false);

      if (wasDraggedRef.current) {
        const finalPos = clampPosition(
          originX + (upEv.clientX - startX),
          originY + (upEv.clientY - startY)
        );
        setPosition(finalPos);
        try {
          window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(finalPos));
        } catch {
          // ignore storage errors
        }
        window.setTimeout(() => {
          wasDraggedRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const handleLauncherClick = () => {
    if (wasDraggedRef.current) {
      wasDraggedRef.current = false;
      return;
    }
    setIsOpen(true);
  };

  const getChatDialogStyle = (): React.CSSProperties | undefined => {
    if (typeof window === 'undefined') return undefined;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dialogW = Math.min(390, vw - 32);
    const dialogH = Math.min(560, Math.round(vh * 0.78));
    const preferredLeft = position.x + LAUNCHER_SIZE - dialogW;
    const preferredTop = position.y + LAUNCHER_SIZE - dialogH;
    const left = Math.min(Math.max(16, preferredLeft), Math.max(16, vw - dialogW - 16));
    const top = Math.min(Math.max(16, preferredTop), Math.max(16, vh - dialogH - 16));
    return {
      left: `${left}px`,
      top: `${top}px`,
      width: `${dialogW}px`,
      height: `${dialogH}px`,
    };
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onPointerDown={handleLauncherPointerDown}
          onClick={handleLauncherClick}
          style={{
            left: `${position.x}px`,
            top: `${position.y}px`,
            width: `${LAUNCHER_SIZE}px`,
            height: `${LAUNCHER_SIZE}px`,
          }}
          className={`fixed z-40 flex items-center justify-center bg-transparent border-0 p-0 select-none touch-none focus:outline-none ${
            isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab hover:scale-105 transition-transform'
          }`}
          aria-label={copy.title}
          title={copy.title}
        >
          {/* Stationary outer blue/white/yellow sharp badge */}
          <ShieldBackdropSvg className="w-14 h-14 pointer-events-none drop-shadow-[0_6px_12px_rgba(15,23,42,0.22)]" />

          {/* Smaller cute robot character only hopping inside */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div
              style={isDragging ? { animationPlayState: 'paused' } : undefined}
              className="relative w-[38px] h-[38px] animate-ai-cute-hop drop-shadow-[0_3px_5px_rgba(15,23,42,0.25)]"
            >
              <img
                src={aiRobotIcon}
                alt={copy.title}
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
              {showChatbotOrnament && <ChatbotSeasonalOrnament preset={effectivePreset} />}
            </div>
            <span
              style={isDragging ? { animationPlayState: 'paused' } : undefined}
              className="w-6 h-1 -mt-1 rounded-full bg-slate-900/30 blur-[1.5px] animate-ai-shadow-pulse"
            />
          </div>
        </button>
      )}

      {isOpen && (
        <div
          ref={chatDialogRef}
          style={getChatDialogStyle()}
          className="fixed z-40 flex flex-col rounded-xl border-[3px] border-[#004165] bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          role="dialog"
          aria-label={copy.title}
        >
          {/* Creative Banner Header matching EDL [icon] AI ASSIST + cute reset button */}
          <div className="relative flex items-center justify-between px-3.5 py-2.5 bg-gradient-to-r from-[#071f2e] via-[#0c364f] to-[#082436] text-white select-none">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[15px] font-extrabold tracking-tight text-white">
                EDL
              </span>
              <span className="relative w-7 h-7 flex items-center justify-center shrink-0 mx-0.5">
                <ShieldBackdropSvg className="w-7 h-7 drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="relative w-[19px] h-[19px] flex items-center justify-center">
                    <img
                      src={aiRobotIcon}
                      alt={copy.title}
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                    {showChatbotOrnament && (
                      <ChatbotSeasonalOrnament preset={effectivePreset} compact />
                    )}
                  </span>
                </span>
              </span>
              <span className="text-[15px] font-extrabold tracking-tight text-[#ff9f2e] drop-shadow-[0_0_8px_rgba(255,159,46,0.6)]">
                AI
              </span>
              <span className="text-[15px] font-medium tracking-wide text-white/95">
                ASSIST
              </span>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isSending}
              title={copy.resetTitle}
              aria-label={copy.resetTitle}
              className="group relative w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-sky-100 hover:text-amber-300 disabled:opacity-40 transition cursor-pointer shrink-0"
            >
              <RotateCcw
                className={`w-3.5 h-3.5 transition-transform duration-300 ${
                  isResetSpinning ? '-rotate-[360deg]' : 'group-hover:-rotate-45'
                }`}
              />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 bg-white dark:bg-slate-950/60 flex flex-col">
            <div className="mt-auto space-y-3.5">
              <p className="text-[12px] text-slate-500 dark:text-slate-400">
                {copy.chattingWith}
              </p>

              {/* Initial welcome message with applicant's name */}
              <div className="flex items-start gap-2.5">
                <div className="relative w-8 h-8 rounded-full bg-[#004165] flex items-center justify-center shrink-0 mt-0.5 p-1">
                  <img
                    src={aiRobotIcon}
                    alt={copy.title}
                    draggable={false}
                    className="w-full h-full object-contain"
                  />
                  {showChatbotOrnament && (
                    <ChatbotSeasonalOrnament preset={effectivePreset} compact />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="inline-block max-w-[92%] rounded-md bg-[#004165] text-white px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs">
                    {renderFormattedText(welcomeMessage)}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {copy.title} - {welcomeTime}
                  </p>
                </div>
              </div>

              {messages.map((msg) =>
                msg.role === 'user' ? (
                  <div key={msg.id} className="flex flex-col items-end">
                    <div className="max-w-[85%] rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3.5 py-2.5 text-[13px] leading-relaxed">
                      {renderFormattedText(msg.text)}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {copy.youLabel} - {msg.timestamp}
                    </p>
                  </div>
                ) : (
                  <div key={msg.id} className="flex items-start gap-2.5">
                    <div className="relative w-8 h-8 rounded-full bg-[#004165] flex items-center justify-center shrink-0 mt-0.5 p-1">
                      <img
                        src={aiRobotIcon}
                        alt={copy.title}
                        draggable={false}
                        className="w-full h-full object-contain"
                      />
                      {showChatbotOrnament && (
                        <ChatbotSeasonalOrnament preset={effectivePreset} compact />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className={`inline-block max-w-[92%] rounded-md px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                          msg.isError
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                            : 'bg-[#004165] text-white'
                        }`}
                      >
                        {renderFormattedText(msg.text)}
                      </div>

                      {msg.suggestedLinks && msg.suggestedLinks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {msg.suggestedLinks.map((link) => (
                            <button
                              key={link.path + link.label}
                              type="button"
                              onClick={() => {
                                navigate(link.path);
                                setIsOpen(false);
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 text-[10px] font-semibold text-[#004165] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition cursor-pointer"
                            >
                              <span>{link.label}</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {copy.title} - {msg.timestamp}
                      </p>
                    </div>
                  </div>
                )
              )}

              {messages.length === 0 && !isSending && (
                <div className="flex flex-wrap gap-1.5 pl-10">
                  {copy.prompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#004165]/40 hover:bg-sky-50/70 dark:hover:bg-slate-700 transition cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {isSending && (
                <div className="flex items-start gap-2.5">
                  <div className="relative w-8 h-8 rounded-full bg-[#004165] flex items-center justify-center shrink-0 p-1">
                    <img
                      src={aiRobotIcon}
                      alt={copy.title}
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                    {showChatbotOrnament && (
                      <ChatbotSeasonalOrnament preset={effectivePreset} compact />
                    )}
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-md bg-[#004165]/90 text-white px-3.5 py-2 text-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Typing...</span>
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>
          </div>

          {/* Input Bar (no attachment button) */}
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center gap-3">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={copy.placeholder}
              disabled={isSending}
              className="flex-1 resize-none !border-0 !bg-transparent px-0 py-1 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-0 max-h-24"
            />
            <button
              type="button"
              onClick={() => void sendMessage(input)}
              disabled={!input.trim() || isSending}
              className="p-1.5 text-[#004165] dark:text-sky-400 hover:opacity-80 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
