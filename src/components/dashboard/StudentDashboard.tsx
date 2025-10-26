import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface StudentDashboardProps {
  profile: any;
}

export default function StudentDashboard({ profile }: StudentDashboardProps) {
  const [subject, setSubject] = useState('Math');
  const [questionText, setQuestionText] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [hints, setHints] = useState<any[]>([]);
  const [revealedLevel, setRevealedLevel] = useState(0);

  const subjects = ['Math', 'Physics', 'Chemistry', 'Biology'];

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create question
      const { data: question, error: questionError } = await supabase
        .from('questions')
        .insert({
          student_id: profile.id,
          subject,
          question_text: questionText,
          status: 'active'
        })
        .select()
        .single();

      if (questionError) throw questionError;

      // Generate hints
      const { data: hintsData, error: hintsError } = await supabase.functions.invoke('generate-hints', {
        body: {
          questionId: question.id,
          questionText,
          subject,
        }
      });

      if (hintsError) throw hintsError;

      setCurrentQuestion(question);
      setHints(hintsData.hints || []);
      setRevealedLevel(0);
      toast.success("Question submitted! Click to reveal hints one by one.");
      
    } catch (error: any) {
      toast.error(error.message || "Failed to submit question");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const revealNextHint = () => {
    if (revealedLevel < 3) {
      setRevealedLevel(revealedLevel + 1);
      
      // Update hints_used in question
      supabase
        .from('questions')
        .update({ hints_used: revealedLevel + 1 })
        .eq('id', currentQuestion.id)
        .then();
    }
  };

  const startNewQuestion = () => {
    setCurrentQuestion(null);
    setHints([]);
    setRevealedLevel(0);
    setQuestionText('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">Welcome, {profile.full_name}!</h2>
        <p className="text-muted-foreground">Grade {profile.grade} • Ask questions and learn with AI hints</p>
      </div>

      {!currentQuestion ? (
        <Card>
          <CardHeader>
            <CardTitle>Ask a Question</CardTitle>
            <CardDescription>Get AI-powered hints to solve it yourself (Focus: Grade 10 Math)</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitQuestion} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="question">Your Question</Label>
                <Textarea
                  id="question"
                  placeholder="Type your homework question here..."
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  required
                  rows={4}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Generating Hints...' : 'Get Hints'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your Question: {currentQuestion.subject}</CardTitle>
            <CardDescription>{currentQuestion.question_text}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {hints.slice(0, revealedLevel).map((hint, index) => (
              <div key={index} className="p-4 bg-secondary/20 rounded-lg border border-secondary">
                <div className="font-semibold text-primary mb-2">Hint {hint.level}:</div>
                <p>{hint.text}</p>
              </div>
            ))}

            {revealedLevel < 3 ? (
              <Button onClick={revealNextHint} className="w-full">
                Reveal Hint {revealedLevel + 1} of 3
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-primary/10 rounded-lg border border-primary">
                  <p className="text-center font-semibold">
                    💡 All hints revealed! Try solving it now.
                  </p>
                </div>
                <Button onClick={startNewQuestion} className="w-full" variant="outline">
                  Ask Another Question
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}