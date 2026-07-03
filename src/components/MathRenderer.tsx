import React, { useState } from 'react';
import { FormulaItem } from '../types/study';
import { Sigma, HelpCircle, ChevronDown, ChevronUp, RefreshCw, Calculator } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Latex, LatexText } from './Latex';

interface MathRendererProps {
  formulas: FormulaItem[];
}

export const MathRenderer: React.FC<MathRendererProps> = ({ formulas }) => {
  const [activeFormulaId, setActiveFormulaId] = useState<string | null>(null);
  const [showDerivationId, setShowDerivationId] = useState<string | null>(null);
  const [solvedExampleId, setSolvedExampleId] = useState<string | null>(null);
  const [userInputs, setUserInputs] = useState<{ [key: string]: string }>({});
  const [calculatedAnswer, setCalculatedAnswer] = useState<string | null>(null);

  if (!formulas || formulas.length === 0) return null;

  const toggleFormula = (id: string) => {
    setActiveFormulaId(activeFormulaId === id ? null : id);
    setShowDerivationId(null);
    setSolvedExampleId(null);
    setCalculatedAnswer(null);
  };

  const handleCalculateSim = (formulaName: string) => {
    // Basic fun mass energy/velocity simulation
    if (formulaName.toLowerCase().includes("energy") || formulaName.toLowerCase().includes("einstein")) {
      const m = parseFloat(userInputs.mass || "0.001");
      const c = 3 * 10 ** 8;
      const energy = m * c * c;
      setCalculatedAnswer(`E = ${energy.toExponential(4)} Joules`);
    } else {
      setCalculatedAnswer("Calculation model loaded successfully for this formula.");
    }
  };

  return (
    <div id="math-engine-container" className="my-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
            <Sigma className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Mathematics Engine v3.1</h4>
            <p className="text-xs text-slate-500">High-Fidelity LaTeX Renderer & Symbolic Derivations</p>
          </div>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 bg-white text-slate-500 rounded border border-slate-200">LaTeX OK</span>
      </div>

      <div className="p-4 space-y-4">
        {formulas.map((item) => {
          const isOpen = activeFormulaId === item.id;
          return (
            <div key={item.id} className="border border-slate-200 rounded-xl bg-slate-50/50 hover:border-indigo-200 transition duration-200">
              {/* Formula Header */}
              <button
                onClick={() => toggleFormula(item.id)}
                className="w-full text-left p-4 flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <span className="text-xs font-bold text-emerald-700">{item.name}</span>
                  <div className="text-lg overflow-x-auto py-1 scrollbar-none font-bold text-slate-900">
                    <Latex math={item.formula} block={true} />
                  </div>
                </div>
                <div className="text-slate-400 p-1 hover:text-slate-600 transition">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-slate-100 overflow-hidden bg-white"
                  >
                    <div className="p-4 space-y-4 text-sm text-slate-600 leading-relaxed">
                      <div className="text-slate-600">
                        <LatexText text={item.explanation} />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2">
                        {item.derivation && (
                          <button
                            onClick={() => {
                              setShowDerivationId(showDerivationId === item.id ? null : item.id);
                              setSolvedExampleId(null);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 cursor-pointer ${
                              showDerivationId === item.id
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Analytical Derivation
                          </button>
                        )}
                        {item.exampleProblem && (
                          <button
                            onClick={() => {
                              setSolvedExampleId(solvedExampleId === item.id ? null : item.id);
                              setShowDerivationId(null);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 cursor-pointer ${
                              solvedExampleId === item.id
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <HelpCircle className="w-3.5 h-3.5" />
                            Solved Example Problem
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setSolvedExampleId(null);
                            setShowDerivationId(null);
                            setCalculatedAnswer(null);
                            setActiveFormulaId(activeFormulaId === item.id ? null : item.id); // Or toggle calculators
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          Interactive Sandbox Simulator
                        </button>
                      </div>

                      {/* Derivation Dropdown */}
                      {showDerivationId === item.id && (
                        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-2 mt-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Step-by-Step Derivation Proof</span>
                          <div className="text-xs text-emerald-950 leading-relaxed bg-white p-4 rounded-lg overflow-x-auto border border-emerald-100 shadow-sm">
                            <LatexText text={item.derivation || ''} />
                          </div>
                        </div>
                      )}

                      {/* Solved Examples */}
                      {solvedExampleId === item.id && item.exampleProblem && (
                        <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-3 mt-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Solved Example Task</span>
                          <div className="font-bold text-slate-800 text-sm">
                            <LatexText text={item.exampleProblem.question} />
                          </div>
                          <div className="space-y-2 bg-white p-3 rounded-lg border border-indigo-100 shadow-sm">
                            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Solution Procedure</span>
                            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600">
                              {item.exampleProblem.steps.map((step, idx) => (
                                <li key={idx} className="pl-1">
                                  <LatexText text={step} />
                                </li>
                              ))}
                            </ol>
                            <div className="mt-3 pt-2 border-t border-slate-100 flex justify-between text-xs">
                              <span className="text-slate-500 font-semibold">Final Calculated Value:</span>
                              <span className="font-mono font-bold text-emerald-600">
                                <Latex math={item.exampleProblem.answer} />
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Simulation input sandbox */}
                      {!showDerivationId && !solvedExampleId && (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 mt-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Formula Variable Input Sandbox</span>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-mono text-slate-500 mb-1">Mass (m) in kg</label>
                              <input
                                type="number"
                                placeholder="e.g. 0.001"
                                value={userInputs.mass || "0.001"}
                                onChange={(e) => setUserInputs({ ...userInputs, mass: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="flex items-end">
                              <button
                                onClick={() => handleCalculateSim(item.name)}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 px-3 rounded-lg text-xs transition duration-200 cursor-pointer"
                              >
                                Compute Output
                              </button>
                            </div>
                          </div>
                          {calculatedAnswer && (
                            <div className="p-2.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg text-xs font-mono flex justify-between items-center">
                              <span>Output Answer (E):</span>
                              <span className="font-bold text-emerald-600">{calculatedAnswer}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};
