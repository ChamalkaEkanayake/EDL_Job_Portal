import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowUpRight,
  Bot,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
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
  suggestedLinks?: SuggestedLink[];
  isError?: boolean;
}

const UI_COPY: Record<
  AppLanguage,
  {
    buttonLabel: string;
    title: string;
    welcome: string;
    placeholder: string;
    clearTitle: string;
    prompts: string[];
    networkError: string;
  }
> = {
  en: {
    buttonLabel: 'AI Assist',
    title: 'EDL Ai Assist',
    welcome:
      'Hi! I can help you explore open EDL vacancies, check your application status, or verify required documents for your Candidate Vault.',
    placeholder: 'Ask about vacancies, status, or documents...',
    clearTitle: 'Reset chat',
    prompts: [
      'What vacancies are open right now?',
      'Check my application status',
      'Which documents do I need to upload?',
      'How do I complete my profile?',
    ],
    networkError:
      'Cannot reach the backend AI service right now. Please make sure the Spring Boot server (port 8080) is running.',
  },
  si: {
    buttonLabel: 'AI සහාය',
    title: 'EDL Ai Assist',
    welcome:
      'ආයුබෝවන්! දැනට open වෙලා තියෙන EDL vacancies, ඔයාගේ application status එක, හෝ upload කරන්න ඕන documents ගැන ඕනෑම දෙයක් අහන්න.',
    placeholder: 'Vacancies, status හෝ documents ගැන අහන්න...',
    clearTitle: 'Chat reset කරන්න',
    prompts: [
      'දැනට open වෙලා තියෙන vacancies මොනවද?',
      'මගේ application status එක බලන්න',
      'Upload කරන්න ඕන documents මොනවද?',
      'Profile එක complete කරන්නේ කොහොමද?',
    ],
    networkError:
      'මේ මොහොතේ backend AI service එකට සම්බන්ධ වෙන්න බැහැ. Spring Boot server (port 8080) එක run වෙනවද කියලා බලන්න.',
  },
  ta: {
    buttonLabel: 'AI உதவி',
    title: 'EDL Ai Assist',
    welcome:
      'வணக்கம்! திறந்த EDL வேலைவாய்ப்புகள், உங்கள் விண்ணப்ப நிலை, அல்லது பதிவேற்ற வேண்டிய ஆவணங்கள் குறித்து என்னிடம் கேட்கலாம்.',
    placeholder: 'வேலைவாய்ப்பு, நிலை அல்லது ஆவணங்கள் பற்றி கேளுங்கள்...',
    clearTitle: 'உரையாடலை மீட்டமை',
    prompts: [
      'தற்போது திறந்த வேலைவாய்ப்புகள் என்ன?',
      'எனது விண்ணப்ப நிலையைச் சரிபார்க்கவும்',
      'நான் எந்த ஆவணங்களைப் பதிவேற்ற வேண்டும்?',
      'எனது சுயவிவரத்தை எப்படி முழுமைப்படுத்துவது?',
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

  const copy = UI_COPY[language] || UI_COPY.en;

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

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
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleReset = () => {
    if (isSending) return;
    setMessages([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-sky-600/30 hover:from-sky-500 hover:to-indigo-500 transition cursor-pointer"
          aria-label={copy.title}
        >
          <Sparkles className="w-4 h-4" />
          <span>{copy.buttonLabel}</span>
        </button>
      )}

      {isOpen && (
        <div
          className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] sm:w-[390px] h-[min(560px,78vh)] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          role="dialog"
          aria-label={copy.title}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-sky-600 to-indigo-600 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{copy.title}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
                title={copy.clearTitle}
                aria-label={copy.clearTitle}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
                aria-label="Close AI Assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
            <div className="flex flex-col items-start">
              <div className="max-w-[86%] rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700">
                {renderFormattedText(copy.welcome)}
              </div>
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white rounded-br-sm'
                      : msg.isError
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 rounded-bl-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-sm'
                  }`}
                >
                  {renderFormattedText(msg.text)}
                </div>

                {msg.suggestedLinks && msg.suggestedLinks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[90%]">
                    {msg.suggestedLinks.map((link) => (
                      <button
                        key={link.path + link.label}
                        type="button"
                        onClick={() => {
                          navigate(link.path);
                          setIsOpen(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 text-[10px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition cursor-pointer"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {messages.length === 0 && !isSending && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {copy.prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-sky-300 hover:bg-sky-50/70 dark:hover:bg-slate-700 transition cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {isSending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-end gap-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={copy.placeholder}
              disabled={isSending}
              className="flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 max-h-24"
            />
            <button
              type="button"
              onClick={() => void sendMessage(input)}
              disabled={!input.trim() || isSending}
              className="p-2.5 rounded-xl bg-sky-600 text-white hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
