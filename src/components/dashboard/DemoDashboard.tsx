import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Lock, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import QuickStartDemo from "@/components/landing/QuickStartDemo";

interface DemoDashboardProps {
  profile: any;
  onUpgrade: () => void;
}

export default function DemoDashboard({ profile, onUpgrade }: DemoDashboardProps) {
  const [questionsUsed, setQuestionsUsed] = useState(0);
  const DEMO_LIMIT = 3;

  useEffect(() => {
    loadDemoProgress();
  }, []);

  const loadDemoProgress = async () => {
    try {
      const { data, error } = await supabase
        .from('demo_sessions')
        .select('questions_asked')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        setQuestionsUsed(data.questions_asked || 0);
      }
    } catch (error: any) {
      console.error('Error loading demo progress:', error);
      // Silent failure - non-critical feature, use default value of 0
    }
  };

  const progressPercentage = (questionsUsed / DEMO_LIMIT) * 100;
  const questionsRemaining = DEMO_LIMIT - questionsUsed;

  return (
    <div className="space-y-6">
      {/* Demo Status Banner */}
      <Card className="border-primary/50 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Demo Mode - Free Trial
              </CardTitle>
              <CardDescription>
                {questionsRemaining > 0 
                  ? `${questionsRemaining} questions remaining in demo`
                  : 'Demo limit reached - upgrade to continue'}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="text-lg px-4 py-2">
              {questionsUsed}/{DEMO_LIMIT}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Progress value={progressPercentage} className="h-3 mb-4" />
          <Button onClick={onUpgrade} className="w-full" size="lg">
            Upgrade to Full Access
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>

      {/* Demo Interface */}
      {questionsRemaining > 0 ? (
        <QuickStartDemo />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Demo Questions Exhausted</CardTitle>
            <CardDescription>Upgrade to unlock unlimited questions and full features</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <h4 className="font-medium">Unlimited Questions</h4>
                  <p className="text-sm text-muted-foreground">Ask as many questions as you need</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <h4 className="font-medium">Personalized Learning</h4>
                  <p className="text-sm text-muted-foreground">Track your progress and get customized recommendations</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <h4 className="font-medium">Progress Tracking</h4>
                  <p className="text-sm text-muted-foreground">View detailed analytics and learning history</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <h4 className="font-medium">Advanced Features</h4>
                  <p className="text-sm text-muted-foreground">Practice tests, textbook integration, and more</p>
                </div>
              </div>
            </div>
            <Button onClick={onUpgrade} className="w-full" size="lg">
              Upgrade to Full Access
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}