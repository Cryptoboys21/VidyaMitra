import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Atom, FlaskConical, Dna, Code } from "lucide-react";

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
  }
};

export default function TutorCard({ subject, isSelected, onClick }: TutorCardProps) {
  const tutor = tutorInfo[subject];
  if (!tutor) return null;

  const Icon = tutor.icon;

  return (
    <Card 
      className={`cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] ${
        isSelected ? 'ring-2 ring-primary shadow-lg bg-primary/5' : 'hover:border-primary/50'
      }`}
      onClick={onClick}
    >
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`p-3 rounded-full bg-secondary/20 ${tutor.color} transition-transform ${isSelected ? 'scale-110' : ''}`}>
          <Icon className="w-6 h-6" />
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
