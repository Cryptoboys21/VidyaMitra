import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/shared/Footer";
import SEOHead from "@/components/shared/SEOHead";

export default function Privacy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Privacy Policy — VidyaMitra"
        description="How VidyaMitra collects, uses, and protects student, parent, and institution data across our learning platform."
        canonical="https://tutorai-flow.lovable.app/privacy"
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
            <CardTitle className="text-3xl">Privacy Policy</CardTitle>
            <CardDescription>Last updated: {new Date().toLocaleDateString()}</CardDescription>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none space-y-6">
            <section>
              <h2 className="text-xl font-semibold mb-3">1. Introduction</h2>
              <p>
                LearnAI ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains 
                how we collect, use, disclose, and safeguard your information when you use our AI-powered educational 
                platform.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">2. Information We Collect</h2>
              <h3 className="text-lg font-medium mt-3 mb-2">2.1 Information You Provide</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Account Information:</strong> Name, email address, password, grade/education level, 
                curriculum type, and other profile details</li>
                <li><strong>Educational Content:</strong> Questions you ask, answers you provide, textbook content 
                you upload, and learning progress data</li>
                <li><strong>Payment Information:</strong> Billing details processed securely through our payment 
                processor (we do not store complete payment card details)</li>
                <li><strong>Communication:</strong> Messages sent through support channels or feedback forms</li>
              </ul>

              <h3 className="text-lg font-medium mt-3 mb-2">2.2 Automatically Collected Information</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Usage Data:</strong> Pages visited, features used, time spent, and interaction patterns</li>
                <li><strong>Device Information:</strong> Device type, operating system, browser type, and IP address</li>
                <li><strong>Performance Data:</strong> Error logs and diagnostic information to improve service quality</li>
              </ul>

              <h3 className="text-lg font-medium mt-3 mb-2">2.3 Cookies and Tracking</h3>
              <p>
                We use essential cookies for authentication and session management. We do not use third-party tracking 
                cookies for advertising purposes.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">3. How We Use Your Information</h2>
              <p>We use collected information to:</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>Provide, maintain, and improve our AI tutoring services</li>
                <li>Personalize your learning experience based on your education level and progress</li>
                <li>Process payments and manage subscriptions</li>
                <li>Send important updates about your account and service changes</li>
                <li>Respond to your support requests and feedback</li>
                <li>Generate analytics to improve educational outcomes (aggregated and anonymized)</li>
                <li>Detect and prevent fraud, abuse, and security issues</li>
                <li>Comply with legal obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">4. AI and Machine Learning</h2>
              <p>
                Our Service uses artificial intelligence to provide personalized tutoring. Your questions and 
                interactions may be used to:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>Generate personalized responses and explanations</li>
                <li>Improve AI model accuracy and educational content quality</li>
                <li>Create better learning recommendations</li>
              </ul>
              <p className="mt-3">
                All AI training data is anonymized and cannot be traced back to individual users. We do not share 
                your personal educational data with third-party AI model providers.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">5. Information Sharing and Disclosure</h2>
              <p>We do not sell your personal information. We may share information in these circumstances:</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li><strong>Parent/Guardian Access:</strong> Parents can view their linked student's progress and 
                activity (for users under 18)</li>
                <li><strong>Service Providers:</strong> Third-party vendors who help us operate the Service 
                (payment processors, cloud hosting, email services) under strict confidentiality agreements</li>
                <li><strong>Legal Requirements:</strong> When required by law, court order, or to protect rights 
                and safety</li>
                <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets 
                (users will be notified)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">6. Data Security</h2>
              <p>
                We implement industry-standard security measures to protect your information:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>Encryption of data in transit (HTTPS/TLS) and at rest</li>
                <li>Secure authentication with password hashing</li>
                <li>Regular security audits and vulnerability assessments</li>
                <li>Access controls limiting employee access to personal data</li>
                <li>Automated backups and disaster recovery systems</li>
              </ul>
              <p className="mt-3">
                However, no system is completely secure. We cannot guarantee absolute security of your information.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">7. Children's Privacy</h2>
              <p>
                Our Service is designed for educational purposes and may be used by children under 13 with parental 
                consent. We comply with applicable children's privacy laws:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>We collect only information necessary to provide the Service</li>
                <li>Parents can review, update, or delete their child's information</li>
                <li>We do not condition participation on disclosure of more information than necessary</li>
                <li>Parents receive notifications about their child's account activity</li>
              </ul>
              <p className="mt-3">
                Parents can manage their child's account through the Parent Dashboard or by contacting us directly.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">8. Data Retention</h2>
              <p>
                We retain your information for as long as your account is active or as needed to provide services. 
                Specifically:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li><strong>Account Data:</strong> Retained until account deletion plus 30 days for recovery</li>
                <li><strong>Learning History:</strong> Retained while account is active for progress tracking</li>
                <li><strong>Payment Records:</strong> Retained for 7 years for accounting and tax purposes</li>
                <li><strong>Anonymized Analytics:</strong> Retained indefinitely for service improvement</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">9. Your Rights and Choices</h2>
              <p>You have the right to:</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li><strong>Access:</strong> Request a copy of your personal data</li>
                <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                <li><strong>Deletion:</strong> Request deletion of your account and associated data</li>
                <li><strong>Data Portability:</strong> Receive your data in a structured format</li>
                <li><strong>Opt-out:</strong> Unsubscribe from marketing emails (service emails still required)</li>
                <li><strong>Restrict Processing:</strong> Limit how we use your information in certain circumstances</li>
              </ul>
              <p className="mt-3">
                To exercise these rights, contact us at privacy@learnai.app or through your account settings.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">10. International Data Transfers</h2>
              <p>
                Your information may be transferred to and processed in countries other than your country of residence. 
                These countries may have different data protection laws. We ensure appropriate safeguards are in place 
                to protect your information in accordance with this Privacy Policy.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">11. Third-Party Services</h2>
              <p>
                Our Service may contain links to third-party websites or integrate with third-party services. We are 
                not responsible for their privacy practices. We encourage you to review their privacy policies.
              </p>
              <p className="mt-3">Third-party services we use include:</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>Payment processing (compliant with PCI-DSS standards)</li>
                <li>Cloud infrastructure (with data encryption and access controls)</li>
                <li>Email delivery services (for transactional emails only)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">12. Changes to Privacy Policy</h2>
              <p>
                We may update this Privacy Policy periodically. We will notify you of material changes via email or 
                through a prominent notice in the Service. Your continued use after changes indicates acceptance of 
                the updated policy.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">13. Contact Us</h2>
              <p>
                For questions about this Privacy Policy or our data practices, contact us at:
              </p>
              <ul className="list-none space-y-1 mt-2">
                <li><strong>Email:</strong> privacy@learnai.app</li>
                <li><strong>Data Protection Officer:</strong> dpo@learnai.app</li>
                <li><strong>Support:</strong> Through your account dashboard</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-3">14. Compliance</h2>
              <p>
                We comply with applicable data protection regulations including:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>General Data Protection Regulation (GDPR) for EU users</li>
                <li>Children's Online Privacy Protection Act (COPPA) for US users under 13</li>
                <li>Family Educational Rights and Privacy Act (FERPA) principles</li>
                <li>California Consumer Privacy Act (CCPA) for California residents</li>
              </ul>
            </section>

            <div className="bg-muted p-4 rounded-lg mt-8">
              <p className="text-sm text-muted-foreground">
                <strong>Your Privacy Matters:</strong> If you have concerns about how your data is being used, 
                please contact us. We are committed to addressing your concerns and protecting your privacy rights.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}
