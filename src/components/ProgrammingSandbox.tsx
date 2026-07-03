import React, { useState } from 'react';
import { CodeBlockItem } from '../types/study';
import { Terminal, Play, CheckCircle2, Cpu, Eye, Code, RefreshCw, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface ProgrammingSandboxProps {
  codeBlock: CodeBlockItem;
}

export const ProgrammingSandbox: React.FC<ProgrammingSandboxProps> = ({ codeBlock }) => {
  const [editedCode, setEditedCode] = useState(codeBlock.code);
  const [consoleOutput, setConsoleOutput] = useState<string>('Console idle. Click "Run Algorithm" to execute sandbox.');
  const [isRunning, setIsRunning] = useState(false);
  const [showFlow, setShowFlow] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const handleRunCode = async () => {
    setIsRunning(true);
    setConsoleOutput('Compiling in V8 runtime sandbox...\nSpawning thread pool...\nRunning file...');
    try {
      const response = await fetch('/api/run-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: editedCode,
          language: codeBlock.language,
          input: customInput
        })
      });
      const data = await response.json();
      if (data.success) {
        setConsoleOutput(data.output);
      } else {
        setConsoleOutput(`Error: ${data.output}`);
      }
    } catch (err: any) {
      setConsoleOutput(`Execution failed: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const resetCode = () => {
    setEditedCode(codeBlock.code);
    setConsoleOutput('Editor reset.');
  };

  return (
    <div id="programming-engine-container" className="my-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      {/* IDE Header */}
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
            <Code className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Algorithmic Sandbox v4.0</h4>
            <p className="text-xs text-slate-500">Live Code Playground & Complexity Profiler</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100 uppercase font-bold">
            {codeBlock.language}
          </span>
          <span className="text-[10px] bg-white text-slate-500 border border-slate-200 px-2 py-0.5 rounded font-mono">Sandbox Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200">
        {/* Editor (Editable Codeblock) */}
        <div className="lg:col-span-7 flex flex-col min-h-[350px] border-r border-slate-200">
          <div className="bg-slate-50 p-2.5 border-b border-slate-200 flex items-center justify-between">
            <span className="text-[11px] font-mono text-slate-500">main.{codeBlock.language === 'python' ? 'py' : 'js'}</span>
            <div className="flex gap-1.5">
              <button
                onClick={resetCode}
                className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition cursor-pointer"
                title="Reset to default algorithm"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          
          <textarea
            value={editedCode}
            onChange={(e) => setEditedCode(e.target.value)}
            className="flex-grow w-full p-4 bg-slate-900 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none resize-none overflow-y-auto select-text"
            spellCheck="false"
          />
        </div>

        {/* Console / Terminal output */}
        <div className="lg:col-span-5 flex flex-col min-h-[300px] bg-slate-50">
          <div className="bg-slate-50 p-2.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-600">
              <Terminal className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-[11px] font-mono font-bold">System Console</span>
            </div>
            {isRunning && (
              <span className="text-[10px] font-mono text-indigo-600 animate-pulse font-bold">EXECUTING...</span>
            )}
          </div>

          <div className="flex-grow p-4 bg-slate-950 text-slate-100 font-mono text-xs overflow-y-auto min-h-[160px] whitespace-pre-wrap select-text selection:bg-indigo-500/30 shadow-inner">
            {consoleOutput}
          </div>

          <div className="p-3 border-t border-slate-200 space-y-2 bg-slate-50">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Optional input parameters (e.g. [12, 45, 9])"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                className="flex-grow bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleRunCode}
                disabled={isRunning}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold px-4 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-sm"
              >
                <Play className="w-3.5 h-3.5" />
                Run Code
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Code Complexity & Theoretical Analysis panel */}
      <div className="p-4 bg-slate-50 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1 shadow-sm">
            <div className="flex items-center gap-1 text-xs font-bold text-indigo-700">
              <Cpu className="w-3.5 h-3.5" />
              <span>Time Complexity</span>
            </div>
            <p className="text-lg font-mono font-bold text-slate-900">{codeBlock.complexity.time}</p>
          </div>
          <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1 shadow-sm">
            <div className="flex items-center gap-1 text-xs font-bold text-emerald-700">
              <Cpu className="w-3.5 h-3.5" />
              <span>Space Complexity</span>
            </div>
            <p className="text-lg font-mono font-bold text-slate-900">{codeBlock.complexity.space}</p>
          </div>
          <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1 shadow-sm">
            <div className="flex items-center gap-1 text-xs font-bold text-orange-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Safety Status</span>
            </div>
            <p className="text-sm font-bold text-slate-900">Execution Guarded</p>
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2 shadow-sm">
          <div className="flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Algorithmic Explanation</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed select-text">{codeBlock.explanation}</p>
          <div className="text-[11px] text-slate-500 font-mono mt-1 pt-1 border-t border-slate-100">
            {codeBlock.complexity.analysis}
          </div>
        </div>

        {/* Algorithm Flowchart visual simulator toggle */}
        <div className="flex justify-end pt-1">
          <button
            onClick={() => setShowFlow(!showFlow)}
            className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-bold cursor-pointer"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            {showFlow ? "Hide Algorithm Simulation Steps" : "View Analytical Processing Steps"}
          </button>
        </div>

        {showFlow && (
          <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-3 animate-fadeIn">
            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Algorithmic Step Trace</span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <div className="p-2.5 bg-white border border-slate-200 rounded-lg text-center font-mono text-[10px] text-slate-600 shadow-sm">
                <span className="block text-indigo-700 font-bold mb-1">Step 1</span>
                <span>Isolate inputs & validate bounds</span>
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded-lg text-center font-mono text-[10px] text-slate-600 shadow-sm">
                <span className="block text-indigo-700 font-bold mb-1">Step 2</span>
                <span>Iterate elements (Linear scan)</span>
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded-lg text-center font-mono text-[10px] text-slate-600 shadow-sm">
                <span className="block text-indigo-700 font-bold mb-1">Step 3</span>
                <span>Compress overhead if thresh met</span>
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded-lg text-center font-mono text-[10px] text-slate-600 shadow-sm">
                <span className="block text-indigo-700 font-bold mb-1">Step 4</span>
                <span>Return optimized node mapping</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
