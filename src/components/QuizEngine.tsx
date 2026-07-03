import React, { useState } from 'react';
import { Quiz, QuizQuestion } from '../types/study';
import { CheckCircle2, XCircle, Award, HelpCircle, ArrowRight, RotateCcw, Calendar, Check, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QuizEngineProps {
  quiz: Quiz;
  onSaveQuizResult: (score: number, userAnswers: { [key: string]: string }) => void;
  onScheduleSpacedRepetition?: (difficulty: 'easy' | 'good' | 'hard') => void;
}

export const QuizEngine: React.FC<QuizEngineProps> = ({ quiz, onSaveQuizResult, onScheduleSpacedRepetition }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<{ [key: string]: string }>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<{ [key: string]: boolean }>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);

  const question = quiz.questions[currentIdx];

  const handleSelectAnswer = (ans: string) => {
    if (submittedAnswers[question.id]) return; // locked after submission
    setUserAnswers({ ...userAnswers, [question.id]: ans });
  };

  const handleSubmitAnswer = () => {
    if (!userAnswers[question.id]) return;
    setSubmittedAnswers({ ...submittedAnswers, [question.id]: true });
    setShowExplanation(true);
  };

  const handleNext = () => {
    setShowExplanation(false);
    if (currentIdx < quiz.questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
    } else {
      // Calculate score and complete
      let correctCount = 0;
      quiz.questions.forEach((q) => {
        const uAns = (userAnswers[q.id] || '').trim().toLowerCase();
        const cAns = q.correctAnswer.trim().toLowerCase();
        if (uAns === cAns || q.correctAnswer.toLowerCase().includes(uAns) && uAns.length > 2) {
          correctCount++;
        }
      });
      const score = Math.round((correctCount / quiz.questions.length) * 100);
      setIsQuizCompleted(true);
      onSaveQuizResult(score, userAnswers);
    }
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setUserAnswers({});
    setSubmittedAnswers({});
    setShowExplanation(false);
    setIsQuizCompleted(false);
  };

  const getScore = () => {
    let correctCount = 0;
    quiz.questions.forEach((q) => {
      const uAns = (userAnswers[q.id] || '').trim().toLowerCase();
      const cAns = q.correctAnswer.trim().toLowerCase();
      if (uAns === cAns || q.correctAnswer.toLowerCase().includes(uAns) && uAns.length > 2) {
        correctCount++;
      }
    });
    return correctCount;
  };

  if (isQuizCompleted) {
    const totalCorrect = getScore();
    const scorePct = Math.round((totalCorrect / quiz.questions.length) * 100);
    const passed = scorePct >= 70;

    return (
      <div id="quiz-result-container" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-xl mx-auto my-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className={`p-4 rounded-full ${passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            <Award className="w-12 h-12" />
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-xl font-bold text-slate-900">Assessment Consolidated</h4>
          <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">AS Study AI Evaluator Module</p>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl max-w-sm mx-auto grid grid-cols-2 gap-4 shadow-sm">
          <div className="text-center">
            <span className="block text-[11px] text-slate-500 font-bold uppercase">Total Grade</span>
            <span className={`text-2xl font-bold font-mono ${passed ? 'text-emerald-600' : 'text-rose-600'}`}>{scorePct}%</span>
          </div>
          <div className="text-center border-l border-slate-200">
            <span className="block text-[11px] text-slate-500 font-bold uppercase">Correct Solved</span>
            <span className="text-2xl font-bold text-slate-800 font-mono">{totalCorrect} / {quiz.questions.length}</span>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            {passed 
              ? "Phenomenal retention! Your semantic understanding is locked in. You are ready to explore higher complexity modes." 
              : "A few concept targets were missed. We recommend asking the contextual AI Tutor to clarify these specific formulas."}
          </p>

          <div className="pt-2 border-t border-slate-200 text-left space-y-2 max-w-md mx-auto">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              Spaced Repetition Scheduler
            </span>
            <p className="text-xs text-slate-500">Based on your score, the platform recommends scheduling your next textbook revision session:</p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => onScheduleSpacedRepetition?.('hard')}
                className="py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-sm"
              >
                In 1 Day (Hard)
              </button>
              <button
                onClick={() => onScheduleSpacedRepetition?.('good')}
                className="py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-sm"
              >
                In 3 Days (Good)
              </button>
              <button
                onClick={() => onScheduleSpacedRepetition?.('easy')}
                className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-sm"
              >
                In 7 Days (Easy)
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={handleRestart}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer transition shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart Quiz
          </button>
        </div>
      </div>
    );
  }

  const isCurrentSubmitted = submittedAnswers[question.id];
  const currentSelectedAns = userAnswers[question.id] || '';
  const isCorrect = currentSelectedAns.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase() ||
                    question.correctAnswer.toLowerCase().includes(currentSelectedAns.trim().toLowerCase()) && currentSelectedAns.trim().length > 2;

  return (
    <div id="quiz-runner-container" className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm max-w-2xl mx-auto my-8">
      {/* Quiz Header */}
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">{quiz.title}</h4>
            <p className="text-xs text-slate-500 font-medium">Interactive Active Recall Practice</p>
          </div>
        </div>
        <div className="text-xs font-mono text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full capitalize font-bold">
          Difficulty: {question.difficulty}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 bg-slate-100 w-full relative">
        <div 
          className="absolute h-full bg-indigo-650 transition-all duration-300"
          style={{ width: `${((currentIdx) / quiz.questions.length) * 100}%` }}
        />
      </div>

      <div className="p-6 space-y-6">
        {/* Progress Step Indicator */}
        <div className="flex items-center justify-between text-xs text-slate-500 font-mono font-bold">
          <span>Question {currentIdx + 1} of {quiz.questions.length}</span>
          <span>Progress: {Math.round((currentIdx / quiz.questions.length) * 100)}%</span>
        </div>

        {/* Question Area */}
        <div className="space-y-4">
          <h5 className="text-base font-bold text-slate-800 leading-relaxed select-text">
            {question.question}
          </h5>

          {/* Interactive Inputs based on Question Type */}
          {question.type === 'mcq' && question.options && (
            <div className="grid grid-cols-1 gap-2.5 pt-2">
              {question.options.map((option, index) => {
                const isSelected = currentSelectedAns === option;
                const isCorrectOption = option === question.correctAnswer;
                let bgStyle = 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-700';

                if (isCurrentSubmitted) {
                  if (isCorrectOption) {
                    bgStyle = 'bg-emerald-50 border-emerald-500 text-emerald-700 font-semibold';
                  } else if (isSelected) {
                    bgStyle = 'bg-rose-50 border-rose-500 text-rose-700 font-semibold';
                  } else {
                    bgStyle = 'bg-slate-50/50 border-slate-150 text-slate-400 opacity-60';
                  }
                } else if (isSelected) {
                  bgStyle = 'bg-indigo-50 border-indigo-500 text-indigo-700 font-semibold shadow-sm';
                }

                return (
                  <button
                    key={index}
                    onClick={() => handleSelectAnswer(option)}
                    disabled={isCurrentSubmitted}
                    className={`w-full text-left p-4 rounded-xl border text-sm font-semibold transition duration-200 cursor-pointer flex items-center justify-between ${bgStyle}`}
                  >
                    <span>{option}</span>
                    {isCurrentSubmitted && isCorrectOption && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {question.type === 'true-false' && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              {['True', 'False'].map((option) => {
                const isSelected = currentSelectedAns === option;
                const isCorrectOption = option === question.correctAnswer;
                let bgStyle = 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-700';

                if (isCurrentSubmitted) {
                  if (isCorrectOption) {
                    bgStyle = 'bg-emerald-50 border-emerald-500 text-emerald-700 font-semibold';
                  } else if (isSelected) {
                    bgStyle = 'bg-rose-50 border-rose-500 text-rose-700 font-semibold';
                  } else {
                    bgStyle = 'bg-slate-50/50 border-slate-150 text-slate-400 opacity-60';
                  }
                } else if (isSelected) {
                  bgStyle = 'bg-indigo-50 border-indigo-500 text-indigo-700 font-semibold';
                }

                return (
                  <button
                    key={option}
                    onClick={() => handleSelectAnswer(option)}
                    disabled={isCurrentSubmitted}
                    className={`text-center p-4 rounded-xl border text-sm font-semibold transition duration-200 cursor-pointer ${bgStyle}`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          )}

          {(question.type === 'fill-blank' || question.type === 'numerical' || question.type === 'short-answer') && (
            <div className="pt-2">
              <input
                type="text"
                placeholder={question.type === 'numerical' ? "Enter numerical response (e.g. 2)" : "Type your answer..."}
                value={currentSelectedAns}
                onChange={(e) => handleSelectAnswer(e.target.value)}
                disabled={isCurrentSubmitted}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
              />
              {isCurrentSubmitted && (
                <div className="mt-2.5 text-xs flex justify-between bg-emerald-50 border border-emerald-100 p-3 rounded-lg font-mono">
                  <span className="text-emerald-800 font-bold">Correct Answer:</span>
                  <span className="font-bold text-emerald-700">{question.correctAnswer}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action button panel */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
          <div>
            {isCurrentSubmitted && (
              <div className="flex items-center gap-1 text-xs">
                {isCorrect ? (
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Correct!
                  </span>
                ) : (
                  <span className="text-rose-600 font-bold flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Incorrect
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            {!isCurrentSubmitted ? (
              <button
                onClick={handleSubmitAnswer}
                disabled={!currentSelectedAns}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:text-white/60 text-white font-bold px-5 py-2 rounded-xl text-xs transition cursor-pointer flex items-center gap-1 shadow-sm"
              >
                Submit Answer
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition cursor-pointer flex items-center gap-1 shadow-sm"
              >
                {currentIdx < quiz.questions.length - 1 ? "Next Question" : "Complete Assessment"}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Detailed AI Explanation Area */}
        {showExplanation && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-2 select-text"
          >
            <div className="flex items-center gap-1.5 text-indigo-700 font-bold">
              <Info className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Concept Explanation</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {question.explanation}
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
};
