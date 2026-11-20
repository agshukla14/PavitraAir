import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  User as UserIcon,
  Send,
  RotateCcw,
  Sparkles,
  Compass,
  AlertCircle,
  HelpCircle,
  Clock,
  Loader2,
} from 'lucide-react';
import { api } from '../../services/api';
import { LocationItem, AirQualityData, WeatherData, ChatMessage } from '../../types';
import { useAuth } from '../../context/AuthContext';

interface AirQualityChatProps {
  location: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
}

const QUICK_PROMPTS = [
  'Is it safe for outdoor exercise or jogging today?',
  'What air purifier settings should I use right now?',
  'How do I protect my children and elderly family members from today’s smog?',
  'What precautions should I take during my daily commute?',
  'When is the cleanest air window today for opening windows?',
];

export const AirQualityChat: React.FC<AirQualityChatProps> = ({
  location,
  airQuality,
  weather,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      content: `Hello ${
        user?.full_name ? user.full_name.split(' ')[0] : 'there'
      }! I am your PavitraAir Intelligent Assistant. I continuously monitor real-time atmospheric conditions for **${
        location.name
      }** (US AQI: ${airQuality?.aqi ?? 'Live'}, ${airQuality?.category ?? 'analyzing'}) and factor in your personal lifestyle profile. How can I assist you with clean air guidance or routine planning today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      // Build conversation history for context continuity (excluding initial intro greeting)
      const historyPayload = messages
        .filter((m) => !m.id?.startsWith('welcome'))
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
      });

      if (res.data) {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error(res.message || 'Unable to generate response.');
      }
    } catch (err: any) {
      console.error('Chat Assistant error:', err);
      setError(err.message || 'Failed to receive advice. Please check your connection or retry.');
      // Add error notice message
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'I encountered a temporary communication interruption with the recommendation service. Please try asking your question again in a moment.',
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
        content: `Conversation reset. I am ready to answer any questions about air quality in **${location.name}** and personalized protective recommendations.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setError(null);
  };

  // Helper to format assistant response markdown paragraphs & bullet points
  const renderMessageContent = (content: string) => {
    const lines = content.split('\n');
    return (
      <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={idx} className="h-1" />;

          // Divider
          if (trimmed === '---') {
            return <hr key={idx} className="my-2.5 border-slate-200/80" />;
          }

          // Sub-bullet point (e.g. "   - ")
          if (line.startsWith('   - ') || line.startsWith('  - ')) {
            const bulletText = trimmed.substring(2);
            return (
              <div key={idx} className="flex items-start gap-2 pl-4 text-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                <span>{renderFormattedText(bulletText)}</span>
              </div>
            );
          }

          // Main bullet points
          if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            const bulletText = trimmed.substring(2);
            return (
              <div key={idx} className="flex items-start gap-2 pl-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                <span>{renderFormattedText(bulletText)}</span>
              </div>
            );
          }

          // Render numbered points (e.g. "1. ")
          if (/^\d+\.\s/.test(trimmed)) {
            const parts = trimmed.split(/^\d+\.\s/);
            const num = trimmed.match(/^\d+/)?.[0];
            return (
              <div key={idx} className="flex items-start gap-2 pl-1 pt-1">
                <span className="font-bold text-emerald-800 shrink-0 text-xs mt-0.5">
                  {num}.
                </span>
                <span>{renderFormattedText(parts[1] || '')}</span>
              </div>
            );
          }

          return <p key={idx}>{renderFormattedText(trimmed)}</p>;
        })}
      </div>
    );
  };

  // Basic bold/italic inline parser
  const renderFormattedText = (text: string) => {
    // Split by **bold** and *italic*
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={i} className="italic text-slate-600">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[550px] bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Top Assistant Header & Telemetry Status */}
      <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Air Quality & Lifestyle Assistant
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                <Sparkles className="w-2.5 h-2.5 text-emerald-600 animate-pulse" />
                <span>GenAI</span>
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Interactive conversational advisor attuned to your profile and live telemetry.
            </p>
          </div>
        </div>

        {/* Telemetry Status Strip */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-2xs text-[11px] flex items-center gap-2 text-slate-600">
            <Compass className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-semibold text-slate-800">{location.name}</span>
            <span className="text-slate-300">•</span>
            <span>
              US AQI:{' '}
              <strong className="text-emerald-700">
                {airQuality?.aqi ?? 'Live'}
              </strong>
            </span>
            {airQuality?.category && (
              <>
                <span className="text-slate-300">•</span>
                <span className="text-slate-500">{airQuality.category}</span>
              </>
            )}
            {weather?.temperature !== undefined && weather?.temperature !== null && (
              <>
                <span className="text-slate-300">•</span>
                <span className="text-slate-500">{weather.temperature}°C</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleClearHistory}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white border border-transparent hover:border-slate-200 transition-all cursor-pointer"
            title="Reset conversation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-4 py-2.5 bg-slate-50/50 border-b border-slate-100 overflow-x-auto flex items-center gap-2 scrollbar-none">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
          <HelpCircle className="w-3 h-3" />
          <span>Quick Ask:</span>
        </span>
        {QUICK_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSend(prompt)}
            disabled={isLoading}
            className="text-xs px-3 py-1 rounded-full bg-white hover:bg-emerald-50 text-slate-600 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 shadow-2xs transition-all whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Messages Stream */}
      <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-gradient-to-b from-slate-50/20 to-white">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          const isWelcome = !isUser && Boolean(msg.id?.startsWith('welcome'));

          return (
            <div
              key={msg.id || `msg-${index}`}
              className={`flex gap-3 max-w-3xl ${
                isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs text-xs font-bold ${
                  isUser
                    ? 'bg-emerald-600 text-white'
                    : isWelcome
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 text-emerald-800 border border-slate-200'
                }`}
              >
                {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`rounded-2xl p-4 shadow-2xs ${
                  isUser
                    ? 'bg-emerald-600 text-white rounded-tr-xs'
                    : isWelcome
                    ? 'bg-gradient-to-br from-emerald-50/70 via-white to-slate-50 border border-emerald-200/90 text-slate-800 rounded-tl-xs'
                    : 'bg-white border border-slate-200/90 text-slate-800 rounded-tl-xs'
                }`}
              >
                {!isUser && (
                  <div className="flex items-center justify-between gap-3 mb-2 pb-1.5 border-b border-slate-100">
                    <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>{isWelcome ? 'Assistant Introduction' : 'PavitraAir Environmental Advisor'}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      <span>{msg.timestamp}</span>
                    </span>
                  </div>
                )}

                {isUser ? (
                  <p className="text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </p>
                ) : (
                  renderMessageContent(msg.content)
                )}

                {isUser && msg.timestamp && (
                  <div className="text-[10px] text-emerald-200 text-right mt-1.5 font-medium">
                    {msg.timestamp}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex gap-3 max-w-2xl mr-auto animate-pulse">
            <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-emerald-600 shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs rounded-tl-xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                <span>Consulting Gemini AI & atmospheric telemetry...</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full w-48 animate-pulse" />
              <div className="h-2 bg-slate-100 rounded-full w-32 animate-pulse" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Error Notice */}
      {error && (
        <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-700 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => handleSend()}
            className="font-bold underline hover:text-rose-900 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Input Area */}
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
            placeholder="Ask about outdoor safety, masks, purifier tips, or smog precautions..."
            disabled={isLoading}
            className="flex-1 px-4 py-3 text-xs sm:text-sm rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-slate-800 placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="px-4 sm:px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Footer Disclaimer */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span>US EPA AQI calculations applied • Open-Meteo telemetry integration</span>
          <span className="hidden sm:inline">Preventive guidance, not medical diagnosis</span>
        </div>
      </form>
    </div>
  );
};
