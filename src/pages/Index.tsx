import React from "react";
import { Navigation } from "@/components/landing/Navigation";
import { Hero } from "@/components/landing/Hero";
import { Footer } from "@/components/shared/Footer";
import { FeatureShowcase } from "@/components/landing/FeatureShowcase";
import { DrishtiShowcase } from "@/components/landing/DrishtiShowcase";
import { ComparisonTable } from "@/components/landing/ComparisonTable";
import { CTA } from "@/components/landing/CTA";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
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
