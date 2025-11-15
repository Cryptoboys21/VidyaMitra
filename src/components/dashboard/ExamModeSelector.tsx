import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, GraduationCap, Award, Globe, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ExamModeSelectorProps {
  onSelectMode: (examType: string, tutorType: string) => void;
  subject: string;
}

const examModes = {
  JEE: {
    title: "JEE (Main + Advanced)",
    description: "India's toughest engineering entrance exam",
    icon: GraduationCap,
    color: "text-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-950/20",
    subjects: {
      Math: { tutor: 'jee-math', name: 'Prof. Vikram' },
      Physics: { tutor: 'jee-physics', name: 'Dr. Arjun' },
      Chemistry: { tutor: 'jee-chemistry', name: 'Prof. Sunita' }
    },
    features: ['Time-saving tricks', 'MCQ strategies', 'Previous year patterns']
  },
  NEET: {
    title: "NEET (Medical)",
    description: "India's medical entrance exam",
    icon: Award,
    color: "text-green-600",
    bgColor: "bg-green-50 dark:bg-green-950/20",
    subjects: {
      Biology: { tutor: 'neet-biology', name: 'Dr. Anjali Reddy' },
      Physics: { tutor: 'neet-physics', name: 'Prof. Ramesh' },
      Chemistry: { tutor: 'neet-chemistry', name: 'Dr. Kavita' }
    },
    features: ['NCERT-focused', 'Diagram analysis', 'Memory techniques']
  },
  UPSC: {
    title: "UPSC Civil Services",
    description: "India's premier administrative exam",
    icon: BookOpen,
    color: "text-purple-600",
    bgColor: "bg-purple-50 dark:bg-purple-950/20",
    subjects: {
      History: { tutor: 'upsc-history', name: 'Prof. Sharma' },
      Geography: { tutor: 'upsc-geography', name: 'Dr. Verma' },
      Polity: { tutor: 'upsc-polity', name: 'Adv. Malhotra' },
      Economy: { tutor: 'upsc-economy', name: 'Dr. Patel' },
      Ethics: { tutor: 'upsc-ethics', name: 'Prof. Kumar' },
      Environment: { tutor: 'upsc-environment', name: 'Dr. Singh' },
      'Science & Tech': { tutor: 'upsc-science-tech', name: 'Dr. Mehta' }
    },
    features: ['Answer writing', 'Current affairs linkage', 'Analytical approach']
  },
  MPSC: {
    title: "MPSC (Maharashtra)",
    description: "Maharashtra Public Service Commission",
    icon: Award,
    color: "text-orange-600",
    bgColor: "bg-orange-50 dark:bg-orange-950/20",
    subjects: {
      Marathi: { tutor: 'mpsc-marathi', name: 'प्रा. जोशी' },
      History: { tutor: 'upsc-history', name: 'Prof. Sharma' },
      Geography: { tutor: 'upsc-geography', name: 'Dr. Verma' },
      Polity: { tutor: 'upsc-polity', name: 'Adv. Malhotra' }
    },
    features: ['Marathi proficiency', 'State-specific content', 'PYQ patterns']
  },
  SAT: {
    title: "SAT (International)",
    description: "US college entrance exam",
    icon: Globe,
    color: "text-orange-600",
    bgColor: "bg-orange-50 dark:bg-orange-950/20",
    subjects: {
      Math: { tutor: 'sat-math', name: 'Mr. Anderson' },
      English: { tutor: 'sat-english', name: 'Ms. Thompson' }
    },
    features: ['Test-taking strategies', 'Time management', 'Section-wise prep']
  },
  CAT: {
    title: "CAT (MBA Entrance)",
    description: "Common Admission Test for IIMs",
    icon: Award,
    color: "text-red-600",
    bgColor: "bg-red-50 dark:bg-red-950/20",
    subjects: {
      CAT: { tutor: 'cat', name: 'Prof. Amit Agarwal' },
      Math: { tutor: 'cat', name: 'Prof. Amit Agarwal' }
    },
    features: ['Speed techniques', 'CAT pattern mastery', 'Shortcut methods']
  },
  CFA: {
    title: "CFA (Financial Analyst)",
    description: "Global investment management certification",
    icon: GraduationCap,
    color: "text-yellow-600",
    bgColor: "bg-yellow-50 dark:bg-yellow-950/20",
    subjects: {
      CFA: { tutor: 'cfa', name: 'Dr. Michael Chen' },
      "Financial Accounting": { tutor: 'cfa', name: 'Dr. Michael Chen' },
      Economics: { tutor: 'cfa', name: 'Dr. Michael Chen' }
    },
    features: ['CFA curriculum aligned', 'Ethics focus', 'Portfolio management']
  },
  CMA: {
    title: "CMA (Cost Accountant)",
    description: "Cost & Management Accountant certification",
    icon: BookOpen,
    color: "text-indigo-600",
    bgColor: "bg-indigo-50 dark:bg-indigo-950/20",
    subjects: {
      CMA: { tutor: 'cma', name: 'Dr. Radhika Menon' },
      Accountancy: { tutor: 'cma', name: 'Dr. Radhika Menon' }
    },
    features: ['Cost analysis', 'Strategic planning', 'Management accounting']
  },
  CS: {
    title: "Company Secretary",
    description: "Corporate law & governance professional",
    icon: Award,
    color: "text-teal-600",
    bgColor: "bg-teal-50 dark:bg-teal-950/20",
    subjects: {
      "Company Secretary": { tutor: 'company-secretary', name: 'CS Aditya Malhotra' },
      "Business Studies": { tutor: 'company-secretary', name: 'CS Aditya Malhotra' }
    },
    features: ['Corporate law', 'Compliance', 'Governance frameworks']
  }
};

export default function ExamModeSelector({ onSelectMode, subject }: ExamModeSelectorProps) {
  const [selecting, setSelecting] = useState(false);
  const [selectedExam, setSelectedExam] = useState<string>("");
  
  const availableExams = Object.entries(examModes).filter(([key, exam]) => {
    const subjects = exam.subjects as Record<string, { tutor: string; name: string }>;
    return subjects[subject];
  });

  const handleSelectMode = (examType: string, tutorType: string) => {
    setSelecting(true);
    setSelectedExam(examType);
    toast.success(`${examType} mode activated! Preparing specialized coaching...`);
    setTimeout(() => {
      onSelectMode(examType, tutorType);
      setSelecting(false);
    }, 800);
  };

  return (
    <div className="space-y-4">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold">Choose Your Exam Mode</h3>
        <p className="text-muted-foreground">
          Get specialized coaching for competitive exams with exam-specific strategies
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {availableExams.map(([examType, exam]) => {
          const subjects = exam.subjects as Record<string, { tutor: string; name: string }>;
          const subjectInfo = subjects[subject];
          if (!subjectInfo) return null;
          
          const Icon = exam.icon;
          
          return (
            <Card 
              key={examType}
              className={`cursor-pointer transition-all hover:shadow-lg ${exam.bgColor} border-2 ${
                selecting && selectedExam === examType ? 'ring-2 ring-primary' : 'hover:border-primary'
              }`}
              onClick={() => !selecting && handleSelectMode(examType, subjectInfo.tutor)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <Icon className={`w-5 h-5 ${exam.color}`} />
                      {exam.title}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {exam.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {subjectInfo.name}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {subject} Specialist
                  </Badge>
                </div>

                <ul className="space-y-1">
                  {exam.features.map((feature, idx) => (
                    <li key={idx} className="text-xs text-muted-foreground flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-primary"></span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Button 
                  variant="outline" 
                  className="w-full" 
                  size="sm"
                  disabled={selecting}
                >
                  {selecting && selectedExam === examType && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Start {examType} Mode
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-dashed">
        <CardContent className="p-4 text-center text-sm text-muted-foreground">
          <p>Or continue with regular {subject} tutor for general learning</p>
        </CardContent>
      </Card>
    </div>
  );
}
