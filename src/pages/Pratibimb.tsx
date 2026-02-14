import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PratibimbHero } from "@/components/pratibimb/PratibimbHero";
import { PratibimbStats } from "@/components/pratibimb/PratibimbStats";
import { PratibimbPainPoints } from "@/components/pratibimb/PratibimbPainPoints";
import { PratibimbFeatures } from "@/components/pratibimb/PratibimbFeatures";
import { PratibimbForWhom } from "@/components/pratibimb/PratibimbForWhom";
import { PratibimbHowItWorks } from "@/components/pratibimb/PratibimbHowItWorks";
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
        <PratibimbStats />
        <PratibimbPainPoints />
        <PratibimbFeatures />
        <PratibimbForWhom />
        <PratibimbHowItWorks />
        <PratibimbCTA />
      </main>
      <Footer />
    </>
  );
};

export default Pratibimb;
