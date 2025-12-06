import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import SEOHead from "@/components/shared/SEOHead";
import { EduCoinsHero } from "@/components/educoins/EduCoinsHero";
import { HowItWorksTimeline } from "@/components/educoins/HowItWorksTimeline";
import { DetailedEarningMethods } from "@/components/educoins/DetailedEarningMethods";
import { ImportantRules } from "@/components/educoins/ImportantRules";
import { RewardCategories } from "@/components/educoins/RewardCategories";
import { ProTips } from "@/components/educoins/ProTips";
import { EduCoinsFAQ } from "@/components/educoins/EduCoinsFAQ";
import { EduCoinsCTA } from "@/components/educoins/EduCoinsCTA";

const EduCoinsPage = () => {
  return (
    <>
      <SEOHead
        title="EduCoins - Earn Rewards While Learning | LearnAI"
        description="Turn your learning achievements into real rewards. Earn EduCoins by completing mastery tests, maintaining streaks, and mastering modules. Redeem for Amazon, Netflix, and more! 100 coins = ₹10."
      />
      
      <div className="min-h-screen bg-background">
        <Navigation />
        
        {/* Hero Section with Conversion Rate */}
        <EduCoinsHero />

        {/* How It Works - 4 Step Timeline */}
        <HowItWorksTimeline />

        {/* Detailed Earning Methods with Exact Values */}
        <DetailedEarningMethods />

        {/* Important Rules & Limits */}
        <ImportantRules />

        {/* Reward Categories */}
        <RewardCategories />

        {/* Pro Tips for Maximum Earnings */}
        <ProTips />

        {/* FAQ Section */}
        <EduCoinsFAQ />

        {/* Final CTA */}
        <EduCoinsCTA />

        <Footer />
      </div>
    </>
  );
};

export default EduCoinsPage;
