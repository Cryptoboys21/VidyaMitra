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
import { useTheme } from 'next-themes';

interface TutorMessageProps {
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}


export default function TutorMessage({ content, role, timestamp }: TutorMessageProps) {
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]));
  const [diagramErrors, setDiagramErrors] = useState<Set<string>>(new Set());
  const mermaidRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const renderTimeoutRef = useRef<NodeJS.Timeout>();
  const renderedDiagrams = useRef<Set<string>>(new Set());
  const messageId = useRef(`${timestamp}-${Math.random().toString(36).substr(2, 9)}`).current;
  const { theme, systemTheme } = useTheme();
  const initializationRef = useRef(false);

  // Initialize mermaid with current theme
  useEffect(() => {
    const currentTheme = theme === 'system' ? systemTheme : theme;
    const isDark = currentTheme === 'dark';
    
    console.log('[Mermaid] Initializing with theme:', isDark ? 'dark' : 'base');
    
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      fontFamily: 'inherit',
      theme: isDark ? 'dark' : 'base',
      logLevel: 'error',
      themeVariables: isDark ? {
        primaryColor: '#7c3aed',
        primaryTextColor: '#fff',
        primaryBorderColor: '#a78bfa',
        lineColor: '#94a3b8',
        secondaryColor: '#a855f7',
        tertiaryColor: '#ec4899',
        background: '#1e293b',
        mainBkg: '#334155',
        secondBkg: '#475569',
        textColor: '#f1f5f9',
        border1: '#64748b',
        border2: '#475569',
      } : {
        primaryColor: '#7c3aed',
        primaryTextColor: '#fff',
        primaryBorderColor: '#6d28d9',
        lineColor: '#475569',
        secondaryColor: '#a855f7',
        tertiaryColor: '#ec4899',
        background: '#ffffff',
        mainBkg: '#f1f5f9',
        secondBkg: '#e2e8f0',
        textColor: '#0f172a',
        border1: '#cbd5e1',
        border2: '#94a3b8',
      }
    });
    
    initializationRef.current = true;
  }, [theme, systemTheme]);

  // Clear rendered diagrams on theme change
  useEffect(() => {
    console.log('[Mermaid] Theme changed, clearing rendered diagrams');
    renderedDiagrams.current.clear();
    
    mermaidRefs.current.forEach((element) => {
      if (element) {
        element.removeAttribute('data-processed');
        element.innerHTML = '';
      }
    });
  }, [theme, systemTheme]);

  useEffect(() => {
    if (!initializationRef.current) {
      console.log('[Mermaid] Waiting for initialization...');
      return;
    }

    if (renderTimeoutRef.current) {
      clearTimeout(renderTimeoutRef.current);
    }

    renderTimeoutRef.current = setTimeout(() => {
      console.log('[Mermaid] Starting diagram render cycle');
      
      mermaidRefs.current.forEach((element, id) => {
        if (!element) {
          console.log('[Mermaid] Element not found:', id);
          return;
        }
        
        if (renderedDiagrams.current.has(id)) {
          console.log('[Mermaid] Diagram already rendered:', id);
          return;
        }
        
        const mermaidCode = element.getAttribute('data-mermaid-code');
        const alreadyProcessed = element.getAttribute('data-processed') === 'true';
        
        if (!mermaidCode || alreadyProcessed) {
          return;
        }
        
        console.log(`[Mermaid] Rendering diagram: ${id}`);
        
        mermaid.render(id, mermaidCode)
          .then(({ svg }) => {
            if (element && svg) {
              element.innerHTML = svg;
              element.setAttribute('data-processed', 'true');
              renderedDiagrams.current.add(id);
              console.log(`[Mermaid] ✓ Successfully rendered: ${id}`);
            }
          })
          .catch((error) => {
            console.error(`[Mermaid] ✗ Error rendering ${id}:`, error);
            setDiagramErrors(prev => new Set(prev).add(id));
          });
      });
    }, 500);

    return () => {
      if (renderTimeoutRef.current) {
        clearTimeout(renderTimeoutRef.current);
      }
    };
  }, [content, theme, systemTheme]);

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
    
    renderedDiagrams.current.delete(id);
    
    const element = mermaidRefs.current.get(id);
    if (element) {
      element.innerHTML = '';
      element.removeAttribute('data-processed');
      
      const mermaidCode = element.getAttribute('data-mermaid-code');
      if (mermaidCode) {
        console.log(`[Mermaid] Retrying diagram: ${id}`);
        
        setTimeout(() => {
          mermaid.render(id, mermaidCode)
            .then(({ svg }) => {
              if (element && svg) {
                element.innerHTML = svg;
                element.setAttribute('data-processed', 'true');
                renderedDiagrams.current.add(id);
                console.log(`[Mermaid] Retry successful: ${id}`);
                toast.success('Diagram rendered successfully');
              }
            })
            .catch((error) => {
              console.error(`[Mermaid] Retry failed for ${id}:`, error);
              setDiagramErrors(prev => new Set(prev).add(id));
              toast.error(`Retry failed: ${error.message || 'Unknown error'}`);
            });
        }, 100);
      }
    }
  };

  // Split content into sections based on ### headers
  const sections = content.split(/(?=###\s)/g).filter(s => s.trim());
  const hasMultipleSections = sections.length > 1;

  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-lg p-3 bg-primary text-primary-foreground">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
          <span className="text-xs opacity-70 mt-1 block">
            {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[85%] rounded-lg p-4 bg-secondary text-secondary-foreground">
        <div className="text-sm leading-relaxed prose prose-sm max-w-none dark:prose-invert">
          {!hasMultipleSections ? (
            <MessageContent 
              content={content} 
              mermaidRefs={mermaidRefs}
              diagramErrors={diagramErrors}
              retryDiagram={retryDiagram}
              messageId={messageId}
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
                      messageId={messageId}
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
                            messageId={messageId}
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
        <span className="text-xs opacity-70 mt-2 block">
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
  messageId
}: { 
  content: string; 
  mermaidRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
  diagramErrors: Set<string>;
  retryDiagram: (id: string) => void;
  messageId: string;
}) {
  const diagramCounter = useRef(0);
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
            const diagramId = `diagram-${messageId}-${diagramCounter.current++}`;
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
                    className="mermaid-container flex justify-center items-center bg-muted/80 p-4 rounded-lg overflow-x-auto min-h-[150px] border border-border not-prose"
                  />
                )}
              </div>
            );
          }
          
          return inline ? (
            <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono" {...props}>
              {children}
            </code>
          ) : (
            <pre className="bg-muted p-3 rounded-lg my-3 overflow-x-auto">
              <code className="text-xs font-mono" {...props}>{children}</code>
            </pre>
          );
        },
        h3: ({ children }) => <h3 className="text-base font-semibold mt-4 mb-2 first:mt-0">{children}</h3>,
        h4: ({ children }) => <h4 className="text-sm font-semibold mt-3 mb-1">{children}</h4>,
        strong: ({ children }) => <strong className="font-bold text-foreground">{children}</strong>,
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-primary pl-3 my-3 italic bg-muted/30 py-2 rounded-r">
            {children}
          </blockquote>
        ),
        table: ({ children }) => (
          <div className="overflow-x-auto my-3">
            <table className="min-w-full divide-y divide-border">{children}</table>
          </div>
        ),
        th: ({ children }) => (
          <th className="px-3 py-2 text-left text-xs font-semibold bg-muted">{children}</th>
        ),
        td: ({ children }) => (
          <td className="px-3 py-2 text-sm border-t border-border">{children}</td>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
});
