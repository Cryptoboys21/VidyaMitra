import { Card } from "@/components/ui/card";
import { Brain, Bot, TrendingUp, Camera, Clock, Shield, Zap, Target } from "lucide-react";

const problems = [
  {
    icon: <Clock className="h-10 w-10" />,
    problem: "\"My child studies for hours but doesn't understand concepts\"",
    solution: "AI Tutors Explain in YOUR Child's Learning Style",
    benefit: "Understands concepts 3x faster with personalized explanations",
    color: "from-primary to-secondary"
  },
  {
    icon: <Target className="h-10 w-10" />,
    problem: "\"Lost track of syllabus, don't know what to study next\"",
    solution: "AI Maps Your Entire Syllabus Automatically",
    benefit: "Never miss a topic. AI tells you exactly what to study today",
    color: "from-secondary to-accent"
  },
  {
    icon: <Brain className="h-10 w-10" />,
    problem: "\"Stuck on homework problems, no one to help at night\"",
    solution: "Take a Photo, Get Instant Help - 24/7",
    benefit: "Upload any question photo, get step-by-step hints instantly",
    color: "from-accent to-primary"
  },
  {
    icon: <TrendingUp className="h-10 w-10" />,
    problem: "\"Parents have no idea how child is really performing\"",
    solution: "Real-Time Progress Dashboard for Parents",
    benefit: "See exactly what your child learned today and where they struggle",
    color: "from-primary to-success"
  },
  {
    icon: <Zap className="h-10 w-10" />,
    problem: "\"Private tutors are too expensive (₹5-20K/month)\"",
    solution: "World-Class AI Tutoring at ₹99/month",
    benefit: "Save ₹60,000+ yearly. Better results than human tutors",
    color: "from-success to-secondary"
  },
  {
    icon: <Camera className="h-10 w-10" />,
    problem: "\"Child memorizes but doesn't understand WHY\"",
    solution: "AI Tests Understanding, Not Memory",
    benefit: "Forces deep learning. Can't move ahead without mastering",
    color: "from-secondary to-primary"
  }
];

export const Features = () => {
  return (
    <section className="py-32 relative overflow-hidden bg-muted/30">
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-4xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold font-display">
              🎯 Real Problems. Real Solutions.
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            What Other EdTech Companies{" "}
            <span className="text-gradient">Won't Tell You</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            They sell you videos. We give you an AI tutor that actually understands YOUR syllabus, YOUR pace, YOUR language.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {problems.map((item, index) => (
            <Card 
              key={index}
              className="group relative p-8 hover:shadow-xl transition-all duration-500 hover:-translate-y-2 border-0 bg-card/80 backdrop-blur overflow-hidden animate-fade-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Gradient border effect */}
              <div className={`absolute inset-0 bg-gradient-to-br ${item.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
              <div className="absolute inset-[1px] bg-card rounded-[calc(1rem-1px)]" />
              
              <div className="relative z-10 space-y-6">
                <div className={`p-4 rounded-xl bg-gradient-to-br ${item.color} w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110`}>
                  <div className="text-primary-foreground">
                    {item.icon}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
                    <p className="text-sm italic text-muted-foreground leading-relaxed">
                      {item.problem}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold font-display text-primary mb-2 leading-snug">
                      {item.solution}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      ✓ {item.benefit}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Unique Value Proposition */}
        <div className="mt-20 max-w-4xl mx-auto">
          <Card className="p-10 bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 border-2 border-primary/20 animate-fade-up">
            <div className="text-center space-y-6">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Shield className="h-8 w-8 text-primary" />
                <h3 className="text-3xl font-bold font-display">The LearnAI Difference</h3>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6 text-left">
                <div className="space-y-3">
                  <h4 className="font-semibold text-lg text-destructive">❌ Other Platforms:</h4>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Generic video lectures for everyone</li>
                    <li>• No tracking of YOUR syllabus</li>
                    <li>• No way to ask questions</li>
                    <li>• Parents have no visibility</li>
                    <li>• Still need private tutors</li>
                  </ul>
                </div>
                <div className="space-y-3">
                  <h4 className="font-semibold text-lg text-success">✓ LearnAI:</h4>
                  <ul className="space-y-2">
                    <li>• AI personalizes to YOUR textbook</li>
                    <li>• Follows YOUR exact syllabus</li>
                    <li>• Upload photos, get instant help</li>
                    <li>• Parents see real-time progress</li>
                    <li>• Replace expensive tutors completely</li>
                  </ul>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
