import React, { useState, useRef, useEffect } from 'react';
import { Send, AlertCircle, HelpCircle, Loader2, Bot } from 'lucide-react';
import { api } from '@/api';
import { LocationItem, AirQualityData, WeatherData, ChatMessage } from '@/shared/types';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { translateAqiCategory } from '@/i18n/helpers';
import { ChatHeader } from './ChatHeader';
import { ChatMessageItem } from './ChatMessageItem';

interface AirQualityChatProps {
  location: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
}

const QUICK_PROMPT_KEYS = [
  'chat.quick1',
  'chat.quick2',
  'chat.quick3',
  'chat.quick4',
  'chat.quick5',
];

export const AirQualityChat: React.FC<AirQualityChatProps> = ({
  location,
  airQuality,
  weather,
}) => {
  const { user } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const buildWelcomeText = () =>
    t('chat.welcomeGreeting', {
      name: user?.full_name ? user.full_name.split(' ')[0] : t('header.user'),
      city: location.name,
      aqi: airQuality?.aqi ?? t('weather.live'),
      category: airQuality?.category ? translateAqiCategory(airQuality.category, t) : t('common.loading'),
    });

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      content: buildWelcomeText(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome-1' ? { ...m, content: buildWelcomeText() } : m))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, location.name, airQuality?.aqi, airQuality?.category]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || isLoading) return;

    setError(null);
    setLastFailedMessage(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => !m.id?.startsWith('welcome') && !m.id?.startsWith('err-'))
        .slice(-6)
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          content: m.content,
        }));

      const res = await api.sendChatMessage({
        message: textToSend,
        history: historyPayload,
        latitude: location.latitude,
        longitude: location.longitude,
        location: location.name,
        language,
      });

      if (res.data) {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          source: res.data.generation_source || res.data.source || 'rule_based_fallback',
          resolved_location: res.data.resolved_location,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error(res.message || 'Unable to generate response.');
      }
    } catch (err: unknown) {
      console.error('Chat Assistant error:', err);
      const msg = err instanceof Error ? err.message : 'Failed to receive advice. Please check your connection or retry.';
      setError(msg);
      setLastFailedMessage(textToSend);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: t('chat.errFallback'),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: t('chat.resetMsg', { city: location.name }),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setError(null);
    setLastFailedMessage(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[550px] bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
      <ChatHeader
        location={location}
        airQuality={airQuality}
        weather={weather}
        language={language}
        onLanguageChange={setLanguage}
        onClearHistory={handleClearHistory}
      />

      <div className="px-4 py-2.5 bg-slate-50/50 border-b border-slate-100 overflow-x-auto flex items-center gap-2 scrollbar-none">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
          <HelpCircle className="w-3 h-3" />
          <span>{t('chat.quickAsk')}</span>
        </span>
        {QUICK_PROMPT_KEYS.map((promptKey, idx) => {
          const prompt = t(promptKey);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(prompt)}
              disabled={isLoading}
              className="text-xs px-3 py-1 rounded-full bg-white hover:bg-emerald-50 text-slate-600 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 shadow-2xs transition-all whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-50"
            >
              {prompt}
            </button>
          );
        })}
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation messages"
        className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-gradient-to-b from-slate-50/20 to-white"
      >
        {messages.map((msg, index) => (
          <ChatMessageItem key={msg.id || `msg-${index}`} message={msg} />
        ))}

        {isLoading && (
          <div role="status" aria-live="polite" className="flex gap-3 max-w-2xl mr-auto animate-pulse">
            <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-emerald-600 shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs rounded-tl-xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                <span>{t('common.loading')}</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full w-48 animate-pulse" />
              <div className="h-2 bg-slate-100 rounded-full w-32 animate-pulse" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div role="alert" aria-live="assertive" className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-700 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => handleSend(lastFailedMessage || undefined)}
            className="font-bold underline hover:text-rose-900 cursor-pointer"
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 sm:p-4 border-t border-slate-200 bg-white space-y-2"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('chat.placeholder', 'Ask about outdoor safety, masks, purifier tips, or smog precautions...')}
            disabled={isLoading}
            aria-label="Ask about air quality or environmental advice"
            className="flex-1 px-4 py-3 text-xs sm:text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-slate-800 placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
            className="px-4 sm:px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
          >
            <span>{t('chat.send', 'Send')}</span>
            <Send className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span>{t('chat.disclaimer')}</span>
        </div>
      </form>
    </div>
  );
};
