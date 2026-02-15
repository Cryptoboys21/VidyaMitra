import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import QuickStartDemo from "@/components/landing/QuickStartDemo";

const Demo = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-32 pb-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold">
              Experience AI-Powered Learning
              <span className="text-primary"> For Free</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Try our AI tutor with 3 free questions. Sign in to get started.
            </p>
          </div>

          {/* Interactive Demo Interface */}
          <QuickStartDemo />
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Demo;
