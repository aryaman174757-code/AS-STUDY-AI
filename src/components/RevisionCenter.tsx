import React, { useState } from 'react';
import { RevisionSheet, Flashcard } from '../types/study';
import { Sparkles, FileText, Bookmark, Calendar, CheckCircle2, ChevronRight, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Latex, LatexText } from './Latex';

interface RevisionCenterProps {
  revision: RevisionSheet;
  onUpdateFlashcard?: (id: string, rating: 'easy' | 'good' | 'hard' | 'again') => void;
}

export const RevisionCenter: React.FC<RevisionCenterProps> = ({ revision, onUpdateFlashcard }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'flashcards' | 'formulas'>('summary');
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [gradedCards, setGradedCards] = useState<{ [id: string]: string }>({});

  const cards = revision.flashcards || [];
  const currentCard = cards[activeCardIdx];

  const handleGradeCard = (rating: 'easy' | 'good' | 'hard' | 'again') => {
    if (!currentCard) return;
    setGradedCards({ ...gradedCards, [currentCard.id]: rating });
    onUpdateFlashcard?.(currentCard.id, rating);
    
    // Auto advance card after delay
    setTimeout(() => {
      setIsFlipped(false);
      if (activeCardIdx < cards.length - 1) {
        setActiveCardIdx(activeCardIdx + 1);
      } else {
        setActiveCardIdx(0); // Loop back
      }
    }, 600);
  };

  return (
    <div id="revision-engine-container" className="my-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      {/* Revision Header */}
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 font-sans">Revision Studio v1.2</h4>
            <p className="text-xs text-slate-500 font-sans">Synthesized Summaries & Spaced Repetition Engine</p>
          </div>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition cursor-pointer ${
              activeTab === 'summary' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Summary Sheet
          </button>
          <button
            onClick={() => setActiveTab('flashcards')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition cursor-pointer ${
              activeTab === 'flashcards' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Active Flashcards
          </button>
          <button
            onClick={() => setActiveTab('formulas')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition cursor-pointer ${
              activeTab === 'formulas' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Formulas
          </button>
        </div>
      </div>

      <div className="p-6">
        {/* Tab: Summary Sheet */}
        {activeTab === 'summary' && (
          <div className="space-y-4 max-w-3xl mx-auto select-text prose prose-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl leading-relaxed shadow-sm">
              <div className="whitespace-pre-line text-sm text-slate-700">
                <LatexText text={revision.summary} />
              </div>
            </div>
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center gap-2.5 text-xs text-indigo-700 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Tip: Read the active recall cards in the next tab to cement structural concepts.</span>
            </div>
          </div>
        )}

        {/* Tab: Active Flashcards */}
        {activeTab === 'flashcards' && (
          <div className="space-y-6 max-w-md mx-auto">
            {cards.length > 0 && currentCard ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono font-bold">
                  <span>Card {activeCardIdx + 1} of {cards.length}</span>
                  {gradedCards[currentCard.id] && (
                    <span className="text-emerald-600 font-bold capitalize">Graded: {gradedCards[currentCard.id]}</span>
                  )}
                </div>

                {/* 3D Flip Card Container */}
                <div 
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="relative aspect-[3/2] w-full cursor-pointer group"
                  style={{ perspective: '1000px' }}
                >
                  <div 
                    className="relative w-full h-full transition-transform duration-500 rounded-2xl border border-slate-200 shadow-md"
                    style={{ 
                      transformStyle: 'preserve-3d',
                      transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
                    }}
                  >
                    {/* Front side */}
                    <div 
                      className="absolute inset-0 bg-white p-6 flex flex-col justify-between rounded-2xl border border-slate-200 shadow-inner"
                      style={{ backfaceVisibility: 'hidden' }}
                    >
                      <div className="flex justify-between items-start text-indigo-600">
                        <HelpCircle className="w-5 h-5 opacity-70" />
                        <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Query</span>
                      </div>
                      <div className="text-center text-slate-800 font-bold text-base py-4 select-text flex items-center justify-center h-full">
                        <LatexText text={currentCard.front} />
                      </div>
                      <div className="text-center text-[10px] text-slate-400 font-mono uppercase tracking-wider font-bold">
                        Click card to flip
                      </div>
                    </div>

                    {/* Back side */}
                    <div 
                      className="absolute inset-0 bg-indigo-50 p-6 flex flex-col justify-between rounded-2xl border border-indigo-200 shadow-inner"
                      style={{ 
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)'
                      }}
                    >
                      <div className="flex justify-between items-start text-indigo-700">
                        <Bookmark className="w-5 h-5 opacity-70" />
                        <span className="text-[9px] uppercase tracking-wider font-bold text-indigo-600">Explanation</span>
                      </div>
                      <div className="text-center text-indigo-900 font-bold text-sm py-4 select-text leading-relaxed flex items-center justify-center h-full">
                        <LatexText text={currentCard.back} />
                      </div>
                      <div className="text-center text-[10px] text-indigo-400 font-mono uppercase tracking-wider font-bold">
                        Click card to flip
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grading Action panel */}
                {isFlipped && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-center shadow-sm"
                  >
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Rate Memory Strength (Spaced Repetition)</span>
                    <div className="grid grid-cols-4 gap-2">
                      <button
                        onClick={() => handleGradeCard('again')}
                        className="py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-sm"
                      >
                        Again
                      </button>
                      <button
                        onClick={() => handleGradeCard('hard')}
                        className="py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-sm"
                      >
                        Hard
                      </button>
                      <button
                        onClick={() => handleGradeCard('good')}
                        className="py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-sm"
                      >
                        Good
                      </button>
                      <button
                        onClick={() => handleGradeCard('easy')}
                        className="py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-sm"
                      >
                        Easy
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Next button */}
                <div className="flex justify-between items-center pt-2">
                  <button
                    onClick={() => {
                      setIsFlipped(false);
                      setActiveCardIdx(activeCardIdx > 0 ? activeCardIdx - 1 : cards.length - 1);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-850 font-bold cursor-pointer"
                  >
                    Previous Card
                  </button>
                  <button
                    onClick={() => {
                      setIsFlipped(false);
                      setActiveCardIdx(activeCardIdx < cards.length - 1 ? activeCardIdx + 1 : 0);
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-850 font-bold flex items-center gap-0.5 cursor-pointer"
                  >
                    Skip Card
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center p-8 text-slate-500 text-xs font-medium">
                No active flashcards generated. Create a study project to start.
              </div>
            )}
          </div>
        )}

        {/* Tab: Formula Cheat sheet */}
        {activeTab === 'formulas' && (
          <div className="space-y-4 max-w-xl mx-auto">
            {revision.formulaSheet && revision.formulaSheet.length > 0 ? (
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Formula Quick reference list</span>
                <div className="grid grid-cols-1 gap-2.5">
                  {revision.formulaSheet.map((eq, index) => (
                    <div key={index} className="p-4 bg-white border border-slate-200 rounded-xl hover:border-indigo-200 hover:shadow-sm transition flex items-center justify-between gap-4">
                      <div className="text-sm text-emerald-700 font-bold select-all overflow-x-auto py-1 scrollbar-none">
                        <Latex math={eq} block={true} />
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono font-bold select-none">#{index + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center p-8 text-slate-500 text-xs font-medium">
                No formula reference list generated for this book.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
