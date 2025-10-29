import React from "react";
import { Navigation } from "@/components/landing/Navigation";
import { Hero } from "@/components/landing/Hero";
import { AnimatedStats } from "@/components/landing/AnimatedStats";
import { EducationLevels } from "@/components/landing/EducationLevels";
import { AITeachingFlow } from "@/components/landing/AITeachingFlow";
import { Features } from "@/components/landing/Features";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Testimonials } from "@/components/landing/Testimonials";
import { SimplePricing } from "@/components/landing/SimplePricing";
import { CTA } from "@/components/landing/CTA";
import { FAQ } from "@/components/landing/FAQ";
import { Footer } from "@/components/shared/Footer";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main>
        <Hero />
        <AnimatedStats />
        <EducationLevels />
        <AITeachingFlow />
        <Features />
        <HowItWorks />
        <Testimonials />
        <SimplePricing />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
