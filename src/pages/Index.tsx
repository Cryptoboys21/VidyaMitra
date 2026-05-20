import React from "react";
import { Navigation } from "@/components/landing/Navigation";
import { Hero } from "@/components/landing/Hero";
import { Footer } from "@/components/shared/Footer";
import { FeatureShowcase } from "@/components/landing/FeatureShowcase";
import { DrishtiShowcase } from "@/components/landing/DrishtiShowcase";
import { ComparisonTable } from "@/components/landing/ComparisonTable";
import { CTA } from "@/components/landing/CTA";
import SEOHead from "@/components/shared/SEOHead";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="VidyaMitra — The AI OS for Learning & Accountability"
        description="Socratic AI tutors, Learning DNA, Drishti notebook scanner, and Pratibimb digital twins. Verified outcomes for students, parents, and institutions."
        canonical="https://tutorai-flow.lovable.app/"
      />
      <Navigation />
      <main>
        <Hero />
        <FeatureShowcase />
        <DrishtiShowcase />
        <ComparisonTable />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
