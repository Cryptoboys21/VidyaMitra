import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Loader2, Calendar as CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface SetExamDateProps {
  textbookIndexId: string;
  onTimelineGenerated: () => void;
}

export default function SetExamDate({ textbookIndexId, onTimelineGenerated }: SetExamDateProps) {
  const [examDate, setExamDate] = useState<Date>();
  const [generating, setGenerating] = useState(false);

  const handleGenerateTimeline = async () => {
    if (!examDate) {
      toast.error("Please select an exam date");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (examDate <= today) {
      toast.error("Exam date must be in the future");
      return;
    }

    setGenerating(true);
    try {
      const formattedDate = format(examDate, 'yyyy-MM-dd');
      
      const { data, error } = await supabase.functions.invoke('generate-learning-timeline', {
        body: { 
          textbookIndexId,
          examDate: formattedDate
        }
      });

      if (error) throw error;

      const daysUntil = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      toast.success(`Timeline created! ${daysUntil} days until your exam.`);
      onTimelineGenerated();

    } catch (error: any) {
      console.error('Timeline generation error:', error);
      toast.error(error.message || "Failed to generate timeline");
    } finally {
      setGenerating(false);
    }
  };

  const daysUntilExam = examDate ? 
    Math.ceil((examDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5" />
          Set Your Exam Date
        </CardTitle>
        <CardDescription>
          Choose when your exam is, and we'll create a personalized study timeline
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-center">
          <Calendar
            mode="single"
            selected={examDate}
            onSelect={setExamDate}
            disabled={(date) => date < new Date()}
            className="rounded-md border"
          />
        </div>

        {examDate && (
          <div className="bg-primary/10 border border-primary rounded-lg p-4 text-center">
            <p className="text-sm text-muted-foreground">Selected exam date:</p>
            <p className="text-lg font-semibold">{format(examDate, 'MMMM d, yyyy')}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {daysUntilExam} days to prepare
            </p>
          </div>
        )}

        <Button 
          onClick={handleGenerateTimeline} 
          disabled={!examDate || generating}
          className="w-full"
        >
          {generating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {generating ? "Creating Timeline..." : "Generate My Study Plan"}
        </Button>
      </CardContent>
    </Card>
  );
}