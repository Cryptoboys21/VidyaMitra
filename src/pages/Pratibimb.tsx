import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PratibimbHero } from "@/components/pratibimb/PratibimbHero";
import { PratibimbFeatures } from "@/components/pratibimb/PratibimbFeatures";
import { PratibimbHowItWorks } from "@/components/pratibimb/PratibimbHowItWorks";
import { PratibimbProblemSolution } from "@/components/pratibimb/PratibimbProblemSolution";
import { PratibimbCTA } from "@/components/pratibimb/PratibimbCTA";
import SEOHead from "@/components/shared/SEOHead";

const Pratibimb = () => {
  return (
    <>
      <SEOHead
        title="Pratibimb — Digital Twin for Schools & Institutes | VidyaMitra"
        description="Create a complete digital replica of your school, college, or coaching class. AI-powered homework grading, Learning DNA tracking, and mastery monitoring for every student."
      />
      <Navigation />
      <main>
        <PratibimbHero />
        <PratibimbFeatures />
        <PratibimbHowItWorks />
        <PratibimbProblemSolution />
        <PratibimbCTA />
      </main>
      <Footer />
    </>
  );
};

export default Pratibimb;
