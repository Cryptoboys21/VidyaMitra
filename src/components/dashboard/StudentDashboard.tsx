import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, Image as ImageIcon, AlertCircle, MessageCircle, Map, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import TutorCard from "./TutorCard";
import TutorChat from "./TutorChat";
import CurriculumRoadmap from "./CurriculumRoadmap";
import AnswerVerification from "./AnswerVerification";
import ExamModeSelector from "./ExamModeSelector";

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
  const [academicLevel, setAcademicLevel] = useState('high-school');
  const [classificationWarning, setClassificationWarning] = useState<string | null>(null);
  const [currentTutor, setCurrentTutor] = useState<string>('');
  const [showChat, setShowChat] = useState(false);
  const [activeTab, setActiveTab] = useState('questions');
  const [showExamMode, setShowExamMode] = useState(false);
  const [answerVerified, setAnswerVerified] = useState(false);

  const subjects = ['Math', 'Physics', 'Chemistry', 'Biology', 'Computer Science'];
  const academicLevels = [
    { value: 'K-5', label: 'Elementary (K-5)' },
    { value: 'middle-school', label: 'Middle School (6-8)' },
    { value: 'high-school', label: 'High School (9-12)' },
    { value: 'college', label: 'College/University' },
    { value: 'competitive-exam', label: 'Competitive Exams (JEE/NEET/UPSC)' },
    { value: 'professional', label: 'Professional (MBA/CA/Law)' }
  ];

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
    setClassificationWarning(null);

    try {
      // Step 1: Classify the question
      const { data: classificationData, error: classifyError } = await supabase.functions.invoke('classify-question', {
        body: {
          questionText,
          subject
        }
      });

      if (classifyError) throw classifyError;

      const classification = classificationData;

      // Check if question is appropriate
      if (!classification.is_appropriate) {
        toast.error("Question content is not appropriate for this platform.");
        setLoading(false);
        return;
      }

      // Warn if off-topic but allow to continue
      if (classification.needs_redirection) {
        setClassificationWarning(classification.redirection_message || 
          `This seems like a ${classification.detected_subject} question. For best results, switch to the ${classification.detected_subject} tutor.`
        );
        // Give user 3 seconds to see warning before proceeding
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

      // Step 2: Create question in database
      const { data: question, error: questionError } = await supabase
        .from('questions')
        .insert({
          student_id: profile.id,
          subject,
          question_text: questionText,
          status: 'active',
          tutor_type: classification.tutor_recommendation,
          academic_level: academicLevel,
          detected_topic: classification.topic
        })
        .select()
        .single();

      if (questionError) throw questionError;

      // Step 3: Upload image if provided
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

      // Step 4: Route to specialized tutor
      const tutorFunction = `tutor-${classification.tutor_recommendation}`;
      const { data: hintsData, error: hintsError } = await supabase.functions.invoke(tutorFunction, {
        body: {
          questionId: question.id,
          questionText,
          topic: classification.topic,
          academicLevel: academicLevel,
          imageUrl
        }
      });

      if (hintsError) {
        if (hintsError.message?.includes('Daily question limit')) {
          toast.error('Daily question limit reached! Upgrade to ask more questions.');
          loadSubscription();
          return;
        }
        throw hintsError;
      }

      // Step 5: Track activity
      await supabase.functions.invoke('track-student-activity', {
        body: {
          question_id: question.id,
          subject,
          hints_used: 0,
          time_spent_minutes: 1
        }
      });

      setCurrentQuestion(question);
      setCurrentTutor(hintsData.tutor || classification.tutor_recommendation);
      setRevealedLevel(0);
      setClassificationWarning(null);
      toast.success(`${hintsData.tutor} is here to help! Reveal hints one by one.`);
      loadSubscription();
      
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
    setClassificationWarning(null);
    setCurrentTutor('');
    setShowChat(false);
    setShowExamMode(false);
    setAnswerVerified(false);
  };

  const handleExamModeSelect = (examType: string, tutorType: string) => {
    setShowExamMode(false);
    toast.info(`Switching to ${examType} mode with specialized tutor`);
    // Update the subject based on tutor type mapping
    const tutorToSubject: Record<string, string> = {
      'jee-math': 'Math',
      'jee-physics': 'Physics',
      'jee-chemistry': 'Chemistry',
      'neet-biology': 'Biology',
      'neet-physics': 'Physics',
      'neet-chemistry': 'Chemistry'
    };
    const mappedSubject = tutorToSubject[tutorType];
    if (mappedSubject) {
      setSubject(mappedSubject);
    }
    setAcademicLevel('competitive-exam');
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="questions" className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            Ask Questions
          </TabsTrigger>
          <TabsTrigger value="roadmap" className="flex items-center gap-2">
            <Map className="w-4 h-4" />
            Learning Roadmap
          </TabsTrigger>
        </TabsList>

        <TabsContent value="questions" className="space-y-6 mt-6">
          {showExamMode ? (
            <ExamModeSelector 
              subject={subject}
              onSelectMode={handleExamModeSelect}
            />
          ) : !currentQuestion ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Choose Your Tutor</CardTitle>
                  <CardDescription>Each tutor specializes in their subject with unique teaching styles</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {subjects.map((s) => (
                      <TutorCard
                        key={s}
                        subject={s}
                        isSelected={subject === s}
                        onClick={() => setSubject(s)}
                      />
                    ))}
                  </div>

                  <div className="pt-4 border-t">
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => setShowExamMode(true)}
                    >
                      🎯 Prepare for Competitive Exams (JEE/NEET/UPSC)
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Ask a Question</CardTitle>
                  <CardDescription>Your {subject} tutor will guide you with progressive hints</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitQuestion} className="space-y-4">
                    {classificationWarning && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{classificationWarning}</AlertDescription>
                      </Alert>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="academic-level">Academic Level</Label>
                      <Select value={academicLevel} onValueChange={setAcademicLevel}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {academicLevels.map((level) => (
                            <SelectItem key={level.value} value={level.value}>
                              {level.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="question">Your Question</Label>
                      <Textarea
                        id="question"
                        placeholder={`Ask your ${subject} question here... Be specific about what you're struggling with.`}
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
                      {loading ? 'Analyzing & Generating Hints...' : uploading ? 'Uploading Image...' : `Get Help from ${subject} Tutor`}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </>
          ) : showChat ? (
            <TutorChat
              questionId={currentQuestion.id}
              tutorType={currentQuestion.tutor_type}
              tutorName={currentTutor}
              topic={currentQuestion.detected_topic}
              academicLevel={currentQuestion.academic_level}
              onClose={() => setShowChat(false)}
            />
          ) : (
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CardTitle>Your Question: {currentQuestion.subject}</CardTitle>
                      <Badge variant="secondary">{currentQuestion.academic_level}</Badge>
                    </div>
                    {currentTutor && (
                      <div className="text-sm text-muted-foreground mb-2">
                        🎓 Guided by: <span className="font-semibold text-primary">{currentTutor}</span>
                      </div>
                    )}
                    {currentQuestion.detected_topic && (
                      <Badge variant="outline" className="mb-2">
                        Topic: {currentQuestion.detected_topic}
                      </Badge>
                    )}
                  </div>
                </div>
                <CardDescription className="mt-2">{currentQuestion.question_text}</CardDescription>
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
                  <div key={hint.id} className="p-4 bg-secondary/20 rounded-lg border border-secondary animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="font-semibold text-primary mb-2">💡 Hint {hint.level}:</div>
                    <p className="leading-relaxed">{hint.hint_text}</p>
                  </div>
                ))}

                {revealedLevel < 3 ? (
                  <Button onClick={revealNextHint} className="w-full">
                    Reveal Hint {revealedLevel + 1} of 3
                  </Button>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-primary/10 rounded-lg border border-primary">
                      <p className="text-center font-semibold mb-2">
                        🎯 All hints revealed! Now it's your turn.
                      </p>
                      <p className="text-center text-sm text-muted-foreground">
                        Submit your answer for verification or chat with your tutor for deeper discussion!
                      </p>
                    </div>

                    {!answerVerified && (
                      <AnswerVerification
                        questionId={currentQuestion.id}
                        questionText={currentQuestion.question_text}
                        subject={currentQuestion.subject}
                        topic={currentQuestion.detected_topic || ''}
                        onVerified={(isCorrect) => setAnswerVerified(true)}
                      />
                    )}

                    {answerVerified && (
                      <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-500 flex items-center gap-3">
                        <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="font-semibold">Answer Submitted!</p>
                          <p className="text-sm text-muted-foreground">
                            Check feedback above. Want to discuss more?
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Button onClick={() => setShowChat(true)} variant="default" className="w-full">
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Chat with Tutor
                      </Button>
                      <Button onClick={startNewQuestion} className="w-full" variant="outline">
                        Ask Another Question
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="roadmap" className="mt-6">
          <CurriculumRoadmap profile={profile} subject={subject} />
        </TabsContent>
      </Tabs>
    </div>
  );
}