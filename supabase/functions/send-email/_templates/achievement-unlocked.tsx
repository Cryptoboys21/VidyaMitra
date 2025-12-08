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

interface AchievementUnlockedProps {
  userName: string;
  achievementTitle: string;
  achievementDescription: string;
  achievementIcon: string;
  reward: string;
  totalAchievements: number;
}

export const AchievementUnlocked = ({
  userName,
  achievementTitle,
  achievementDescription,
  achievementIcon,
  reward,
  totalAchievements,
}: AchievementUnlockedProps) => (
  <Html>
    <Head />
    <Preview>🎉 Achievement Unlocked: {achievementTitle}</Preview>
    <Body style={main}>
      <Container style={container}>
        <div style={celebrationBanner}>
          <div style={confetti}>🎊</div>
          <div style={trophyIcon}>{achievementIcon}</div>
          <div style={confetti}>🎉</div>
        </div>

        <Heading style={h1}>Achievement Unlocked!</Heading>
        
        <Text style={text}>Congratulations, {userName}! 🎉</Text>

        {/* Achievement Card */}
        <Section style={achievementCard}>
          <div style={achievementIconLarge}>{achievementIcon}</div>
          <Heading style={achievementTitleStyle}>{achievementTitle}</Heading>
          <Text style={achievementDesc}>{achievementDescription}</Text>
        </Section>

        {/* Reward Section */}
        <Section style={rewardSection}>
          <Heading style={h2}>🎁 Your Reward</Heading>
          <Text style={rewardText}>{reward}</Text>
        </Section>

        {/* Progress Stats */}
        <Section style={statsSection}>
          <Heading style={h2}>Your Progress</Heading>
          <Text style={text}>
            You've unlocked <strong>{totalAchievements}</strong> achievement{totalAchievements > 1 ? 's' : ''} so far!
            Keep up the great work and unlock even more rewards.
          </Text>
        </Section>

        {/* Motivation */}
        <Section style={motivationSection}>
          <Text style={motivationText}>
            "Success is the sum of small efforts repeated day in and day out."
          </Text>
          <Text style={motivationAuthor}>— Robert Collier</Text>
        </Section>

        <Link
          href={`${Deno.env.get('VITE_SUPABASE_URL')?.replace('https://xjpimmssjqiqoogrzgpg.supabase.co', 'https://vidyamitra.com') || 'https://vidyamitra.com'}/dashboard`}
          style={button}
        >
          View All Achievements
        </Link>

        <Text style={shareText}>
          Share your achievement with friends and earn bonus rewards! 🚀
        </Text>

        <Text style={footer}>
          Keep Learning,<br />
          <strong>The VidyaMitra Team</strong>
        </Text>

        <Text style={disclaimer}>
          You're receiving this email because you unlocked an achievement on VidyaMitra.
          You can manage achievement notifications in your account settings.
        </Text>
      </Container>
    </Body>
  </Html>
);

export default AchievementUnlocked;

const main = {
  backgroundColor: '#0f172a',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#1e293b',
  margin: '0 auto',
  padding: '40px 20px',
  marginBottom: '64px',
  borderRadius: '12px',
  maxWidth: '600px',
  border: '2px solid #fbbf24',
};

const celebrationBanner = {
  textAlign: 'center' as const,
  fontSize: '48px',
  margin: '0 0 24px',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '16px',
};

const confetti = {
  fontSize: '32px',
  animation: 'bounce 1s infinite',
};

const trophyIcon = {
  fontSize: '64px',
};

const h1 = {
  color: '#fbbf24',
  fontSize: '32px',
  fontWeight: 'bold',
  margin: '0 0 24px',
  padding: '0',
  textAlign: 'center' as const,
};

const h2 = {
  color: '#f1f5f9',
  fontSize: '20px',
  fontWeight: '600',
  margin: '0 0 16px',
  padding: '0',
};

const text = {
  color: '#cbd5e1',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '16px 0',
  textAlign: 'center' as const,
};

const achievementCard = {
  margin: '32px 0',
  padding: '32px',
  backgroundColor: '#334155',
  borderRadius: '12px',
  border: '2px solid #fbbf24',
  textAlign: 'center' as const,
};

const achievementIconLarge = {
  fontSize: '96px',
  marginBottom: '16px',
};

const achievementTitleStyle = {
  color: '#fbbf24',
  fontSize: '28px',
  fontWeight: 'bold',
  margin: '16px 0',
};

const achievementDesc = {
  color: '#e2e8f0',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '12px 0 0',
};

const rewardSection = {
  margin: '32px 0',
  padding: '24px',
  backgroundColor: '#10b981',
  borderRadius: '8px',
  textAlign: 'center' as const,
};

const rewardText = {
  color: '#ffffff',
  fontSize: '18px',
  fontWeight: '600',
  margin: '8px 0',
  textAlign: 'center' as const,
};

const statsSection = {
  margin: '32px 0',
  padding: '24px',
  backgroundColor: '#334155',
  borderRadius: '8px',
};

const motivationSection = {
  margin: '32px 0',
  padding: '24px',
  backgroundColor: '#334155',
  borderRadius: '8px',
  borderLeft: '4px solid #6366f1',
};

const motivationText = {
  color: '#e2e8f0',
  fontSize: '18px',
  fontStyle: 'italic' as const,
  lineHeight: '1.6',
  margin: '0 0 8px',
};

const motivationAuthor = {
  color: '#94a3b8',
  fontSize: '14px',
  margin: '8px 0 0',
  textAlign: 'right' as const,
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

const shareText = {
  color: '#94a3b8',
  fontSize: '14px',
  lineHeight: '1.6',
  margin: '16px 0',
  textAlign: 'center' as const,
};

const footer = {
  color: '#cbd5e1',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '32px 0 16px',
  textAlign: 'center' as const,
};

const disclaimer = {
  color: '#64748b',
  fontSize: '13px',
  lineHeight: '1.5',
  margin: '24px 0 0',
  paddingTop: '24px',
  borderTop: '1px solid #334155',
  textAlign: 'center' as const,
};
