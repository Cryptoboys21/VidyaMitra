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
import ErrorBoundary from "@/components/ErrorBoundary";
import BookIndexUploader from "./BookIndexUploader";
import TextbookMappingCard from "./TextbookMappingCard";
import SetExamDate from "./SetExamDate";
import PersonalizedRoadmap from "./PersonalizedRoadmap";
import ProgressAnalytics from "./ProgressAnalytics";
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
import QuestionsTab from "./QuestionsTab";

interface StudentDashboardProps {
  profile: any;
}

export default function StudentDashboard({ profile }: StudentDashboardProps) {
  const { t } = useTranslation();
  const [subject, setSubject] = useState('Math');
  const [subscription, setSubscription] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('questions');
  const [hasTextbook, setHasTextbook] = useState(false);
  const [textbookIndexId, setTextbookIndexId] = useState<string>("");
  const [hasTimeline, setHasTimeline] = useState(false);
  const [learningMode, setLearningMode] = useState<'learning' | 'test'>('learning');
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

  const checkTextbookStatus = async () => {
    try {
      const { data: textbooks, error } = await supabase
        .from('textbook_indices').select('id').eq('student_id', profile.id).eq('processing_status', 'completed');
      if (error) throw error;
      if (textbooks && textbooks.length > 0) {
        setHasTextbook(true);
        setTextbookIndexId(textbooks[0].id);
        const { data: timeline } = await supabase
          .from('learning_timeline').select('id').eq('student_id', profile.id).eq('textbook_index_id', textbooks[0].id).maybeSingle();
        setHasTimeline(!!timeline);
      }
    } catch (error: any) { console.error('Error checking textbook status:', error); }
  };

  const loadSubscription = async () => {
    try {
      let { data, error } = await supabase.from('subscriptions').select('*').eq('user_id', profile.id).maybeSingle();
      if (error) throw error;
      if (!data) {
        const { data: newSub, error: createError } = await supabase.from('subscriptions')
          .insert({ user_id: profile.id, plan_type: 'free', questions_limit: 10, questions_used: 0, status: 'active' })
          .select().single();
        if (createError) throw createError;
        data = newSub;
      }
      setSubscription(data);
    } catch (error: any) { console.error('Error loading subscription:', error); toast.error("Failed to load subscription."); }
  };


  const getQuotaBadgeColor = () => {
    if (!subscription) return "secondary";
    const percentUsed = (subscription.questions_used / subscription.questions_limit) * 100;
    if (percentUsed >= 90) return "destructive";
    if (percentUsed >= 70) return "default";
    return "secondary";
  };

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
          <QuestionsTab
            profile={profile}
            subjects={subjects}
            academicLevel={academicLevel}
            learningMode={learningMode}
            subscription={subscription}
            onTabChange={setActiveTab}
          />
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
