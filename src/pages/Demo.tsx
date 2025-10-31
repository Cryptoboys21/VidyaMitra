import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Zap, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Demo = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-32 pb-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 space-y-6">
            <h1 className="text-4xl md:text-5xl font-bold">
              Experience AI-Powered Learning
              <span className="text-primary"> For Free</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Try our AI tutor with 3 free questions. No credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
              <Button 
                size="lg" 
                onClick={() => navigate('/auth?source=demo')}
                className="text-lg px-8"
              >
                Try Free Demo
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <p className="text-sm text-muted-foreground">
                No credit card required • 3 free questions
              </p>
            </div>
          </div>

          {/* Demo Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto mb-16">
            <div className="text-center space-y-3 p-6 rounded-lg border bg-card">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Instant Access</h3>
              <p className="text-sm text-muted-foreground">
                Start learning immediately with no setup required
              </p>
            </div>
            <div className="text-center space-y-3 p-6 rounded-lg border bg-card">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">AI-Powered Tutoring</h3>
              <p className="text-sm text-muted-foreground">
                Get personalized explanations from our advanced AI tutor
              </p>
            </div>
            <div className="text-center space-y-3 p-6 rounded-lg border bg-card">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Target className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">3 Free Questions</h3>
              <p className="text-sm text-muted-foreground">
                Try before you commit with our generous demo
              </p>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Demo;
