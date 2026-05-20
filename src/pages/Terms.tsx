import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/shared/Footer";
import SEOHead from "@/components/shared/SEOHead";

export default function Terms() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/5 to-primary/5">
      <SEOHead
        title="Terms of Service — VidyaMitra"
        description="Read the VidyaMitra terms of service governing use of our AI tutors, dashboards, and platform."
        canonical="https://tutorai-flow.lovable.app/terms"
      />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">Terms of Service</CardTitle>
            <CardDescription>Last updated: {new Date().toLocaleDateString()}</CardDescription>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none space-y-6">
            <section>
              <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
              <p>
                By accessing and using LearnAI ("the Service"), you accept and agree to be bound by the terms 
                and provision of this agreement. If you do not agree to these Terms of Service, please do not 
                use the Service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">2. Description of Service</h2>
              <p>
                LearnAI provides AI-powered educational tutoring services for students from school to professional 
                levels. The Service includes personalized learning assistance, practice questions, progress tracking, 
                and related educational features.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">3. User Accounts</h2>
              <h3 className="text-lg font-medium mt-3 mb-2">3.1 Registration</h3>
              <p>
                You must create an account to use the Service. You agree to provide accurate, current, and complete 
                information during registration and to update such information to keep it accurate, current, and complete.
              </p>
              <h3 className="text-lg font-medium mt-3 mb-2">3.2 Account Security</h3>
              <p>
                You are responsible for safeguarding your password and for all activities that occur under your account. 
                You must immediately notify us of any unauthorized use of your account.
              </p>
              <h3 className="text-lg font-medium mt-3 mb-2">3.3 Age Requirements</h3>
              <p>
                Users under 13 years of age must have parental consent to use the Service. Parent accounts can be 
                created to monitor and manage student accounts.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">4. Subscription and Payment</h2>
              <h3 className="text-lg font-medium mt-3 mb-2">4.1 Subscription Plans</h3>
              <p>
                The Service offers various subscription plans with different features and usage limits. Details of 
                each plan are provided on our pricing page.
              </p>
              <h3 className="text-lg font-medium mt-3 mb-2">4.2 Billing</h3>
              <p>
                Subscriptions are billed in advance on a recurring basis. You authorize us to charge your payment 
                method for the subscription fees.
              </p>
              <h3 className="text-lg font-medium mt-3 mb-2">4.3 Refunds</h3>
              <p>
                Refund requests are evaluated on a case-by-case basis. Please contact our support team for refund 
                inquiries within 7 days of purchase.
              </p>
              <h3 className="text-lg font-medium mt-3 mb-2">4.4 Changes to Pricing</h3>
              <p>
                We reserve the right to modify subscription fees with 30 days' notice. Changes will not affect your 
                current billing cycle.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">5. Acceptable Use</h2>
              <p>You agree not to:</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>Use the Service for any illegal or unauthorized purpose</li>
                <li>Attempt to gain unauthorized access to the Service or related systems</li>
                <li>Share your account credentials with others</li>
                <li>Abuse the AI system by submitting inappropriate content</li>
                <li>Use automated systems or bots to access the Service</li>
                <li>Reverse engineer or attempt to extract source code from the Service</li>
                <li>Resell or redistribute the Service without authorization</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">6. Intellectual Property</h2>
              <p>
                All content, features, and functionality of the Service are owned by LearnAI and are protected by 
                international copyright, trademark, and other intellectual property laws. You retain ownership of 
                content you submit, but grant us a license to use it to provide the Service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">7. AI-Generated Content</h2>
              <p>
                Our Service uses artificial intelligence to generate educational content and responses. While we 
                strive for accuracy, AI-generated content may occasionally contain errors. Users should verify 
                important information independently. We are not responsible for decisions made based solely on 
                AI-generated content.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">8. Termination</h2>
              <p>
                We may terminate or suspend your account immediately, without prior notice or liability, for any 
                reason, including breach of these Terms. Upon termination, your right to use the Service will 
                immediately cease. You may also delete your account at any time through your account settings.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">9. Limitation of Liability</h2>
              <p>
                To the maximum extent permitted by law, LearnAI shall not be liable for any indirect, incidental, 
                special, consequential, or punitive damages resulting from your use of or inability to use the Service. 
                Our total liability shall not exceed the amount you paid us in the last 12 months.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">10. Disclaimer of Warranties</h2>
              <p>
                The Service is provided "as is" and "as available" without warranties of any kind, either express or 
                implied. We do not guarantee that the Service will be uninterrupted, secure, or error-free.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">11. Changes to Terms</h2>
              <p>
                We reserve the right to modify these Terms at any time. We will notify users of material changes via 
                email or through the Service. Your continued use of the Service after changes constitutes acceptance 
                of the modified Terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">12. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with applicable laws, without regard to 
                conflict of law provisions.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">13. Contact Information</h2>
              <p>
                For questions about these Terms, please contact us at:
                <br />
                Email: support@learnai.app
                <br />
                Or through our support system within the application.
              </p>
            </section>

            <div className="bg-muted p-4 rounded-lg mt-8">
              <p className="text-sm text-muted-foreground">
                By using LearnAI, you acknowledge that you have read, understood, and agree to be bound by these 
                Terms of Service.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}
