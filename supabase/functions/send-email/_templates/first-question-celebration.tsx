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

interface FirstQuestionCelebrationProps {
  userName: string;
  subject: string;
  questionPreview: string;
}

export const FirstQuestionCelebration = ({
  userName,
  subject,
  questionPreview,
}: FirstQuestionCelebrationProps) => (
  <Html>
    <Head />
    <Preview>🎉 You asked your first question on VidyaMitra!</Preview>
    <Body style={main}>
      <Container style={container}>
        <div style={celebrationHeader}>🎉</div>
        
        <Heading style={h1}>You're Off to a Great Start!</Heading>
        
        <Text style={text}>Congratulations, {userName}! 🌟</Text>
        <Text style={text}>
          You just asked your first question on VidyaMitra in <strong>{subject}</strong>:
        </Text>

        {/* Question Preview */}
        <Section style={questionCard}>
          <Text style={questionLabel}>Your Question:</Text>
          <Text style={questionPreviewText}>"{questionPreview}"</Text>
        </Section>

        <Text style={text}>
          This is the beginning of an amazing learning journey. Every expert was once a beginner who
          asked their first question. Now it's your turn to master any subject with AI-powered tutoring!
        </Text>

        {/* Quick Tips */}
        <Section style={tipsSection}>
          <Heading style={h2}>💡 Pro Tips for Better Learning</Heading>
          <Text style={tipItem}>1️⃣ <strong>Be Specific</strong> - The more detailed your question, the better the answer</Text>
          <Text style={tipItem}>2️⃣ <strong>Use Images</strong> - Upload photos of problems for visual help</Text>
          <Text style={tipItem}>3️⃣ <strong>Ask Follow-ups</strong> - Keep the conversation going until you fully understand</Text>
          <Text style={tipItem}>4️⃣ <strong>Take Practice Tests</strong> - Reinforce learning with regular testing</Text>
          <Text style={tipItem}>5️⃣ <strong>Build a Streak</strong> - Learn daily to unlock rewards and bonuses</Text>
        </Section>

        {/* Next Steps */}
        <Section style={nextStepsSection}>
          <Heading style={h2}>What's Next?</Heading>
          <Text style={stepText}>✅ Wait for your AI tutor's personalized response</Text>
          <Text style={stepText}>✅ Ask follow-up questions to deepen understanding</Text>
          <Text style={stepText}>✅ Explore practice tests to test your knowledge</Text>
          <Text style={stepText}>✅ Come back tomorrow to build your learning streak</Text>
        </Section>

        <Link
          href={`${Deno.env.get('VITE_SUPABASE_URL')?.replace('https://xjpimmssjqiqoogrzgpg.supabase.co', 'https://vidyamitra.com') || 'https://vidyamitra.com'}/dashboard`}
          style={button}
        >
          Continue Learning
        </Link>

        <Text style={encouragementText}>
          Remember: Every question you ask is a step closer to mastery. Keep going! 💪
        </Text>

        <Text style={footer}>
          Happy Learning,<br />
          <strong>The VidyaMitra Team</strong>
        </Text>

        <Text style={disclaimer}>
          You're receiving this email because you asked your first question on VidyaMitra.
          We're excited to be part of your learning journey!
        </Text>
      </Container>
    </Body>
  </Html>
);

export default FirstQuestionCelebration;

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
  borderRadius: '12px',
  maxWidth: '600px',
};

const celebrationHeader = {
  fontSize: '64px',
  textAlign: 'center' as const,
  margin: '0 0 24px',
};

const h1 = {
  color: '#1a1a1a',
  fontSize: '32px',
  fontWeight: 'bold',
  margin: '0 0 24px',
  padding: '0',
  textAlign: 'center' as const,
};

const h2 = {
  color: '#1a1a1a',
  fontSize: '20px',
  fontWeight: '600',
  margin: '0 0 16px',
  padding: '0',
};

const text = {
  color: '#404040',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '16px 0',
};

const questionCard = {
  margin: '28px 0',
  padding: '24px',
  backgroundColor: '#f0f9ff',
  borderRadius: '8px',
  border: '2px solid #3b82f6',
};

const questionLabel = {
  color: '#1e40af',
  fontSize: '14px',
  fontWeight: '600',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.5px',
  margin: '0 0 12px',
};

const questionPreviewText = {
  color: '#1a1a1a',
  fontSize: '16px',
  lineHeight: '1.6',
  fontStyle: 'italic' as const,
  margin: '0',
};

const tipsSection = {
  margin: '32px 0',
  padding: '24px',
  backgroundColor: '#fef3c7',
  borderRadius: '8px',
  border: '1px solid #fbbf24',
};

const tipItem = {
  color: '#78350f',
  fontSize: '15px',
  lineHeight: '1.8',
  margin: '10px 0',
};

const nextStepsSection = {
  margin: '32px 0',
  padding: '24px',
  backgroundColor: '#f0fdf4',
  borderRadius: '8px',
  border: '1px solid #10b981',
};

const stepText = {
  color: '#065f46',
  fontSize: '15px',
  lineHeight: '1.8',
  margin: '10px 0',
};

const button = {
  backgroundColor: '#6366f1',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  padding: '16px 32px',
  margin: '32px 0',
};

const encouragementText = {
  color: '#6366f1',
  fontSize: '17px',
  fontWeight: '600',
  lineHeight: '1.6',
  margin: '24px 0',
  textAlign: 'center' as const,
};

const footer = {
  color: '#404040',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '32px 0 16px',
  textAlign: 'center' as const,
};

const disclaimer = {
  color: '#8898aa',
  fontSize: '13px',
  lineHeight: '1.5',
  margin: '24px 0 0',
  paddingTop: '24px',
  borderTop: '1px solid #e2e8f0',
  textAlign: 'center' as const,
};
