import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Sparkles, Send, Zap, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function QuickStartDemo() {
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [sessionId] = useState(() => `demo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const navigate = useNavigate();

  const handleDemo = async () => {
    if (!question.trim()) {
      toast.error("Please enter a question");
      return;
    }

    setLoading(true);
    try {
      // Update demo session
      const { data: sessionData } = await supabase
        .from("demo_sessions")
        .select("*")
        .eq("session_id", sessionId)
        .single();

      if (!sessionData) {
        await supabase.from("demo_sessions").insert({
          session_id: sessionId,
          questions_asked: 1,
        });
      } else {
        await supabase
          .from("demo_sessions")
          .update({
            questions_asked: sessionData.questions_asked + 1,
            last_activity_at: new Date().toISOString(),
          })
          .eq("session_id", sessionId);
      }

      // Call AI tutor (simplified demo version)
      const { data, error } = await supabase.functions.invoke("tutor-math", {
        body: {
          question: question,
          isDemo: true,
        },
      });

      if (error) throw error;

      setResponse(data.response || "Here's a hint to help you solve this problem...");
      setQuestionsAsked((prev) => prev + 1);
      setQuestion("");

      // Show conversion prompt after 2 questions
      if (questionsAsked + 1 >= 2) {
        setTimeout(() => {
          toast.success("🎉 Love it? Sign up to get 20 FREE questions!", {
            duration: 5000,
            action: {
              label: "Sign Up Free",
              onClick: () => navigate("/auth"),
            },
          });
        }, 2000);
      }
    } catch (error: any) {
      console.error("Demo error:", error);
      toast.error("Demo failed. Sign up for unlimited access!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Demo Badge */}
      <div className="flex items-center justify-center gap-2 text-primary">
        <Zap className="h-5 w-5 animate-pulse" />
        <span className="font-semibold">Try AI Tutor - No Signup Required!</span>
      </div>

      {/* Demo Interface */}
      <Card className="border-primary/30 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Ask Your First Question
            {questionsAsked > 0 && (
              <span className="text-sm text-muted-foreground ml-auto">
                {questionsAsked}/3 Demo Questions
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Try asking: Explain the Pythagorean theorem with an example"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="min-h-[100px] text-base"
            disabled={questionsAsked >= 3}
          />

          {questionsAsked >= 3 ? (
            <div className="space-y-3">
              <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 text-center">
                <p className="font-semibold text-lg mb-2">
                  🎉 Amazing! Ready for unlimited learning?
                </p>
                <p className="text-muted-foreground mb-4">
                  Sign up now and get 20 FREE questions to continue!
                </p>
              </div>
              <Button
                onClick={() => navigate("/auth")}
                className="w-full bg-gradient-to-r from-primary to-secondary"
                size="lg"
              >
                Sign Up Free - Get 20 Questions
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          ) : (
            <Button
              onClick={handleDemo}
              disabled={loading}
              className="w-full"
              size="lg"
            >
              {loading ? (
                "AI Tutor is thinking..."
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Get Instant Help (Free)
                </>
              )}
            </Button>
          )}

          {/* Response Display */}
          {response && (
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-primary font-semibold">
                <Sparkles className="h-4 w-4" />
                AI Tutor Response:
              </div>
              <p className="text-sm leading-relaxed">{response}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Demo Features */}
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="space-y-1">
          <div className="text-2xl font-bold text-primary">Instant</div>
          <div className="text-sm text-muted-foreground">AI Responses</div>
        </div>
        <div className="space-y-1">
          <div className="text-2xl font-bold text-primary">No Login</div>
          <div className="text-sm text-muted-foreground">Try Right Now</div>
        </div>
        <div className="space-y-1">
          <div className="text-2xl font-bold text-primary">100% Free</div>
          <div className="text-sm text-muted-foreground">Demo Access</div>
        </div>
      </div>
    </div>
  );
}
