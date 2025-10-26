import { Card } from "@/components/ui/card";
import { Upload, Wand2, GraduationCap, Trophy } from "lucide-react";

const steps = [
  {
    icon: <Upload className="h-8 w-8" />,
    number: "01",
    title: "Upload Your Syllabus",
    description: "Take a photo of your textbook index or upload a PDF. Our AI extracts all topics instantly."
  },
  {
    icon: <Wand2 className="h-8 w-8" />,
    number: "02",
    title: "AI Creates Your Path",
    description: "Get a personalized learning roadmap with estimated timelines and difficulty levels."
  },
  {
    icon: <GraduationCap className="h-8 w-8" />,
    number: "03",
    title: "Learn with AI Tutors",
    description: "Study each topic with dedicated AI tutors. Get explanations, examples, and practice problems."
  },
  {
    icon: <Trophy className="h-8 w-8" />,
    number: "04",
    title: "Test & Progress",
    description: "Take AI-generated quizzes. Pass tests to unlock new topics and track your mastery."
  }
];

export const HowItWorks = () => {
  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold">
            How <span className="text-secondary">LearnAI</span> Works
          </h2>
          <p className="text-xl text-muted-foreground">
            From syllabus to mastery in four simple steps
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <Card 
              key={index}
              className="p-6 relative overflow-hidden group hover:shadow-lg transition-all duration-300"
            >
              <div className="absolute top-0 right-0 text-[120px] font-bold text-muted/5 leading-none">
                {step.number}
              </div>
              
              <div className="relative space-y-4">
                <div className="p-3 rounded-lg bg-gradient-primary w-fit text-primary-foreground group-hover:scale-110 transition-transform">
                  {step.icon}
                </div>
                
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-primary">Step {step.number}</div>
                  <h3 className="text-xl font-semibold">{step.title}</h3>
                  <p className="text-muted-foreground">{step.description}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
