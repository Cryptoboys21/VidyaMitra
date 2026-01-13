import { useEffect, useRef, useState, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import mermaid from 'mermaid';
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface TutorMessageProps {
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

// Initialize mermaid with improved error handling
mermaid.initialize({
  startOnLoad: true,
  theme: 'neutral',
  securityLevel: 'loose',
  fontFamily: 'inherit',
  themeVariables: {
    // Ensure good contrast for all diagram elements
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

export default function TutorMessage({ content, role, timestamp }: TutorMessageProps) {
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]));
  const [diagramErrors, setDiagramErrors] = useState<Set<string>>(new Set());
  const mermaidRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const renderTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    // Clear previous timeout
    if (renderTimeoutRef.current) {
      clearTimeout(renderTimeoutRef.current);
    }

    // Clear processed flags and refs when content changes
    mermaidRefs.current.forEach((element) => {
      if (element) {
        element.removeAttribute('data-processed');
      }
    });

    // Add delay to ensure DOM is ready
    renderTimeoutRef.current = setTimeout(() => {
      mermaidRefs.current.forEach((element, id) => {
        if (element && element.getAttribute('data-processed') !== 'true') {
          const mermaidCode = element.getAttribute('data-mermaid-code');
          if (mermaidCode) {
            console.log(`Rendering mermaid diagram: ${id}`);
            
            // Validate mermaid syntax before rendering
            try {
              // Basic syntax validation
              if (!mermaidCode.trim().match(/^(graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram|journey|gantt|pie|gitGraph|flowchart)/)) {
                throw new Error('Invalid mermaid diagram type');
              }
              
              mermaid.render(id, mermaidCode)
                .then(({ svg }) => {
                  if (element) {
                    element.innerHTML = svg;
                    element.setAttribute('data-processed', 'true');
                    console.log(`Successfully rendered: ${id}`);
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
  }, [content, expandedSections]);

  const toggleSection = (index: number) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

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

  // Split content into sections based on ### headers
  const sections = content.split(/(?=###\s)/g).filter(s => s.trim());
  const hasMultipleSections = sections.length > 1;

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

  return (
    <div className="flex justify-start">
      <div className="max-w-[95%] md:max-w-[85%] rounded-2xl px-4 py-4 md:px-5 md:py-4 bg-secondary text-secondary-foreground break-words overflow-hidden shadow-sm">
        <div className="text-sm md:text-base leading-relaxed prose prose-sm md:prose-base max-w-none dark:prose-invert break-words [overflow-wrap:anywhere]">
          {!hasMultipleSections ? (
            <MessageContent 
              content={content} 
              mermaidRefs={mermaidRefs}
              diagramErrors={diagramErrors}
              retryDiagram={retryDiagram}
              timestamp={timestamp}
            />
          ) : (
            sections.map((section, index) => {
              const isExpanded = expandedSections.has(index);
              const header = section.match(/###\s+(.+)/)?.[1] || `Section ${index + 1}`;
              
              return (
                <div key={index} className="mb-3 border-b border-border/40 last:border-b-0 pb-3 last:pb-0">
                  {index === 0 ? (
                    // First section always expanded, no collapse button
                    <MessageContent 
                      content={section} 
                      mermaidRefs={mermaidRefs}
                      diagramErrors={diagramErrors}
                      retryDiagram={retryDiagram}
                      timestamp={timestamp}
                    />
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleSection(index)}
                        className="w-full justify-between hover:bg-background/50 mb-2 h-auto py-2"
                      >
                        <span className="font-semibold text-sm">{header}</span>
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      {isExpanded && (
                        <div className="animate-in slide-in-from-top-2 duration-200">
                          <MessageContent 
                            content={section} 
                            mermaidRefs={mermaidRefs}
                            diagramErrors={diagramErrors}
                            retryDiagram={retryDiagram}
                            timestamp={timestamp}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
        <span className="text-xs opacity-60 mt-3 block">
          {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

const MessageContent = memo(function MessageContent({ 
  content, 
  mermaidRefs,
  diagramErrors,
  retryDiagram,
  timestamp
}: { 
  content: string; 
  mermaidRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
  diagramErrors: Set<string>;
  retryDiagram: (id: string) => void;
  timestamp: string;
}) {
  const diagramCounter = useRef(0);
  
  // Sanitize ID to ensure valid CSS selectors (no colons, periods, etc.)
  const sanitizeId = (id: string) => {
    return 'diagram-' + id.replace(/[^a-zA-Z0-9]/g, '-');
  };
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
        ul: ({ children }) => <ul className="my-2 ml-4 list-disc space-y-1">{children}</ul>,
        ol: ({ children }) => <ol className="my-2 ml-4 list-decimal space-y-1">{children}</ol>,
        li: ({ children }) => <li className="mb-1">{children}</li>,
        code: ({ inline, className, children, ...props }: any) => {
          const match = /language-(\w+)/.exec(className || '');
          const language = match ? match[1] : '';
          
          if (!inline && language === 'mermaid') {
            const code = String(children).replace(/\n$/, '');
            // Use content-based hash for stable, unique diagram IDs
            const codeHash = code.split('').reduce((a, b) => ((a << 5) - a) + b.charCodeAt(0), 0);
            const diagramId = `mmd_${Math.abs(codeHash)}`;
            const hasError = diagramErrors.has(diagramId);
            
            return (
              <div className="my-4">
                {hasError ? (
                  <div className="bg-muted p-4 rounded-lg">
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
                    className="flex justify-center bg-muted/50 p-4 rounded-lg overflow-x-auto min-h-[100px] text-foreground"
                  />
                )}
              </div>
            );
          }
          
          return inline ? (
            <code className="bg-muted text-muted-foreground px-1.5 py-0.5 rounded text-xs font-mono" {...props}>
              {children}
            </code>
          ) : (
            <pre className="bg-muted p-3 rounded-lg my-3 overflow-x-auto">
              <code className="text-muted-foreground text-xs font-mono" {...props}>{children}</code>
            </pre>
          );
        },
        h3: ({ children }) => <h3 className="text-base font-semibold mt-4 mb-2 first:mt-0">{children}</h3>,
        h4: ({ children }) => <h4 className="text-sm font-semibold mt-3 mb-1">{children}</h4>,
        strong: ({ children }) => <strong className="font-bold text-foreground">{children}</strong>,
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-primary pl-3 my-3 italic bg-muted/30 text-foreground py-2 rounded-r">
            {children}
          </blockquote>
        ),
        table: ({ children }) => (
          <div className="overflow-x-auto my-3">
            <table className="min-w-full divide-y divide-border">{children}</table>
          </div>
        ),
        th: ({ children }) => (
          <th className="px-3 py-2 text-left text-xs font-semibold bg-muted text-muted-foreground">{children}</th>
        ),
        td: ({ children }) => (
          <td className="px-3 py-2 text-sm border-t border-border text-foreground">{children}</td>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
});
