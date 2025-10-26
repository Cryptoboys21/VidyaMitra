import { Card } from "@/components/ui/card";
import { Brain, Bot, TrendingUp, BookOpen, Camera, Video } from "lucide-react";
import personalizedIcon from "@/assets/feature-personalized.jpg";
import tutorIcon from "@/assets/feature-tutor.jpg";
import progressIcon from "@/assets/feature-progress.jpg";

const features = [
  {
    icon: <Brain className="h-8 w-8" />,
    image: personalizedIcon,
    title: "Personalized Learning Paths",
    description: "Upload your syllabus and get a custom learning roadmap tailored to your pace and level.",
    color: "from-primary to-secondary"
  },
  {
    icon: <Bot className="h-8 w-8" />,
    image: tutorIcon,
    title: "AI Subject Tutors",
    description: "Dedicated AI tutors for Math, Physics, Chemistry, Biology, and 50+ subjects. Available 24/7.",
    color: "from-secondary to-accent"
  },
  {
    icon: <TrendingUp className="h-8 w-8" />,
    image: progressIcon,
    title: "Smart Progress Tracking",
    description: "Monitor your learning journey with detailed analytics, test scores, and completion timelines.",
    color: "from-success to-primary"
  },
  {
    icon: <BookOpen className="h-8 w-8" />,
    title: "Step-by-Step Teaching",
    description: "Learn concepts systematically. Master each topic before moving forward with AI-verified tests.",
    color: "from-accent to-primary"
  },
  {
    icon: <Camera className="h-8 w-8" />,
    title: "Image Question Solver",
    description: "Stuck on a problem? Upload a photo and get instant hints, explanations, and guided solutions.",
    color: "from-primary to-success"
  },
  {
    icon: <Video className="h-8 w-8" />,
    title: "AI Video Explainers",
    description: "Visual learner? Generate custom video explanations for any topic in multiple languages.",
    color: "from-secondary to-primary"
  }
];

export const Features = () => {
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-secondary opacity-30" />
      <div className="absolute top-20 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold font-display">
              ✨ Premium Features
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            Everything You Need to{" "}
            <span className="text-gradient">Master Any Subject</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up" style={{ animationDelay: '0.2s' }}>
            Powered by advanced AI, designed for learners from elementary to PhD level
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="group relative p-6 hover:shadow-xl transition-all duration-500 hover:-translate-y-2 border-0 bg-card/50 backdrop-blur overflow-hidden animate-fade-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Gradient border effect */}
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
              <div className="absolute inset-[1px] bg-card rounded-[calc(1rem-1px)]" />
              
              <div className="relative z-10">
                {feature.image ? (
                  <div className="mb-6 rounded-xl overflow-hidden h-48 relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10" />
                    <img 
                      src={feature.image} 
                      alt={feature.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute top-4 left-4 p-3 rounded-xl glass-effect text-primary shadow-soft">
                      {feature.icon}
                    </div>
                  </div>
                ) : (
                  <div className={`mb-6 p-4 rounded-xl bg-gradient-to-br ${feature.color} w-fit shadow-soft group-hover:shadow-glow transition-shadow duration-500`}>
                    <div className="text-primary-foreground group-hover:scale-110 transition-transform duration-300">
                      {feature.icon}
                    </div>
                  </div>
                )}
                <h3 className="text-xl font-semibold mb-3 font-display group-hover:text-primary transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
