import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GraduationCap, BookOpen, Briefcase, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

const levels = [
  {
    category: "School (K-12)",
    icon: GraduationCap,
    gradient: "from-purple-400 to-blue-600",
    subjects: ["Mathematics", "Physics", "Chemistry", "Biology", "English", "Hindi"],
    examples: "CBSE, ICSE, State Boards",
    color: "bg-primary"
  },
  {
    category: "Competitive Exams",
    icon: TrendingUp,
    gradient: "from-blue-600 to-blue-800",
    subjects: ["JEE Mathematics", "NEET Biology", "CAT Quantitative"],
    examples: "JEE, NEET, CAT, UPSC",
    color: "bg-accent"
  },
  {
    category: "College & University",
    icon: BookOpen,
    gradient: "from-blue-800 to-purple-700",
    subjects: ["Data Structures", "Operating Systems", "Anatomy", "Pharmacology"],
    examples: "B.Tech, MBBS, B.Com, BA",
    color: "bg-secondary"
  },
  {
    category: "Professional Certifications",
    icon: Briefcase,
    gradient: "from-purple-700 to-primary",
    subjects: ["CFA", "CMA", "CA (Chartered Accountant)", "Company Secretary"],
    examples: "CFA, CMA, CA, CS, MBA",
    color: "bg-success"
  }
];

export const EducationLevels = () => {
  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-muted/20 via-transparent to-muted/20" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold">
            All Education Levels Covered
          </span>
          <h2 className="text-4xl md:text-5xl font-bold font-display mt-6 mb-4">
            One Platform for{" "}
            <span className="text-gradient bg-gradient-primary bg-clip-text text-transparent">Every Learning Journey</span>
          </h2>
          <p className="text-xl text-muted-foreground">
            From kindergarten homework to CFA Level 3 — specialized AI tutors for each subject
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
          {levels.map((level, idx) => (
            <Card 
              key={idx}
              className="group p-8 hover:shadow-2xl transition-all duration-500 bg-card/80 backdrop-blur border-2 border-transparent hover:border-primary/30 hover:-translate-y-2"
            >
              <div className={`p-4 rounded-2xl bg-gradient-to-br ${level.gradient} w-fit mb-6 group-hover:scale-110 transition-transform`}>
                <level.icon className="h-8 w-8 text-white" />
              </div>
              
              <h3 className="text-xl font-bold mb-3">{level.category}</h3>
              
              <div className="space-y-2 mb-4">
                {level.subjects.map((subject, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className={`w-1.5 h-1.5 rounded-full ${level.color}`} />
                    <span>{subject}</span>
                  </div>
                ))}
              </div>
              
              <p className="text-sm text-muted-foreground border-t pt-4">
                <strong>Examples:</strong> {level.examples}
              </p>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <Link to="/features">
            <Button variant="outline" size="lg" className="rounded-full">
              View All 28 AI Tutors →
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};
