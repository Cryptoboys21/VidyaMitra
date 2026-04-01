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
import { Upload, Image as ImageIcon, AlertCircle, MessageCircle, Map, CheckCircle2, BookOpen, BookText, HelpCircle, History, Lightbulb, MapIcon, BarChart3, GraduationCap, TrendingUp, Users, Settings, Zap, Coins, Brain, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import TutorCard from "./TutorCard";
import TutorChat from "./TutorChat";
import ErrorBoundary from "@/components/ErrorBoundary";
import AnswerVerification from "./AnswerVerification";
import ExamModeSelector from "./ExamModeSelector";
import BookIndexUploader from "./BookIndexUploader";
import TextbookMappingCard from "./TextbookMappingCard";
import SetExamDate from "./SetExamDate";
import PersonalizedRoadmap from "./PersonalizedRoadmap";
import ProgressAnalytics from "./ProgressAnalytics";
import TestModeInterface from "./TestModeInterface";
import PaymentIntegration from "./PaymentIntegration";
import BoardGradeDisplay from "./BoardGradeDisplay";
import LanguageSelector from "./LanguageSelector";
import CollaborativeFeatures from "./CollaborativeFeatures";
import LearningHistory from "./LearningHistory";
import SessionDetails from "./SessionDetails";
import ConceptMastery from "./ConceptMastery";
import { GradeUploader } from "./GradeUploader";
import { BaselineGradeDisplay } from "./BaselineGradeDisplay";
import { LearningVelocityReport } from "./LearningVelocityReport";
import { LearningVelocityCard } from "./LearningVelocityCard";
import { GradeTrendChart } from "./GradeTrendChart";
import { LearningProfileCard } from "./LearningProfileCard";
import { useTranslation } from '@/hooks/useTranslation';
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { EduCoinsHeader } from "./EduCoinsHeader";
import { EduCoinsWallet } from "./EduCoinsWallet";
import { AdaptiveRoadmapDashboard } from "./AdaptiveRoadmapDashboard";
import { SpacedRepetitionDashboard } from "./SpacedRepetitionDashboard";
import { LearningDNADashboard } from "./LearningDNADashboard";
import SubjectTextbooksManager from "./SubjectTextbooksManager";
import SubjectMasteryPage from "./SubjectMasteryPage";
import ChapterMasteryPage from "./ChapterMasteryPage";
import TopicTutorPage from "./TopicTutorPage";
import DrishtiScanner from "./DrishtiScanner";
import { ParentLinkRequests } from "./ParentLinkRequests";

interface StudentDashboardProps {
  profile: any;
}

export default function StudentDashboard({ profile }: StudentDashboardProps) {
  const { t } = useTranslation();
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
  const [classificationWarning, setClassificationWarning] = useState<string | null>(null);
  const [currentTutor, setCurrentTutor] = useState<string>('');
  const [showChat, setShowChat] = useState(false);
  const [activeTab, setActiveTab] = useState('questions');
  const [showExamMode, setShowExamMode] = useState(false);
  const [answerVerified, setAnswerVerified] = useState(false);
  const [hasTextbook, setHasTextbook] = useState(false);
  const [textbookIndexId, setTextbookIndexId] = useState<string>("");
  const [hasTimeline, setHasTimeline] = useState(false);
  const [learningMode, setLearningMode] = useState<'learning' | 'test'>('learning');
  const [hintsRequested, setHintsRequested] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [hasBaselineGrade, setHasBaselineGrade] = useState(false);
  
  // Textbook mastery navigation state
  const [textbookView, setTextbookView] = useState<'list' | 'subject' | 'chapter' | 'topic'>('list');
  const [selectedTextbookId, setSelectedTextbookId] = useState<string>("");
  const [selectedSubjectName, setSelectedSubjectName] = useState<string>("");
  const [selectedChapterIndex, setSelectedChapterIndex] = useState<number>(0);
  const [selectedChapterTitle, setSelectedChapterTitle] = useState<string>("");
  const [selectedTopicIndex, setSelectedTopicIndex] = useState<number>(0);
  const [selectedTopicName, setSelectedTopicName] = useState<string>("");
  const [chapterRefreshKey, setChapterRefreshKey] = useState(0);

  // Dynamic subjects based on education level and grade - ALL 28 TUTORS
  const getSubjectsByEducationLevel = (profile: any) => {
    const { grade, education_level } = profile;
    
    // For professional/competitive exam students (18 subjects)
    if (education_level === 'professional') {
      return [
        'Math', 'English', 'Economics', 'Accountancy', 'Financial Accounting',
        'Business Studies', 'Taxation', 
        'CAT', 'CFA', 'CMA', 'Company Secretary',
        'History', 'Geography', 'General Knowledge',
        'Computer Science', 'Data Structures', 'Operating Systems',
        'Art Concepts'
      ];
    }
    
    // For college/university students (ALL 28 subjects available)
    if (education_level === 'college' || education_level === 'undergraduate' || education_level === 'postgraduate' || education_level === 'competitive_exam' || education_level === 'competitive-exam') {
      return [
        'Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
        'Computer Science', 'Data Structures', 'Operating Systems',
        'Anatomy', 'Pharmacology', 'NEET Biology',
        'Economics', 'Accountancy', 'Business Studies', 'Financial Accounting', 'Taxation',
        'History', 'Geography', 'Social Science', 'Art Concepts',
        'JEE Math', 'CAT', 'CFA', 'CMA', 'Company Secretary',
        'General Knowledge', 'Environmental Studies'
      ];
    }
    
    // For school students (grade-based logic)
    if (grade <= 5) {
      // Primary level - 8 subjects
      return [
        'Math', 'English', 'Hindi', 'Environmental Studies', 
        'General Knowledge', 'Art Concepts', 'Computer Science', 'History'
      ];
    }
    if (grade <= 8) {
      // Middle school - 14 subjects
      return [
        'Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
        'History', 'Geography', 'Social Science', 'General Knowledge', 
        'Computer Science', 'Art Concepts', 'Environmental Studies', 'Economics'
      ];
    }
    if (grade <= 10) {
      // High school - 16 subjects
      return [
        'Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
        'History', 'Geography', 'Social Science', 'Economics',
        'Computer Science', 'Accountancy', 'Business Studies',
        'General Knowledge', 'Art Concepts', 'Environmental Studies'
      ];
    }
    // Grades 11-12 - 20 subjects
    return [
      'Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
      'Computer Science', 'Economics', 'Accountancy', 'Business Studies', 
      'Financial Accounting', 'History', 'Geography', 'Social Science',
      'JEE Math', 'NEET Biology', 'General Knowledge', 'Art Concepts',
      'Taxation', 'Environmental Studies'
    ];
  };

  const subjects = getSubjectsByEducationLevel(profile);
  
  // Derive academic level directly from profile (no state needed)
  const academicLevel = (() => {
    if (profile.education_level === 'professional') return 'professional';
    if (profile.education_level === 'college') return 'college';
    if (profile.education_level === 'competitive_exam' || profile.education_level === 'competitive-exam') return 'competitive-exam';
    return `grade-${profile.grade}`; // grade-1, grade-2, etc.
  })();

  useEffect(() => {
    loadSubscription();
    checkTextbookStatus();
    checkBaselineGrade();
  }, []);

  const checkBaselineGrade = async () => {
    try {
      const { data } = await supabase
        .from('student_grades')
        .select('id')
        .eq('student_id', profile.id)
        .eq('grade_type', 'baseline')
        .maybeSingle();
      setHasBaselineGrade(!!data);
    } catch (error) {
      console.error('Error checking baseline grade:', error);
    }
  };

  useEffect(() => {
    if (currentQuestion) {
      loadHints();
    }
  }, [currentQuestion]);

  const checkTextbookStatus = async () => {
    try {
      const { data: textbooks, error } = await supabase
        .from('textbook_indices')
        .select('id')
        .eq('student_id', profile.id)
        .eq('processing_status', 'completed');

      if (error) throw error;

      if (textbooks && textbooks.length > 0) {
        setHasTextbook(true);
        setTextbookIndexId(textbooks[0].id);

        // Check if timeline exists
        const { data: timeline } = await supabase
          .from('learning_timeline')
          .select('id')
          .eq('student_id', profile.id)
          .eq('textbook_index_id', textbooks[0].id)
          .maybeSingle();

        setHasTimeline(!!timeline);
      }
    } catch (error: any) {
      console.error('Error checking textbook status:', error);
      // Silent failure - non-critical feature
    }
  };

  const loadSubscription = async () => {
    try {
      let { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (error) throw error;
      
      // Create free subscription if none exists
      if (!data) {
        const { data: newSub, error: createError } = await supabase
          .from('subscriptions')
          .insert({
            user_id: profile.id,
            plan_type: 'free',
            questions_limit: 10,
            questions_used: 0,
            status: 'active'
          })
          .select()
          .single();
        if (createError) throw createError;
        data = newSub;
      }
      
      setSubscription(data);
    } catch (error: any) {
      console.error('Error loading subscription:', error);
      toast.error("Failed to load subscription details. Some features may be limited.");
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

      // Handle image URL with signed URL (bucket is private)
      if (currentQuestion.image_url) {
        // Extract storage path if this is already a URL
        let storagePath = currentQuestion.image_url;
        if (currentQuestion.image_url.includes('storage/v1/object')) {
          const urlObj = new URL(currentQuestion.image_url);
          storagePath = urlObj.pathname.split('/object/public/question-images/')[1] || 
                       urlObj.pathname.split('/object/sign/question-images/')[1] ||
                       urlObj.pathname.split('/question-images/')[1];
        }

        if (storagePath) {
          // Get signed URL (expires in 1 hour)
          const { data: signedUrlData } = await supabase.storage
            .from('question-images')
            .createSignedUrl(storagePath, 3600);

          if (signedUrlData?.signedUrl) {
            setCurrentQuestion({ 
              ...currentQuestion, 
              image_url: signedUrlData.signedUrl
            });
          }
        }
      }
    } catch (error: any) {
      console.error('Error loading hints:', error);
      toast.error("Failed to load hints. Please refresh the page.");
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const uploadImage = async () => {
    if (!imageFile) return null;

    setUploading(true);
    
    try {
      // Create form data for server-side validated upload
      const formData = new FormData();
      formData.append('file', imageFile);

      // Get current session for auth
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error("Please log in to upload images");
        return null;
      }

      // Call validated upload edge function
      const { data, error } = await supabase.functions.invoke('upload-image-validated', {
        body: formData,
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (error) {
        console.error('Upload error:', error);
        throw error;
      }

      if (!data.success) {
        const errorMsg = data.error || 'Upload failed';
        
        // Handle specific error cases
        if (errorMsg.includes('quota exceeded') || errorMsg.includes('limit reached')) {
          const quota = data.quota;
          if (quota) {
            toast.error(
              `Storage limit reached: ${Math.round(quota.used / 1024 / 1024)}MB / ${Math.round(quota.limit / 1024 / 1024)}MB used. ` +
              `Please delete old images or contact support to increase your limit.`
            );
          } else {
            toast.error("Storage quota exceeded. Please delete old images.");
          }
        } else if (errorMsg.includes('File too large')) {
          toast.error("Image size must be less than 5MB");
        } else if (errorMsg.includes('Invalid file type')) {
          toast.error("Only image files (JPEG, PNG, WEBP, GIF) are allowed");
        } else {
          toast.error(errorMsg);
        }
        return null;
      }

      // Upload successful
      console.log('Image uploaded successfully:', data.path);
      console.log('Storage quota:', `${Math.round(data.quota.used / 1024 / 1024)}MB / ${Math.round(data.quota.limit / 1024 / 1024)}MB`);
      
      return data.path;
      
    } catch (error: any) {
      console.error('Error uploading image:', error);
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error("Network error while uploading image. Please check your connection.");
      } else {
        toast.error("Failed to upload image. Please try again.");
      }
      return null;
    } finally {
      setUploading(false);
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
      // PHASE 2 FIX: Check quota before processing question
      const { data: quotaCheck, error: quotaError } = await supabase.functions.invoke('check-quota', {
        body: { userId: profile.id }
      });

      if (quotaError) {
        console.error('Quota check failed:', quotaError);
        toast.error("Failed to verify quota. Please try again.");
        setLoading(false);
        return;
      }

      if (!quotaCheck.allowed) {
        const used = quotaCheck.subscription?.questions_used ?? 0;
        const limit = quotaCheck.subscription?.questions_limit ?? 0;
        toast.error(
          `Question limit reached! You've used ${used} of ${limit} questions. ` +
          `Please upgrade your plan to continue learning.`,
          { duration: 6000 }
        );
        setLoading(false);
        setActiveTab('upgrade'); // Redirect to upgrade tab
        return;
      }

      // Log remaining quota for user awareness
      const remaining = (quotaCheck.subscription?.questions_limit ?? 0) - (quotaCheck.subscription?.questions_used ?? 0);
      if (remaining <= 5 && remaining > 0) {
        toast.warning(`${remaining} questions remaining in your plan`, { duration: 4000 });
      }
      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImage();
        if (!imageUrl) {
          setLoading(false);
          return;
        }
      }

      const { data: classificationData, error: classificationError } = await supabase.functions.invoke('classify-question', {
        body: {
          questionText,
          selectedSubject: subject,
          academicLevel
        }
      });

      if (classificationError) throw classificationError;

      if (classificationData.warning) {
        setClassificationWarning(classificationData.warning);
      }

      // Use specialized tutor routing from classification
      const detectedSubject = classificationData.detected_subject || subject;
      const recommendedTutor = classificationData.tutor_recommendation || detectedSubject;
      
      // Map tutor recommendation to function name
      const tutorFunctionName = `tutor-${recommendedTutor.toLowerCase().replace(/\s+/g, '-')}`;
      
      // Show redirection message if classified differently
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

      // Phase 2: Start teaching session with classified tutor
      console.log('Starting teaching session with:', tutorFunctionName, '(classified from:', subject, ')');
      
      let tutorResponse;
      let tutorName = 'Your Tutor';
      let conversationId;
      
      try {
        const { data, error: tutorError } = await supabase.functions.invoke(tutorFunctionName, {
          body: {
            questionId: questionData.id,
            questionText,
            topic: classificationData.topic,
            academicLevel,
            imageUrl,
            conversationId: null, // New session
            userMessage: null // First message
          }
        });

        if (tutorError) {
          console.warn(`Specialized tutor ${tutorFunctionName} failed:`, tutorError);
          throw tutorError;
        }
        
        tutorResponse = data.tutorResponse;
        tutorName = data.tutorName || 'Your Tutor';
        conversationId = data.conversationId;
        
      } catch (error) {
        console.error('Tutor invocation failed, rolling back question credit:', error);
        // Rollback the consumed question credit since tutor failed
        try {
          await supabase.functions.invoke('rollback-question');
          console.log('Question credit rolled back successfully');
        } catch (rollbackErr) {
          console.error('Failed to rollback question credit:', rollbackErr);
        }
        throw error;
      }

      setCurrentQuestion(questionData);
      toast.success(`${tutorName} is ready to teach! Open the chat to learn.`);
      setRevealedLevel(0);
      setAnswerVerified(false);
      setShowChat(true); // Automatically open chat for teaching session

    } catch (error: any) {
      console.error('Error submitting question:', error);
      
      // Provide specific error messages based on error type
      if (error.message?.includes('429')) {
        toast.error("Too many requests. Please wait a moment and try again.");
      } else if (error.message?.includes('402')) {
        toast.error("AI service quota exceeded. Please contact support to add credits.");
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error("Network error. Please check your connection and try again.");
      } else if (error.message?.includes('quota')) {
        toast.error("Daily question limit reached. Upgrade your plan for unlimited questions.");
      } else if (error.message?.includes('storage')) {
        toast.error("Failed to upload image. Please try a smaller file or contact support.");
      } else {
        toast.error(error.message || "Failed to submit question. Please try again or contact support if the issue persists.");
      }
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
    toast.success(`${examType} mode activated! You'll get exam-specific guidance.`);
  };

  const getQuotaBadgeColor = () => {
    if (!subscription) return "secondary";
    const percentUsed = (subscription.questions_used / subscription.questions_limit) * 100;
    if (percentUsed >= 90) return "destructive";
    if (percentUsed >= 70) return "default";
    return "secondary";
  };

  const revealedHints = hints.slice(0, revealedLevel);

  const [showEduCoinsWallet, setShowEduCoinsWallet] = useState(false);

  return (
    <div className="space-y-6">
      {/* Parent Link Requests */}
      <ParentLinkRequests studentId={profile.id} />
      {/* Header with Board, Grade & EduCoins */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <BoardGradeDisplay profile={profile} />
        <EduCoinsHeader onClick={() => setShowEduCoinsWallet(true)} />
      </div>

      {/* EduCoins Wallet Modal/Overlay */}
      {showEduCoinsWallet && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 overflow-y-auto">
          <div className="container mx-auto py-8 px-4">
            <Button 
              variant="ghost" 
              onClick={() => setShowEduCoinsWallet(false)}
              className="mb-4"
            >
              ← Back to Dashboard
            </Button>
            <EduCoinsWallet userId={profile.id} />
          </div>
        </div>
      )}

      {/* Grade Upload Prompt */}
      {!hasBaselineGrade && (
        <Alert className="border-primary bg-primary/5">
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>
            <strong>📊 {t('dashboard.trackImprovement')}</strong> {t('dashboard.uploadGradesPrompt')}
            <Button 
              variant="link" 
              className="h-auto p-0 ml-2"
              onClick={() => setActiveTab('grades')}
            >
              {t('dashboard.uploadGradesNow')} →
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Learning Mode vs Test Mode Toggle */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{t('dashboard.learningMode')}</p>
              <p className="text-sm text-muted-foreground">
                {learningMode === 'learning' 
                  ? t('dashboard.learningModeDesc')
                  : t('dashboard.testModeDesc')}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant={learningMode === 'learning' ? 'default' : 'outline'}
                onClick={() => setLearningMode('learning')}
                size="sm"
              >
                {t('dashboard.teachingButton')}
              </Button>
              <Button
                variant={learningMode === 'test' ? 'default' : 'outline'}
                onClick={() => setLearningMode('test')}
                size="sm"
              >
                {t('dashboard.testModeButton')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscription Badge with Quota Counter */}
      {subscription && (
        <Card className="border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm text-muted-foreground">{t('dashboard.currentPlan')}</p>
                <p className="text-lg font-semibold capitalize">{subscription.plan_type}</p>
              </div>
              <Badge variant={getQuotaBadgeColor()} className="text-sm px-3 py-1">
                {subscription.questions_used} / {subscription.questions_limit}
              </Badge>
            </div>
            
            {/* Visual quota bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{t('dashboard.questionsUsedToday')}</span>
                <span className="font-semibold">
                  {subscription.questions_limit - subscription.questions_used} {t('dashboard.remaining')}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${
                    (subscription.questions_used / subscription.questions_limit) * 100 >= 90 
                      ? 'bg-destructive' 
                      : (subscription.questions_used / subscription.questions_limit) * 100 >= 70
                      ? 'bg-warning'
                      : 'bg-primary'
                  }`}
                  style={{ 
                    width: `${Math.min((subscription.questions_used / subscription.questions_limit) * 100, 100)}%` 
                  }}
                />
              </div>
              
              {(subscription.questions_used / subscription.questions_limit) * 100 >= 90 && (
                <Alert className="mt-2 py-2 border-destructive/50 bg-destructive/5">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    {t('dashboard.quotaWarning').replace('{used}', subscription.questions_used).replace('{limit}', subscription.questions_limit)}
                    <Button variant="link" className="h-auto p-0 ml-1 text-xs" onClick={() => setActiveTab('upgrade')}>
                      {t('dashboard.upgradeNow')}
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
              
              <p className="text-xs text-muted-foreground text-center">
                {t('dashboard.resetsDaily')}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Textbook Upload CTA */}
      {!hasTextbook && (
        <Alert className="border-primary bg-primary/5">
          <BookOpen className="w-4 h-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              <strong>🚀 NEW!</strong> Upload your textbook's index page to get a personalized learning path based on YOUR book.
            </span>
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* Mobile: Dropdown selector */}
        <div className="md:hidden mb-4">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full">
              <SelectValue>
                <div className="flex items-center gap-2">
                  {activeTab === 'textbook' && <><BookText className="h-4 w-4" /> {t('dashboard.tabTextbook')}</>}
                  {activeTab === 'questions' && <><HelpCircle className="h-4 w-4" /> {t('dashboard.tabQuestions')}</>}
                  {activeTab === 'history' && <><History className="h-4 w-4" /> {t('dashboard.tabHistory')}</>}
                  {activeTab === 'concepts' && <><Lightbulb className="h-4 w-4" /> {t('dashboard.tabConcepts')}</>}
                  {activeTab === 'roadmap' && <><MapIcon className="h-4 w-4" /> {t('dashboard.tabRoadmap')}</>}
                  {activeTab === 'analytics' && <><BarChart3 className="h-4 w-4" /> {t('dashboard.tabAnalytics')}</>}
                  {activeTab === 'grades' && <><GraduationCap className="h-4 w-4" /> {t('dashboard.tabGrades')}</>}
                  {activeTab === 'progress' && <><TrendingUp className="h-4 w-4" /> {t('dashboard.tabProgressReports')}</>}
                  {activeTab === 'community' && <><Users className="h-4 w-4" /> {t('dashboard.tabCommunity')}</>}
                  {activeTab === 'settings' && <><Settings className="h-4 w-4" /> {t('dashboard.tabSettings')}</>}
                  {activeTab === 'upgrade' && <><Zap className="h-4 w-4" /> {t('dashboard.tabUpgrade')}</>}
                  {activeTab === 'rewards' && <><Coins className="h-4 w-4" /> {t('dashboard.tabRewards')}</>}
                  {activeTab === 'dna' && <><Brain className="h-4 w-4" /> {t('dashboard.tabDNA')}</>}
                  {activeTab === 'drishti' && <><Eye className="h-4 w-4" /> Drishti Scanner</>}
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="textbook">
                <div className="flex items-center gap-2">
                  <BookText className="h-4 w-4" /> {t('dashboard.tabTextbook')}
                </div>
              </SelectItem>
              <SelectItem value="questions">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" /> {t('dashboard.tabQuestions')}
                </div>
              </SelectItem>
              <SelectItem value="history">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4" /> {t('dashboard.tabHistory')}
                </div>
              </SelectItem>
              <SelectItem value="concepts">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4" /> {t('dashboard.tabConcepts')}
                </div>
              </SelectItem>
              <SelectItem value="roadmap">
                <div className="flex items-center gap-2">
                  <MapIcon className="h-4 w-4" /> {t('dashboard.tabRoadmap')}
                </div>
              </SelectItem>
              <SelectItem value="analytics">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" /> {t('dashboard.tabAnalytics')}
                </div>
              </SelectItem>
              <SelectItem value="grades">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" /> {t('dashboard.tabGrades')}
                </div>
              </SelectItem>
              <SelectItem value="progress">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" /> {t('dashboard.tabProgressReports')}
                </div>
              </SelectItem>
              <SelectItem value="community">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" /> {t('dashboard.tabCommunity')}
                </div>
              </SelectItem>
              <SelectItem value="settings">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4" /> {t('dashboard.tabSettings')}
                </div>
              </SelectItem>
              <SelectItem value="upgrade">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4" /> {t('dashboard.tabUpgrade')}
                </div>
              </SelectItem>
              <SelectItem value="rewards">
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4" /> {t('dashboard.tabRewards')}
                </div>
              </SelectItem>
              <SelectItem value="dna">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4" /> {t('dashboard.tabDNA')}
                </div>
              </SelectItem>
              <SelectItem value="drishti">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4" /> Drishti Scanner
                </div>
              </SelectItem>
              <SelectItem value="review">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4" /> {t('dashboard.tabReview')}
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Desktop: Scrollable tabs */}
        <ScrollArea className="hidden md:block w-full whitespace-nowrap">
          <TabsList className="inline-flex w-max h-auto p-1.5 glass-effect shadow-soft">
            <TabsTrigger value="textbook" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <BookText className="h-4 w-4" />
              <span>{t('dashboard.tabTextbook')}</span>
            </TabsTrigger>
            <TabsTrigger value="questions" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <HelpCircle className="h-4 w-4" />
              <span>{t('dashboard.tabQuestions')}</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <History className="h-4 w-4" />
              <span>{t('dashboard.tabHistory')}</span>
            </TabsTrigger>
            <TabsTrigger value="concepts" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <Lightbulb className="h-4 w-4" />
              <span>{t('dashboard.tabConcepts')}</span>
            </TabsTrigger>
            <TabsTrigger value="roadmap" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <MapIcon className="h-4 w-4" />
              <span>{t('dashboard.tabRoadmap')}</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <BarChart3 className="h-4 w-4" />
              <span>{t('dashboard.tabAnalytics')}</span>
            </TabsTrigger>
            <TabsTrigger value="grades" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <GraduationCap className="h-4 w-4" />
              <span>{t('dashboard.tabGrades')}</span>
            </TabsTrigger>
            <TabsTrigger value="progress" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <TrendingUp className="h-4 w-4" />
              <span>{t('dashboard.tabProgressReports')}</span>
            </TabsTrigger>
            <TabsTrigger value="community" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <Users className="h-4 w-4" />
              <span>{t('dashboard.tabCommunity')}</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <Settings className="h-4 w-4" />
              <span>{t('dashboard.tabSettings')}</span>
            </TabsTrigger>
            <TabsTrigger value="upgrade" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <Zap className="h-4 w-4" />
              <span>{t('dashboard.tabUpgrade')}</span>
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:shadow-soft transition-all duration-300">
              <Coins className="h-4 w-4" />
              <span>{t('dashboard.tabRewards')}</span>
            </TabsTrigger>
            <TabsTrigger value="review" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <Brain className="h-4 w-4" />
              <span>{t('dashboard.tabReview')}</span>
            </TabsTrigger>
            <TabsTrigger value="dna" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <Brain className="h-4 w-4" />
              <span>{t('dashboard.tabDNA')}</span>
            </TabsTrigger>
            <TabsTrigger value="drishti" className="flex items-center gap-2 px-4 py-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">
              <Eye className="h-4 w-4" />
              <span>Drishti</span>
            </TabsTrigger>
          </TabsList>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>


        <TabsContent value="textbook" className="space-y-6">
          {/* Textbook Mastery Flow */}
          {textbookView === 'list' && (
            <SubjectTextbooksManager 
              profile={profile}
              onNavigateToSubject={(textbookId, subject) => {
                setSelectedTextbookId(textbookId);
                setSelectedSubjectName(subject);
                setTextbookView('subject');
              }}
            />
          )}
          
          {textbookView === 'subject' && (
            <SubjectMasteryPage
              profile={profile}
              studentTextbookId={selectedTextbookId}
              subject={selectedSubjectName}
              onBack={() => setTextbookView('list')}
              onNavigateToChapter={(chapterIndex, chapterTitle) => {
                setSelectedChapterIndex(chapterIndex);
                setSelectedChapterTitle(chapterTitle);
                setTextbookView('chapter');
              }}
            />
          )}
          
          {textbookView === 'chapter' && (
            <ChapterMasteryPage
              key={chapterRefreshKey}
              profile={profile}
              studentTextbookId={selectedTextbookId}
              subject={selectedSubjectName}
              chapterIndex={selectedChapterIndex}
              chapterTitle={selectedChapterTitle}
              onBack={() => setTextbookView('subject')}
              onNavigateToTopic={(topicIndex, topicName) => {
                setSelectedTopicIndex(topicIndex);
                setSelectedTopicName(topicName);
                setTextbookView('topic');
              }}
            />
          )}
          
          {textbookView === 'topic' && (
            <TopicTutorPage
              profile={profile}
              studentTextbookId={selectedTextbookId}
              subject={selectedSubjectName}
              chapterIndex={selectedChapterIndex}
              chapterTitle={selectedChapterTitle}
              topicIndex={selectedTopicIndex}
              topicName={selectedTopicName}
              onBack={() => setTextbookView('chapter')}
              onTopicComplete={(passed, score) => {
                if (passed) {
                  toast.success(`🎉 Topic mastered with ${score}%!`);
                }
                setChapterRefreshKey(prev => prev + 1);
                setTextbookView('chapter');
              }}
            />
          )}
        </TabsContent>

        <TabsContent value="questions" className="space-y-6">
          {!currentQuestion ? (
            <Card variant="glass" className="shadow-lg">
              <CardHeader className="space-y-2">
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-secondary/10">
                    <HelpCircle className="w-6 h-6 text-primary" />
                  </div>
                  {t('dashboard.askYourQuestion')}
                </CardTitle>
                <CardDescription className="text-base">
                  {learningMode === 'learning' 
                    ? t('dashboard.askQuestionDesc')
                    : t('dashboard.askQuestionDescTest')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {!currentTutor && !showExamMode ? (
                  <>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="subject">{t('dashboard.subject')}</Label>
                        <Select value={subject} onValueChange={setSubject}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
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
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                        {subjects.map(s => (
                          <TutorCard
                            key={s}
                            subject={s}
                            isSelected={subject === s}
                            onClick={() => setSubject(s)}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Button 
                        onClick={() => setCurrentTutor(subject)} 
                        disabled={!subject}
                        className="w-full"
                        size="lg"
                      >
                        {t('dashboard.continueWithTutor').replace('{subject}', t(`subjects.${subject}`))}
                      </Button>

                      {/* Only show exam mode for Grade 11+, college, and professional students */}
                      {(profile.grade >= 11 || profile.education_level === 'college' || 
                        profile.education_level === 'professional' || 
                        profile.education_level === 'competitive_exam' || profile.education_level === 'competitive-exam') && (
                        <>
                          <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                              <span className="w-full border-t" />
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                              <span className="bg-background px-2 text-muted-foreground">
                                {t('dashboard.or')}
                              </span>
                            </div>
                          </div>

                          <Button 
                            onClick={() => setShowExamMode(true)} 
                            variant="outline"
                            className="w-full"
                          >
                            {t('dashboard.chooseExamMode')}
                          </Button>
                        </>
                      )}
                    </div>
                  </>
                ) : showExamMode ? (
                  <>
                    <Button 
                      variant="ghost" 
                      onClick={() => setShowExamMode(false)}
                      className="mb-4"
                    >
                      {t('dashboard.backToTutorSelection')}
                    </Button>
                    <ExamModeSelector 
                      onSelectMode={handleExamModeSelect}
                      subject={subject}
                    />
                  </>
                ) : (
                  <>
                    <Button 
                      variant="ghost" 
                      onClick={() => {
                        setCurrentTutor('');
                        setShowExamMode(false);
                      }}
                      className="mb-4"
                    >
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
                          <Input
                            id="image-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleImageSelect}
                            disabled={uploading || loading}
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => document.getElementById('image-upload')?.click()}
                            disabled={uploading || loading}
                          >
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
                        <Alert>
                          <AlertCircle className="w-4 h-4" />
                          <AlertDescription>{classificationWarning}</AlertDescription>
                        </Alert>
                      )}

                      <Button 
                        onClick={handleSubmitQuestion}
                        disabled={loading || uploading || !questionText.trim()}
                        className="w-full"
                      >
                        {loading ? t('dashboard.processing') : learningMode === 'learning' ? t('dashboard.startLearningSession') : t('dashboard.submitQuestion')}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle>Your Question</CardTitle>
                      <Badge variant="secondary" className="mt-2">{currentQuestion.subject}</Badge>
                    </div>
                    <Button variant="outline" size="sm" onClick={startNewQuestion}>
                      Ask New Question
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm">{currentQuestion.question_text}</p>
                  {currentQuestion.image_url && (
                    <img 
                      src={currentQuestion.image_url} 
                      alt="Question" 
                      className="max-w-full rounded-lg border"
                    />
                  )}
                </CardContent>
              </Card>

              {!showChat && learningMode === 'test' && (
                <TestModeInterface 
                  questionId={currentQuestion.id}
                  onRequestHints={() => loadHints()}
                  onAskTutor={() => setShowChat(true)}
                />
              )}

              {!showChat && learningMode === 'learning' && (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>💡 Teaching with {
                          currentQuestion.tutor_type === 'tutor-math' ? 'Prof. Akash' :
                          currentQuestion.tutor_type === 'tutor-physics' ? 'Dr. Priya Sharma' :
                          currentQuestion.tutor_type === 'tutor-chemistry' ? 'Prof. Rajesh Kumar' :
                          currentQuestion.tutor_type === 'tutor-biology' ? 'Dr. Meera Patel' :
                          currentQuestion.tutor_type === 'tutor-computer-science' ? 'Arjun Singh' :
                          currentQuestion.tutor_type === 'tutor-jee-math' ? 'Prof. Anand Kumar' :
                          currentQuestion.tutor_type === 'tutor-neet-biology' ? 'Dr. Sunita Reddy' :
                          currentQuestion.tutor_type === 'tutor-english' ? 'Prof. Sarah Williams' :
                          currentQuestion.tutor_type === 'tutor-hindi' ? 'Prof. Ravi Sharma' :
                          currentQuestion.tutor_type === 'tutor-history' ? 'Prof. Arjun Desai' :
                          currentQuestion.tutor_type === 'tutor-geography' ? 'Dr. Kavita Nair' :
                          currentQuestion.tutor_type === 'tutor-economics' ? 'Prof. Vikram Malhotra' :
                          currentQuestion.tutor_type === 'tutor-social-science' ? 'Dr. Anjali Verma' :
                          currentQuestion.tutor_type === 'tutor-accountancy' ? 'CA Priya Singh' :
                          currentQuestion.tutor_type === 'tutor-business-studies' ? 'Prof. Rahul Gupta' :
                          currentQuestion.tutor_type === 'tutor-environmental-studies' ? 'Dr. Maya Reddy' :
                          currentQuestion.tutor_type === 'tutor-general-knowledge' ? 'Prof. Suresh Kumar' :
                          currentQuestion.tutor_type === 'tutor-cat' ? 'Prof. Amit Agarwal' :
                          currentQuestion.tutor_type === 'tutor-company-secretary' ? 'CS Ramesh Iyer' :
                          currentQuestion.tutor_type === 'tutor-cma' ? 'CMA Sunil Kapoor' :
                          currentQuestion.tutor_type === 'tutor-cfa' ? 'Dr. Michael Chen' :
                          currentQuestion.tutor_type === 'tutor-anatomy' ? 'Dr. Pradeep Nair' :
                          currentQuestion.tutor_type === 'tutor-pharmacology' ? 'Dr. Smita Rao' :
                          currentQuestion.tutor_type === 'tutor-data-structures' ? 'Prof. Karan Mehta' :
                          currentQuestion.tutor_type === 'tutor-operating-systems' ? 'Prof. Deepak Shah' :
                          currentQuestion.tutor_type === 'tutor-taxation' ? 'CA Rajesh Khanna' :
                          currentQuestion.tutor_type === 'tutor-financial-accounting' ? 'Prof. Neha Gupta' :
                          currentQuestion.tutor_type === 'tutor-art-concepts' ? 'Prof. Anjali Bose' :
                          'Your Tutor'
                        }</span>
                        <Badge variant="secondary">{currentQuestion.subject}</Badge>
                      </CardTitle>
                      <CardDescription>
                        Reveal hints progressively to build understanding ({revealedHints.length}/{hints.length})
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
                        <Button onClick={revealNextHint} variant="outline" className="w-full">
                          Reveal Next Hint
                        </Button>
                      ) : (
                        <Alert className="bg-success/10">
                          <CheckCircle2 className="w-4 h-4" />
                          <AlertDescription>
                            All hints revealed! Now you can chat with the tutor or verify your answer.
                          </AlertDescription>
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
                      onVerified={(isCorrect) => setAnswerVerified(true)}
                    />
                  )}

                  {revealedLevel >= 3 && (
                    <div className="flex gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            onClick={() => setShowChat(true)}
                            disabled={revealedLevel < 3}
                            className="flex-1"
                            variant={revealedLevel >= 3 ? "default" : "secondary"}
                          >
                            <MessageCircle className="w-4 h-4 mr-2" />
                            {revealedLevel >= 3 ? "Chat with Tutor" : "Chat (Locked)"}
                          </Button>
                        </TooltipTrigger>
                        {revealedLevel < 3 && (
                          <TooltipContent>
                            Reveal {3 - revealedLevel} more hints to unlock chat
                          </TooltipContent>
                        )}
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
          )}
        </TabsContent>

        <TabsContent value="roadmap" className="space-y-6">
          {/* AI Adaptive Roadmap - Phase 8 */}
          <AdaptiveRoadmapDashboard studentId={profile.id} defaultSubject={subject} />
          
          {hasTextbook && hasTimeline ? (
            <PersonalizedRoadmap textbookIndexId={textbookIndexId} />
          ) : (
            <Alert className="border-primary">
              <AlertDescription>
                💡 Upload your textbook in the "My Textbook" tab to get a personalized learning roadmap
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {/* Learning Velocity - Phase 3 */}
          <LearningVelocityCard studentId={profile.id} subject={subject} />
          
          {/* Learning Profile Card - Standalone */}
          <LearningProfileCard />
          
          {/* Progress Analytics - Full Width */}
          <ProgressAnalytics profile={profile} />
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          {selectedSessionId ? (
            <SessionDetails
              sessionId={selectedSessionId}
              onBack={() => setSelectedSessionId(null)}
              onResume={async () => {
                // Load the question associated with this session
                try {
                  const { data: sessionData } = await supabase
                    .from('teaching_sessions')
                    .select('question_id')
                    .eq('id', selectedSessionId)
                    .maybeSingle();
                  
                  if (sessionData?.question_id) {
                    const { data: questionData } = await supabase
                      .from('questions')
                      .select('*')
                      .eq('id', sessionData.question_id)
                      .maybeSingle();
                    
                    if (questionData) {
                      setCurrentQuestion(questionData);
                    }
                  }
                } catch (err) {
                  console.error('Error loading session question:', err);
                }
                setActiveTab('questions');
                setShowChat(true);
              }}
            />
          ) : (
            <LearningHistory
              studentId={profile.id}
              onSessionSelect={(sessionId) => setSelectedSessionId(sessionId)}
            />
          )}
        </TabsContent>

        <TabsContent value="concepts" className="space-y-6">
          <ConceptMastery 
            studentId={profile.id} 
            onNavigateToTextbook={() => setActiveTab('textbook')}
          />
        </TabsContent>

        <TabsContent value="community" className="space-y-6">
          <CollaborativeFeatures profile={profile} />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <LanguageSelector profile={profile} />
        </TabsContent>

        <TabsContent value="grades">
          <ErrorBoundary>
            <div className="space-y-6">
              <BaselineGradeDisplay 
                studentId={profile.id}
                onUpdateClick={() => toast.info(t('dashboard.scrollToUpload'))}
              />
              <GradeUploader 
                onSuccess={() => {
                  toast.success(t('dashboard.gradeUploadSuccess'));
                  checkBaselineGrade();
                }}
              />
            </div>
          </ErrorBoundary>
        </TabsContent>

        <TabsContent value="progress">
          <ErrorBoundary>
            <div className="space-y-6">
              <GradeTrendChart studentId={profile.id} />
              <LearningVelocityReport studentId={profile.id} />
            </div>
          </ErrorBoundary>
        </TabsContent>

        <TabsContent value="upgrade" className="space-y-6">
          <PaymentIntegration 
            profile={profile} 
            currentSubscription={subscription}
            onSuccess={loadSubscription}
          />
        </TabsContent>

        <TabsContent value="rewards" className="space-y-6">
          <EduCoinsWallet userId={profile.id} />
        </TabsContent>

        <TabsContent value="review" className="space-y-6">
          <SpacedRepetitionDashboard />
        </TabsContent>

        <TabsContent value="dna" className="space-y-6">
          <LearningDNADashboard />
        </TabsContent>

        <TabsContent value="drishti" className="space-y-6">
          <DrishtiScanner profile={profile} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
