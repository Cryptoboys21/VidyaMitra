import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  GraduationCap, Atom, FlaskConical, Dna, Code, Book, Globe, 
  Calculator, Building, TrendingUp, Briefcase, Scale, FileText,
  Heart, Pill, User, Target, BookOpen, DollarSign, Users, Brain, Palette,
  Leaf, Lightbulb
} from "lucide-react";
import { useTranslation } from '@/hooks/useTranslation';

interface TutorCardProps {
  subject: string;
  isSelected: boolean;
  onClick: () => void;
}

const tutorIcons: Record<string, { icon: any; color: string }> = {
  Math: { icon: GraduationCap, color: "text-blue-600" },
  Physics: { icon: Atom, color: "text-purple-600" },
  Chemistry: { icon: FlaskConical, color: "text-green-600" },
  Biology: { icon: Dna, color: "text-pink-600" },
  "Computer Science": { icon: Code, color: "text-orange-600" },
  English: { icon: Book, color: "text-indigo-600" },
  Hindi: { icon: BookOpen, color: "text-amber-600" },
  "Social Science": { icon: Globe, color: "text-teal-600" },
  Economics: { icon: TrendingUp, color: "text-emerald-600" },
  Accountancy: { icon: Calculator, color: "text-cyan-600" },
  "Business Studies": { icon: Briefcase, color: "text-violet-600" },
  Geography: { icon: Globe, color: "text-lime-600" },
  History: { icon: BookOpen, color: "text-stone-600" },
  "General Knowledge": { icon: Brain, color: "text-fuchsia-600" },
  "Environmental Studies": { icon: Globe, color: "text-green-500" },
  CAT: { icon: Target, color: "text-red-600" },
  "Company Secretary": { icon: Scale, color: "text-slate-600" },
  CMA: { icon: Calculator, color: "text-blue-500" },
  CFA: { icon: DollarSign, color: "text-yellow-600" },
  Anatomy: { icon: User, color: "text-rose-600" },
  Pharmacology: { icon: Pill, color: "text-blue-400" },
  "Data Structures": { icon: Code, color: "text-purple-500" },
  "Operating Systems": { icon: Code, color: "text-gray-600" },
  Taxation: { icon: FileText, color: "text-orange-500" },
  "Financial Accounting": { icon: Calculator, color: "text-indigo-500" },
  "Art Concepts": { icon: Palette, color: "text-pink-500" },
  "JEE Math": { icon: Calculator, color: "text-blue-700" },
  "NEET Biology": { icon: Dna, color: "text-green-700" },
  Polity: { icon: Scale, color: "text-purple-500" },
  Economy: { icon: TrendingUp, color: "text-green-500" },
  Ethics: { icon: Heart, color: "text-red-500" },
  Environment: { icon: Leaf, color: "text-emerald-500" },
  "Science & Tech": { icon: Lightbulb, color: "text-cyan-500" },
  Marathi: { icon: BookOpen, color: "text-orange-500" }
};

export default function TutorCard({ subject, isSelected, onClick }: TutorCardProps) {
  const { t } = useTranslation();
  const tutorInfo = tutorIcons[subject];
  if (!tutorInfo) return null;

  const Icon = tutorInfo.icon;
  const tutorName = t(`tutors.${subject}.name`);
  const tutorSpecialty = t(`tutors.${subject}.specialty`);
  const translatedSubject = t(`subjects.${subject}`);

  return (
    <Card 
      variant={isSelected ? "gradient" : "glass"}
      className={`cursor-pointer transition-all duration-300 hover-lift click-scale group ${
        isSelected ? 'ring-2 ring-primary/50 shadow-lg' : 'hover:border-primary/30'
      }`}
      onClick={onClick}
    >
      <CardContent className="p-5 flex items-center gap-4">
        <div className={`p-3 rounded-xl bg-gradient-to-br from-primary/10 to-secondary/10 ${tutorInfo.color} transition-all duration-300 ${isSelected ? 'scale-110 shadow-soft' : 'group-hover:scale-105'}`}>
          <Icon className="w-7 h-7" />
        </div>
        <div className="flex-1">
          <div className="font-semibold text-base mb-0.5">{tutorName}</div>
          <div className="text-xs text-muted-foreground mb-2">{translatedSubject}</div>
          <Badge variant="secondary" className="text-xs shadow-xs">
            {tutorSpecialty}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
