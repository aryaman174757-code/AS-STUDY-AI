import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types/study';
import { Sparkles, Send, GraduationCap, RefreshCw, X, MessageSquare, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LatexText } from './Latex';

interface AITutorPanelProps {
  chats: ChatMessage[];
  contextText: string;
  onSendMessage: (text: string) => Promise<void>;
  onClearHistory?: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export const AITutorPanel: React.FC<AITutorPanelProps> = ({
  chats,
  contextText,
  onSendMessage,
  onClearHistory,
  isOpen,
  onClose
}) => {
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const textToSend = inputText;
    setInputText('');
    setIsLoading(true);

    try {
      await onSendMessage(textToSend);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerPromptPreset = (preset: string) => {
    setInputText(preset);
  };

  if (!isOpen) return null;

  return (
    <div id="ai-tutor-sidebar" className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white border-l border-slate-200 flex flex-col z-50 shadow-2xl animate-slideLeft">
      {/* Sidebar Header */}
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Study AI Tutor v4.5</h4>
            <p className="text-[10px] text-slate-500">Contextual Textbook Companion</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {chats.length > 0 && (
            <button
              onClick={onClearHistory}
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              title="Clear Conversation History"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Context Indicator bar */}
      <div className="bg-slate-50/50 px-4 py-2 border-b border-slate-200 text-[10px] text-slate-500 flex items-center justify-between font-semibold">
        <span className="truncate max-w-[280px]">
          Context Active: {contextText ? `"${contextText.slice(0, 45)}..."` : "Entire custom textbook"}
        </span>
        <span className="shrink-0 text-indigo-650 font-mono font-bold">LIVE SYNC</span>
      </div>

      {/* Messages Scroll viewport */}
      <div className="flex-grow p-4 overflow-y-auto space-y-4">
        {chats.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 px-4">
            <div className="p-3 bg-indigo-50 text-indigo-700 rounded-full">
              <MessageSquare className="w-8 h-8" />
            </div>
            <div className="space-y-1 max-w-[280px]">
              <span className="text-sm font-bold text-slate-900">Interactive Classroom</span>
              <p className="text-xs text-slate-600 leading-relaxed">
                Highlight any text inside your textbook to send as study context, or ask the Tutor to explain formulas and write code examples.
              </p>
            </div>

            {/* Quick Presets */}
            <div className="w-full pt-4 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block text-left mb-1.5">Study Presets</span>
              <button
                onClick={() => triggerPromptPreset("Explain Einstein's Mass-Energy Equivalence formula in simpler words.")}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-xl text-xs text-slate-700 font-semibold transition duration-150 cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Explain Einstein's equation simply
              </button>
              <button
                onClick={() => triggerPromptPreset("Can you create a custom solved numerical example for mass conversion?")}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-xl text-xs text-slate-700 font-semibold transition duration-150 cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Terminal className="w-3.5 h-3.5 text-emerald-700" />
                Create a custom solved problem
              </button>
              <button
                onClick={() => triggerPromptPreset("Create a fast 3-question MCQ quiz on this textbook context.")}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-xl text-xs text-slate-700 font-semibold transition duration-150 cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                Create a fast MCQ practice quiz
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {chats.map((msg) => {
              const isTutor = msg.sender === 'tutor';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-[85%] ${isTutor ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                >
                  {isTutor && (
                    <div className="p-1 h-7 w-7 bg-indigo-50 text-indigo-700 rounded-lg flex items-center justify-center shrink-0">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`rounded-2xl p-3 text-xs leading-relaxed select-text shadow-sm ${
                      isTutor
                        ? 'bg-slate-50 text-slate-800 border border-slate-200'
                        : 'bg-indigo-600 text-white font-bold'
                    }`}
                  >
                    {isTutor ? (
                      <LatexText text={msg.text} />
                    ) : (
                      <div className="whitespace-pre-wrap">{msg.text}</div>
                    )}
                  </div>
                </div>
              );
            })}
            {isLoading && (
              <div className="flex gap-3 max-w-[85%] mr-auto items-center">
                <div className="p-1 h-7 w-7 bg-indigo-50 text-indigo-700 rounded-lg flex items-center justify-center shrink-0 animate-spin">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div className="bg-slate-50 rounded-2xl p-3 text-xs text-slate-500 border border-slate-200 shadow-sm">
                  <span className="flex items-center gap-1.5">
                    Analyzing concept schemas...
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input panel Form */}
      <form onSubmit={handleSend} className="p-4 bg-slate-50 border-t border-slate-200 space-y-2">
        <div className="relative">
          <input
            type="text"
            placeholder={isLoading ? "Tutor is writing..." : "Ask your Study AI Tutor..."}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isLoading}
            className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl pl-3 pr-10 py-2.5 text-xs text-slate-800 focus:outline-none disabled:opacity-60 transition"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="absolute right-1.5 top-1.5 p-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-lg transition cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
