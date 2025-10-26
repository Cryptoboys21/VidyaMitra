import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { PageHero } from "@/components/shared/PageHero";
import { FAQ as FAQSection } from "@/components/landing/FAQ";
import { CTA } from "@/components/landing/CTA";

const FAQ = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="pt-32 pb-16">
        <div className="container mx-auto px-4">
          <PageHero 
            badge="Got Questions?"
            badgeIcon="❓"
            title="Answers to Your"
            titleHighlight="Biggest Concerns"
            subtitle="Everything parents and students ask before joining LearnAI."
            badgeColor="bg-accent/10 text-accent"
          />
        </div>
        
        <FAQSection />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default FAQ;
