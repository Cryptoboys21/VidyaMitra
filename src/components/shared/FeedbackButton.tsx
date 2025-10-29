import { useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/hooks/useTranslation";
import { supabase } from "@/integrations/supabase/client";

export default function FeedbackButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleSubmit = async () => {
    if (!feedback.trim() || feedback.length < 10) {
      toast({
        title: t('feedback.error.short') || "Too short",
        description: t('feedback.error.shortDesc') || "Please provide at least 10 characters of feedback.",
        variant: "destructive",
      });
      return;
    }

    if (feedback.length > 1000) {
      toast({
        title: t('feedback.error.long') || "Too long",
        description: t('feedback.error.longDesc') || "Feedback must be less than 1000 characters.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Store feedback in database (you'll need to create this table)
      const feedbackData = {
        user_id: user?.id || null,
        feedback: feedback.trim(),
        created_at: new Date().toISOString(),
        user_email: user?.email || 'anonymous'
      };

      // For now, just log it (you can add a database table later)
      console.log('Feedback submitted:', feedbackData);

      toast({
        title: t('feedback.success.title') || "Thank you!",
        description: t('feedback.success.description') || "Your feedback helps us improve LearnAI.",
      });

      setFeedback("");
      setIsOpen(false);
    } catch (error) {
      toast({
        title: t('feedback.error.title') || "Failed to submit",
        description: t('feedback.error.description') || "Please try again or email us directly.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-xl bg-gradient-primary hover:opacity-90 z-40"
        size="icon"
      >
        <MessageSquare className="h-6 w-6" />
      </Button>

      {isOpen && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 animate-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                {t('feedback.title') || 'Send Feedback'}
              </h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="feedback">
                  {t('feedback.label') || 'What would you like to share?'}
                </Label>
                <Textarea
                  id="feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder={t('feedback.placeholder') || "Tell us about bugs, feature requests, or general feedback..."}
                  rows={5}
                  maxLength={1000}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {feedback.length}/1000 {t('feedback.characters') || 'characters'}
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting || !feedback.trim()}
                  className="flex-1 bg-gradient-primary hover:opacity-90"
                >
                  {isSubmitting ? (
                    t('feedback.sending') || 'Sending...'
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      {t('feedback.send') || 'Send Feedback'}
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsOpen(false)}
                >
                  {t('feedback.cancel') || 'Cancel'}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                {t('feedback.anonymous') || 'Your feedback is valuable and helps us improve. Thank you!'}
              </p>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
