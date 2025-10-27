import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import QuickStartDemo from "@/components/landing/QuickStartDemo";
import { Helmet } from "react-helmet";

const Demo = () => {
  return (
    <div className="min-h-screen">
      <Helmet>
        <title>Try AI Tutor Free - No Signup Required | LearnAI</title>
        <meta 
          name="description" 
          content="Try our AI tutor instantly without signup. Get help with math, science, and more - 100% free demo with no strings attached." 
        />
      </Helmet>
      
      <Navigation />
      
      <main className="pt-32 pb-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold">
              Try AI Tutor
              <span className="text-primary"> Instantly</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              No signup, no credit card, no strings attached. Just ask your question and see the magic! ✨
            </p>
          </div>

          <QuickStartDemo />

          {/* Trust Indicators */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center space-y-2">
              <div className="text-3xl">🔒</div>
              <h3 className="font-semibold">100% Safe</h3>
              <p className="text-sm text-muted-foreground">
                No personal data required
              </p>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl">⚡</div>
              <h3 className="font-semibold">Instant Access</h3>
              <p className="text-sm text-muted-foreground">
                Start learning in seconds
              </p>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl">🎯</div>
              <h3 className="font-semibold">Real AI Tutor</h3>
              <p className="text-sm text-muted-foreground">
                Same tech as paid version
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
