import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import mermaid from 'mermaid';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TutorMessageProps {
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

// Initialize mermaid
mermaid.initialize({
  startOnLoad: true,
  theme: 'neutral',
  securityLevel: 'loose',
  fontFamily: 'inherit',
});

export default function TutorMessage({ content, role, timestamp }: TutorMessageProps) {
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]));
  const mermaidRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  useEffect(() => {
    // Render mermaid diagrams
    mermaidRefs.current.forEach((element, index) => {
      if (element && element.getAttribute('data-processed') !== 'true') {
        const mermaidCode = element.getAttribute('data-mermaid-code');
        if (mermaidCode) {
          mermaid.render(`mermaid-${Date.now()}-${index}`, mermaidCode).then(({ svg }) => {
            element.innerHTML = svg;
            element.setAttribute('data-processed', 'true');
          }).catch(console.error);
        }
      }
    });
  }, [content]);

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
            <MessageContent content={content} mermaidRefs={mermaidRefs} />
          ) : (
            sections.map((section, index) => {
              const isExpanded = expandedSections.has(index);
              const header = section.match(/###\s+(.+)/)?.[1] || `Section ${index + 1}`;
              
              return (
                <div key={index} className="mb-3 border-b border-border/40 last:border-b-0 pb-3 last:pb-0">
                  {index === 0 ? (
                    // First section always expanded, no collapse button
                    <MessageContent content={section} mermaidRefs={mermaidRefs} />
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
                          <MessageContent content={section} mermaidRefs={mermaidRefs} />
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

function MessageContent({ 
  content, 
  mermaidRefs 
}: { 
  content: string; 
  mermaidRefs: React.MutableRefObject<Map<number, HTMLDivElement>>;
}) {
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
            return (
              <div 
                ref={(el) => {
                  if (el) {
                    const index = mermaidRefs.current.size;
                    mermaidRefs.current.set(index, el);
                  }
                }}
                data-mermaid-code={code}
                className="my-4 flex justify-center bg-background/50 p-4 rounded-lg overflow-x-auto"
              />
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
}
