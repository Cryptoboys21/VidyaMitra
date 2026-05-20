import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PageHero } from "@/components/shared/PageHero";
import { Pricing as PricingSection } from "@/components/landing/Pricing";
import { Testimonials } from "@/components/landing/Testimonials";
import { CTA } from "@/components/landing/CTA";
import SEOHead from "@/components/shared/SEOHead";

const Pricing = () => {
  return (
    <div className="min-h-screen">
      <SEOHead
        title="Pricing — Free Plan & Tier Comparison"
        description="Simple pricing for students, parents, and institutions. Start free, upgrade for more AI questions, voice minutes, and parent reports."
        canonical="https://tutorai-flow.lovable.app/pricing"
      />
      <Navigation />
      <main className="pt-32 pb-16">
        <PricingSection />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Pricing;
