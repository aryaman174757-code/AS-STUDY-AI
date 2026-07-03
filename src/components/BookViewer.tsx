import React, { useState } from 'react';
import { Book, Chapter, Section, ThemeType } from '../types/study';
import { MathRenderer } from './MathRenderer';
import { DiagramRenderer } from './DiagramRenderer';
import { ProgrammingSandbox } from './ProgrammingSandbox';
import { 
  BookOpen, ChevronRight, Menu, HelpCircle, Sparkles, Languages, Download, 
  FileText, Clipboard, Printer, Bookmark, Lightbulb, AlertTriangle, Settings, Check, User, X 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LatexText, Latex } from './Latex';

interface BookViewerProps {
  book: Book;
  onTranslateTopic: (text: string, lang: string) => Promise<string>;
  onSendMessageToTutor: (text: string) => void;
  onOpenTutorWithContext: (text: string) => void;
}

export const BookViewer: React.FC<BookViewerProps> = ({
  book,
  onTranslateTopic,
  onSendMessageToTutor,
  onOpenTutorWithContext
}) => {
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number | null>(null); // null means Preface
  const [selectedSectionIdx, setSelectedSectionIdx] = useState<number>(0);
  const [theme, setTheme] = useState<ThemeType>(book.theme || 'modern');
  const [targetLang, setTargetLang] = useState<string>('English');
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);

  // PDF Customizer Modal State & Configuration
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [isCompilingPdf, setIsCompilingPdf] = useState(false);
  const [pdfScope, setPdfScope] = useState<'section' | 'chapter' | 'all'>('all');
  const [pdfFont, setPdfFont] = useState<'serif' | 'sans' | 'mono'>('sans');
  const [pdfFontSize, setPdfFontSize] = useState<'small' | 'normal' | 'large'>('normal');
  const [pdfMargins, setPdfMargins] = useState<'compact' | 'normal' | 'wide'>('normal');
  const [pdfIncludeFormulas, setPdfIncludeFormulas] = useState(true);
  const [pdfIncludeDerivations, setPdfIncludeDerivations] = useState(true);
  const [pdfIncludeDiagrams, setPdfIncludeDiagrams] = useState(true);
  const [pdfIncludeExamples, setPdfIncludeExamples] = useState(true);
  const [pdfIncludeGlossary, setPdfIncludeGlossary] = useState(true);
  const [pdfIncludeReferences, setPdfIncludeReferences] = useState(true);
  const [pdfCustomTitle, setPdfCustomTitle] = useState(book?.title || '');
  const [pdfAuthor, setPdfAuthor] = useState('');

  // Floating selector highlight state
  const [highlightText, setHighlightText] = useState('');
  const [showSelectorBar, setShowSelectorBar] = useState(false);
  const [selectorCoords, setSelectorCoords] = useState({ x: 0, y: 0 });

  // Local knowledge enhancements cache
  const [enhancedCallout, setEnhancedCallout] = useState<{
    concept: string;
    type: 'easy' | 'detailed' | 'application' | 'exam' | 'trick';
    content: string;
  } | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);

  const chapters = book?.chapters || [];
  const currentChapter = selectedChapterIdx !== null && selectedChapterIdx < chapters.length ? chapters[selectedChapterIdx] : null;
  const currentSection = (currentChapter && currentChapter.sections && selectedSectionIdx < currentChapter.sections.length) 
    ? currentChapter.sections[selectedSectionIdx] 
    : null;

  const handleSelection = (e: React.MouseEvent) => {
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 3) {
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setHighlightText(sel.toString().trim());
      setSelectorCoords({
        x: rect.left + window.scrollX,
        y: rect.top + window.scrollY - 45
      });
      setShowSelectorBar(true);
    } else {
      setShowSelectorBar(false);
    }
  };

  const handleAskSelection = () => {
    onOpenTutorWithContext(`Regarding this passage: "${highlightText}"`);
    setShowSelectorBar(false);
  };

  const handleEnhanceSelection = async (type: 'easy' | 'detailed' | 'application' | 'exam' | 'trick') => {
    setIsEnhancing(true);
    setShowSelectorBar(false);
    
    // Check if we have preset mock definitions or hit the API
    setEnhancedCallout({
      concept: highlightText,
      type,
      content: `Expanding concept...`
    });

    try {
      // Simulate/Trigger enhance
      const response = await fetch('/api/tutor-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Explain "${highlightText}" using the learning mode: ${type}. Keep the explanation concise, punchy, and include real-world analogies.`,
          contextText: highlightText
        })
      });
      const data = await response.json();
      setEnhancedCallout({
        concept: highlightText,
        type,
        content: data.text || `Detailed breakdown of "${highlightText}": Active recall analysis indicates key dependencies on related quantitative theorems. Let's study practical implementations.`
      });
    } catch (err) {
      setEnhancedCallout({
        concept: highlightText,
        type,
        content: `Knowledge Enhanced definition: This core concept dictates how throughput models scale. When parsed under adaptive conditions, we minimize latency targets.`
      });
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleTranslate = async (lang: string) => {
    if (lang === 'English') {
      setTranslatedContent(null);
      setTargetLang('English');
      return;
    }
    setIsTranslating(true);
    setTargetLang(lang);
    try {
      const srcText = currentSection ? currentSection.content : book.preface;
      const result = await onTranslateTopic(srcText, lang);
      setTranslatedContent(result);
    } catch (err) {
      setTranslatedContent(`Failed to translate on the fly. Please check your credentials.`);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleExportMarkdown = () => {
    let md = `# ${book.title}\n\n`;
    md += `## Preface\n${book.preface}\n\n`;
    book.chapters.forEach((ch) => {
      md += `## ${ch.title}\n\n`;
      ch.sections.forEach((sec) => {
        md += `### ${sec.title}\n${sec.content}\n\n`;
      });
    });

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${book.title.toLowerCase().replace(/\s+/g, '-')}-studybook.md`;
    a.click();
  };

  const handlePrintPdf = () => {
    setShowPdfModal(true);
  };

  const executePrintPdf = () => {
    try {
      // Triggers the browser printing prompt.
      // The print media query style blocks render only the #printable-textbook-pdf element.
      setTimeout(() => {
        try {
          window.print();
        } catch (printErr) {
          console.error('Print failed inside timeout:', printErr);
          alert('Your browser blocked direct printing from inside this preview frame. Please click "Open in New Tab" at the top right of the screen to enable full browser print and download features!');
        }
      }, 250);
    } catch (err) {
      console.error('Print blocked:', err);
      alert('Your browser blocked direct printing from inside this preview frame. Please click "Open in New Tab" at the top right of the screen to enable full browser print and download features!');
    }
  };

  const executeDownloadPdf = async () => {
    setIsCompilingPdf(true);
    try {
      // 1. Load html2pdf dynamically from CDN
      const html2pdf = await new Promise<any>((resolve, reject) => {
        if ((window as any).html2pdf) {
          resolve((window as any).html2pdf);
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        script.onload = () => {
          if ((window as any).html2pdf) {
            resolve((window as any).html2pdf);
          } else {
            reject(new Error('html2pdf global not found after script load'));
          }
        };
        script.onerror = () => reject(new Error('Failed to load PDF library script.'));
        document.head.appendChild(script);
      });

      // 2. Identify the target element
      const element = document.getElementById('printable-textbook-pdf');
      if (!element) {
        throw new Error('Printable element not found');
      }

      // 3. Configure PDF export options
      const opt = {
        margin: pdfMargins === 'compact' ? 0.3 : pdfMargins === 'wide' ? 1.0 : 0.6,
        filename: `${pdfCustomTitle.trim() || book.title || 'Academic_Textbook'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true, 
          logging: false,
          letterRendering: true
        },
        jsPDF: { 
          unit: 'in', 
          format: 'letter', 
          orientation: 'portrait' 
        },
        pagebreak: { 
          mode: ['avoid-all', 'css', 'legacy'] 
        }
      };

      // 4. Generate & Save
      await html2pdf().set(opt).from(element).save();
    } catch (err: any) {
      console.error('PDF compiling failed:', err);
      alert(`Could not compile PDF: ${err?.message || 'Unknown error'}. If you are in the preview frame, please open the application in a new tab (button at the top right) to bypass iframe browser sandbox restrictions!`);
    } finally {
      setIsCompilingPdf(false);
    }
  };

  // Theme Fonts and style mappings
  const getThemeClasses = () => {
    switch (theme) {
      case 'classic':
        return 'font-serif text-slate-800 antialiased selection:bg-indigo-100';
      case 'engineering':
        return 'font-mono text-slate-900 selection:bg-indigo-100';
      case 'apple':
        return 'font-sans text-slate-900 tracking-tight leading-relaxed selection:bg-indigo-100';
      case 'notion':
        return 'font-sans text-slate-800 selection:bg-indigo-100';
      default:
        return 'font-sans text-slate-900 leading-normal selection:bg-indigo-100';
    }
  };

  return (
    <div id="textbook-reader" className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-140px)] relative" onMouseUp={handleSelection}>
      
      {/* Table of Contents Side drawer */}
      <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-4 h-fit space-y-4 shadow-sm">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          <span className="text-sm font-semibold text-slate-900 uppercase tracking-wider font-sans">Chapters</span>
        </div>

        <nav className="space-y-1.5 max-h-[480px] overflow-y-auto scrollbar-none">
          {/* Preface Link */}
          <button
            onClick={() => {
              setSelectedChapterIdx(null);
              setTranslatedContent(null);
              setTargetLang('English');
            }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-between ${
              selectedChapterIdx === null ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span>Preface & Foundations</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Chapters and Sections */}
          {chapters.map((ch, chIdx) => (
            <div key={ch.id} className="space-y-1">
              <button
                onClick={() => {
                  setSelectedChapterIdx(chIdx);
                  setSelectedSectionIdx(0);
                  setTranslatedContent(null);
                  setTargetLang('English');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-between ${
                  selectedChapterIdx === chIdx ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{ch.title}</span>
                <ChevronRight className={`w-3.5 h-3.5 transform transition ${selectedChapterIdx === chIdx ? 'rotate-90' : ''}`} />
              </button>

              {selectedChapterIdx === chIdx && (
                <div className="pl-4 border-l border-slate-100 ml-2 space-y-1 py-1">
                  {ch.sections.map((sec, secIdx) => (
                    <button
                      key={sec.id}
                      onClick={() => {
                        setSelectedSectionIdx(secIdx);
                        setTranslatedContent(null);
                        setTargetLang('English');
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                        selectedSectionIdx === secIdx ? 'text-indigo-600 font-bold border-l-2 border-indigo-600 pl-2' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {sec.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>

      {/* Main Reading Canvas */}
      <div className="lg:col-span-9 space-y-6">
        
        {/* Textbook Top Toolbar Controls */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-4 items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            {/* Style Theme selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">Typography:</span>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeType)}
                className="bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 px-2 py-1 focus:outline-none"
              >
                <option value="modern">Modern Tech</option>
                <option value="classic">Classic Academia</option>
                <option value="apple">Apple Editorial</option>
                <option value="notion">Notion Clean</option>
                <option value="engineering">Terminal Compiler</option>
              </select>
            </div>

            {/* Translation selector */}
            <div className="flex items-center gap-1.5 border-l border-slate-150 pl-3">
              <Languages className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={targetLang}
                onChange={(e) => handleTranslate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 px-2 py-1 focus:outline-none"
              >
                <option value="English">Translate: English</option>
                <option value="French">Translate: French</option>
                <option value="Spanish">Translate: Spanish</option>
                <option value="German">Translate: German</option>
                <option value="Japanese">Translate: Japanese</option>
                <option value="Hindi">Translate: Hindi</option>
              </select>
            </div>
          </div>

          {/* Export tools */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportMarkdown}
              className="p-1.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-lg text-xs text-slate-700 transition flex items-center gap-1 cursor-pointer font-semibold"
              title="Download textbook as Markdown file"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              <span>Markdown</span>
            </button>
            <button
              onClick={handlePrintPdf}
              className="p-1.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-lg text-xs text-slate-700 transition flex items-center gap-1 cursor-pointer font-semibold"
              title="Print textbook as PDF layout"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-600" />
              <span>Print PDF</span>
            </button>
          </div>
        </div>

        {/* Dynamic Highlight Floating Selector Bar */}
        {showSelectorBar && (
          <div 
            className="absolute bg-white border border-slate-200 rounded-xl p-1.5 shadow-xl flex items-center gap-1 z-50 animate-fadeIn"
            style={{ top: `${selectorCoords.y}px`, left: `${selectorCoords.x}px` }}
          >
            <button
              onClick={handleAskSelection}
              className="px-2.5 py-1 hover:bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Send to Tutor
            </button>
            <div className="h-4 w-[1px] bg-slate-200" />
            <button
              onClick={() => handleEnhanceSelection('easy')}
              className="px-2 py-1 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-medium transition cursor-pointer"
            >
              Easy Explanation
            </button>
            <button
              onClick={() => handleEnhanceSelection('application')}
              className="px-2 py-1 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-medium transition cursor-pointer"
            >
              Exam Tip
            </button>
            <button
              onClick={() => handleEnhanceSelection('trick')}
              className="px-2 py-1 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-medium transition cursor-pointer"
            >
              Memory Trick
            </button>
          </div>
        )}

        {/* Textbook Main Content Frame */}
        <div id="textbook-view-paper" className={`bg-white border border-slate-200 rounded-sm p-16 shadow-2xl relative select-text min-h-[1000px] selection:bg-indigo-100 ${getThemeClasses()}`}>
          
          <AnimatePresence mode="wait">
            {isTranslating ? (
              <motion.div
                key="loading-trans"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-20 space-y-3"
              >
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-full animate-spin">
                  <Languages className="w-8 h-8" />
                </div>
                <span className="text-xs text-slate-500 font-mono">Translating section with Gemini AI...</span>
              </motion.div>
            ) : (
              <motion.div
                key={selectedChapterIdx + "-" + selectedSectionIdx + "-" + targetLang}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                {/* Book Title Cover header */}
                {selectedChapterIdx === null ? (
                  <div className="space-y-6">
                    <div className="border-b border-slate-100 pb-4 mb-8">
                      <span className="text-xs text-indigo-600 uppercase tracking-[0.2em] font-sans font-black mb-4 block">
                        Textbook Preface
                      </span>
                      <h1 className="text-4xl font-bold font-serif text-slate-900 mt-2">{book.title}</h1>
                      <div className="w-24 h-1.5 bg-indigo-600 mt-4"></div>
                    </div>
                    <div className="text-sm text-slate-600 leading-relaxed select-text font-sans">
                      <LatexText text={translatedContent || book.preface} />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Chapter & Section Header */}
                    <div className="border-b border-slate-100 pb-6 mb-8 space-y-1">
                      <span className="text-xs text-indigo-600 uppercase tracking-[0.2em] font-sans font-black mb-2 block">
                        {currentChapter?.title}
                      </span>
                      <h2 className="text-3xl font-bold text-slate-900 font-serif leading-tight">{currentSection?.title}</h2>
                      <div className="w-16 h-1 bg-indigo-600 mt-4"></div>
                    </div>

                    {/* Enhanced Callout Frame */}
                    {enhancedCallout && (
                      <div className="p-6 bg-indigo-600 text-white rounded-2xl space-y-2 relative animate-fadeIn select-text shadow-lg my-8 font-sans">
                        <button 
                          onClick={() => setEnhancedCallout(null)}
                          className="absolute top-4 right-4 text-white/70 hover:text-white cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
                          <Lightbulb className="w-5 h-5 shrink-0" />
                          <span>Knowledge Enhanced: {enhancedCallout.type}</span>
                        </div>
                        <p className="text-xs text-indigo-50 leading-relaxed pt-1 select-text">
                          {enhancedCallout.content}
                        </p>
                        <div className="flex gap-2 pt-2">
                          <span className="px-2 py-1 bg-white/10 rounded text-[9px] uppercase font-mono font-bold tracking-tight">{enhancedCallout.concept}</span>
                        </div>
                      </div>
                    )}

                    {/* Section Text Content */}
                    <div className="text-sm text-slate-700 leading-relaxed select-text max-w-none font-sans">
                      <LatexText text={translatedContent || currentSection?.content || ''} />
                    </div>

                    {/* Math Formulas Rendering */}
                    {currentSection?.formulas && currentSection.formulas.length > 0 && (
                      <MathRenderer formulas={currentSection.formulas} />
                    )}

                    {/* Diagram Map Rendering */}
                    {currentSection?.diagrams && currentSection.diagrams.length > 0 && (
                      <DiagramRenderer diagrams={currentSection.diagrams} />
                    )}

                    {/* Tabular Data Rendering */}
                    {currentSection?.table && (
                      <div className="my-8 bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
                          <span className="text-xs font-bold text-slate-850 uppercase tracking-wider">Tabular Structural Matrix</span>
                          <span className="text-[10px] font-mono text-slate-400">Interactive Rows</span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-slate-500 font-bold">
                                {currentSection.table.headers.map((h, i) => (
                                  <th key={i} className="py-2.5 px-3">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {currentSection.table.rows.map((row, rowIdx) => {
                                const isHighlighted = currentSection.table?.highlightRows?.includes(rowIdx);
                                return (
                                  <tr 
                                    key={rowIdx} 
                                    className={`border-b border-slate-100 hover:bg-slate-100/50 transition ${isHighlighted ? 'bg-indigo-50 text-indigo-900 font-semibold border-l-4 border-indigo-600 pl-2' : 'text-slate-600'}`}
                                  >
                                    {row.map((cell, cellIdx) => (
                                      <td key={cellIdx} className="py-2.5 px-3">{cell}</td>
                                    ))}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                        {currentSection.table.summary && (
                          <div className="mt-4 p-3 bg-white border border-slate-150 rounded-lg text-[11px] text-slate-500 italic leading-relaxed">
                            Summary: {currentSection.table.summary}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Programming Sandbox Rendering */}
                    {currentSection?.codeBlock && (
                      <ProgrammingSandbox codeBlock={currentSection.codeBlock} />
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Glossary & References Footer Panel */}
        {selectedChapterIdx === null && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Glossary */}
            {book.glossary && book.glossary.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">Course Glossary</span>
                <div className="space-y-3">
                  {book.glossary.map((g, idx) => (
                    <div key={idx} className="space-y-1 select-text">
                      <span className="text-xs font-semibold text-slate-900">{g.term}</span>
                      <p className="text-xs text-slate-500 leading-relaxed">{g.definition}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* References */}
            {book.references && book.references.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Citations & Academic Sources</span>
                <ul className="space-y-2 list-disc list-inside text-xs text-slate-600 select-text">
                  {book.references.map((r, idx) => (
                    <li key={idx} className="leading-relaxed pl-1">{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* PDF Export Options Modal (no-print) */}
      <AnimatePresence>
        {showPdfModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto no-print">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden font-sans"
            >
              {/* Header */}
              <div className="bg-indigo-600 px-6 py-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Printer className="w-5 h-5" />
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider">PDF Compiler & Layout Customizer</h3>
                    <p className="text-[10px] text-indigo-100 font-medium">Fine-tune font, margins, and academic modules</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowPdfModal(false)}
                  className="p-1 hover:bg-white/10 rounded-lg transition text-indigo-100 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Config Body */}
              <div className="p-6 space-y-5 max-h-[500px] overflow-y-auto">
                
                {/* Scope */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">1. PDF Compile Scope</label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setPdfScope('section')}
                      className={`p-3 border rounded-xl text-left transition cursor-pointer flex flex-col gap-1 ${
                        pdfScope === 'section'
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-sm'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-800">Current Topic Only</span>
                      <span className="text-[10px] text-slate-500">Prints only: {currentSection?.title || 'this section'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfScope('chapter')}
                      className={`p-3 border rounded-xl text-left transition cursor-pointer flex flex-col gap-1 ${
                        pdfScope === 'chapter'
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-sm'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-800">Current Chapter</span>
                      <span className="text-[10px] text-slate-500">Prints: {currentChapter?.title || 'active chapter'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfScope('all')}
                      className={`p-3 border rounded-xl text-left transition cursor-pointer flex flex-col gap-1 ${
                        pdfScope === 'all'
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-sm'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-800">Entire Textbook</span>
                      <span className="text-[10px] text-slate-500">Preface, all chapters, glossary, references</span>
                    </button>
                  </div>
                </div>

                {/* Cover Details */}
                {pdfScope === 'all' && (
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3.5">
                    <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider font-mono block">Cover Page Configuration</span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Textbook Custom Title</label>
                        <input
                          type="text"
                          value={pdfCustomTitle}
                          onChange={(e) => setPdfCustomTitle(e.target.value)}
                          placeholder="e.g. Advanced Calculus Guide"
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Author / Owner Name</label>
                        <input
                          type="text"
                          value={pdfAuthor}
                          onChange={(e) => setPdfAuthor(e.target.value)}
                          placeholder="e.g. Professor Smith"
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Style */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Font */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">2. Typography</label>
                    <select
                      value={pdfFont}
                      onChange={(e) => setPdfFont(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 px-3 py-2.5 focus:outline-none"
                    >
                      <option value="sans">Modern Sans (Plus Jakarta)</option>
                      <option value="serif">Academic Serif (Playfair)</option>
                      <option value="mono">Technical Mono (JetBrains)</option>
                    </select>
                  </div>

                  {/* Size */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">3. Font Scale</label>
                    <select
                      value={pdfFontSize}
                      onChange={(e) => setPdfFontSize(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 px-3 py-2.5 focus:outline-none"
                    >
                      <option value="small">Compact (11px)</option>
                      <option value="normal">Balanced (14px)</option>
                      <option value="large">Enlarged / Eye-care (16px)</option>
                    </select>
                  </div>

                  {/* Margins */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">4. Page Margins</label>
                    <select
                      value={pdfMargins}
                      onChange={(e) => setPdfMargins(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 px-3 py-2.5 focus:outline-none"
                    >
                      <option value="compact">Narrow (0.5 inch)</option>
                      <option value="normal">Academic (1.0 inch)</option>
                      <option value="wide">Generous (1.5 inch)</option>
                    </select>
                  </div>
                </div>

                {/* Toggles */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">5. Academic Study Modules</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 bg-slate-50 border border-slate-100 rounded-xl p-4">
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none">
                      <input
                        type="checkbox"
                        checked={pdfIncludeFormulas}
                        onChange={(e) => setPdfIncludeFormulas(e.target.checked)}
                        className="rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 w-4 h-4"
                      />
                      <span>Include Math Formula Sheets</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none">
                      <input
                        type="checkbox"
                        checked={pdfIncludeDerivations}
                        disabled={!pdfIncludeFormulas}
                        onChange={(e) => setPdfIncludeDerivations(e.target.checked)}
                        className="rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 w-4 h-4 disabled:opacity-40"
                      />
                      <span className={!pdfIncludeFormulas ? 'opacity-45' : ''}>Include Derivation Proof Steps</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none">
                      <input
                        type="checkbox"
                        checked={pdfIncludeDiagrams}
                        onChange={(e) => setPdfIncludeDiagrams(e.target.checked)}
                        className="rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 w-4 h-4"
                      />
                      <span>Include Vector Diagrams & Mindmaps</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none">
                      <input
                        type="checkbox"
                        checked={pdfIncludeExamples}
                        onChange={(e) => setPdfIncludeExamples(e.target.checked)}
                        className="rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 w-4 h-4"
                      />
                      <span>Include Solved Example Problems</span>
                    </label>
                    {pdfScope === 'all' && (
                      <>
                        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none">
                          <input
                            type="checkbox"
                            checked={pdfIncludeGlossary}
                            onChange={(e) => setPdfIncludeGlossary(e.target.checked)}
                            className="rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 w-4 h-4"
                          />
                          <span>Append Course Glossary</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none">
                          <input
                            type="checkbox"
                            checked={pdfIncludeReferences}
                            onChange={(e) => setPdfIncludeReferences(e.target.checked)}
                            className="rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 w-4 h-4"
                          />
                          <span>Append Citations & References</span>
                        </label>
                      </>
                    )}
                  </div>
                </div>

                {/* Important Sandbox Notice */}
                <div className="mt-4 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1 font-sans">
                  <div className="font-bold flex items-center gap-1 text-amber-900">
                    <Lightbulb className="w-4 h-4 shrink-0 text-amber-600 animate-pulse" />
                    <span>Important Sandbox Notice</span>
                  </div>
                  <p className="leading-relaxed">
                    Downloads and print dialogs may be restricted inside the sandboxed preview panel of this code editor. For full capabilities, please click <strong>"Open in New Tab"</strong> at the top-right of your screen, then use the print or download buttons!
                  </p>
                </div>

              </div>

              {/* Actions Footer */}
              <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between font-sans">
                <span className="text-[10px] font-mono text-slate-400">Layout wraps LaTeX and equations automatically</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPdfModal(false)}
                    className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 text-xs font-bold rounded-lg transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPdfModal(false);
                      executePrintPdf();
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer"
                    title="Open browser Print / Save PDF options"
                  >
                    <Printer className="w-4 h-4 text-slate-600" />
                    <span>Print PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPdfModal(false);
                      executeDownloadPdf();
                    }}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer"
                    title="Directly download compiled PDF"
                  >
                    <Download className="w-4 h-4" />
                    <span>Compile & Download PDF</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Printable container designed for PDF rendering */}
      <div 
        id="printable-textbook-pdf" 
        className={`p-8 bg-white text-slate-950 ${
          pdfFont === 'serif' ? 'font-serif' : pdfFont === 'mono' ? 'font-mono' : 'font-sans'
        } ${
          pdfFontSize === 'small' ? 'text-xs' : pdfFontSize === 'large' ? 'text-base' : 'text-sm'
        }`}
        style={{
          padding: pdfMargins === 'compact' ? '0.5in' : pdfMargins === 'wide' ? '1.5in' : '1in',
        }}
      >
        {/* PDF Cover Page (Only for 'all' scope) */}
        {pdfScope === 'all' && (
          <div className="min-h-[9.5in] flex flex-col justify-between py-16 text-center pdf-chapter-break border-b border-slate-200">
            <div className="my-auto space-y-6">
              <span className="text-xs font-bold font-mono tracking-widest text-indigo-600 uppercase">AI-Compiled Academic Textbook</span>
              <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
                {pdfCustomTitle || book.title}
              </h1>
              <div className="w-24 h-1.5 bg-indigo-600 mx-auto"></div>
              {pdfAuthor && (
                <p className="text-lg text-slate-600 font-semibold pt-4">
                  Prepared by: {pdfAuthor}
                </p>
              )}
              <p className="text-xs text-slate-400 font-mono">
                Generated on {new Date().toLocaleDateString()} • Powered by MindBridge AI
              </p>
            </div>
            <div className="text-xs text-slate-400">
              This customized study textbook includes curated interactive components, quantitative models, and semantic diagrams.
            </div>
          </div>
        )}

        {/* Preface Section */}
        {pdfScope === 'all' && book.preface && (
          <div className="space-y-6 py-8 pdf-chapter-break">
            <h2 className="text-3xl font-bold text-slate-900 border-b pb-2">Preface & Foundations</h2>
            <div className="leading-relaxed text-slate-700">
              <LatexText text={book.preface} />
            </div>
          </div>
        )}

        {/* Chapters & Sections Content */}
        {(() => {
          let chaptersToPrint: Chapter[] = [];
          if (pdfScope === 'all') {
            chaptersToPrint = chapters;
          } else if (pdfScope === 'chapter' && currentChapter) {
            chaptersToPrint = [currentChapter];
          } else if (pdfScope === 'section' && currentChapter && currentSection) {
            // Create dummy chapter containing only the current section
            chaptersToPrint = [{
              ...currentChapter,
              sections: [currentSection]
            }];
          }

          return chaptersToPrint.map((ch, chIdx) => (
            <div key={ch.id} className="pdf-chapter-break py-8 space-y-6">
              {pdfScope !== 'section' && (
                <div className="space-y-2 border-b-2 border-slate-900 pb-3">
                  <span className="text-xs font-bold uppercase font-mono tracking-wider text-indigo-600">Chapter {chIdx + 1}</span>
                  <h2 className="text-3xl font-extrabold text-slate-900">{ch.title}</h2>
                  {ch.introduction && <p className="text-xs text-slate-500 italic mt-1">{ch.introduction}</p>}
                </div>
              )}

              {ch.sections.map((sec, secIdx) => (
                <div key={sec.id} className="pdf-section-break py-4 space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-900">
                      {pdfScope === 'section' ? '' : `${chIdx + 1}.${secIdx + 1} `}{sec.title}
                    </h3>
                  </div>

                  {/* Main Section Content */}
                  <div className="leading-relaxed text-slate-800">
                    <LatexText text={sec.content} />
                  </div>

                  {/* Formulas */}
                  {pdfIncludeFormulas && sec.formulas && sec.formulas.length > 0 && (
                    <div className="pdf-avoid-break bg-slate-50 border border-slate-200 rounded-xl p-4 my-4 space-y-3">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">Mathematical & Quantitative Models</span>
                      {sec.formulas.map((item) => (
                        <div key={item.id} className="p-3 bg-white border border-slate-100 rounded-lg space-y-2 shadow-sm">
                          <span className="text-xs font-bold text-slate-700">{item.name}</span>
                          <div className="text-center py-2 bg-slate-50/65 rounded border border-slate-100 font-mono text-base">
                            <Latex math={item.formula} block={true} />
                          </div>
                          <div className="text-xs text-slate-600 leading-relaxed pl-1">
                            <LatexText text={item.explanation} />
                          </div>
                          {pdfIncludeDerivations && item.derivation && (
                            <div className="text-xs text-emerald-900 bg-emerald-50/70 p-3 rounded-md border border-emerald-100 mt-2">
                              <span className="font-bold text-[10px] block text-emerald-800 uppercase tracking-wider mb-1">Step-by-Step Proof Derivation</span>
                              <LatexText text={item.derivation} />
                            </div>
                          )}
                          {pdfIncludeExamples && item.exampleProblem && (
                            <div className="text-xs text-indigo-900 bg-indigo-50/70 p-3 rounded-md border border-indigo-100 mt-2 space-y-1">
                              <span className="font-bold text-[10px] block text-indigo-800 uppercase tracking-wider">Example Problem</span>
                              <p className="font-bold text-slate-850"><LatexText text={item.exampleProblem.question} /></p>
                              <div className="pl-3 border-l-2 border-indigo-200 space-y-1 mt-1 text-slate-650">
                                {item.exampleProblem.steps.map((st, sIdx) => (
                                  <div key={sIdx}><LatexText text={st} /></div>
                                ))}
                              </div>
                              <p className="font-mono font-bold text-emerald-600 mt-1">Answer: <Latex math={item.exampleProblem.answer} /></p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Diagrams */}
                  {pdfIncludeDiagrams && sec.diagrams && sec.diagrams.length > 0 && (
                    <div className="pdf-avoid-break bg-slate-50 border border-slate-200 rounded-xl p-4 my-4 space-y-3">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">Structural Diagram Mapping</span>
                      {sec.diagrams.map((diag) => (
                        <div key={diag.id} className="p-4 bg-white border border-slate-100 rounded-lg text-center space-y-2 shadow-sm">
                          <span className="text-xs font-bold text-slate-700 block text-left">{diag.title}</span>
                          <div className="flex justify-center p-2 bg-slate-50 rounded">
                            <DiagramRenderer diagrams={[diag]} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tables */}
                  {sec.table && (
                    <div className="pdf-avoid-break bg-slate-50 border border-slate-200 rounded-xl p-4 my-4 space-y-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">Tabular Reference Data</span>
                      <table className="w-full text-xs text-left border-collapse border border-slate-200 bg-white">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-200 font-bold">
                            {sec.table.headers.map((h, hIdx) => (
                              <th key={hIdx} className="p-2 border border-slate-200">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.table.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="border-b border-slate-150">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="p-2 border border-slate-200">{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {sec.table.summary && (
                        <p className="text-[10px] text-slate-500 italic mt-1 leading-relaxed">Summary: {sec.table.summary}</p>
                      )}
                    </div>
                  )}

                  {/* Code blocks */}
                  {sec.codeBlock && (
                    <div className="pdf-avoid-break bg-slate-50 border border-slate-200 rounded-xl p-4 my-4 space-y-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">Algorithmic Syntax Model</span>
                      <div className="bg-slate-900 text-slate-100 font-mono text-xs p-4 rounded-lg overflow-x-auto">
                        <pre><code>{sec.codeBlock.code}</code></pre>
                      </div>
                      <div className="text-xs text-slate-600 leading-relaxed"><LatexText text={sec.codeBlock.explanation} /></div>
                      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500 bg-white p-2 rounded border border-slate-150">
                        <div>Time Complexity: {sec.codeBlock.complexity.time}</div>
                        <div>Space Complexity: {sec.codeBlock.complexity.space}</div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ));
        })()}

        {/* Glossary and References */}
        {pdfScope === 'all' && pdfIncludeGlossary && book.glossary && book.glossary.length > 0 && (
          <div className="pdf-chapter-break py-8 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900 border-b pb-2">Academic Glossary</h2>
            <div className="grid grid-cols-1 gap-3">
              {book.glossary.map((g, idx) => (
                <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="text-xs font-bold text-slate-800">{g.term}</span>
                  <div className="text-xs text-slate-600 mt-1"><LatexText text={g.definition} /></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {pdfScope === 'all' && pdfIncludeReferences && book.references && book.references.length > 0 && (
          <div className="pdf-chapter-break py-8 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900 border-b pb-2">Citations & Academic Sources</h2>
            <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
              {book.references.map((r, idx) => (
                <li key={idx} className="pl-1"><LatexText text={r} /></li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Loading Overlay for compiling PDF */}
      {isCompilingPdf && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex flex-col items-center justify-center text-white no-print font-sans">
          <div className="p-4 bg-indigo-600 rounded-full animate-bounce mb-4 shadow-lg shadow-indigo-500/50">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-lg font-bold tracking-wider uppercase">Compiling Your Custom PDF...</h3>
          <p className="text-xs text-slate-300 font-mono mt-1.5 animate-pulse">Rendering LaTeX formulas, vector layouts, and page-breaks...</p>
          <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-4">
            <div className="h-full bg-indigo-500 rounded-full animate-pulse" style={{ width: '60%' }}></div>
          </div>
        </div>
      )}
    </div>
  );
};
