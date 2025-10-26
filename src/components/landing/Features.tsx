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
    description: "Upload your syllabus and get a custom learning roadmap tailored to your pace and level."
  },
  {
    icon: <Bot className="h-8 w-8" />,
    image: tutorIcon,
    title: "AI Subject Tutors",
    description: "Dedicated AI tutors for Math, Physics, Chemistry, Biology, and 50+ subjects. Available 24/7."
  },
  {
    icon: <TrendingUp className="h-8 w-8" />,
    image: progressIcon,
    title: "Smart Progress Tracking",
    description: "Monitor your learning journey with detailed analytics, test scores, and completion timelines."
  },
  {
    icon: <BookOpen className="h-8 w-8" />,
    title: "Step-by-Step Teaching",
    description: "Learn concepts systematically. Master each topic before moving forward with AI-verified tests."
  },
  {
    icon: <Camera className="h-8 w-8" />,
    title: "Image Question Solver",
    description: "Stuck on a problem? Upload a photo and get instant hints, explanations, and guided solutions."
  },
  {
    icon: <Video className="h-8 w-8" />,
    title: "AI Video Explainers",
    description: "Visual learner? Generate custom video explanations for any topic in multiple languages."
  }
];

export const Features = () => {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold">
            Everything You Need to <span className="text-primary">Master Any Subject</span>
          </h2>
          <p className="text-xl text-muted-foreground">
            Powered by advanced AI, designed for learners from elementary to PhD level
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
            >
              {feature.image ? (
                <div className="mb-4 rounded-lg overflow-hidden h-48 relative">
                  <img 
                    src={feature.image} 
                    alt={feature.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute top-4 left-4 p-3 rounded-lg bg-background/90 backdrop-blur text-primary">
                    {feature.icon}
                  </div>
                </div>
              ) : (
                <div className="mb-4 p-3 rounded-lg bg-gradient-primary w-fit text-primary-foreground">
                  {feature.icon}
                </div>
              )}
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
