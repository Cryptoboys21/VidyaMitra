import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Upload, Image as ImageIcon, AlertCircle, MessageCircle, CheckCircle2, HelpCircle, X } from "lucide-react";
import TutorCard from "./TutorCard";
import TutorChat from "./TutorChat";
import ErrorBoundary from "@/components/ErrorBoundary";
import AnswerVerification from "./AnswerVerification";
import ExamModeSelector from "./ExamModeSelector";
import TestModeInterface from "./TestModeInterface";
import { useTranslation } from "@/hooks/useTranslation";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface QuestionsTabProps {
  profile: any;
  subjects: string[];
  academicLevel: string;
  subscription: any;
  learningMode: 'learning' | 'test';
}

export default function QuestionsTab({ profile, subjects, academicLevel, subscription, learningMode }: QuestionsTabProps) {
  const { t } = useTranslation();
  const [subject, setSubject] = useState(subjects[0] || 'Math');
  const [questionText, setQuestionText] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [hints, setHints] = useState<any[]>([]);
  const [revealedLevel, setRevealedLevel] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [classificationWarning, setClassificationWarning] = useState<string | null>(null);
  const [currentTutor, setCurrentTutor] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showExamMode, setShowExamMode] = useState(false);
  const [answerVerified, setAnswerVerified] = useState(false);

  const revealedHints = hints.slice(0, revealedLevel);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const startNewQuestion = () => {
    setCurrentQuestion(null);
    setQuestionText('');
    setImageFile(null);
    setImagePreview(null);
    setHints([]);
    setRevealedLevel(0);
    setClassificationWarning(null);
    setShowChat(false);
    setCurrentTutor('');
    setShowExamMode(false);
    setAnswerVerified(false);
  };

  const revealNextHint = () => {
    if (revealedLevel < hints.length) {
      setRevealedLevel(prev => prev + 1);
      toast.success(`Hint ${revealedLevel + 1} revealed!`);
    }
  };

  const handleSubmitQuestion = async () => {
    if (!questionText && !imageFile) {
      toast.error("Please enter a question or upload an image");
      return;
    }
    setLoading(true);
    try {
      // Simulate API call to process question
      await new Promise(resolve => setTimeout(resolve, 1500));
      setCurrentQuestion({
        id: 'temp-id',
        tutor_type: `tutor-${subject.toLowerCase().replace(/\s+/g, '-')}`,
        tutor_name: 'Vidya Tutor',
        detected_topic: subject
      });
      setHints([
        { id: 1, text: "Think about the fundamental principles involved." },
        { id: 2, text: "Try breaking the problem into smaller steps." }
      ]);
      toast.success("Question processed successfully!");
    } catch (error) {
      toast.error("Failed to process question");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {showChat && currentQuestion && (
        <ErrorBoundary>
          <TutorChat
            questionId={currentQuestion.id}
            tutorType={currentQuestion.tutor_type}
            tutorName={currentQuestion.tutor_name}
            topic={currentQuestion.detected_topic}
            academicLevel={academicLevel}
            studentName={profile.full_name}
            onClose={() => setShowChat(false)}
          />
        </ErrorBoundary>
      )}

      {!currentQuestion ? (
        <Card>
          <CardHeader>
            <CardTitle>Ask a Question</CardTitle>
            <CardDescription>Enter your question or upload an image to get started.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Your Question</Label>
              <Textarea 
                value={questionText} 
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Type your question here..."
                className="min-h-[100px]"
              />
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" className="relative">
                <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImageSelect} />
                <ImageIcon className="h-4 w-4 mr-2" />
                Upload Image
              </Button>
              {imageFile && <span className="text-sm text-muted-foreground">{imageFile.name}</span>}
            </div>
            <Button className="w-full" onClick={handleSubmitQuestion} disabled={loading}>
              {loading ? "Processing..." : "Submit Question"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Question Analysis</CardTitle>
              <Button variant="ghost" size="sm" onClick={startNewQuestion}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-lg">{questionText || "Image-based question"}</p>
              <div className="flex gap-2">
                <Button onClick={() => setShowChat(true)}>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Chat with Tutor
                </Button>
                <Button variant="secondary" onClick={revealNextHint} disabled={revealedLevel >= hints.length}>
                  <HelpCircle className="h-4 w-4 mr-2" />
                  Reveal Hint ({revealedLevel}/{hints.length})
                </Button>
              </div>
              {revealedHints.map((hint, i) => (
                <Alert key={hint.id}>
                  <AlertDescription>Hint {i + 1}: {hint.text}</AlertDescription>
                </Alert>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
