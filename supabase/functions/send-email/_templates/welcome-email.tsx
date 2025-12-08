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

interface WelcomeEmailProps {
  userName: string;
  userEmail: string;
}

export const WelcomeEmail = ({ userName, userEmail }: WelcomeEmailProps) => (
  <Html>
    <Head />
    <Preview>Welcome to VidyaMitra - Your AI Companion for Learning</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Welcome to VidyaMitra! 🎓</Heading>
        <Text style={text}>Hi {userName},</Text>
        <Text style={text}>
          We're thrilled to have you join our community of learners! VidyaMitra is here to help you master
          any subject with personalized AI tutoring, practice tests, and real-world examples.
        </Text>
        
        <Section style={section}>
          <Heading style={h2}>Get Started in 3 Easy Steps:</Heading>
          <Text style={listItem}>1️⃣ <strong>Ask Your First Question</strong> - Our AI tutors are ready to help with any topic</Text>
          <Text style={listItem}>2️⃣ <strong>Take a Practice Test</strong> - Test your knowledge and track progress</Text>
          <Text style={listItem}>3️⃣ <strong>Build Your Learning Streak</strong> - Learn daily to unlock rewards</Text>
        </Section>

        <Section style={section}>
          <Heading style={h2}>What You Get:</Heading>
          <Text style={listItem}>✅ 24/7 AI Tutoring across all subjects</Text>
          <Text style={listItem}>✅ Personalized learning paths</Text>
          <Text style={listItem}>✅ Practice tests with detailed feedback</Text>
          <Text style={listItem}>✅ Real-world examples for every concept</Text>
          <Text style={listItem}>✅ Progress tracking and analytics</Text>
        </Section>

        <Link
          href={`${Deno.env.get('VITE_SUPABASE_URL')?.replace('https://xjpimmssjqiqoogrzgpg.supabase.co', 'https://vidyamitra.com') || 'https://vidyamitra.com'}/dashboard`}
          style={button}
        >
          Start Learning Now
        </Link>

        <Text style={text}>
          Need help getting started? Reply to this email and our team will assist you.
        </Text>

        <Text style={footer}>
          Happy Learning,<br />
          <strong>The VidyaMitra Team</strong>
        </Text>

        <Text style={disclaimer}>
          You're receiving this email because you created an account at VidyaMitra ({userEmail}).
        </Text>
      </Container>
    </Body>
  </Html>
);

export default WelcomeEmail;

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

const h1 = {
  color: '#1a1a1a',
  fontSize: '32px',
  fontWeight: 'bold',
  margin: '0 0 24px',
  padding: '0',
  lineHeight: '1.3',
};

const h2 = {
  color: '#1a1a1a',
  fontSize: '20px',
  fontWeight: '600',
  margin: '24px 0 16px',
  padding: '0',
};

const text = {
  color: '#404040',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '16px 0',
};

const listItem = {
  color: '#404040',
  fontSize: '16px',
  lineHeight: '1.8',
  margin: '8px 0',
};

const section = {
  margin: '32px 0',
  padding: '24px',
  backgroundColor: '#f8fafc',
  borderRadius: '8px',
  border: '1px solid #e2e8f0',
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
  margin: '32px 0',
};

const footer = {
  color: '#404040',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '32px 0 16px',
};

const disclaimer = {
  color: '#8898aa',
  fontSize: '14px',
  lineHeight: '1.5',
  margin: '24px 0 0',
  paddingTop: '24px',
  borderTop: '1px solid #e2e8f0',
};