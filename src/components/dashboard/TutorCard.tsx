import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  GraduationCap, Atom, FlaskConical, Dna, Code, Book, Globe, 
  Calculator, Building, TrendingUp, Briefcase, Scale, FileText,
  Heart, Pill, User, Target, BookOpen, DollarSign, Users, Brain, Palette
} from "lucide-react";

interface TutorCardProps {
  subject: string;
  isSelected: boolean;
  onClick: () => void;
}

const tutorInfo: Record<string, { name: string; icon: any; color: string; specialty: string }> = {
  Math: {
    name: "Prof. Akash",
    icon: GraduationCap,
    color: "text-blue-600",
    specialty: "Patterns & Logic"
  },
  Physics: {
    name: "Dr. Priya Sharma",
    icon: Atom,
    color: "text-purple-600",
    specialty: "How Things Work"
  },
  Chemistry: {
    name: "Prof. Rajesh Kumar",
    icon: FlaskConical,
    color: "text-green-600",
    specialty: "Molecular Magic"
  },
  Biology: {
    name: "Dr. Meera Patel",
    icon: Dna,
    color: "text-pink-600",
    specialty: "Living Systems"
  },
  "Computer Science": {
    name: "Arjun Singh",
    icon: Code,
    color: "text-orange-600",
    specialty: "Problem Solving"
  },
  English: {
    name: "Prof. Sarah Williams",
    icon: Book,
    color: "text-indigo-600",
    specialty: "Language & Literature"
  },
  Hindi: {
    name: "Prof. Ravi Sharma",
    icon: BookOpen,
    color: "text-amber-600",
    specialty: "Language & Culture"
  },
  "Social Science": {
    name: "Dr. Anjali Verma",
    icon: Globe,
    color: "text-teal-600",
    specialty: "Society & History"
  },
  Economics: {
    name: "Prof. Vikram Malhotra",
    icon: TrendingUp,
    color: "text-emerald-600",
    specialty: "Markets & Economy"
  },
  Accountancy: {
    name: "CA Priya Singh",
    icon: Calculator,
    color: "text-cyan-600",
    specialty: "Financial Accounting"
  },
  "Business Studies": {
    name: "Prof. Rahul Gupta",
    icon: Briefcase,
    color: "text-violet-600",
    specialty: "Business Management"
  },
  Geography: {
    name: "Dr. Kavita Nair",
    icon: Globe,
    color: "text-lime-600",
    specialty: "Earth & Environment"
  },
  History: {
    name: "Prof. Arjun Desai",
    icon: BookOpen,
    color: "text-stone-600",
    specialty: "Past & Present"
  },
  "General Knowledge": {
    name: "Prof. Suresh Kumar",
    icon: Brain,
    color: "text-fuchsia-600",
    specialty: "Current Affairs"
  },
  "Environmental Studies": {
    name: "Dr. Maya Reddy",
    icon: Globe,
    color: "text-green-500",
    specialty: "Nature & Ecology"
  },
  // Professional Programs
  CAT: {
    name: "Prof. Amit Agarwal",
    icon: Target,
    color: "text-red-600",
    specialty: "MBA Entrance Expert"
  },
  "Company Secretary": {
    name: "CS Ramesh Iyer",
    icon: Scale,
    color: "text-slate-600",
    specialty: "Corporate Law"
  },
  CMA: {
    name: "CMA Sunil Kapoor",
    icon: Calculator,
    color: "text-blue-500",
    specialty: "Cost Management"
  },
  CFA: {
    name: "Dr. Michael Chen",
    icon: DollarSign,
    color: "text-yellow-600",
    specialty: "Investment Analysis"
  },
  // Medical & Technical
  Anatomy: {
    name: "Dr. Pradeep Nair",
    icon: User,
    color: "text-rose-600",
    specialty: "Human Body"
  },
  Pharmacology: {
    name: "Dr. Smita Rao",
    icon: Pill,
    color: "text-blue-400",
    specialty: "Drug Science"
  },
  "Data Structures": {
    name: "Prof. Karan Mehta",
    icon: Code,
    color: "text-purple-500",
    specialty: "Algorithms"
  },
  "Operating Systems": {
    name: "Prof. Deepak Shah",
    icon: Code,
    color: "text-gray-600",
    specialty: "System Design"
  },
  // Additional subjects
  Taxation: {
    name: "CA Rajesh Khanna",
    icon: FileText,
    color: "text-orange-500",
    specialty: "Tax Laws"
  },
  "Financial Accounting": {
    name: "Prof. Neha Gupta",
    icon: Calculator,
    color: "text-indigo-500",
    specialty: "Financial Reporting"
  },
  "Art Concepts": {
    name: "Prof. Anjali Bose",
    icon: Palette,
    color: "text-pink-500",
    specialty: "Creative Arts"
  },
  // JEE/NEET specialized
  "JEE Math": {
    name: "Prof. Anand Kumar",
    icon: Calculator,
    color: "text-blue-700",
    specialty: "JEE Mathematics"
  },
  "NEET Biology": {
    name: "Dr. Sunita Reddy",
    icon: Dna,
    color: "text-green-700",
    specialty: "NEET Biology"
  }
};

export default function TutorCard({ subject, isSelected, onClick }: TutorCardProps) {
  const tutor = tutorInfo[subject];
  if (!tutor) return null;

  const Icon = tutor.icon;

  return (
    <Card 
      className={`group cursor-pointer transition-all duration-200 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] relative overflow-hidden ${
        isSelected ? 'ring-2 ring-primary shadow-xl bg-primary/5' : 'hover:border-primary/50'
      }`}
      onClick={onClick}
    >
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="px-2 py-1 rounded-full bg-primary/20 text-xs font-semibold text-primary backdrop-blur">
          Expert
        </span>
      </div>
      
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`relative p-3 rounded-full bg-secondary/20 ${tutor.color} transition-transform ${isSelected ? 'scale-110' : 'group-hover:scale-105'}`}>
          <div className="absolute inset-0 bg-primary/20 blur-lg opacity-0 group-hover:opacity-100 transition-opacity" />
          <Icon className="w-6 h-6 relative z-10" />
        </div>
        <div className="flex-1">
          <div className="font-semibold">{tutor.name}</div>
          <div className="text-xs text-muted-foreground">{subject}</div>
          <Badge variant="secondary" className="mt-1 text-xs">
            {tutor.specialty}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
