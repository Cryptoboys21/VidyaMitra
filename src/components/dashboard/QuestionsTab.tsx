import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Upload, Image as ImageIcon, AlertCircle, MessageCircle, CheckCircle2, HelpCircle } from "lucide-react";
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
  learningMode: 'learning' | 'test';
  subscription: any;
  onTabChange: (tab: string) => void;
}

export default function QuestionsTab({
  profile,
  subjects,
  academicLevel,
  learningMode,
  subscription,
  onTabChange,
}: QuestionsTabProps) {
  const { t } = useTranslation();
  const [subject, setSubject] = useState('Math');
  const [questionText, setQuestionText] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [hints, setHints] = useState<any[]>([]);
  const [revealedLevel, setRevealedLevel] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [classificationWarning, setClassificationWarning] = useState<string | null>(null);
  const [currentTutor, setCurrentTutor] = useState<string>('');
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

  const uploadImage = async () => {
    if (!imageFile) return null;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', imageFile);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { toast.error("Please log in to upload images"); return null; }
      const { data, error } = await supabase.functions.invoke('upload-image-validated', {
        body: formData,
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      if (error) throw error;
      if (!data.success) { toast.error(data.error || 'Upload failed'); return null; }
      return data.path;
    } catch (error: any) {
      toast.error("Failed to upload image. Please try again.");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const loadHints = async () => {
    if (!currentQuestion) return;
    try {
      const { data, error } = await supabase
        .from('hints')
        .select('*')
        .eq('question_id', currentQuestion.id)
        .order('level', { ascending: true });
      if (error) throw error;
      setHints(data || []);
    } catch (error) {
      console.error('Error loading hints:', error);
    }
  };

  const handleSubmitQuestion = async () => {
    if (!subject || !questionText.trim()) {
      toast.error("Please select a subject and enter your question");
      return;
    }
    setLoading(true);
    setClassificationWarning(null);

    try {
      const { data: quotaCheck, error: quotaError } = await supabase.functions.invoke('check-quota', {
        body: { userId: profile.id }
      });
      if (quotaError) { toast.error("Failed to verify quota."); setLoading(false); return; }
      if (!quotaCheck.allowed) {
        toast.error(`Question limit reached!`);
        setLoading(false);
        onTabChange('upgrade');
        return;
      }

      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImage();
        if (!imageUrl) { setLoading(false); return; }
      }

      const { data: classificationData, error: classificationError } = await supabase.functions.invoke('classify-question', {
        body: { questionText, selectedSubject: subject, academicLevel }
      });
      if (classificationError) throw classificationError;
      if (classificationData.warning) setClassificationWarning(classificationData.warning);

      const detectedSubject = classificationData.detected_subject || subject;
      const recommendedTutor = classificationData.tutor_recommendation || detectedSubject;
      const tutorFunctionName = `tutor-${recommendedTutor.toLowerCase().replace(/\s+/g, '-')}`;

      if (classificationData.needs_redirection && classificationData.redirection_message) {
        toast.info(classificationData.redirection_message, { duration: 5000 });
      }

      const { data: questionData, error: questionError } = await supabase
        .from('questions')
        .insert({
          student_id: profile.id,
          subject: detectedSubject,
          question_text: questionText,
          image_url: imageUrl,
          academic_level: academicLevel,
          detected_topic: classificationData.topic,
          difficulty_level: classificationData.difficulty,
          tutor_type: tutorFunctionName
        })
        .select()
        .single();
      if (questionError) throw questionError;

      try {
        const { data, error: tutorError } = await supabase.functions.invoke(tutorFunctionName, {
          body: {
            questionId: questionData.id,
            questionText,
            topic: classificationData.topic,
            academicLevel,
            imageUrl,
            conversationId: null,
            userMessage: null
          }
        });
        if (tutorError) throw tutorError;
      } catch (error) {
        try { await supabase.functions.invoke('rollback-question'); } catch {}
        throw error;
      }

      setCurrentQuestion(questionData);
      toast.success("Tutor is ready to teach! Open the chat to learn.");
      setRevealedLevel(0);
      setAnswerVerified(false);
      setShowChat(true);
      loadHints();
    } catch (error: any) {
      toast.error(error.message || "Failed to submit question.");
    } finally {
      setLoading(false);
    }
  };

  const revealNextHint = () => {
    if (revealedLevel < hints.length) {
      setRevealedLevel(prev => prev + 1);
      toast.success(`Hint ${revealedLevel + 1} revealed!`);
    }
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

  const handleExamModeSelect = (examType: string, tutorType: string) => {
    setCurrentTutor(tutorType);
    setShowExamMode(false);
    toast.success(`${examType} mode activated!`);
  };

  const getTutorName = (tutorType: string) => {
    const tutorNames: Record<string, string> = {
      'tutor-math': 'Prof. Akash',
      'tutor-physics': 'Dr. Priya Sharma',
      'tutor-chemistry': 'Prof. Rajesh Kumar',
      'tutor-biology': 'Dr. Meera Patel',
      'tutor-computer-science': 'Arjun Singh',
      'tutor-english': 'Prof. Sarah Williams',
      'tutor-hindi': 'Prof. Ravi Sharma',
      'tutor-history': 'Prof. Arjun Desai',
      'tutor-geography': 'Dr. Kavita Nair',
      'tutor-economics': 'Prof. Vikram Malhotra',
    };
    return tutorNames[tutorType] || 'Your Tutor';
  };

  if (!currentQuestion) {
    return (
      <Card variant="glass" className="shadow-lg">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-3 text-2xl">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-secondary/10">
              <HelpCircle className="w-6 h-6 text-primary" />
            </div>
            {t('dashboard.askYourQuestion')}
          </CardTitle>
          <CardDescription className="text-base">
            {learningMode === 'learning' ? t('dashboard.askQuestionDesc') : t('dashboard.askQuestionDescTest')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!currentTutor && !showExamMode ? (
            <>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="subject">{t('dashboard.subject')}</Label>
                  <Select value={subject} onValueChange={setSubject}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {subjects.map(s => (
                        <SelectItem key={s} value={s}>{t(`subjects.${s}`)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t('dashboard.chooseYourTutor')}</Label>
                <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {subjects.map(s => (
                    <TutorCard key={s} subject={s} isSelected={subject === s} onClick={() => setSubject(s)} />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Button onClick={() => setCurrentTutor(subject)} disabled={!subject} className="w-full" size="lg">
                  {t('dashboard.continueWithTutor').replace('{subject}', t(`subjects.${subject}`))}
                </Button>
                {(profile.grade >= 11 || ['college', 'professional', 'competitive_exam', 'competitive-exam'].includes(profile.education_level)) && (
                  <>
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">{t('dashboard.or')}</span>
                      </div>
                    </div>
                    <Button onClick={() => setShowExamMode(true)} variant="outline" className="w-full">
                      {t('dashboard.chooseExamMode')}
                    </Button>
                  </>
                )}
              </div>
            </>
          ) : showExamMode ? (
            <>
              <Button variant="ghost" onClick={() => setShowExamMode(false)} className="mb-4">
                {t('dashboard.backToTutorSelection')}
              </Button>
              <ExamModeSelector onSelectMode={handleExamModeSelect} subject={subject} />
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => { setCurrentTutor(''); setShowExamMode(false); }} className="mb-4">
                {t('dashboard.changeTutor')}
              </Button>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="question">{t('dashboard.yourQuestion')}</Label>
                  <Textarea
                    id="question"
                    placeholder={t('dashboard.questionPlaceholder')}
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    className="min-h-[120px]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="image-upload">{t('dashboard.uploadImage')}</Label>
                  <div className="flex items-center gap-2">
                    <Input id="image-upload" type="file" accept="image/*" onChange={handleImageSelect} disabled={uploading || loading} />
                    <Button variant="outline" size="icon" onClick={() => document.getElementById('image-upload')?.click()} disabled={uploading || loading}>
                      <ImageIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {imagePreview && (
                  <div className="border rounded-lg p-4">
                    <img src={imagePreview} alt="Preview" className="max-h-48 mx-auto" />
                  </div>
                )}
                {classificationWarning && (
                  <Alert><AlertCircle className="w-4 h-4" /><AlertDescription>{classificationWarning}</AlertDescription></Alert>
                )}
                <Button onClick={handleSubmitQuestion} disabled={loading || uploading || !questionText.trim()} className="w-full">
                  {loading ? t('dashboard.processing') : learningMode === 'learning' ? t('dashboard.startLearningSession') : t('dashboard.submitQuestion')}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle>Your Question</CardTitle>
              <Badge variant="secondary" className="mt-2">{currentQuestion.subject}</Badge>
            </div>
            <Button variant="outline" size="sm" onClick={startNewQuestion}>Ask New Question</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm">{currentQuestion.question_text}</p>
          {currentQuestion.image_url && (
            <img src={currentQuestion.image_url} alt="Question" className="max-w-full rounded-lg border" />
          )}
        </CardContent>
      </Card>

      {!showChat && learningMode === 'test' && (
        <TestModeInterface questionId={currentQuestion.id} onRequestHints={loadHints} onAskTutor={() => setShowChat(true)} />
      )}

      {!showChat && learningMode === 'learning' && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>💡 Teaching with {getTutorName(currentQuestion.tutor_type)}</span>
                <Badge variant="secondary">{currentQuestion.subject}</Badge>
              </CardTitle>
              <CardDescription>
                Reveal hints progressively ({revealedHints.length}/{hints.length})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {revealedHints.map((hint, index) => (
                <div key={hint.id} className="p-4 bg-secondary/20 rounded-lg">
                  <div className="flex items-start gap-2">
                    <Badge variant="outline">Hint {index + 1}</Badge>
                    <p className="text-sm flex-1">{hint.hint_text}</p>
                  </div>
                </div>
              ))}
              {revealedLevel < hints.length ? (
                <Button onClick={revealNextHint} variant="outline" className="w-full">Reveal Next Hint</Button>
              ) : (
                <Alert className="bg-success/10">
                  <CheckCircle2 className="w-4 h-4" />
                  <AlertDescription>All hints revealed! Chat with the tutor or verify your answer.</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {revealedLevel === hints.length && !answerVerified && (
            <AnswerVerification
              questionId={currentQuestion.id}
              questionText={currentQuestion.question_text}
              subject={currentQuestion.subject}
              topic={currentQuestion.detected_topic}
              onVerified={() => setAnswerVerified(true)}
            />
          )}

          {revealedLevel >= 3 && (
            <div className="flex gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={() => setShowChat(true)} className="flex-1" variant="default">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Chat with Tutor
                  </Button>
                </TooltipTrigger>
              </Tooltip>
            </div>
          )}
        </>
      )}

      {showChat && (
        <ErrorBoundary>
          <TutorChat
            questionId={currentQuestion.id}
            tutorType={currentQuestion.tutor_type}
            tutorName={`${currentQuestion.subject} Tutor`}
            topic={currentQuestion.detected_topic || currentQuestion.subject}
            academicLevel={currentQuestion.academic_level}
            onClose={() => setShowChat(false)}
          />
        </ErrorBoundary>
      )}
    </div>
  );
}
