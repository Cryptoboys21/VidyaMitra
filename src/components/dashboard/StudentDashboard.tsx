import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, Image as ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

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
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [uploading, setUploading] = useState(false);

  const subjects = ['Math', 'Physics', 'Chemistry', 'Biology'];

  useEffect(() => {
    loadSubscription();
  }, []);

  useEffect(() => {
    if (currentQuestion) {
      loadHints();
    }
  }, [currentQuestion]);

  const loadSubscription = async () => {
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (error) throw error;
      setSubscription(data);
    } catch (error) {
      console.error('Error loading subscription:', error);
    }
  };

  const loadHints = async () => {
    try {
      const { data, error } = await supabase
        .from('hints')
        .select('*')
        .eq('question_id', currentQuestion.id)
        .order('level', { ascending: true });

      if (error) throw error;
      setHints(data || []);

      // Generate signed URL for image if present
      if (currentQuestion.image_url) {
        const { data: signedUrlData } = await supabase.storage
          .from('question-images')
          .createSignedUrl(currentQuestion.image_url, 3600); // Valid for 1 hour

        if (signedUrlData?.signedUrl) {
          setCurrentQuestion({ ...currentQuestion, image_url: signedUrlData.signedUrl });
        }
      }
    } catch (error) {
      console.error('Error loading hints:', error);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be less than 5MB');
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadImage = async (questionId: string): Promise<string | null> => {
    if (!imageFile) return null;

    setUploading(true);
    try {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${profile.id}/${questionId}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('question-images')
        .upload(fileName, imageFile);

      if (uploadError) throw uploadError;

      // Return only the path, not the full URL
      return fileName;
    } catch (error: any) {
      toast.error('Failed to upload image');
      console.error(error);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create question first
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

      // Upload image if provided
      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImage(question.id);
        if (imageUrl) {
          await supabase
            .from('questions')
            .update({ image_url: imageUrl })
            .eq('id', question.id);
        }
      }

      // Generate hints
      const { data: hintsData, error: hintsError } = await supabase.functions.invoke('generate-hints', {
        body: {
          questionId: question.id,
          questionText,
          subject,
          imageUrl
        }
      });

      if (hintsError) {
        if (hintsError.message.includes('Daily question limit')) {
          toast.error('Daily question limit reached! Upgrade to ask more questions.');
          loadSubscription(); // Refresh subscription data
          return;
        }
        throw hintsError;
      }

      // Track activity
      await supabase.functions.invoke('track-student-activity', {
        body: {
          question_id: question.id,
          subject,
          hints_used: 0,
          time_spent_minutes: 1
        }
      });

      setCurrentQuestion(question);
      setRevealedLevel(0);
      toast.success("Question submitted! Click to reveal hints one by one.");
      loadSubscription(); // Refresh quota
      
    } catch (error: any) {
      toast.error(error.message || "Failed to submit question");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const revealNextHint = async () => {
    if (revealedLevel < 3) {
      const newLevel = revealedLevel + 1;
      setRevealedLevel(newLevel);
      
      // Update hints_used in question
      await supabase
        .from('questions')
        .update({ hints_used: newLevel })
        .eq('id', currentQuestion.id);

      // Track hint usage
      await supabase.functions.invoke('track-student-activity', {
        body: {
          question_id: currentQuestion.id,
          subject: currentQuestion.subject,
          hints_used: 1,
          time_spent_minutes: 0
        }
      });
    }
  };

  const startNewQuestion = () => {
    setCurrentQuestion(null);
    setHints([]);
    setRevealedLevel(0);
    setQuestionText('');
    setImageFile(null);
    setImagePreview(null);
  };

  const getQuotaBadgeColor = () => {
    if (!subscription) return 'secondary';
    const percentage = (subscription.questions_used / subscription.questions_limit) * 100;
    if (percentage >= 90) return 'destructive';
    if (percentage >= 70) return 'default';
    return 'secondary';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold mb-2">Welcome, {profile.full_name}!</h2>
          <p className="text-muted-foreground">Grade {profile.grade} • Ask questions and learn with AI hints</p>
        </div>
        {subscription && (
          <Badge variant={getQuotaBadgeColor() as any} className="text-sm">
            {subscription.questions_limit - subscription.questions_used} questions left today
          </Badge>
        )}
      </div>

      {!currentQuestion ? (
        <Card>
          <CardHeader>
            <CardTitle>Ask a Question</CardTitle>
            <CardDescription>Get AI-powered hints to solve it yourself</CardDescription>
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

              <div className="space-y-2">
                <Label htmlFor="image">Upload Image (Optional)</Label>
                <div className="flex items-center gap-4">
                  <Input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('image')?.click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {imageFile ? 'Change Image' : 'Upload Image'}
                  </Button>
                  {imageFile && (
                    <span className="text-sm text-muted-foreground flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      {imageFile.name}
                    </span>
                  )}
                </div>
                {imagePreview && (
                  <div className="mt-2">
                    <img 
                      src={imagePreview} 
                      alt="Preview" 
                      className="max-w-xs rounded-lg border"
                    />
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={loading || uploading}>
                {loading ? 'Generating Hints...' : uploading ? 'Uploading Image...' : 'Get Hints'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your Question: {currentQuestion.subject}</CardTitle>
            <CardDescription>{currentQuestion.question_text}</CardDescription>
            {currentQuestion.image_url && (
              <img 
                src={currentQuestion.image_url} 
                alt="Question" 
                className="mt-4 max-w-md rounded-lg border"
              />
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {hints.slice(0, revealedLevel).map((hint, index) => (
              <div key={hint.id} className="p-4 bg-secondary/20 rounded-lg border border-secondary">
                <div className="font-semibold text-primary mb-2">Hint {hint.level}:</div>
                <p>{hint.hint_text}</p>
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