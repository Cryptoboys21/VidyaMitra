import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  Lightbulb, 
  Target, 
  BookOpen, 
  MessageCircle, 
  TrendingUp,
  CheckCircle2,
  ArrowRight
} from "lucide-react";

interface OnboardingFlowProps {
  profile: any;
  onComplete: () => void;
}

const steps = [
  {
    title: "Welcome to LearnAI",
    description: "Your personal AI-powered learning companion",
    icon: Lightbulb,
    content: "LearnAI helps you master concepts through guided learning, not just answers. Our AI tutors use the Socratic method to develop your critical thinking skills."
  },
  {
    title: "Progressive Topic Unlocking",
    description: "Learn at your own pace",
    icon: Target,
    content: "Complete tests to unlock new topics. Each topic builds on previous knowledge, ensuring you have a solid foundation before advancing."
  },
  {
    title: "Three-Hint System",
    description: "Think before getting answers",
    icon: BookOpen,
    content: "For every question, you'll get three progressive hints. Try solving with minimal help to build problem-solving skills. After using all hints, you can chat with an AI tutor."
  },
  {
    title: "Socratic Dialogue",
    description: "Deep understanding through conversation",
    icon: MessageCircle,
    content: "Our AI tutors don't give direct answers. Instead, they ask guiding questions to help you discover solutions yourself, building lasting understanding."
  },
  {
    title: "Track Your Progress",
    description: "See how you're improving",
    icon: TrendingUp,
    content: "Monitor your mastery levels, practice test scores, and learning patterns. Parents can receive daily reports to stay informed about your progress."
  }
];

export default function OnboardingFlow({ profile, onComplete }: OnboardingFlowProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const progress = ((currentStep + 1) / steps.length) * 100;
  const step = steps[currentStep];
  const Icon = step.icon;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = async () => {
    try {
      // Mark onboarding as complete in profile
      const { error } = await supabase
        .from('profiles')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', profile.id);

      if (error) throw error;
      
      toast.success("Welcome aboard! Let's start learning 🚀");
      onComplete();
    } catch (error: any) {
      console.error('Error completing onboarding:', error);
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error('Network error saving onboarding progress. Please check your connection.');
      } else if (error.message?.includes('authenticated')) {
        toast.error('Session expired. Please log in again to continue.');
      } else {
        toast.error('Failed to save onboarding progress. You can still continue using the app.');
      }
      
      // Continue anyway - onboarding progress is not critical
      onComplete();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/5 to-primary/5 p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between mb-4">
            <Badge variant="secondary">
              Step {currentStep + 1} of {steps.length}
            </Badge>
            <Button variant="ghost" size="sm" onClick={handleSkip}>
              Skip Tutorial
            </Button>
          </div>
          <Progress value={progress} className="mb-4" />
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary/10 rounded-lg">
              <Icon className="w-6 h-6 text-primary" />
            </div>
            <div>
              <CardTitle>{step.title}</CardTitle>
              <CardDescription>{step.description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="prose prose-sm max-w-none">
            <p className="text-base leading-relaxed">{step.content}</p>
          </div>

          {currentStep === 0 && (
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-secondary/20 rounded-lg text-center">
                <div className="text-3xl font-bold text-primary">3</div>
                <div className="text-sm text-muted-foreground">Progressive Hints</div>
              </div>
              <div className="p-4 bg-secondary/20 rounded-lg text-center">
                <div className="text-3xl font-bold text-primary">∞</div>
                <div className="text-sm text-muted-foreground">Unlimited Practice</div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-2 p-4 bg-secondary/10 rounded-lg">
              <div className="flex items-start gap-2">
                <Badge variant="outline">Hint 1</Badge>
                <p className="text-sm">Gentle nudge in the right direction</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline">Hint 2</Badge>
                <p className="text-sm">More specific guidance on approach</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline">Hint 3</Badge>
                <p className="text-sm">Detailed explanation with steps</p>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-4">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
            >
              Previous
            </Button>
            <Button onClick={handleNext}>
              {currentStep === steps.length - 1 ? (
                <>
                  Get Started
                  <CheckCircle2 className="ml-2 w-4 h-4" />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
