import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from 'https://esm.sh/@react-email/components@0.0.22';
import * as React from 'https://esm.sh/react@18.3.1';

interface SubscriptionConfirmationProps {
  userName: string;
  planName: string;
  amount: number;
  currency: string;
  questionsLimit: number;
  paymentId: string;
  subscriptionEndDate: string;
}

export const SubscriptionConfirmation = ({
  userName,
  planName,
  amount,
  currency,
  questionsLimit,
  paymentId,
  subscriptionEndDate,
}: SubscriptionConfirmationProps) => {
  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
  }).format(amount);

  return (
    <Html>
      <Head />
      <Preview>Payment Successful - Welcome to {planName}!</Preview>
      <Body style={main}>
        <Container style={container}>
          <div style={successBadge}>✅ Payment Successful</div>
          
          <Heading style={h1}>Welcome to {planName}! 🎉</Heading>
          
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>
            Thank you for subscribing to VidyaMitra {planName}! Your payment has been processed successfully
            and your account has been upgraded.
          </Text>

          {/* Payment Details */}
          <Section style={detailsSection}>
            <Heading style={h2}>Payment Details</Heading>
            <table style={detailsTable}>
              <tr>
                <td style={labelCell}>Plan:</td>
                <td style={valueCell}>{planName}</td>
              </tr>
              <tr>
                <td style={labelCell}>Amount Paid:</td>
                <td style={valueCell}><strong>{formattedAmount}</strong></td>
              </tr>
              <tr>
                <td style={labelCell}>Questions Limit:</td>
                <td style={valueCell}>{questionsLimit === -1 ? 'Unlimited' : questionsLimit}</td>
              </tr>
              <tr>
                <td style={labelCell}>Valid Until:</td>
                <td style={valueCell}>{subscriptionEndDate}</td>
              </tr>
              <tr>
                <td style={labelCell}>Payment ID:</td>
                <td style={valueCell}><code style={code}>{paymentId}</code></td>
              </tr>
            </table>
          </Section>

          {/* Benefits */}
          <Section style={benefitsSection}>
            <Heading style={h2}>Your {planName} Benefits</Heading>
            <Text style={benefitItem}>✅ {questionsLimit === -1 ? 'Unlimited' : questionsLimit} AI tutor questions per month</Text>
            <Text style={benefitItem}>✅ Unlimited practice tests</Text>
            <Text style={benefitItem}>✅ Priority support</Text>
            <Text style={benefitItem}>✅ Advanced analytics and insights</Text>
            <Text style={benefitItem}>✅ Personalized learning paths</Text>
            <Text style={benefitItem}>✅ Access to all subjects and topics</Text>
            <Text style={benefitItem}>✅ Concept mastery tracking</Text>
            <Text style={benefitItem}>✅ Real-world examples library</Text>
          </Section>

          {/* Next Steps */}
          <Section style={nextStepsSection}>
            <Heading style={h2}>What's Next?</Heading>
            <Text style={stepItem}>1️⃣ Start asking questions to your AI tutors</Text>
            <Text style={stepItem}>2️⃣ Take practice tests to assess your knowledge</Text>
            <Text style={stepItem}>3️⃣ Build your learning streak for bonus rewards</Text>
            <Text style={stepItem}>4️⃣ Explore real-world examples for every concept</Text>
          </Section>

          <Link
            href={`${Deno.env.get('VITE_SUPABASE_URL')?.replace('https://xjpimmssjqiqoogrzgpg.supabase.co', 'https://vidyamitra.com') || 'https://vidyamitra.com'}/dashboard`}
            style={button}
          >
            Start Learning Now
          </Link>

          <Text style={text}>
            Need help? Reply to this email or contact our support team anytime.
          </Text>

          <Text style={footer}>
            Happy Learning,<br />
            <strong>The VidyaMitra Team</strong>
          </Text>

          <Text style={disclaimer}>
            This is a confirmation of your subscription payment. Keep this email for your records.
            For billing inquiries, please contact support with your Payment ID: {paymentId}
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default SubscriptionConfirmation;

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '40px 20px',
  marginBottom: '64px',
  borderRadius: '8px',
  maxWidth: '600px',
};

const successBadge = {
  backgroundColor: '#10b981',
  color: '#ffffff',
  padding: '8px 16px',
  borderRadius: '20px',
  fontSize: '14px',
  fontWeight: '600',
  display: 'inline-block',
  marginBottom: '24px',
};

const h1 = {
  color: '#1a1a1a',
  fontSize: '28px',
  fontWeight: 'bold',
  margin: '0 0 20px',
  padding: '0',
};

const h2 = {
  color: '#1a1a1a',
  fontSize: '18px',
  fontWeight: '600',
  margin: '0 0 16px',
  padding: '0',
};

const text = {
  color: '#404040',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '14px 0',
};

const detailsSection = {
  margin: '28px 0',
  padding: '24px',
  backgroundColor: '#f8fafc',
  borderRadius: '8px',
  border: '1px solid #e2e8f0',
};

const detailsTable = {
  width: '100%',
  borderCollapse: 'collapse' as const,
};

const labelCell = {
  padding: '10px 0',
  color: '#64748b',
  fontSize: '14px',
  width: '40%',
};

const valueCell = {
  padding: '10px 0',
  color: '#1a1a1a',
  fontSize: '15px',
  fontWeight: '500',
};

const code = {
  backgroundColor: '#f1f5f9',
  color: '#475569',
  padding: '2px 6px',
  borderRadius: '4px',
  fontSize: '13px',
  fontFamily: 'monospace',
};

const benefitsSection = {
  margin: '28px 0',
  padding: '24px',
  backgroundColor: '#ecfdf5',
  borderRadius: '8px',
  border: '1px solid #10b981',
};

const benefitItem = {
  color: '#065f46',
  fontSize: '15px',
  lineHeight: '1.8',
  margin: '8px 0',
};

const nextStepsSection = {
  margin: '28px 0',
  padding: '24px',
  backgroundColor: '#eff6ff',
  borderRadius: '8px',
  border: '1px solid #3b82f6',
};

const stepItem = {
  color: '#1e40af',
  fontSize: '15px',
  lineHeight: '1.8',
  margin: '8px 0',
};

const button = {
  backgroundColor: '#6366f1',
  borderRadius: '6px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  padding: '14px 28px',
  margin: '28px 0',
};

const footer = {
  color: '#404040',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '28px 0 16px',
};

const disclaimer = {
  color: '#8898aa',
  fontSize: '13px',
  lineHeight: '1.5',
  margin: '20px 0 0',
  paddingTop: '20px',
  borderTop: '1px solid #e2e8f0',
};
