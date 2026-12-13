import React from 'react';
import { Bot, User as UserIcon, Sparkles, Clock, ShieldCheck } from 'lucide-react';
import { ChatMessage } from '@/shared/types';
import { MarkdownRenderer } from '@/shared/components/MarkdownRenderer';

interface ChatMessageItemProps {
  message: ChatMessage;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const isWelcome = !isUser && Boolean(message.id?.startsWith('welcome'));

  return (
    <div
      className={`flex gap-3 max-w-3xl ${
        isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
      }`}
    >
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
          <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-100 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>{isWelcome ? 'Assistant Introduction' : 'PavitraAir Environmental Advisor'}</span>
              </span>
              {message.resolved_location && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-medium">
                  📍 {message.resolved_location}
                </span>
              )}
              {message.source && !isWelcome && (
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium ${
                    message.source === 'gemini'
                      ? 'bg-purple-50 border border-purple-200 text-purple-700'
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  }`}
                >
                  {message.source === 'gemini' ? (
                    <>
                      <Sparkles className="w-2.5 h-2.5 text-purple-600" />
                      <span>AI (Gemini)</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
                      <span>Rule-based</span>
                    </>
                  )}
                </span>
              )}
            </div>
            <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
              <Clock className="w-2.5 h-2.5" />
              <span>{message.timestamp}</span>
            </span>
          </div>
        )}

        {isUser ? (
          <p className="text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
        ) : (
          <MarkdownRenderer content={message.content} />
        )}

        {isUser && message.timestamp && (
          <div className="text-[10px] text-emerald-200 text-right mt-1.5 font-medium">
            {message.timestamp}
          </div>
        )}
      </div>
    </div>
  );
};
