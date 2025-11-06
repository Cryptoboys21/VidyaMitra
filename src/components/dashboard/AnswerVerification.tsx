import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Loader2, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AnswerVerificationProps {
  questionId: string;
  questionText: string;
  subject: string;
  topic: string;
  onVerified: (isCorrect: boolean) => void;
}

export default function AnswerVerification({ 
  questionId, 
  questionText, 
  subject, 
  topic,
  onVerified 
}: AnswerVerificationProps) {
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [verification, setVerification] = useState<any>(null);

  const handleVerify = async () => {
    if (!answer.trim()) {
      toast.error('Please enter your answer');
      return;
    }

    if (answer.length > 2000) {
      toast.error('Answer is too long (max 2000 characters)');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('verify-answer', {
        body: {
          questionId,
          studentAnswer: answer.trim(),
          questionText,
          subject,
          topic
        }
      });

      if (error) throw error;

      setVerification(data);
      onVerified(data.is_correct);
      
      if (data.is_correct) {
        toast.success(data.message || 'Correct answer!');
      } else {
        toast.info(data.message || 'Check the feedback to improve');
      }

    } catch (error: any) {
      toast.error(error.message || 'Failed to verify answer');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleTryAgain = () => {
    setAnswer('');
    setVerification(null);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5" />
          Submit Your Answer
        </CardTitle>
        <CardDescription>
          Show your work and reasoning. The AI tutor will verify your understanding.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!verification ? (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="answer">Your Answer</Label>
                <span className="text-xs text-muted-foreground">
                  {answer.length}/2000 characters
                </span>
              </div>
              <Textarea
                id="answer"
                placeholder="Explain your solution step-by-step. Show your work and reasoning..."
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={6}
                disabled={loading}
                className="resize-none"
                maxLength={2000}
              />
            </div>

            <Button 
              onClick={handleVerify} 
              disabled={!answer.trim() || loading}
              className="w-full"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying Your Answer...
                </>
              ) : (
                'Verify My Answer'
              )}
            </Button>

            <Alert>
              <AlertDescription className="text-xs">
                💡 Tip: Explain your thinking process, not just the final answer. Show formulas, steps, and reasoning.
              </AlertDescription>
            </Alert>
          </>
        ) : (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg border-2 ${
              verification.is_correct 
                ? 'bg-green-50 border-green-500 dark:bg-green-950/20' 
                : 'bg-orange-50 border-orange-500 dark:bg-orange-950/20'
            }`}>
              <div className="flex items-start gap-3">
                {verification.is_correct ? (
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                ) : (
                  <XCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
                )}
                <div className="flex-1">
                  <h4 className="font-semibold mb-2">
                    {verification.is_correct ? 'Correct! 🎉' : 'Not Quite Right 💡'}
                  </h4>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {verification.feedback}
                  </p>
                </div>
              </div>
            </div>

            {verification.strengths && verification.strengths.length > 0 && (
              <div className="p-3 bg-secondary/20 rounded-lg">
                <h5 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  What You Did Well:
                </h5>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {verification.strengths.map((strength: string, idx: number) => (
                    <li key={idx}>{strength}</li>
                  ))}
                </ul>
              </div>
            )}

            {verification.improvements && verification.improvements.length > 0 && (
              <div className="p-3 bg-secondary/20 rounded-lg">
                <h5 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-orange-600" />
                  Areas to Improve:
                </h5>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {verification.improvements.map((improvement: string, idx: number) => (
                    <li key={idx}>{improvement}</li>
                  ))}
                </ul>
              </div>
            )}

            {verification.confidence_level && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={verification.confidence_level === 'high' ? 'default' : verification.confidence_level === 'medium' ? 'secondary' : 'outline'}>
                    Confidence: {verification.confidence_level}
                  </Badge>
                  
                  {verification.verification_method && (
                    <Badge variant="outline" className="text-xs">
                      {verification.verification_method.replace(/_/g, ' ')}
                    </Badge>
                  )}
                  
                  {verification.needs_review && (
                    <Badge variant="destructive" className="text-xs">
                      Flagged for expert review
                    </Badge>
                  )}
                </div>
                
                {verification.transparency && (
                  <div className="text-xs text-muted-foreground space-y-1 p-2 bg-muted/30 rounded">
                    <div>Method: {verification.transparency.method}</div>
                    {verification.transparency.similarity_score && (
                      <div>Similarity: {verification.transparency.similarity_score}</div>
                    )}
                    {verification.transparency.ai_accuracy && (
                      <div>AI Accuracy: {verification.transparency.ai_accuracy}</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {!verification.is_correct && (
              <Button onClick={handleTryAgain} variant="outline" className="w-full">
                Try Again
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
