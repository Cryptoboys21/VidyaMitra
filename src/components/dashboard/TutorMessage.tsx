import { useEffect, useRef, useState, memo } from 'react';
import { useStreamingText } from '@/hooks/useStreamingText';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import mermaid from 'mermaid';
import { RefreshCw, Copy, Check, ZoomIn, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import DiagramRenderer from './DiagramRenderer';

interface TutorMessageProps {
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
  isNew?: boolean; // If true, animate typing effect for assistant messages
}

// Initialize mermaid with improved error handling
mermaid.initialize({
  startOnLoad: true,
  theme: 'neutral',
  securityLevel: 'strict',
  fontFamily: 'inherit',
  themeVariables: {
    primaryColor: '#6366f1',
    primaryTextColor: '#1e293b',
    primaryBorderColor: '#4f46e5',
    lineColor: '#64748b',
    secondaryColor: '#f59e0b',
    tertiaryColor: '#10b981',
    background: '#ffffff',
    mainBkg: '#f8fafc',
    secondBkg: '#e2e8f0',
    textColor: '#0f172a',
    fontSize: '14px',
  }
});

export default function TutorMessage({ content, role, timestamp, isNew = false }: TutorMessageProps) {
  const shouldAnimate = isNew && role === 'assistant';
  const { displayedText, isStreaming, skipToEnd } = useStreamingText(content, shouldAnimate);
  const [diagramErrors, setDiagramErrors] = useState<Set<string>>(new Set());
  const mermaidRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const renderTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (renderTimeoutRef.current) {
      clearTimeout(renderTimeoutRef.current);
    }

    mermaidRefs.current.forEach((element) => {
      if (element) {
        element.removeAttribute('data-processed');
      }
    });

    renderTimeoutRef.current = setTimeout(() => {
      mermaidRefs.current.forEach((element, id) => {
        if (element && element.getAttribute('data-processed') !== 'true') {
          const mermaidCode = element.getAttribute('data-mermaid-code');
          if (mermaidCode) {
            try {
              if (!mermaidCode.trim().match(/^(graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|journey|gantt|pie|gitGraph|flowchart)/)) {
                throw new Error('Invalid mermaid diagram type');
              }
              
              mermaid.render(id, mermaidCode)
                .then(({ svg }) => {
                  if (element) {
                    element.innerHTML = svg;
                    element.setAttribute('data-processed', 'true');
                  }
                })
                .catch((error) => {
                  console.error(`Error rendering mermaid ${id}:`, error);
                  setDiagramErrors(prev => new Set(prev).add(id));
                  if (element) {
                    element.innerHTML = `
                      <div class="text-xs text-muted-foreground p-2">
                        <p class="font-semibold mb-1">⚠️ Diagram rendering failed</p>
                        <p>Syntax error or invalid diagram format</p>
                      </div>
                    `;
                  }
                });
            } catch (validationError) {
              console.error(`Validation error for ${id}:`, validationError);
              setDiagramErrors(prev => new Set(prev).add(id));
              if (element) {
                element.innerHTML = `
                  <div class="text-xs text-muted-foreground p-2">
                    <p class="font-semibold mb-1">⚠️ Invalid diagram syntax</p>
                    <p>Please check the diagram format</p>
                  </div>
                `;
              }
            }
          }
        }
      });
    }, 100);

    return () => {
      if (renderTimeoutRef.current) {
        clearTimeout(renderTimeoutRef.current);
      }
    };
  }, [content]);

  const retryDiagram = (id: string) => {
    setDiagramErrors(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    
    const element = mermaidRefs.current.get(id);
    if (element) {
      element.removeAttribute('data-processed');
      const mermaidCode = element.getAttribute('data-mermaid-code');
      if (mermaidCode) {
        mermaid.render(id, mermaidCode)
          .then(({ svg }) => {
            if (element) {
              element.innerHTML = svg;
              element.setAttribute('data-processed', 'true');
            }
          })
          .catch((error) => {
            console.error(`Retry failed for ${id}:`, error);
            setDiagramErrors(prev => new Set(prev).add(id));
          });
      }
    }
  };

  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 bg-primary text-primary-foreground shadow-sm">
          <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap">{content}</p>
          <span className="text-xs opacity-70 mt-1.5 block text-right">
            {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    );
  }

  // Split content into sections based on ### headers for visual separation
  const textToRender = shouldAnimate ? displayedText : content;
  const sections = textToRender.split(/(?=###\s)/g).filter(s => s.trim());

  return (
    <div className="flex justify-start">
      <div className="max-w-[95%] md:max-w-[85%] rounded-2xl px-5 py-5 md:px-6 md:py-6 bg-secondary/80 backdrop-blur-sm text-secondary-foreground break-words overflow-hidden shadow-md border border-border/30">
        <div className="text-sm md:text-base leading-relaxed prose prose-sm md:prose-base max-w-none dark:prose-invert break-words [overflow-wrap:anywhere]">
          {sections.map((section, index) => (
            <div key={index} className="tutor-section">
              {index > 0 && (
                <hr className="my-6 border-none h-px bg-gradient-to-r from-transparent via-border to-transparent" />
              )}
              <MessageContent 
                content={section} 
                mermaidRefs={mermaidRefs}
                diagramErrors={diagramErrors}
                retryDiagram={retryDiagram}
              />
            </div>
          ))}
          {isStreaming && (
            <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5 align-text-bottom" />
          )}
        </div>
        {isStreaming && (
          <button
            onClick={skipToEnd}
            className="text-xs text-muted-foreground hover:text-foreground mt-2 underline"
          >
            Skip animation
          </button>
        )}
        <span className="text-xs opacity-60 mt-4 block">
          {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

// Code block with copy button
function CodeBlock({ children, className }: { children: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLPreElement>(null);

  const handleCopy = async () => {
    const code = codeRef.current?.textContent || '';
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy');
    }
  };

  return (
    <div className="relative group my-4">
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopy}
        className="absolute top-2 right-2 h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 hover:bg-background"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
      <pre 
        ref={codeRef}
        className={cn(
          "bg-muted/60 border border-border/50 p-4 rounded-xl overflow-x-auto shadow-inner",
          className
        )}
      >
        <code className="text-sm font-mono text-foreground">{children}</code>
      </pre>
    </div>
  );
}

const MessageContent = memo(function MessageContent({ 
  content, 
  mermaidRefs,
  diagramErrors,
  retryDiagram,
}: { 
  content: string; 
  mermaidRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
  diagramErrors: Set<string>;
  retryDiagram: (id: string) => void;
}) {
  // Parse content for diagram markers [GENERATE_DIAGRAM: topic="X" subject="Y" style="Z"]
  const diagramRegex = /\[GENERATE_DIAGRAM:\s*topic="([^"]+)"\s*subject="([^"]+)"(?:\s*style="([^"]+)")?\]/g;
  const parts: Array<{ type: 'text' | 'diagram'; content?: string; topic?: string; subject?: string; style?: string }> = [];
  let lastIndex = 0;
  let match;
  
  while ((match = diagramRegex.exec(content)) !== null) {
    // Add text before the marker
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: content.slice(lastIndex, match.index) });
    }
    
    // Add diagram component
    parts.push({
      type: 'diagram',
      topic: match[1],
      subject: match[2],
      style: match[3] || 'labeled'
    });
    
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < content.length) {
    parts.push({ type: 'text', content: content.slice(lastIndex) });
  }
  
  // If no diagram markers found, render normally
  if (parts.length === 0) {
    parts.push({ type: 'text', content });
  }

  return (
    <>
      {parts.map((part, idx) => {
        if (part.type === 'diagram' && part.topic && part.subject) {
          return (
            <DiagramRenderer
              key={`diagram-${idx}-${part.topic}`}
              topic={part.topic}
              subject={part.subject}
              style={part.style as any}
              className="my-4"
            />
          );
        }
        
        if (part.type === 'text' && part.content) {
          return (
            <ReactMarkdown
              key={`text-${idx}`}
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={{
                // Phase 1: Improved spacing and typography
                p: ({ children }) => (
                  <p className="mb-4 last:mb-0 leading-relaxed text-foreground/90">
                    {children}
                  </p>
                ),
                
                // Phase 6: Enhanced list styling
                ul: ({ children }) => (
                  <ul className="my-4 ml-2 space-y-2.5 list-none">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="my-4 ml-2 space-y-2.5 list-none counter-reset-item">
                    {children}
                  </ol>
                ),
                li: ({ children, ordered, ...props }: any) => {
                  const isOrdered = props.node?.parentNode?.tagName === 'ol';
                  return (
                    <li className={cn(
                      "relative pl-6 leading-relaxed",
                      isOrdered 
                        ? "before:absolute before:left-0 before:top-0 before:w-5 before:h-5 before:bg-primary/10 before:rounded-full before:flex before:items-center before:justify-center before:text-xs before:font-semibold before:text-primary before:content-[counter(list-item)] counter-increment-item"
                        : "before:absolute before:left-1 before:top-2.5 before:w-2 before:h-2 before:bg-primary/60 before:rounded-full"
                    )}>
                      {children}
                    </li>
                  );
                },
                
                // Handle images (including base64 AI-generated images)
                img: ({ src, alt }) => {
                  if (!src) return null;
                  
                  // Handle base64 images from AI generation
                  if (src.startsWith('data:image/')) {
                    return (
                      <div className="my-4 rounded-xl overflow-hidden border border-border shadow-lg bg-card">
                        <img 
                          src={src} 
                          alt={alt || 'Educational diagram'} 
                          className="w-full max-w-lg mx-auto"
                          loading="lazy"
                        />
                        {alt && (
                          <div className="p-3 bg-muted/30 border-t border-border/50">
                            <p className="text-xs text-muted-foreground text-center italic">
                              {alt}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  }
                  
                  // Regular images
                  return (
                    <img 
                      src={src} 
                      alt={alt || 'Image'} 
                      className="max-w-full rounded-lg my-2 shadow-sm" 
                      loading="lazy"
                    />
                  );
                },
                
                // Phase 5: Enhanced code blocks
                code: ({ inline, className, children, ...props }: any) => {
                  const codeMatch = /language-(\w+)/.exec(className || '');
                  const language = codeMatch ? codeMatch[1] : '';
                  
                  if (!inline && language === 'mermaid') {
                    const code = String(children).replace(/\n$/, '');
                    const codeHash = code.split('').reduce((a, b) => ((a << 5) - a) + b.charCodeAt(0), 0);
                    const diagramId = `mmd_${Math.abs(codeHash)}`;
                    const hasError = diagramErrors.has(diagramId);
                    
                    return (
                      <div className="my-5">
                        {hasError ? (
                          <div className="bg-muted/50 p-4 rounded-xl border border-border/50">
                            <p className="text-sm text-muted-foreground mb-2">Failed to render diagram</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => retryDiagram(diagramId)}
                              className="gap-2"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Retry rendering
                            </Button>
                            <pre className="mt-3 text-xs bg-background p-2 rounded overflow-x-auto">
                              <code>{code}</code>
                            </pre>
                          </div>
                        ) : (
                          <div 
                            ref={(el) => {
                              if (el) {
                                mermaidRefs.current.set(diagramId, el);
                              }
                            }}
                            data-mermaid-code={code}
                            data-mermaid-id={diagramId}
                            className="flex justify-center bg-muted/40 p-5 rounded-xl overflow-x-auto min-h-[100px] text-foreground border border-border/40"
                          />
                        )}
                      </div>
                    );
                  }
                  
                  // Inline code - Phase 5
                  if (inline) {
                    return (
                      <code 
                        className="bg-primary/10 text-primary px-2 py-1 rounded-md text-sm font-mono border border-primary/20" 
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  }
                  
                  // Code block with copy button
                  return <CodeBlock>{children}</CodeBlock>;
                },
                
                // Phase 2: Improved visual hierarchy for headings
                h3: ({ children }) => (
                  <h3 className="text-lg font-bold mt-6 mb-3 first:mt-0 text-foreground pb-2 border-b border-border/50 flex items-center gap-2">
                    {children}
                  </h3>
                ),
                h4: ({ children }) => (
                  <h4 className="text-base font-semibold mt-5 mb-2 text-foreground/90 flex items-center gap-2">
                    <span className="w-1 h-4 bg-primary/60 rounded-full" />
                    {children}
                  </h4>
                ),
                h5: ({ children }) => (
                  <h5 className="text-sm font-semibold mt-4 mb-2 text-foreground/80">
                    {children}
                  </h5>
                ),
                
                // Phase 3: Style examples and solutions distinctly
                strong: ({ children }) => {
                  const text = String(children);
                  const lowerText = text.toLowerCase();
                  
                  // Style "Answer:" with success color
                  if (lowerText.includes('answer:') || lowerText.includes('answer :') || text.includes('✓') || lowerText.includes('correct')) {
                    return (
                      <strong className="font-bold text-green-600 dark:text-green-400">
                        {children}
                      </strong>
                    );
                  }
                  
                  // Style "Example" headers distinctly
                  if (lowerText.startsWith('example') || lowerText.includes('for example')) {
                    return (
                      <strong className="font-bold text-primary">
                        {children}
                      </strong>
                    );
                  }
                  
                  // Style "Step" indicators
                  if (lowerText.startsWith('step') || lowerText.match(/^step\s*\d/)) {
                    return (
                      <strong className="font-bold text-amber-600 dark:text-amber-400">
                        {children}
                      </strong>
                    );
                  }
                  
                  // Style "Important" or "Note" callouts
                  if (lowerText.startsWith('important') || lowerText.startsWith('note:') || lowerText.startsWith('tip:')) {
                    return (
                      <strong className="font-bold text-blue-600 dark:text-blue-400">
                        {children}
                      </strong>
                    );
                  }
                  
                  return <strong className="font-semibold text-foreground">{children}</strong>;
                },
                
                em: ({ children }) => (
                  <em className="italic text-foreground/80">{children}</em>
                ),
                
                // Phase 3: Blockquote for key concepts
                blockquote: ({ children }) => (
                  <blockquote className="my-5 pl-4 border-l-4 border-primary/60 bg-primary/5 rounded-r-xl py-3 pr-4 text-foreground/90 italic">
                    {children}
                  </blockquote>
                ),
                
                // Phase 7: Visual dividers
                hr: () => (
                  <hr className="my-6 border-none h-px bg-gradient-to-r from-transparent via-border to-transparent" />
                ),
                
                // Phase 8: Table improvements
                table: ({ children }) => (
                  <div className="overflow-x-auto my-5 rounded-xl border border-border shadow-sm">
                    <table className="min-w-full divide-y divide-border">{children}</table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-muted/60">{children}</thead>
                ),
                tbody: ({ children }) => (
                  <tbody className="divide-y divide-border/50 bg-background/50">{children}</tbody>
                ),
                tr: ({ children }) => (
                  <tr className="hover:bg-muted/30 transition-colors">{children}</tr>
                ),
                th: ({ children }) => (
                  <th className="px-4 py-3 text-left text-sm font-bold text-foreground">{children}</th>
                ),
                td: ({ children }) => (
                  <td className="px-4 py-3 text-sm text-foreground">{children}</td>
                ),
                
                // Links
                a: ({ children, href }) => (
                  <a 
                    href={href} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:text-primary/80 underline underline-offset-2 transition-colors"
                  >
                    {children}
                  </a>
                ),
              }}
            >
              {part.content}
            </ReactMarkdown>
          );
        }
        
        return null;
      })}
    </>
  );
});
