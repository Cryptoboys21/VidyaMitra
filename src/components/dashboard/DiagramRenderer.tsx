import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw, ZoomIn, ZoomOut, Download, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DiagramRendererProps {
  topic: string;
  subject: string;
  gradeLevel?: string;
  style?: 'labeled' | 'cross-section' | 'flowchart' | 'comparison' | 'circuit' | 'cycle';
  language?: string;
  className?: string;
}

export function DiagramRenderer({ 
  topic, 
  subject, 
  gradeLevel = 'High School',
  style = 'labeled',
  language = 'English',
  className
}: DiagramRendererProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [generationTime, setGenerationTime] = useState<number>(0);
  const [cached, setCached] = useState(false);

  const generateDiagram = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke('generate-science-diagram', {
        body: { topic, subject, gradeLevel, style, language },
        headers: session ? {
          Authorization: `Bearer ${session.access_token}`
        } : undefined
      });
      
      if (response.error) {
        throw new Error(response.error.message || 'Failed to generate diagram');
      }
      
      if (response.data?.fallback) {
        throw new Error(response.data.error || 'Diagram generation failed');
      }
      
      setImageUrl(response.data.imageUrl);
      setCaption(response.data.caption || '');
      setGenerationTime(response.data.generationTime || 0);
      setCached(response.data.cached || false);
    } catch (err: any) {
      console.error('Diagram generation failed:', err);
      setError(err.message || 'Failed to generate diagram. Using text description.');
    } finally {
      setLoading(false);
    }
  }, [topic, subject, gradeLevel, style, language]);

  useEffect(() => {
    generateDiagram();
  }, [generateDiagram]);

  const handleDownload = () => {
    if (!imageUrl) return;
    
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `${topic.replace(/\s+/g, '_')}_diagram.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (loading) {
    return (
      <div className={cn("my-4 p-4 bg-muted/50 rounded-xl border border-border/50", className)}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <ImageIcon className="w-4 h-4 text-primary animate-pulse" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Generating diagram...</p>
            <p className="text-xs text-muted-foreground">{topic}</p>
          </div>
        </div>
        <Skeleton className="h-48 w-full rounded-lg" />
        <p className="text-xs text-muted-foreground text-center mt-2 animate-pulse">
          🎨 Creating textbook-quality illustration...
        </p>
      </div>
    );
  }

  if (error || !imageUrl) {
    return (
      <div className={cn("my-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl", className)}>
        <div className="flex items-center gap-2 mb-2">
          <ImageIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
            Diagram Unavailable
          </p>
        </div>
        <p className="text-xs text-amber-600 dark:text-amber-500 mb-3">{error}</p>
        <Button variant="outline" size="sm" onClick={generateDiagram} className="gap-2">
          <RefreshCw className="w-3 h-3" />
          Retry Generation
        </Button>
      </div>
    );
  }

  return (
    <div className={cn(
      "my-4 rounded-xl overflow-hidden border border-border shadow-lg bg-card",
      className
    )}>
      {/* Header */}
      <div className="px-4 py-2 bg-muted/30 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-foreground">📊 {topic}</span>
        </div>
        <div className="flex items-center gap-1">
          {cached && (
            <span className="text-xs text-muted-foreground px-2 py-0.5 bg-muted rounded">
              Cached
            </span>
          )}
          {!cached && generationTime > 0 && (
            <span className="text-xs text-muted-foreground">
              {(generationTime / 1000).toFixed(1)}s
            </span>
          )}
        </div>
      </div>

      {/* Diagram Image */}
      <div 
        className={cn(
          "relative bg-white dark:bg-slate-900 overflow-hidden transition-all duration-200",
          zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
        )}
        onClick={() => setZoomed(!zoomed)}
      >
        <img 
          src={imageUrl}
          alt={`Educational diagram: ${topic}`}
          className={cn(
            "w-full transition-transform duration-200",
            zoomed ? "scale-150 origin-center" : ""
          )}
          loading="lazy"
        />
        
        {/* Overlay Controls */}
        <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 hover:opacity-100 transition-opacity">
          <Button 
            variant="secondary" 
            size="icon" 
            className="h-8 w-8 bg-background/90 hover:bg-background shadow-md"
            onClick={(e) => {
              e.stopPropagation();
              setZoomed(!zoomed);
            }}
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </Button>
          <Button 
            variant="secondary" 
            size="icon" 
            className="h-8 w-8 bg-background/90 hover:bg-background shadow-md"
            onClick={(e) => {
              e.stopPropagation();
              handleDownload();
            }}
          >
            <Download className="h-4 w-4" />
          </Button>
          <Button 
            variant="secondary" 
            size="icon" 
            className="h-8 w-8 bg-background/90 hover:bg-background shadow-md"
            onClick={(e) => {
              e.stopPropagation();
              generateDiagram();
            }}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* Caption */}
      {caption && (
        <div className="p-3 bg-muted/20 border-t border-border/50">
          <p className="text-xs text-muted-foreground text-center leading-relaxed">
            {caption.length > 200 ? caption.slice(0, 200) + '...' : caption}
          </p>
        </div>
      )}
    </div>
  );
}

export default DiagramRenderer;
