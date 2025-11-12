import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Upload, Loader2, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import TutorMessage from "@/components/dashboard/TutorMessage";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DemoLimitWarning from "@/components/landing/DemoLimitWarning";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
}

const SUBJECTS = [
  // Core Academic (Class 6-12)
  "Math", "Physics", "Chemistry", "Biology", "English", "Hindi",
  "Social Science", "History", "Geography", "Economics", 
  "Accountancy", "Business Studies", "Computer Science",
  "Environmental Studies", "General Knowledge", "Art Concepts",
  
  // Higher Education & Technical
  "Data Structures", "Operating Systems", "Pharmacology", "Anatomy",
  
  // Professional Certifications
  "CAT", "CFA", "CMA", "Company Secretary", "Taxation", "Financial Accounting",
  
  // Exam-Specific
  "JEE Math", "NEET Biology"
];

const ACADEMIC_LEVELS = [
  { value: "class-3", label: "Class 3" },
  { value: "class-4", label: "Class 4" },
  { value: "class-5", label: "Class 5" },
  { value: "class-6", label: "Class 6" },
  { value: "class-7", label: "Class 7" },
  { value: "class-8", label: "Class 8" },
  { value: "class-9", label: "Class 9" },
  { value: "class-10", label: "Class 10" },
  { value: "class-11", label: "Class 11" },
  { value: "class-12", label: "Class 12" },
  { value: "jee", label: "JEE Preparation" },
  { value: "neet", label: "NEET Preparation" },
  { value: "undergraduate", label: "Undergraduate" },
  { value: "professional", label: "Professional" },
];

const LANGUAGES = [
  { code: 'English', name: 'English', flag: '🇬🇧' },
  { code: 'Hindi', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'Marathi', name: 'मराठी', flag: '🇮🇳' },
  { code: 'Tamil', name: 'தமிழ்', flag: '🇮🇳' },
  { code: 'Telugu', name: 'తెలుగు', flag: '🇮🇳' },
  { code: 'Bengali', name: 'বাংলা', flag: '🇮🇳' },
  { code: 'Gujarati', name: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'Kannada', name: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'Malayalam', name: 'മലയാളം', flag: '🇮🇳' },
  { code: 'Punjabi', name: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'Spanish', name: 'Español', flag: '🇪🇸' },
  { code: 'French', name: 'Français', flag: '🇫🇷' },
  { code: 'German', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'Chinese', name: '中文', flag: '🇨🇳' },
  { code: 'Arabic', name: 'العربية', flag: '🇸🇦' },
];

const QuickStartDemo = () => {
  const [user, setUser] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [subject, setSubject] = useState("");
  const [academicLevel, setAcademicLevel] = useState("");
  const [language, setLanguage] = useState("English");
  const [isLoading, setIsLoading] = useState(false);
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [sessionId] = useState<string>(() => {
    // Get or create session ID
    const stored = localStorage.getItem('demo_session_id');
    if (stored) return stored;
    const newId = crypto.randomUUID();
    localStorage.setItem('demo_session_id', newId);
    return newId;
  });
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate('/auth?redirect=/demo');
      } else {
        // Create demo session in DB if not exists
        const { error } = await supabase
          .from('demo_sessions')
          .upsert({
            session_id: sessionId,
            user_id: session.user.id,
            questions_asked: 0,
            conversation_history: [],
          }, { onConflict: 'session_id' });
        
        if (error) {
          console.error('Error initializing demo session:', error);
        }
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate('/auth?redirect=/demo');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, sessionId]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload an image smaller than 5MB",
          variant: "destructive",
        });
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

  const handleDemo = async () => {
    if (!question.trim() || !subject || !academicLevel) {
      toast({
        title: "Missing information",
        description: "Please select a subject, academic level, and enter your question",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast({
          title: "Authentication required",
          description: "Please sign in to use the demo",
          variant: "destructive",
        });
        navigate('/auth?redirect=/demo');
        return;
      }

      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const { data, error } = await supabase.functions.invoke('demo-tutor', {
        body: { 
          question: question.trim(),
          subject,
          academicLevel,
          language,
          conversationHistory,
          imageUrl: imagePreview,
          sessionId
        }
      });

      if (error) throw error;

      if (data.limitReached) {
        toast({
          title: "Demo Limit Reached! 🎉",
          description: data.message,
          variant: "default",
        });
        setTimeout(() => navigate('/pricing'), 2000);
        return;
      }

      setMessages(prev => [
        ...prev,
        { role: "user", content: question, timestamp: new Date().toISOString() },
        { role: "assistant", content: data.response, timestamp: new Date().toISOString() }
      ]);
      setQuestionsAsked(data.questionsAsked);
      setQuestion("");
      setImageFile(null);
      setImagePreview(null);

      if (data.questionsAsked === 2) {
        toast({
          title: "One more question left!",
          description: "After your next question, upgrade to continue learning",
          variant: "default",
        });
      }
    } catch (error: any) {
      console.error('Demo error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to get response. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <Card className="w-full max-w-4xl mx-auto p-8">
        <div className="text-center space-y-4">
          <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground" />
          <h3 className="text-xl font-semibold">Authentication Required</h3>
          <p className="text-muted-foreground">Please sign in to try our AI tutor demo</p>
          <Button onClick={() => navigate('/auth?redirect=/demo')}>
            Sign In / Sign Up
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <DemoLimitWarning questionsUsed={questionsAsked} questionsLimit={3} />
      
      {questionsAsked < 3 && (
        <>

          <Card className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Select Subject</label>
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a subject..." />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBJECTS.map(subj => (
                      <SelectItem key={subj} value={subj}>{subj}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Academic Level</label>
                <Select value={academicLevel} onValueChange={setAcademicLevel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose your level..." />
                  </SelectTrigger>
                  <SelectContent>
                    {ACADEMIC_LEVELS.map(level => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Response Language</label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {LANGUAGES.map(lang => (
                    <SelectItem key={lang.code} value={lang.code}>
                      <span className="flex items-center gap-2">
                        <span>{lang.flag}</span>
                        <span>{lang.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {messages.length > 0 && (
              <div className="border rounded-lg p-4 max-h-96 overflow-y-auto space-y-4">
                {messages.map((msg, idx) => (
                  <TutorMessage
                    key={idx}
                    content={msg.content}
                    role={msg.role}
                    timestamp={msg.timestamp}
                  />
                ))}
              </div>
            )}

            {imagePreview && (
              <div className="relative inline-block">
                <img src={imagePreview} alt="Upload preview" className="max-h-40 rounded" />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                >
                  Remove
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <Textarea
                placeholder="Ask your question here... (supports image upload)"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                rows={4}
                disabled={isLoading}
              />
              <div className="flex gap-2">
                <label htmlFor="image-upload">
                  <Button variant="outline" size="sm" asChild disabled={isLoading}>
                    <span className="cursor-pointer">
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Image
                    </span>
                  </Button>
                </label>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={isLoading}
                />
              </div>
            </div>

            <Button 
              onClick={handleDemo} 
              disabled={isLoading || !question.trim() || !subject || !academicLevel}
              className="w-full"
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Thinking...
                </>
              ) : (
                'Ask AI Tutor'
              )}
            </Button>
          </Card>
        </>
      )}
    </div>
  );
};

export default QuickStartDemo;