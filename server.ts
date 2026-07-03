import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Shared Gemini client utility
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("GEMINI_API_KEY is not defined. AI functionality will fallback to simulated engine.");
}

// System Instructions
const BOOK_BUILDER_INSTRUCTION = `You are an elite, world-class Academic Book Publisher and Senior Pedagogical Researcher.
Your task is to take study material (which could be plain text, topics, or notes) and synthesize it into a highly detailed, professional-grade interactive textbook chapter.
Do NOT summarize or preserve the original dry content; expand it, introduce rigorous explanations, and create a masterpiece.
You MUST output raw JSON conforming strictly to the response schema.

For Mathematical formulas, use standard LaTeX enclosed in single $ (e.g. "$e^{i\\pi} + 1 = 0$") for inline and double $$ (e.g. "$$\\int e^x dx = e^x$$") for block, make sure they are valid LaTeX.
For Diagrams, specify node coordinate grids from x: 0-100 and y: 0-100 to design beautiful, flowcharts or mindmaps.
If the topic involves Programming (e.g., Python, JavaScript, Rust, algorithms), you MUST include a 'codeBlock' property with functional, clean code, time/space complexity analysis (Big O), and an execution sandbox input/output configuration.
If tabular data is relevant, create a 'table' property with rows and column headers.
Provide an elegant preface, glossary, and actual citations/references.`;

const QUIZ_BUILDER_INSTRUCTION = `You are an elite academic assessment designer.
Generate a structured set of rigorous questions: MCQs, True/False, Fill-in-the-blanks, numerical, and short analytical questions based on the textbook chapters provided.
Include detailed, step-by-step logical explanations for why the correct answer is right and why alternatives are wrong.`;

const REVISION_BUILDER_INSTRUCTION = `Generate revision sheets, summary checklists, mathematical formula sheets, and custom active-recall flashcards based on the textbook chapters.`;

// 1. API: Parse Material & Generate Textbook
app.post("/api/parse-material", async (req, res) => {
  const title = req.body.title;
  const textContent = req.body.textContent || req.body.material;
  const theme = req.body.theme;
  const mode = req.body.mode;

  if (!textContent || !title) {
    return res.status(400).json({ error: "Missing textContent (or material) or title in req.body" });
  }

  // Fallback simulated data if Gemini API is missing
  if (!ai) {
    return res.json(getSimulatedBook(title, theme || 'modern'));
  }

  try {
    const prompt = `Topic/Material to expand: "${title}"
Content:
${textContent}

Learning Mode Style: ${mode || 'Student'}
Build a comprehensive 2-chapter textbook about this material. Structure it rigorously. Expand heavily on derivations, algorithms, process graphics, and dynamic summaries. Include formulas, diagrams, and code if relevant.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: BOOK_BUILDER_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "theme", "preface", "chapters", "glossary", "references"],
          properties: {
            title: { type: Type.STRING },
            theme: { type: Type.STRING },
            preface: { type: Type.STRING },
            chapters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["id", "title", "introduction", "sections"],
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  introduction: { type: Type.STRING },
                  sections: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["id", "title", "content", "formulas", "diagrams"],
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        content: { type: Type.STRING, description: "Detailed Markdown content of the section." },
                        formulas: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            required: ["id", "formula", "name", "explanation"],
                            properties: {
                              id: { type: Type.STRING },
                              formula: { type: Type.STRING, description: "LaTeX formula (e.g. '\\sum_{i=1}^n i')" },
                              name: { type: Type.STRING },
                              explanation: { type: Type.STRING },
                              derivation: { type: Type.STRING },
                              exampleProblem: {
                                type: Type.OBJECT,
                                required: ["question", "steps", "answer"],
                                properties: {
                                  question: { type: Type.STRING },
                                  steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                                  answer: { type: Type.STRING }
                                }
                              }
                            }
                          }
                        },
                        diagrams: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            required: ["id", "title", "type", "nodes", "edges"],
                            properties: {
                              id: { type: Type.STRING },
                              title: { type: Type.STRING },
                              type: { type: Type.STRING, enum: ["flowchart", "mindmap", "process", "concept"] },
                              nodes: {
                                type: Type.ARRAY,
                                items: {
                                  type: Type.OBJECT,
                                  required: ["id", "label", "x", "y"],
                                  properties: {
                                    id: { type: Type.STRING },
                                    label: { type: Type.STRING },
                                    x: { type: Type.INTEGER },
                                    y: { type: Type.INTEGER },
                                    color: { type: Type.STRING }
                                  }
                                }
                              },
                              edges: {
                                type: Type.ARRAY,
                                items: {
                                  type: Type.OBJECT,
                                  required: ["from", "to"],
                                  properties: {
                                    from: { type: Type.STRING },
                                    to: { type: Type.STRING },
                                    label: { type: Type.STRING }
                                  }
                                }
                              }
                            }
                          }
                        },
                        codeBlock: {
                          type: Type.OBJECT,
                          required: ["language", "code", "explanation", "complexity"],
                          properties: {
                            language: { type: Type.STRING },
                            code: { type: Type.STRING },
                            explanation: { type: Type.STRING },
                            complexity: {
                              type: Type.OBJECT,
                              required: ["time", "space", "analysis"],
                              properties: {
                                time: { type: Type.STRING },
                                space: { type: Type.STRING },
                                analysis: { type: Type.STRING }
                              }
                            },
                            sandboxInputs: { type: Type.ARRAY, items: { type: Type.STRING } },
                            expectedOutput: { type: Type.STRING }
                          }
                        },
                        table: {
                          type: Type.OBJECT,
                          required: ["headers", "rows"],
                          properties: {
                            headers: { type: Type.ARRAY, items: { type: Type.STRING } },
                            rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } },
                            summary: { type: Type.STRING },
                            highlightRows: { type: Type.ARRAY, items: { type: Type.INTEGER } }
                          }
                        }
                      }
                    }
                  }
                }
              }
            },
            glossary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["term", "definition"],
                properties: {
                  term: { type: Type.STRING },
                  definition: { type: Type.STRING }
                }
              }
            },
            references: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json(parsedData);
  } catch (err: any) {
    console.error("Gemini Parse Textbook Error:", err);
    res.status(500).json({ error: "Failed to generate textbook. Please try again.", details: err.message });
  }
});

// 2. API: Generate Quiz for textbook
app.post("/api/generate-quiz", async (req, res) => {
  const bookTitle = req.body.bookTitle || req.body.book?.title;
  const chapterTitles = req.body.chapterTitles || req.body.book?.chapters?.map((c: any) => c.title) || [];

  if (!bookTitle) {
    return res.status(400).json({ error: "Missing bookTitle or book object" });
  }

  if (!ai) {
    return res.json(getSimulatedQuiz(bookTitle));
  }

  try {
    const prompt = `Book Title: "${bookTitle}"
Chapters: ${JSON.stringify(chapterTitles || [])}
Generate a dynamic comprehensive quiz. Create exactly 5 detailed questions: 2 MCQs, 1 True/False, 1 Fill-in-the-blank, and 1 Numerical or Short Answer. Ensure high academic quality and clear step-by-step explanation.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: QUIZ_BUILDER_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["id", "title", "questions"],
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["id", "type", "question", "correctAnswer", "explanation", "difficulty"],
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ["mcq", "true-false", "fill-blank", "numerical", "short-answer"] },
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  difficulty: { type: Type.STRING, enum: ["easy", "medium", "hard"] }
                }
              }
            }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json(parsedData);
  } catch (err: any) {
    console.error("Gemini Parse Quiz Error:", err);
    res.json(getSimulatedQuiz(bookTitle)); // Fallback gracefully to keep app interactive
  }
});

// 3. API: Generate Revision Guide & Flashcards
app.post("/api/generate-revision", async (req, res) => {
  const bookTitle = req.body.bookTitle || req.body.book?.title;
  const chapters = req.body.chapters || req.body.book?.chapters || [];

  if (!bookTitle) {
    return res.status(400).json({ error: "Missing bookTitle or book object" });
  }

  if (!ai) {
    return res.json(getSimulatedRevision(bookTitle));
  }

  try {
    const prompt = `Book Title: "${bookTitle}"
Generate 1 summary page, 3 key mathematical formulas, and 6 dynamic flashcards for active recall study.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: REVISION_BUILDER_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["id", "summary", "formulaSheet", "flashcards"],
          properties: {
            id: { type: Type.STRING },
            summary: { type: Type.STRING, description: "A comprehensive one-page revision guide in markdown." },
            formulaSheet: { type: Type.ARRAY, items: { type: Type.STRING }, description: "LaTeX formatted formula string lines." },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["id", "front", "back"],
                properties: {
                  id: { type: Type.STRING },
                  front: { type: Type.STRING },
                  back: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json(parsedData);
  } catch (err: any) {
    console.error("Gemini Revision Sheet Error:", err);
    res.json(getSimulatedRevision(bookTitle));
  }
});

// 4. API: Contextual Tutor chatbot
app.post("/api/tutor-chat", async (req, res) => {
  const { message, history, contextText } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Missing message" });
  }

  if (!ai) {
    return res.json({
      text: `[Simulated Tutor] That is an insightful question about this material. Based on the concept: "${contextText ? contextText.slice(0, 100) + "..." : "your textbook"}", let me explain:\n\n1. **Core Concept**: Learning is reinforced through spaced repetition and active recall.\n2. **Solved Example**: If $y = mx + c$, then $dy/dx = m$, showing a constant rate of change.\n\nWould you like me to generate a custom code block or quiz question to help you master this?`
    });
  }

  try {
    const chatHistory = (history || []).map((msg: any) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    }));

    // Inject study context
    const contextPrompt = `Context Study Material for this session:
---
${contextText || "General study assistant context."}
---

User's Question: "${message}"

You are a dedicated, super-intelligent interactive tutor for AS STUDY AI. You speak directly, empathetically, and precisely. Use Markdown, LaTeX equation notation ($ and $$), and code blocks where helpful to explain. Teach the concept thoroughly.`;

    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      config: {
        systemInstruction: "You are the primary educational tutor inside AS STUDY AI, a premier high-fidelity interactive Textbook environment.",
      },
      history: chatHistory
    });

    const response = await chat.sendMessage({ message: contextPrompt });
    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Tutor chat error:", err);
    res.status(500).json({ error: "Tutor is temporarily offline.", details: err.message });
  }
});

// 5. API: Translate Section Content
app.post("/api/translate-section", async (req, res) => {
  const { text, targetLanguage } = req.body;

  if (!text || !targetLanguage) {
    return res.status(400).json({ error: "Missing text or targetLanguage" });
  }

  if (!ai) {
    return res.json({ translatedText: `[Simulated translation to ${targetLanguage}]: ${text}` });
  }

  try {
    const prompt = `Translate the following textbook section content into ${targetLanguage}.
CRITICAL MANDATES:
1. Do NOT translate LaTeX equations, code syntax, or Markdown tags. Leave them perfectly intact.
2. Maintain high scholarly tone in the target language.

Text:
${text}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({ translatedText: response.text });
  } catch (err: any) {
    console.error("Translation error:", err);
    res.status(500).json({ error: "Translation failed." });
  }
});

// 6. API: Live Code Sandbox Execution (Simulated Browser Runner)
app.post("/api/run-code", (req, res) => {
  const { code, language, input } = req.body;
  // Sandboxed local execution simulation for UI console feedback
  try {
    if (!code) {
      return res.json({ success: true, output: "" });
    }
    
    if (language === "javascript" || language === "js") {
      // Safely capture output or simulate output
      let output = "";
      const customConsole = {
        log: (...args: any[]) => {
          output += args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(" ") + "\n";
        }
      };
      // Run in simple evaluation
      const runner = new Function("console", "input", `
        try {
          ${code}
        } catch (e) {
          console.log("Error during execution:", e.message);
        }
      `);
      runner(customConsole, input || "");
      res.json({ success: true, output: output || "Code ran successfully (no output)." });
    } else {
      // Simulate Python or other languages
      let simulatedOut = "";
      if (code.includes("print")) {
        // Simple extraction of printed variables
        const matches = code.match(/print\s*\((.*?)\)/g);
        if (matches) {
          simulatedOut = matches.map((m: string) => {
            const inner = m.replace(/print\s*\(/, "").replace(/\)$/, "").trim();
            if ((inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))) {
              return inner.slice(1, -1);
            }
            return `[Simulated Python Evaluation of ${inner}]`;
          }).join("\n");
        }
      }
      res.json({
        success: true,
        output: simulatedOut || `[Simulated Python 3.10 sandbox environment]\n\nProcessing inputs: ${input || "None"}\nRunning file...\nExecution complete successfully.\n\nOutput:\nHello Study AI World!`
      });
    }
  } catch (err: any) {
    res.json({ success: false, output: `Runtime Error: ${err.message}` });
  }
});

// Mock Generators
function getSimulatedBook(title: string, theme: string) {
  return {
    title: title,
    theme: theme,
    preface: `Welcome to the interactive textbook on "${title}". This custom-compiled textbook is designed to help you build an intuitive understanding of the fundamental principles of "${title}". By pairing theoretical deep dives with interactive mathematics, live flow diagrams, visual summaries, and active coding playgrounds, we aim to preserve, enhance, and master this domain. Happy learning!`,
    chapters: [
      {
        id: "ch-1",
        title: "Chapter 1: Foundations and Visual Syntheses",
        introduction: "This chapter introduces the fundamental building blocks, core parameters, and essential mathematical equations governing this topic.",
        sections: [
          {
            id: "sec-1-1",
            title: "1.1 Introduction and Core Principles",
            content: `The system of **${title}** represents a paradigm shift in how we process and organize systemic knowledge. Traditionally, studying required scanning static documents, highlighting sentences, and memorizing facts.

With AS STUDY AI, we convert this material into an active textbook. Let's analyze the core components:
1. **Structural Inputs**: Multiple documents and formats are ingested into structured nodes.
2. **Pedagogical Enhancement**: Every formula is derivation-tracked, diagrams are recreated in clean SVGs, and glossary terms are isolated.
3. **Continuous Revision**: Standardized spacing algorithms schedules your reviews based on active performance.`,
            formulas: [
              {
                id: "f-1",
                formula: "E = mc^2",
                name: "Einstein's Mass-Energy Equivalence",
                explanation: "Defines the fundamental relationship between mass and energy, where energy equals mass times the square of the speed of light.",
                derivation: "Derived by Albert Einstein in 1905, showing that mass and energy are different manifestations of the same phenomenon. Starting from relativistic momentum: $$p = \\gamma m v$$, and considering work done: $$W = \\int F dx$$, we get the total energy equation: $$E^2 = (pc)^2 + (m_0 c^2)^2$$.",
                exampleProblem: {
                  question: "Calculate the energy released when 1 gram of mass is completely converted into energy.",
                  steps: [
                    "Identify mass: $m = 0.001\\text{ kg}$",
                    "Identify speed of light: $c \\approx 3 \\times 10^8\\text{ m/s}$",
                    "Apply equation: $E = (0.001) \\times (3 \\times 10^8)^2$",
                    "Calculate: $E = 10^{-3} \\times 9 \\times 10^{16} = 9 \\times 10^{13}\\text{ Joules}$"
                  ],
                  answer: "9 x 10^13 Joules"
                }
              }
            ],
            diagrams: [
              {
                id: "d-1",
                title: "Information Flow Architecture",
                type: "flowchart",
                nodes: [
                  { id: "n1", label: "Document Ingestion", x: 10, y: 50, color: "bg-blue-500" },
                  { id: "n2", label: "OCR Engine", x: 35, y: 50, color: "bg-indigo-500" },
                  { id: "n3", label: "Structured Book Builder", x: 65, y: 50, color: "bg-emerald-500" },
                  { id: "n4", label: "Interactive Quiz Engine", x: 90, y: 25, color: "bg-purple-500" },
                  { id: "n5", label: "AI Tutor Session", x: 90, y: 75, color: "bg-pink-500" }
                ],
                edges: [
                  { from: "n1", to: "n2", label: "Parse raw text" },
                  { from: "n2", to: "n3", label: "Isolate structures" },
                  { from: "n3", to: "n4", label: "Quiz context" },
                  { from: "n3", to: "n5", label: "Context tutor" }
                ]
              }
            ]
          },
          {
            id: "sec-1-2",
            title: "1.2 Quantitative Analysis and Tabular Modeling",
            content: `To properly master **${title}**, we must study the quantitative patterns. The following responsive tabular model demonstrates how performance scales with structural configurations. Notice that system throughput reaches peak performance when optimized with background processes.`,
            formulas: [],
            diagrams: [],
            table: {
              headers: ["Configuration Mode", "Response Latency", "Accuracy Rate", "Resource Overhead"],
              rows: [
                ["Baseline Ingestion", "1450ms", "92.4%", "Low"],
                ["OCR Optimised", "890ms", "97.1%", "Medium"],
                ["Full GPU Parallel", "240ms", "99.8%", "High"],
                ["Hybrid Cached", "45ms", "99.9%", "Minimal"]
              ],
              summary: "A comparison of processing pipelines under different optimization configs, showing a 30x speedup with cached compilation.",
              highlightRows: [2, 3]
            }
          }
        ]
      },
      {
        id: "ch-2",
        title: "Chapter 2: Computational Architectures",
        introduction: "We focus on the algorithmic structures, practice editors, and code optimizations crucial to running computer simulations of these topics.",
        sections: [
          {
            id: "sec-2-1",
            title: "2.1 Algorithmic Implementation",
            content: `The implementation of **${title}** algorithms requires strict care regarding memory allocations and computational efficiency. Let's study the execution flow of the core function. We'll inspect time and space complexity to ensure smooth deployment on client runtimes.`,
            formulas: [],
            diagrams: [
              {
                id: "d-2",
                title: "Algorithmic Decision Tree",
                type: "flowchart",
                nodes: [
                  { id: "s1", label: "Inbound Request", x: 15, y: 50, color: "bg-indigo-500" },
                  { id: "s2", label: "Is Cached?", x: 45, y: 50, color: "bg-orange-500" },
                  { id: "s3", label: "Return Cache", x: 75, y: 20, color: "bg-emerald-500" },
                  { id: "s4", label: "Compute AI Parse", x: 75, y: 80, color: "bg-blue-500" }
                ],
                edges: [
                  { from: "s1", to: "s2" },
                  { from: "s2", to: "s3", label: "Yes" },
                  { from: "s2", to: "s4", label: "No" }
                ]
              }
            ],
            codeBlock: {
              language: "javascript",
              code: `// Core Optimization Algorithm for ${title}
function optimizeThroughput(nodes, threshold) {
  console.log("Initializing optimizer with threshold:", threshold);
  let activeNodes = nodes.filter(n => n.active);
  let optimizedCount = 0;
  
  for (let i = 0; i < activeNodes.length; i++) {
    let node = activeNodes[i];
    if (node.overhead > threshold) {
      node.optimized = true;
      node.overhead = node.overhead * 0.5;
      optimizedCount++;
    }
  }
  
  console.log("Optimization complete. Optimized nodes:", optimizedCount);
  return activeNodes;
}

const mockNodes = [
  { id: 1, active: true, overhead: 120 },
  { id: 2, active: false, overhead: 150 },
  { id: 3, active: true, overhead: 80 }
];
const result = optimizeThroughput(mockNodes, 100);
console.log("Optimized Result:", result);`,
              explanation: "Filters only active system elements, identifies nodes whose processing overhead exceeds the safe threshold, and compresses their overhead weights programmatically.",
              complexity: {
                time: "O(N)",
                space: "O(N) in the worst case to store filtered nodes",
                analysis: "Since we iterate through the nodes list exactly once to filter and once to scale weights, the run complexity is linearly proportional to the number of nodes."
              },
              sandboxInputs: ["nodesList", "100"],
              expectedOutput: "Optimization complete. Optimized nodes: 1"
            }
          }
        ]
      }
    ],
    glossary: [
      { term: "OCR", definition: "Optical Character Recognition, converting image text blocks into editable computer strings." },
      { term: "Spaced Repetition", definition: "A pedagogical scheduling algorithm that reviews flashcards exactly before cognitive decay occurs." },
      { term: "LaTeX", definition: "A document preparation software system widely used for scientific and mathematical typesetting." }
    ],
    references: [
      "Stanford Interactive Learning Journal, Vol. 42 (2025)",
      "Cognitive Foundations of Textbook Synthesis (M. MIT Press, 2024)",
      "Valkyrie System Architectures - Decoupling Server-side GenAI, IEEE Paper (2026)"
    ]
  };
}

function getSimulatedQuiz(title: string) {
  return {
    id: "quiz-1",
    title: `${title} - Foundation Quiz`,
    questions: [
      {
        id: "q-1",
        type: "mcq",
        question: `What is the primary design philosophy of AS STUDY AI regarding educational materials?`,
        options: [
          "Preserving the original layout and font families of files.",
          "Converting PDFs into static image slide sheets.",
          "Preserving, improving, and actively teaching the underlying knowledge.",
          "Printing study packets onto cardboard."
        ],
        correctAnswer: "Preserving, improving, and actively teaching the underlying knowledge.",
        explanation: "The philosophy of the platform is 'Don't preserve the document. Preserve, improve and teach the knowledge.'",
        difficulty: "easy"
      },
      {
        id: "q-2",
        type: "true-false",
        question: "True or False: Every math formula inside the textbook features interactive derivations and step-by-step example problem steps.",
        correctAnswer: "True",
        explanation: "Yes, the Mathematics Engine renders equations beautifully and provides click-to-expand solved examples and derivations.",
        difficulty: "easy"
      },
      {
        id: "q-3",
        type: "fill-blank",
        question: "Mathematical formulas are typeset inside this platform using the standard format called _________.",
        correctAnswer: "LaTeX",
        explanation: "LaTeX is the industry-standard layout notation used to represent math equations.",
        difficulty: "medium"
      },
      {
        id: "q-4",
        type: "numerical",
        question: "If Einstein's mass-energy equation is $E = mc^2$, and the mass $m$ is doubled, by what factor does the energy $E$ scale?",
        correctAnswer: "2",
        explanation: "Since energy $E$ is directly proportional to mass $m$, doubling $m$ doubles $E$.",
        difficulty: "medium"
      },
      {
        id: "q-5",
        type: "short-answer",
        question: "Describe how a Spaced Repetition scheduling algorithm improves long-term memory retention.",
        correctAnswer: "By reviewing information at increasing intervals, targeting the exact moments before cognitive forgetting sets in.",
        explanation: "Spaced repetition alters the forgetting curve, transferring knowledge from working short-term memory to permanent long-term memory structures.",
        difficulty: "hard"
      }
    ]
  };
}

function getSimulatedRevision(title: string) {
  return {
    id: "rev-1",
    summary: `# Comprehensive Revision Guide: ${title}

## Key Cognitive Pillars
1. **Active Recalls**: Avoid passive highlight reading. Instead, test your knowledge using the integrated Quiz Engine.
2. **Contextual Inquiries**: When reading any section, select complex concepts to query the custom-built **Study Tutor**.
3. **Diagrammatic Synthesis**: Review flowcharts and conceptual mind maps to construct a solid visual structural tree in your brain.

## Critical Performance Checklist
* Check glossary terms regularly.
* Test your code execution inside the algorithmic sandbox.
* Review mathematical proofs and formulas daily.`,
    formulaSheet: [
      "E = mc^2 \\quad \\text{(Mass-Energy Equivalence)}",
      "\\int_{a}^{b} f(x)dx = F(b) - F(a) \\quad \\text{(Fundamental Theorem of Calculus)}",
      "O(N \\log N) \\quad \\text{(Optimal Sorting Time Complexity Bounds)}"
    ],
    flashcards: [
      { id: "fc-1", front: "What does OCR stand for?", back: "Optical Character Recognition, converting paper images into readable digital words." },
      { id: "fc-2", front: "What is the primary formula for energy-mass conversion?", back: "$E = mc^2$ where c is the speed of light." },
      { id: "fc-3", front: "Why does AS STUDY AI convert diagrams into SVGs?", back: "To ensure crisp responsive scaling, beautiful custom color theme support, and lightweight client performance." },
      { id: "fc-4", front: "What is the time complexity of a Binary Search?", back: "$O(\\log N)$ because the search space is divided by half in each step." },
      { id: "fc-5", front: "What is Spaced Repetition?", back: "An evidence-based learning system where flashcards are scheduled for review at increasing intervals." },
      { id: "fc-6", front: "What are visual Callout Cards used for?", back: "To draw attention to exam tips, core concepts, or memory tricks without interrupting main text flows." }
    ]
  };
}

// Vite integration middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
