import React, { useEffect, useRef, useState } from 'react';

const loadKatex = () => {
  return new Promise<any>((resolve, reject) => {
    if ((window as any).katex) {
      resolve((window as any).katex);
      return;
    }

    // Load CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.8/katex.min.css';
    document.head.appendChild(link);

    // Load JS
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.8/katex.min.js';
    script.onload = () => {
      resolve((window as any).katex);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

export const Latex: React.FC<{ math: string; block?: boolean }> = ({ math, block = false }) => {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [katexLoaded, setKatexLoaded] = useState(!!(window as any).katex);

  useEffect(() => {
    let active = true;
    loadKatex().then((katex) => {
      if (active) {
        setKatexLoaded(true);
        if (containerRef.current) {
          try {
            let cleanMath = math;
            if (cleanMath.startsWith('$$') && cleanMath.endsWith('$$')) {
              cleanMath = cleanMath.slice(2, -2);
            } else if (cleanMath.startsWith('$') && cleanMath.endsWith('$')) {
              cleanMath = cleanMath.slice(1, -1);
            }
            katex.render(cleanMath, containerRef.current, {
              displayMode: block,
              throwOnError: false,
            });
          } catch (e) {
            console.error('KaTeX error:', e);
            containerRef.current.textContent = math;
          }
        }
      }
    });

    return () => {
      active = false;
    };
  }, [math, block]);

  if (!katexLoaded) {
    return <span className="font-mono text-sm">{math}</span>;
  }

  return <span ref={containerRef} />;
};

// Sub-component for rendering inline styles (bold, italic, inline code)
const MarkdownInlineText: React.FC<{ text: string }> = ({ text }) => {
  // Tokenize by code blocks, bold markers, italic markers
  const tokens = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.startsWith('**') && token.endsWith('**')) {
          return (
            <strong key={idx} className="font-extrabold text-slate-900">
              {token.slice(2, -2)}
            </strong>
          );
        } else if (token.startsWith('*') && token.endsWith('*')) {
          return (
            <em key={idx} className="italic text-slate-800">
              {token.slice(1, -1)}
            </em>
          );
        } else if (token.startsWith('`') && token.endsWith('`')) {
          return (
            <code key={idx} className="font-mono text-xs bg-slate-100 text-indigo-700 px-1.5 py-0.5 rounded border border-slate-200/50">
              {token.slice(1, -1)}
            </code>
          );
        } else {
          return <React.Fragment key={idx}>{token}</React.Fragment>;
        }
      })}
    </>
  );
};

// Sub-component for rendering inline text with math expressions ($ math $)
const InlineRenderer: React.FC<{ text: string }> = ({ text }) => {
  const mathParts = text.split(/(\$[^\$\n]+?\$)/g);

  return (
    <>
      {mathParts.map((part, idx) => {
        if (part.startsWith('$') && part.endsWith('$')) {
          const math = part.slice(1, -1);
          return <Latex key={idx} math={math} block={false} />;
        } else {
          return <MarkdownInlineText key={idx} text={part} />;
        }
      })}
    </>
  );
};

interface Block {
  type: 'paragraph' | 'h1' | 'h2' | 'h3' | 'h4' | 'bullet' | 'math' | 'hr';
  content: string;
}

export const LatexText: React.FC<{ text: string }> = ({ text }) => {
  const [blocks, setBlocks] = useState<Block[]>([]);

  useEffect(() => {
    if (!text) {
      setBlocks([]);
      return;
    }

    const normalized = text.replace(/\r\n/g, '\n');
    const mathSplit = normalized.split(/(\$\$[\s\S]+?\$\$)/g);
    const parsedBlocks: Block[] = [];

    for (const part of mathSplit) {
      if (part.startsWith('$$') && part.endsWith('$$')) {
        parsedBlocks.push({
          type: 'math',
          content: part.slice(2, -2).trim(),
        });
      } else {
        const lines = part.split('\n');
        let currentParagraph = '';

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const trimmed = line.trim();

          if (trimmed === '') {
            if (currentParagraph) {
              parsedBlocks.push({ type: 'paragraph', content: currentParagraph });
              currentParagraph = '';
            }
            continue;
          }

          if (trimmed === '---' || trimmed === '***') {
            if (currentParagraph) {
              parsedBlocks.push({ type: 'paragraph', content: currentParagraph });
              currentParagraph = '';
            }
            parsedBlocks.push({ type: 'hr', content: '' });
            continue;
          }

          // Headings
          const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
          if (headingMatch) {
            if (currentParagraph) {
              parsedBlocks.push({ type: 'paragraph', content: currentParagraph });
              currentParagraph = '';
            }
            const level = headingMatch[1].length;
            const type = level === 1 ? 'h1' : level === 2 ? 'h2' : level === 3 ? 'h3' : 'h4';
            parsedBlocks.push({ type, content: headingMatch[2] });
            continue;
          }

          // Bullets
          const bulletMatch = line.match(/^(\s*)([-*•])\s+(.+)$/);
          if (bulletMatch) {
            if (currentParagraph) {
              parsedBlocks.push({ type: 'paragraph', content: currentParagraph });
              currentParagraph = '';
            }
            parsedBlocks.push({ type: 'bullet', content: bulletMatch[3] });
            continue;
          }

          // Append to paragraph
          if (currentParagraph) {
            currentParagraph += '\n' + line;
          } else {
            currentParagraph = line;
          }
        }

        if (currentParagraph) {
          parsedBlocks.push({ type: 'paragraph', content: currentParagraph });
        }
      }
    }

    setBlocks(parsedBlocks);
  }, [text]);

  if (blocks.length === 0) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  return (
    <div className="space-y-3 select-text text-slate-700">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'h1':
            return (
              <h1 key={idx} className="text-2xl font-extrabold text-slate-900 mt-6 mb-3 font-sans leading-tight">
                <InlineRenderer text={block.content} />
              </h1>
            );
          case 'h2':
            return (
              <h2 key={idx} className="text-xl font-bold text-slate-800 mt-5 mb-2.5 font-sans leading-snug">
                <InlineRenderer text={block.content} />
              </h2>
            );
          case 'h3':
            return (
              <h3 key={idx} className="text-lg font-bold text-slate-800 mt-4 mb-2 font-sans">
                <InlineRenderer text={block.content} />
              </h3>
            );
          case 'h4':
            return (
              <h4 key={idx} className="text-base font-semibold text-slate-700 mt-3 mb-1.5 font-sans">
                <InlineRenderer text={block.content} />
              </h4>
            );
          case 'bullet':
            return (
              <div key={idx} className="flex items-start gap-2.5 pl-3 text-sm text-slate-600 my-1 leading-relaxed">
                <span className="text-indigo-500 mt-1.5 shrink-0 select-none text-[8px]">•</span>
                <span className="flex-1">
                  <InlineRenderer text={block.content} />
                </span>
              </div>
            );
          case 'math':
            return (
              <div key={idx} className="block my-4 overflow-x-auto text-center py-3 px-4 bg-slate-50 border border-slate-100 rounded-xl max-w-full">
                <Latex math={block.content} block={true} />
              </div>
            );
          case 'hr':
            return <hr key={idx} className="my-6 border-t border-slate-200" />;
          case 'paragraph':
          default:
            return (
              <p key={idx} className="text-sm text-slate-600 leading-relaxed mb-3.5 whitespace-pre-line">
                <InlineRenderer text={block.content} />
              </p>
            );
        }
      })}
    </div>
  );
};
