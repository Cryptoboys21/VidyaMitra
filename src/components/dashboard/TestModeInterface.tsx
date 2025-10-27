import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lock, Unlock, AlertTriangle, TrendingDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface TestModeInterfaceProps {
  questionId: string;
  onRequestHints: () => void;
  onAskTutor: () => void;
}

export default function TestModeInterface({ questionId, onRequestHints, onAskTutor }: TestModeInterfaceProps) {
  const [hints, setHints] = useState<any[]>([]);
  const [revealedLevel, setRevealedLevel] = useState(0);
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState(10); // Base score
  const [hintsUsed, setHintsUsed] = useState(0);

  const hintPenalties = [
    { level: 1, penalty: 1, description: "Concept reminder" },
    { level: 2, penalty: 2, description: "Step direction" },
    { level: 3, penalty: 3, description: "Worked example" },
  ];

  const requestHints = async () => {
    if (hints.length > 0) return; // Already have hints
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-progressive-hints', {
        body: { questionId }
      });

      if (error) throw error;
      
      setHints(data.hints);
      toast.success('Hints generated! Reveal them carefully - each hint reduces your score.');
    } catch (error: any) {
      toast.error('Failed to generate hints: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const revealHint = (level: number) => {
    setRevealedLevel(level);
    setHintsUsed(level);
    const penalty = hintPenalties.slice(0, level).reduce((sum, h) => sum + h.penalty, 0);
    setScore(10 - penalty);
  };

  const askTutorDirectly = () => {
    setScore(5); // 50% penalty for full tutor help
    onAskTutor();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Test Mode - Score Tracking</CardTitle>
              <CardDescription>
                Each hint reduces your score. Choose wisely!
              </CardDescription>
            </div>
            <Badge variant={score >= 7 ? "default" : score >= 4 ? "secondary" : "destructive"} className="text-lg px-4 py-2">
              Score: {score}/10
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {hints.length === 0 ? (
            <div className="text-center py-8 space-y-4">
              <p className="text-muted-foreground">
                You can request progressive hints or ask the AI tutor directly.
              </p>
              <div className="flex gap-4 justify-center">
                <Button onClick={requestHints} disabled={loading}>
                  {loading ? 'Generating...' : '💡 Request Hints (-10% to -30%)'}
                </Button>
                <Button onClick={askTutorDirectly} variant="outline">
                  💬 Ask Tutor Directly (-50%)
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {hints.map((hint, index) => {
                const hintLevel = index + 1;
                const isRevealed = revealedLevel >= hintLevel;
                const penalty = hintPenalties[index];

                return (
                  <Card key={hintLevel} className={isRevealed ? "border-primary" : "border-muted"}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isRevealed ? (
                            <Unlock className="w-4 h-4 text-primary" />
                          ) : (
                            <Lock className="w-4 h-4 text-muted-foreground" />
                          )}
                          <CardTitle className="text-base">
                            Hint {hintLevel}: {penalty.description}
                          </CardTitle>
                        </div>
                        <Badge variant="outline" className="gap-1">
                          <TrendingDown className="w-3 h-3" />
                          -{penalty.penalty} point{penalty.penalty > 1 ? 's' : ''}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {isRevealed ? (
                        <p className="text-sm">{hint.hint_text}</p>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            Click to reveal this hint (reduces score by {penalty.penalty} point{penalty.penalty > 1 ? 's' : ''})
                          </p>
                          <Button 
                            onClick={() => revealHint(hintLevel)} 
                            size="sm" 
                            variant="outline"
                            disabled={revealedLevel > 0 && revealedLevel !== hintLevel - 1}
                          >
                            Reveal Hint {hintLevel}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}

              {revealedLevel === 3 && (
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    All hints revealed. Still need help? You can ask the AI tutor directly for a full explanation (additional -2 points).
                  </AlertDescription>
                  <Button onClick={askTutorDirectly} size="sm" className="mt-2">
                    Ask Tutor for Full Explanation
                  </Button>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}