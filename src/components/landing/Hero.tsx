import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Brain, Sparkles, TrendingUp, Users, BookOpen, Award } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { NeuralBackground } from "./NeuralBackground";

export const Hero = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [activeLevel, setActiveLevel] = useState(0);
  
  const educationLevels = [
    { label: "K-5", color: "from-purple-400 to-cyan-400", icon: "🎒" },
    { label: "6-8", color: "from-cyan-400 to-blue-600", icon: "📚" },
    { label: "9-12", color: "from-blue-600 to-blue-800", icon: "🎓" },
    { label: "College", color: "from-blue-800 to-purple-700", icon: "🏛️" },
    { label: "Professional", color: "from-purple-700 to-primary", icon: "💼" }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveLevel((prev) => (prev + 1) % educationLevels.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-b from-background via-primary/5 to-background pt-32">
      <NeuralBackground />
      
      <div className="absolute top-24 left-0 right-0 h-1 bg-muted/20">
        <div 
          className="h-full bg-gradient-to-r from-purple-400 via-blue-600 to-purple-700 transition-all duration-1000"
          style={{ width: `${((activeLevel + 1) / educationLevels.length) * 100}%` }}
        />
      </div>

      <div className="container mx-auto px-4 relative z-10 py-12">
        <div className="max-w-7xl mx-auto space-y-16">
          
          <div className="text-center space-y-8 animate-fade-in">
            <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10 border border-primary/20 backdrop-blur-sm">
              <Brain className="h-5 w-5 text-primary animate-pulse" />
              <span className="text-sm font-semibold text-primary">
                Powered by Subject-Specialized AI Tutors
              </span>
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold font-display leading-[1.1] tracking-tight">
              AI That{" "}
              <span className="relative inline-block">
                <span className="text-gradient bg-gradient-to-r from-purple-400 via-blue-600 to-cyan-400 bg-clip-text text-transparent">
                  Teaches
                </span>
                <div className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-purple-400 via-blue-600 to-cyan-400 blur-sm" />
              </span>
              <br />
              Not Just Answers
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
              From <strong className="text-foreground">Elementary School</strong> to{" "}
              <strong className="text-foreground">CFA/CA/MBA</strong> — One Platform,{" "}
              <strong className="text-primary">28 Specialized AI Tutors</strong>
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 animate-fade-up">
            {educationLevels.map((level, index) => (
              <button
                key={level.label}
                onClick={() => setActiveLevel(index)}
                className={`px-6 py-3 rounded-full font-semibold transition-all duration-300 ${
                  activeLevel === index
                    ? `bg-gradient-to-r ${level.color} text-white shadow-lg scale-105`
                    : 'bg-card/50 text-muted-foreground hover:bg-card border border-border'
                }`}
              >
                <span className="mr-2">{level.icon}</span>
                {level.label}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { icon: BookOpen, title: "Upload Syllabus", time: "30 sec", color: "primary" },
              { icon: Brain, title: "AI Maps Learning", time: "2 min", color: "accent" },
              { icon: TrendingUp, title: "Progressive Mastery", time: "Your Pace", color: "success" }
            ].map((step, idx) => (
              <Card key={idx} className="group p-8 text-center hover:shadow-xl transition-all duration-500 bg-card/80 backdrop-blur border-2 border-transparent hover:border-primary/30">
                <div className="relative inline-block mb-4">
                  <div className={`absolute inset-0 bg-${step.color} blur-xl opacity-50 group-hover:opacity-75 transition-opacity`} />
                  <div className={`relative p-4 rounded-2xl bg-${step.color}/10`}>
                    <step.icon className={`h-8 w-8 text-${step.color}`} />
                  </div>
                </div>
                <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.time}</p>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {[
              { stat: "28+", label: "AI Tutors", icon: Brain },
              { stat: "15K+", label: "Active Learners", icon: Users },
              { stat: "92%", label: "Grade Improvement", icon: TrendingUp },
              { stat: "50+", label: "Countries", icon: Award }
            ].map((item, idx) => (
              <Card key={idx} className="p-6 text-center bg-card/50 backdrop-blur hover:bg-card transition-all">
                <item.icon className="h-6 w-6 text-primary mx-auto mb-3" />
                <p className="text-4xl font-bold text-gradient bg-gradient-primary bg-clip-text text-transparent mb-1">{item.stat}</p>
                <p className="text-sm text-muted-foreground">{item.label}</p>
              </Card>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              size="lg" 
              className="text-lg px-12 py-8 rounded-full bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-600 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 group"
              onClick={() => navigate('/auth')}
            >
              <Brain className="mr-2 h-5 w-5 group-hover:animate-pulse" />
              Start Learning Now
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="text-lg px-8 py-8 rounded-full border-2 border-primary hover:bg-primary/10 transition-all duration-300 hover:scale-105"
              onClick={() => navigate('/auth?redirect=/demo')}
            >
              Try Free Demo →
            </Button>
          </div>

          <p className="text-center text-sm text-muted-foreground">
            ✓ 7-Day Free Trial • ✓ No Credit Card • ✓ 28 Specialized AI Tutors
          </p>
        </div>
      </div>
    </section>
  );
};
