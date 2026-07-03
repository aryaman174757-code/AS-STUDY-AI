import React, { useState } from 'react';
import { Project, Folder } from '../types/study';
import { 
  FolderPlus, Plus, FileText, UploadCloud, ChevronRight, Play, BookOpen, 
  HelpCircle, Sparkles, FolderIcon, Trash2, Layers, Cpu, Code, Database,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  projects: Project[];
  folders: Folder[];
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (id: string) => void;
  onCreateProject: (title: string, rawText: string, mode: string, folderId: string | null, abortSignal?: AbortSignal) => Promise<void>;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  projects,
  folders,
  onCreateFolder,
  onDeleteFolder,
  onCreateProject,
  onSelectProject,
  onDeleteProject,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderModal, setShowFolderModal] = useState(false);
  
  // New project creation state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectNotes, setProjectNotes] = useState('');
  const [learningMode, setLearningMode] = useState('Student');
  const [isCompiling, setIsCompiling] = useState(false);
  const [compileStepIdx, setCompileStepIdx] = useState(0);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  // File dropzone states
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');

  // Core processing pipeline visual list
  const compileSteps = [
    { label: "Universal Document Parser", desc: "Isolating raw binary bytes and metadata headings." },
    { label: "OCR & Handwriting Engine", desc: "Parsing physical notes and handwritten equations." },
    { label: "Mathematical Symbol Recognition", desc: "Isolating LaTeX matrices and equation bounds." },
    { label: "Vector Diagram Recognition", desc: "Mapping node relations and connection flows." },
    { label: "Matrix Table Synthesis", desc: "Reconstructing messy grids into high-contrast tables." },
    { label: "Pedagogical Content Outline", desc: "Evaluating concept density and prerequisite flow." },
    { label: "SaaS textbook book compilation", desc: "Rendering final typography structures and revision sheet." }
  ];

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim());
      setNewFolderName('');
      setShowFolderModal(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const loadPdfJS = () => {
    return new Promise<any>((resolve, reject) => {
      if ((window as any).pdfjsLib) {
        resolve((window as any).pdfjsLib);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js';
      script.onload = () => {
        const pdfjsLib = (window as any).pdfjsLib;
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
        resolve(pdfjsLib);
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  };

  const extractTextFromPdf = async (arrayBuffer: ArrayBuffer): Promise<string> => {
    const pdfjsLib = await loadPdfJS();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += `\n--- Page ${i} ---\n` + pageText;
    }
    return fullText.trim();
  };

  const processFile = (file: File) => {
    setCompileError(null);
    setUploadedFileName(file.name);
    
    // Auto fill title if empty
    if (!projectTitle.trim()) {
      const nameWithoutExt = file.name.split('.').slice(0, -1).join('.') || file.name;
      setProjectTitle(nameWithoutExt.replace(/[-_]/g, ' '));
    }

    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      setProjectNotes("Extracting material from PDF... Please wait.");
      const reader = new FileReader();
      reader.onload = async (event) => {
        const arrayBuffer = event.target?.result as ArrayBuffer;
        if (!arrayBuffer) {
          setCompileError("Could not read PDF array buffer.");
          return;
        }
        try {
          const pdfText = await extractTextFromPdf(arrayBuffer);
          if (!pdfText) {
            throw new Error("No text found. PDF might be empty or scanned images.");
          }
          setProjectNotes(pdfText);
        } catch (err: any) {
          console.error("PDF extraction error:", err);
          setCompileError("Failed to extract text from PDF: " + err.message);
          setProjectNotes("");
        }
      };
      reader.onerror = () => {
        setCompileError("Failed to read PDF file.");
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          setProjectNotes(text);
        }
      };
      reader.onerror = () => {
        setCompileError("Failed to read the selected file.");
      };
      reader.readAsText(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleRemoveFile = () => {
    setUploadedFileName('');
    setProjectNotes('');
  };

  const handleCancelCompilation = () => {
    if (abortController) {
      abortController.abort();
    }
    setIsCompiling(false);
    setCompileError(null);
    setAbortController(null);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectTitle.trim() || !projectNotes.trim() || isCompiling) return;

    const controller = new AbortController();
    setAbortController(controller);

    setIsCompiling(true);
    setCompileStepIdx(0);
    setCompileError(null);
    setShowCreateModal(false); // Close immediately so user sees compiling screen pipeline

    // Increment visual progress pipeline steps
    const interval = setInterval(() => {
      setCompileStepIdx((prev) => {
        if (prev < compileSteps.length - 1) {
          return prev + 1;
        }
        clearInterval(interval);
        return prev;
      });
    }, 1500);

    try {
      await onCreateProject(projectTitle.trim(), projectNotes.trim(), learningMode, selectedFolderId, controller.signal);
      // Success! Reset states
      setProjectTitle('');
      setProjectNotes('');
      setUploadedFileName('');
      setIsCompiling(false); // Finished compile
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log("Compilation aborted by user.");
        setIsCompiling(false);
      } else {
        console.error(err);
        setCompileError(err.message || "Failed to compile the textbook. The AI server might have run into rate limits or a validation issue. Please retry.");
      }
    } finally {
      clearInterval(interval);
      setAbortController(null);
    }
  };

  const loadPresetProject = async (presetName: string) => {
    let title = "";
    let content = "";
    if (presetName === 'quantum') {
      title = "Quantum Mechanics Core Equations";
      content = "Detailed derivations of the Schrodinger wave equation. Include Planck's radiation constant formulas, wave function normalization procedures, visual concept charts of probability grids, and solved numerical problems computing particle states in infinite square potential wells.";
    } else if (presetName === 'rust') {
      title = "Algorithmic Complexity & Sandboxing";
      content = "Introduction to asymptotic Big O run complexities. Include practical algorithms such as Bubble Sort, Binary Search, and optimal Quicksort implementations, full time and space complexity evaluations, and javascript practice code segments inside the interactive browser execution sandbox.";
    } else {
      title = "Organic Chemistry Syntheses";
      content = "Deep dive into nucleophilic substitution mechanisms including Sn1 and Sn2 reaction paths. Include chemical reaction flowcharts, visual SVG matrices, responsive tables summarizing solvent types, exam tips, and memory flashcards to master chemical kinetics.";
    }

    setIsCompiling(true);
    setCompileStepIdx(0);

    const interval = setInterval(() => {
      setCompileStepIdx((prev) => {
        if (prev < compileSteps.length - 1) {
          return prev + 1;
        }
        clearInterval(interval);
        return prev;
      });
    }, 1200);

    try {
      await onCreateProject(title, content, "Student", selectedFolderId);
    } catch (err) {
      console.error(err);
    } finally {
      clearInterval(interval);
      setIsCompiling(false);
    }
  };

  const filteredProjects = selectedFolderId
    ? projects.filter(p => p.folderId === selectedFolderId)
    : projects;

  return (
    <div id="dashboard-container" className="space-y-8 select-none">
      
      {/* Dynamic Hero Banner and Quick Presets */}
      <div className="bg-white border border-slate-200 rounded-3xl p-8 relative overflow-hidden shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2 relative z-10 max-w-xl">
          <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-0.5 rounded-full font-bold tracking-widest uppercase font-mono">
            Active Study Companion
          </span>
          <h2 className="text-2xl font-bold text-slate-900 font-sans tracking-tight">Personalized Academic Textbook Synthesis</h2>
          <p className="text-xs text-slate-600 leading-relaxed font-sans select-text">
            Ingest dry PDFs, notes, or handwritten diagrams. AS STUDY AI recreates beautiful interactive reading chapters, formula derivations, responsive vector flowcharts, live coding sandboxes, and active recall flashcards.
          </p>
        </div>

        {/* Create textbook Action trigger */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="relative z-10 bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-3 rounded-xl text-xs flex items-center gap-2 transition duration-200 shadow-lg shadow-indigo-100 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          Compile Custom Textbook
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column: Folders lists */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-4 h-fit space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FolderIcon className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider font-sans">Folders</span>
            </div>
            <button
              onClick={() => setShowFolderModal(true)}
              className="text-indigo-600 hover:text-indigo-700 p-1 rounded hover:bg-slate-50 transition cursor-pointer"
              title="Create New Folder"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1">
            <button
              onClick={() => setSelectedFolderId(null)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-between ${
                selectedFolderId === null ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span>All Study Books</span>
              <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${selectedFolderId === null ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                {projects.length}
              </span>
            </button>

            {folders.map((f) => {
              const count = projects.filter(p => p.folderId === f.id).length;
              return (
                <div key={f.id} className="group flex items-center justify-between gap-1 rounded-lg hover:bg-slate-50 px-1">
                  <button
                    onClick={() => setSelectedFolderId(f.id)}
                    className={`flex-grow text-left px-2 py-2 text-xs font-semibold transition cursor-pointer truncate ${
                      selectedFolderId === f.id ? 'text-indigo-600 font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{f.name}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[9px] font-mono text-slate-400 px-1">
                      {count}
                    </span>
                    <button
                      onClick={() => onDeleteFolder(f.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      title="Delete Folder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Right column: Interactive textbook list or compiling screen */}
        <div className="lg:col-span-9 space-y-6">
          
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Personalized Textbook Library</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded">
              Showing {filteredProjects.length} Books
            </span>
          </div>

          <AnimatePresence mode="wait">
            {isCompiling ? (
              <motion.div
                key="compilation-state"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6 flex flex-col items-center justify-center min-h-[400px]"
              >
                {compileError ? (
                  <div className="space-y-4 text-center max-w-md">
                    <div className="p-4 bg-rose-50 text-rose-600 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
                      <AlertTriangle className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-slate-900">Compilation Failed</h4>
                      <p className="text-xs text-rose-600 leading-relaxed font-semibold">
                        {compileError}
                      </p>
                    </div>
                    <div className="pt-2 flex justify-center gap-3">
                      <button
                        onClick={handleCancelCompilation}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 text-xs font-bold rounded-lg transition duration-150 cursor-pointer border border-slate-200"
                      >
                        Back to Library
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="p-4 bg-indigo-50 text-indigo-600 rounded-full animate-spin">
                      <Cpu className="w-10 h-10" />
                    </div>

                    <div className="space-y-1 text-center">
                      <h4 className="text-base font-bold text-slate-900">AI Compilation Pipeline In Progress</h4>
                      <p className="text-xs text-indigo-600 font-mono uppercase tracking-wider">Compiling PDF, equations, and diagrams</p>
                    </div>

                    {/* Pipeline visual milestones */}
                    <div className="w-full max-w-md space-y-3 pt-4">
                      {compileSteps.map((step, idx) => {
                        const isCompleted = idx < compileStepIdx;
                        const isActive = idx === compileStepIdx;
                        return (
                          <div 
                            key={idx} 
                            className={`p-3 border rounded-xl flex items-start gap-3 transition duration-300 ${
                              isCompleted ? 'bg-emerald-50 border-emerald-200/60' :
                              isActive ? 'bg-indigo-50/50 border-indigo-200 shadow-md' :
                              'bg-slate-50/50 border-slate-100 opacity-40'
                            }`}
                          >
                            <div className={`p-1 rounded-lg shrink-0 ${isCompleted ? 'bg-emerald-100 text-emerald-700' : isActive ? 'bg-indigo-100 text-indigo-600 animate-pulse' : 'bg-slate-200 text-slate-400'}`}>
                              {idx === 0 ? <FileText className="w-4 h-4" /> :
                               idx === 1 ? <Cpu className="w-4 h-4" /> :
                               idx === 2 ? <Cpu className="w-4 h-4" /> :
                               idx === 3 ? <Code className="w-4 h-4" /> :
                               idx === 4 ? <Database className="w-4 h-4" /> :
                               <Sparkles className="w-4 h-4" />}
                            </div>
                            <div className="space-y-0.5">
                              <span className={`text-xs font-semibold block ${isCompleted ? 'text-emerald-800' : isActive ? 'text-indigo-900' : 'text-slate-500'}`}>
                                {step.label}
                              </span>
                              <span className="text-[10px] text-slate-500 block leading-relaxed">{step.desc}</span>
                            </div>
                            {isCompleted && (
                              <span className="text-[10px] text-emerald-600 font-mono ml-auto">COMPLETED</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 text-center">
                      <button
                        onClick={handleCancelCompilation}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-bold rounded-lg transition duration-150 cursor-pointer border border-slate-200"
                      >
                        Cancel Compilation
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            ) : filteredProjects.length === 0 ? (
              <motion.div
                key="empty-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white border-2 border-slate-200 border-dashed rounded-3xl p-10 text-center space-y-6 flex flex-col items-center justify-center min-h-[300px]"
              >
                <div className="p-4 bg-indigo-50 text-indigo-600 rounded-full">
                  <UploadCloud className="w-10 h-10" />
                </div>
                <div className="space-y-2 max-w-md">
                  <h4 className="text-base font-bold text-slate-800">No Custom Textbooks Compiled</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Create a textbook instantly by hitting compile above, or click one of the high-fidelity pre-compiled academic presets below to play immediately!
                  </p>
                </div>

                {/* Precompiled presets */}
                <div className="pt-4 space-y-2 w-full max-w-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block text-left mb-2">High-Fidelity Presets</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      onClick={() => loadPresetProject('quantum')}
                      className="p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl text-center text-xs text-slate-700 cursor-pointer transition flex flex-col items-center gap-1 shadow-sm"
                    >
                      <Cpu className="w-4 h-4 text-indigo-600" />
                      <span className="font-semibold block truncate w-full text-slate-900">Quantum Mech</span>
                    </button>
                    <button
                      onClick={() => loadPresetProject('rust')}
                      className="p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl text-center text-xs text-slate-700 cursor-pointer transition flex flex-col items-center gap-1 shadow-sm"
                    >
                      <Code className="w-4 h-4 text-indigo-600" />
                      <span className="font-semibold block truncate w-full text-slate-900">Complexity IDE</span>
                    </button>
                    <button
                      onClick={() => loadPresetProject('chemistry')}
                      className="p-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl text-center text-xs text-slate-700 cursor-pointer transition flex flex-col items-center gap-1 shadow-sm"
                    >
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span className="font-semibold block truncate w-full text-slate-900">Chem Synthesis</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="projects-grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {filteredProjects.map((p) => {
                  const chaptersCount = p.book?.chapters?.length || 0;
                  const quizQuestionsCount = p.quizzes?.[0]?.questions?.length || 0;
                  const flashcardsCount = p.revision?.flashcards?.length || 0;

                  return (
                    <div 
                      key={p.id}
                      className="bg-white border border-slate-200 hover:border-indigo-500 hover:shadow-xl rounded-2xl p-5 shadow-sm group relative transition duration-300 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                            <BookOpen className="w-5 h-5" />
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteProject(p.id);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                            title="Delete book"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 tracking-tight select-text">{p.name}</h4>
                        <p className="text-[11px] text-slate-400 font-mono">Created {new Date(p.createdAt).toLocaleDateString()}</p>
                      </div>

                      {/* Content metrics footer */}
                      <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-[10px] font-mono text-slate-500">
                        <div>
                          <span className="block font-bold text-slate-900">{chaptersCount}</span>
                          <span>Chapters</span>
                        </div>
                        <div className="border-l border-slate-100">
                          <span className="block font-bold text-slate-900">{quizQuestionsCount}</span>
                          <span>Quiz Qs</span>
                        </div>
                        <div className="border-l border-slate-100">
                          <span className="block font-bold text-slate-900">{flashcardsCount}</span>
                          <span>Cards</span>
                        </div>
                      </div>

                      {/* Launch book compiler overlay */}
                      <button
                        onClick={() => onSelectProject(p.id)}
                        className="w-full mt-4 py-2 bg-slate-50 hover:bg-indigo-600 hover:text-white border border-slate-200 hover:border-indigo-600 text-indigo-600 font-bold rounded-lg text-xs flex items-center justify-center gap-1 transition duration-200 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        Open Interactive Textbook
                      </button>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

        </div>

      </div>

      {/* Modal: New Folder Creation */}
      {showFolderModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50">
          <form onSubmit={handleCreateFolder} className="bg-white border border-slate-200 p-6 rounded-2xl w-full max-w-sm space-y-4 shadow-2xl">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Create New Folder</h4>
            <input
              type="text"
              placeholder="e.g. Physics Core, Chemistry"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              required
            />
            <div className="flex justify-end gap-2 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="px-4 py-2 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg cursor-pointer transition"
              >
                Create Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: New Project Ingestion Input */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50">
          <form onSubmit={handleCreateProject} className="bg-white border border-slate-200 p-6 rounded-2xl w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin shadow-2xl">
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Compile AI Interactive Textbook</h4>
              <p className="text-[10px] text-slate-500 leading-relaxed">Upload study materials, type your topic, or copy notes below to generate your custom interactive textbook.</p>
            </div>

            {compileError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                <p className="font-bold">Compilation Failed</p>
                <p className="leading-relaxed">{compileError}</p>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Textbook Title / Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Intro to Neural Networks & Matrix Calculus"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              {/* File Upload Section */}
              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Upload Notes or Document (.txt, .md, PDF)
                </label>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-6 text-center transition cursor-pointer flex flex-col items-center justify-center gap-3 ${
                    isDragging
                      ? 'border-indigo-600 bg-indigo-50/50'
                      : 'border-slate-300 bg-slate-50 hover:bg-slate-100/70 hover:border-slate-400'
                  }`}
                  onClick={() => document.getElementById('modal-file-upload')?.click()}
                >
                  <input
                    id="modal-file-upload"
                    type="file"
                    accept=".txt,.md,.json,.csv,.js,.ts,.py,.html,.css,.doc,.docx,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-full">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-800">
                      {uploadedFileName ? `Selected: ${uploadedFileName}` : 'Drag & drop your study file here'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Supports PDF, TXT, or Markdown notes up to 50MB
                    </p>
                  </div>
                  <button
                    type="button"
                    className="px-3.5 py-1.5 bg-indigo-600 text-white hover:bg-indigo-700 text-[10px] font-extrabold uppercase tracking-wider rounded-lg transition shadow-md shadow-indigo-100 cursor-pointer"
                  >
                    Select File From Device
                  </button>
                </div>
                {uploadedFileName && (
                  <div className="mt-2 flex items-center justify-between bg-indigo-50/60 border border-indigo-100 rounded-lg px-3 py-1.5 text-xs text-indigo-800">
                    <span className="truncate font-medium">{uploadedFileName}</span>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="text-slate-400 hover:text-rose-600 font-bold ml-2 cursor-pointer transition"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Copy Study Material / Notes</label>
                <textarea
                  placeholder="Paste raw research, bullet notes, formulas, or general topics to expand. The Mathematics and Diagram engines will reconstruct them automatically..."
                  value={projectNotes}
                  onChange={(e) => setProjectNotes(e.target.value)}
                  className="w-full h-40 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-none font-sans"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">Learning Mode Theme</label>
                  <select
                    value={learningMode}
                    onChange={(e) => setLearningMode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-700 focus:outline-none"
                  >
                    <option value="Student">Student (Balanced Academic)</option>
                    <option value="Beginner">Beginner (Simpler analogies)</option>
                    <option value="Exam">Exam (Highlighting key targets)</option>
                    <option value="Revision">Revision (Synthesized sheets)</option>
                    <option value="Interview">Interview Prep (Practise codes)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 text-xs border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition cursor-pointer flex items-center gap-1"
              >
                Compile Textbook
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
