import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import { FAQ as FAQSection } from "@/components/landing/FAQ";
import { CTA } from "@/components/landing/CTA";
import SEOHead from "@/components/shared/SEOHead";
import { useTranslation } from "@/hooks/useTranslation";

const FAQ = () => {
  const { t } = useTranslation();
  const questions = (t("faq.questions") as any) || [];
  const faqSchema = Array.isArray(questions) && questions.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map((q: any) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: { "@type": "Answer", text: q.answer }
    }))
  } : undefined;

  return (
    <div className="min-h-screen">
      <SEOHead
        title="FAQ — Common Questions About VidyaMitra AI Tutors"
        description="Answers about VidyaMitra's AI tutors, Learning DNA, parent dashboards, pricing, and supported languages."
        canonical="https://tutorai-flow.lovable.app/faq"
        schema={faqSchema}
      />
      <Navigation />
      <main className="pt-32 pb-16">
        <FAQSection />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default FAQ;
