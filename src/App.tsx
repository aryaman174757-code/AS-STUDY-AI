import React, { useState } from 'react';
import { Project, Folder, Book, Quiz, RevisionSheet, ChatMessage } from './types/study';
import { Dashboard } from './components/Dashboard';
import { BookViewer } from './components/BookViewer';
import { QuizEngine } from './components/QuizEngine';
import { RevisionCenter } from './components/RevisionCenter';
import { AITutorPanel } from './components/AITutorPanel';
import { 
  BookOpen, HelpCircle, Sparkles, GraduationCap, ArrowLeft, Layers, Sparkle 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [folders, setFolders] = useState<Folder[]>([
    { id: '1', name: 'Computer Science Core', createdAt: Date.now() },
    { id: '2', name: 'Quantum & Theoretical Physics', createdAt: Date.now() }
  ]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'book' | 'quiz' | 'revision'>('book');

  // AI Tutor sidebar states
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [contextText, setContextText] = useState('');
  const [tutorOpen, setTutorOpen] = useState(false);

  // Folder actions
  const handleCreateFolder = (name: string) => {
    const newFolder: Folder = {
      id: Date.now().toString(),
      name,
      createdAt: Date.now()
    };
    setFolders([...folders, newFolder]);
  };

  const handleDeleteFolder = (id: string) => {
    setFolders(folders.filter(f => f.id !== id));
    // Orphaned projects simply move to root (folderId = null)
    setProjects(projects.map(p => p.folderId === id ? { ...p, folderId: null } : p));
  };

  // Compile a completely new textbook using our Express server endpoints
  const handleCreateProject = async (title: string, rawText: string, mode: string, folderId: string | null, abortSignal?: AbortSignal) => {
    try {
      // 1. Generate textbook structure
      const bookRes = await fetch('/api/parse-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, textContent: rawText, material: rawText, mode, theme: 'modern' }),
        signal: abortSignal
      });
      const bookData = await bookRes.json();
      if (bookData.error) {
        throw new Error(bookData.error);
      }
      const generatedBook: Book = bookData;

      // 2. Generate corresponding revision material
      const revRes = await fetch('/api/generate-revision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookTitle: generatedBook.title, book: generatedBook }),
        signal: abortSignal
      });
      const revData = await revRes.json();
      if (revData.error) {
        throw new Error(revData.error);
      }
      const generatedRevision: RevisionSheet = revData;

      // 3. Generate corresponding quiz assessments
      const quizRes = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookTitle: generatedBook.title, book: generatedBook }),
        signal: abortSignal
      });
      const quizData = await quizRes.json();
      if (quizData.error) {
        throw new Error(quizData.error);
      }
      const generatedQuiz: Quiz = quizData;

      // Create local project structure
      const newProj: Project = {
        id: Date.now().toString(),
        name: title,
        folderId,
        createdAt: Date.now(),
        book: generatedBook,
        quizzes: [generatedQuiz],
        revision: generatedRevision,
        chats: [],
        status: 'ready',
        progress: 0
      };

      setProjects([newProj, ...projects]);
    } catch (err) {
      console.error('Error generating custom study material:', err);
      throw err;
    }
  };

  const handleDeleteProject = (id: string) => {
    setProjects(projects.filter(p => p.id !== id));
    if (activeProjectId === id) {
      setActiveProjectId(null);
    }
  };

  const handleSelectProject = (id: string) => {
    setActiveProjectId(id);
    setActiveTab('book');
    setChats([]);
    setContextText('');
  };

  // Dynamic on-the-fly topic translation handler
  const handleTranslateTopic = async (text: string, lang: string): Promise<string> => {
    try {
      const response = await fetch('/api/translate-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, targetLanguage: lang })
      });
      const data = await response.json();
      return data.translatedText;
    } catch (err) {
      console.error(err);
      return `Failed to fetch translation for lang: ${lang}`;
    }
  };

  // AI Tutor chat handler
  const handleSendMessageToTutor = async (text: string) => {
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      timestamp: Date.now()
    };
    const updatedChats = [...chats, userMsg];
    setChats(updatedChats);

    try {
      const response = await fetch('/api/tutor-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, contextText })
      });
      const data = await response.json();
      
      const tutorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'tutor',
        text: data.text,
        timestamp: Date.now()
      };
      setChats([...updatedChats, tutorMsg]);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'tutor',
        text: "My apologies, I ran into an error connecting to my model nodes. Please try resending your question.",
        timestamp: Date.now()
      };
      setChats([...updatedChats, errorMsg]);
    }
  };

  const handleOpenTutorWithContext = (context: string) => {
    setContextText(context);
    setTutorOpen(true);
    // Auto insert default inquiry prompt
    handleSendMessageToTutor(`Explain this passage: "${context}"`);
  };

  const handleSaveQuizResult = (score: number, userAnswers: { [key: string]: string }) => {
    if (!activeProjectId) return;
    setProjects(projects.map(p => {
      if (p.id === activeProjectId) {
        return {
          ...p,
          progress: Math.max(p.progress || 0, score)
        };
      }
      return p;
    }));
  };

  const activeProject = projects.find(p => p.id === activeProjectId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans select-none selection:bg-indigo-500/10 selection:text-indigo-900">
      
      {/* Product Global Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <span className="text-white font-black text-xl">AS</span>
            </div>
            <div>
              <h1 className="text-sm font-bold uppercase tracking-widest text-slate-900 font-sans">
                Study AI
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">ARCHITECT EDITION</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {activeProjectId && (
              <button
                onClick={() => setTutorOpen(!tutorOpen)}
                className="bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 px-4 py-1.5 rounded-xl text-xs font-bold text-indigo-700 transition duration-150 flex items-center gap-1.5 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                AI Classroom Tutor
              </button>
            )}
            <span className="text-[10px] bg-slate-100 border border-slate-200 text-slate-500 px-3 py-1 rounded-full font-mono font-bold">
              SYSTEM: OPERATIONAL
            </span>
          </div>
        </div>
      </header>

      {/* Main Container Viewport */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          {!activeProjectId ? (
            <motion.div
              key="dashboard-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              <Dashboard
                projects={projects}
                folders={folders}
                onCreateFolder={handleCreateFolder}
                onDeleteFolder={handleDeleteFolder}
                onCreateProject={handleCreateProject}
                onSelectProject={handleSelectProject}
                onDeleteProject={handleDeleteProject}
              />
            </motion.div>
          ) : (
            <motion.div
              key="project-viewer-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Textbook Navigator Subheader bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <button
                  onClick={() => setActiveProjectId(null)}
                  className="text-xs font-bold text-slate-500 hover:text-indigo-600 flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Library Dashboard
                </button>

                {/* Sub tabs selectors */}
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    onClick={() => setActiveTab('book')}
                    className={`px-4 py-2 text-xs font-bold rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
                      activeTab === 'book' ? 'bg-white text-indigo-700 border border-indigo-100 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    Interactive Textbook
                  </button>
                  <button
                    onClick={() => setActiveTab('quiz')}
                    className={`px-4 py-2 text-xs font-bold rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
                      activeTab === 'quiz' ? 'bg-white text-indigo-700 border border-indigo-100 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4" />
                    Recall Assessment
                  </button>
                  <button
                    onClick={() => setActiveTab('revision')}
                    className={`px-4 py-2 text-xs font-bold rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
                      activeTab === 'revision' ? 'bg-white text-indigo-700 border border-indigo-100 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Revision & Spaced Repetition
                  </button>
                </div>
              </div>

              {/* Active Tab Viewport Rendering */}
              {activeProject && (
                <div className="space-y-4">
                  {activeTab === 'book' && (
                    <BookViewer
                      book={activeProject.book}
                      onTranslateTopic={handleTranslateTopic}
                      onSendMessageToTutor={handleSendMessageToTutor}
                      onOpenTutorWithContext={handleOpenTutorWithContext}
                    />
                  )}

                  {activeTab === 'quiz' && activeProject.quizzes?.[0] && (
                    <QuizEngine
                      quiz={activeProject.quizzes[0]}
                      onSaveQuizResult={handleSaveQuizResult}
                    />
                  )}

                  {activeTab === 'revision' && activeProject.revision && (
                    <RevisionCenter
                      revision={activeProject.revision}
                    />
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Slideout AI Tutor panel */}
      {activeProject && (
        <AITutorPanel
          chats={chats}
          contextText={contextText}
          onSendMessage={handleSendMessageToTutor}
          onClearHistory={() => setChats([])}
          isOpen={tutorOpen}
          onClose={() => setTutorOpen(false)}
        />
      )}

    </div>
  );
}
