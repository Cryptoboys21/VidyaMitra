import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PageHero } from "@/components/shared/PageHero";
import { Pricing as PricingSection } from "@/components/landing/Pricing";
import { Testimonials } from "@/components/landing/Testimonials";
import { CTA } from "@/components/landing/CTA";

const Pricing = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="pt-32 pb-16">
        <div className="container mx-auto px-4">
          <PageHero 
            badge="Fair Pricing for Every Country"
            badgeIcon="💰"
            title="Choose Your"
            titleHighlight="Learning Plan"
            subtitle="Start with Starter, upgrade to Standard when ready. All plans include our unique teaching method."
            badgeColor="bg-success/10 text-success"
          />
        </div>
        
        <PricingSection />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Pricing;
