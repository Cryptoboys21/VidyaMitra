import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Lightbulb, Globe } from "lucide-react";

interface RealWorldExamplesProps {
  subject: string;
  topic: string;
  academicLevel: string;
}

export default function RealWorldExamples({ subject, topic, academicLevel }: RealWorldExamplesProps) {
  const [examples, setExamples] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExamples();
  }, [subject, topic]);

  const loadExamples = async () => {
    try {
      const { data, error } = await supabase
        .from('real_world_examples')
        .select('*')
        .eq('subject', subject)
        .eq('academic_level', academicLevel)
        .ilike('topic', `%${topic}%`)
        .limit(3);

      if (error) throw error;
      setExamples(data || []);
    } catch (error) {
      console.error('Error loading examples:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || examples.length === 0) return null;

  return (
    <Card className="bg-gradient-to-br from-primary/5 to-secondary/5 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Globe className="w-5 h-5" />
          Real-World Applications
        </CardTitle>
        <CardDescription>
          See how this concept applies in the real world
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {examples.map((example) => (
          <div key={example.id} className="p-4 bg-background rounded-lg border space-y-2">
            <div className="flex items-start justify-between">
              <h4 className="font-semibold flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-primary" />
                {example.example_title}
              </h4>
              <Badge variant="secondary">{example.difficulty}</Badge>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {example.example_description}
            </p>
            <div className="text-xs text-muted-foreground italic">
              Context: {example.context}
            </div>
            {example.tags && example.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-2">
                {example.tags.map((tag: string, idx: number) => (
                  <Badge key={idx} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
