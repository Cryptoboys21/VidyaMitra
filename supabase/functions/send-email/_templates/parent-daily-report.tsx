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

interface ParentDailyReportProps {
  parentName: string;
  studentName: string;
  date: string;
  questionsAsked: number;
  timeSpentMinutes: number;
  hintsUsed: number;
  subjectsCovered: Array<{ subject: string; count: number }>;
  recentQuestions: Array<{ question: string; subject: string; time: string }>;
  practiceTests: Array<{ subject: string; score: number; totalQuestions: number }>;
  weakTopics: string[];
  strongTopics: string[];
}

export const ParentDailyReport = ({
  parentName,
  studentName,
  date,
  questionsAsked,
  timeSpentMinutes,
  hintsUsed,
  subjectsCovered,
  recentQuestions,
  practiceTests,
  weakTopics,
  strongTopics,
}: ParentDailyReportProps) => {
  const hours = Math.floor(timeSpentMinutes / 60);
  const minutes = timeSpentMinutes % 60;
  const timeString = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  return (
    <Html>
      <Head />
      <Preview>{studentName}'s Daily Learning Report - {date}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>📊 Daily Learning Report</Heading>
          <Text style={text}>Hi {parentName},</Text>
          <Text style={text}>
            Here's a summary of {studentName}'s learning activity on {date}:
          </Text>

          {/* Key Metrics */}
          <Section style={metricsSection}>
            <table style={metricsTable}>
              <tr>
                <td style={metricCell}>
                  <div style={metricValue}>{questionsAsked}</div>
                  <div style={metricLabel}>Questions Asked</div>
                </td>
                <td style={metricCell}>
                  <div style={metricValue}>{timeString}</div>
                  <div style={metricLabel}>Time Spent</div>
                </td>
                <td style={metricCell}>
                  <div style={metricValue}>{hintsUsed}</div>
                  <div style={metricLabel}>Hints Used</div>
                </td>
              </tr>
            </table>
          </Section>

          {/* Subjects Covered */}
          {subjectsCovered.length > 0 && (
            <Section style={section}>
              <Heading style={h2}>📚 Subjects Covered Today</Heading>
              {subjectsCovered.map((subject, index) => (
                <Text key={index} style={listItem}>
                  <strong>{subject.subject}</strong>: {subject.count} question{subject.count > 1 ? 's' : ''}
                </Text>
              ))}
            </Section>
          )}

          {/* Practice Tests */}
          {practiceTests.length > 0 && (
            <Section style={section}>
              <Heading style={h2}>🎯 Practice Test Results</Heading>
              {practiceTests.map((test, index) => {
                const percentage = Math.round((test.score / test.totalQuestions) * 100);
                const emoji = percentage >= 80 ? '🌟' : percentage >= 60 ? '👍' : '📈';
                return (
                  <Text key={index} style={listItem}>
                    {emoji} <strong>{test.subject}</strong>: {test.score}/{test.totalQuestions} ({percentage}%)
                  </Text>
                );
              })}
            </Section>
          )}

          {/* Performance Insights */}
          {(strongTopics.length > 0 || weakTopics.length > 0) && (
            <Section style={section}>
              <Heading style={h2}>💡 Performance Insights</Heading>
              
              {strongTopics.length > 0 && (
                <>
                  <Text style={sectionSubtitle}>✅ Strong Areas:</Text>
                  <Text style={topicsList}>{strongTopics.join(', ')}</Text>
                </>
              )}

              {weakTopics.length > 0 && (
                <>
                  <Text style={sectionSubtitle}>📈 Areas for Improvement:</Text>
                  <Text style={topicsList}>{weakTopics.join(', ')}</Text>
                  <Text style={helpText}>
                    Consider encouraging {studentName} to spend more time on these topics.
                  </Text>
                </>
              )}
            </Section>
          )}

          {/* Recent Questions */}
          {recentQuestions.length > 0 && (
            <Section style={section}>
              <Heading style={h2}>🔍 Recent Questions</Heading>
              {recentQuestions.slice(0, 3).map((q, index) => (
                <div key={index} style={questionItem}>
                  <Text style={questionSubject}>{q.subject}</Text>
                  <Text style={questionText}>{q.question.substring(0, 100)}...</Text>
                  <Text style={questionTime}>{q.time}</Text>
                </div>
              ))}
            </Section>
          )}

          {/* Summary Message */}
          <Section style={summarySection}>
            {questionsAsked === 0 ? (
              <Text style={text}>
                {studentName} didn't ask any questions today. Encourage them to start learning!
              </Text>
            ) : questionsAsked < 5 ? (
              <Text style={text}>
                {studentName} made a good start today! Consistent daily learning leads to better results.
              </Text>
            ) : (
              <Text style={text}>
                Great job! {studentName} is showing strong commitment to learning. Keep it up! 🎉
              </Text>
            )}
          </Section>

          <Link
            href={`${Deno.env.get('VITE_SUPABASE_URL')?.replace('https://xjpimmssjqiqoogrzgpg.supabase.co', 'https://vidyamitra.com') || 'https://vidyamitra.com'}/dashboard`}
            style={button}
          >
            View Full Dashboard
          </Link>

          <Text style={footer}>
            Best regards,<br />
            <strong>The VidyaMitra Team</strong>
          </Text>

          <Text style={disclaimer}>
            You're receiving this daily report because you're a parent/guardian of {studentName} on VidyaMitra.
            You can manage your email preferences in your account settings.
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default ParentDailyReport;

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
  maxWidth: '650px',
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
  margin: '0 0 12px',
  padding: '0',
};

const text = {
  color: '#404040',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '12px 0',
};

const metricsSection = {
  margin: '24px 0',
  padding: '0',
};

const metricsTable = {
  width: '100%',
  borderCollapse: 'collapse' as const,
};

const metricCell = {
  padding: '20px',
  textAlign: 'center' as const,
  backgroundColor: '#f8fafc',
  border: '1px solid #e2e8f0',
};

const metricValue = {
  fontSize: '32px',
  fontWeight: 'bold',
  color: '#6366f1',
  marginBottom: '4px',
};

const metricLabel = {
  fontSize: '13px',
  color: '#64748b',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.5px',
};

const section = {
  margin: '24px 0',
  padding: '20px',
  backgroundColor: '#f8fafc',
  borderRadius: '8px',
  border: '1px solid #e2e8f0',
};

const listItem = {
  color: '#404040',
  fontSize: '15px',
  lineHeight: '1.8',
  margin: '8px 0',
};

const sectionSubtitle = {
  color: '#1a1a1a',
  fontSize: '14px',
  fontWeight: '600',
  margin: '12px 0 8px',
};

const topicsList = {
  color: '#64748b',
  fontSize: '14px',
  lineHeight: '1.6',
  margin: '8px 0',
  fontStyle: 'italic' as const,
};

const helpText = {
  color: '#64748b',
  fontSize: '13px',
  lineHeight: '1.5',
  margin: '8px 0 0',
  fontStyle: 'italic' as const,
};

const questionItem = {
  padding: '12px 0',
  borderBottom: '1px solid #e2e8f0',
  marginBottom: '12px',
};

const questionSubject = {
  color: '#6366f1',
  fontSize: '13px',
  fontWeight: '600',
  margin: '0 0 4px',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.5px',
};

const questionText = {
  color: '#404040',
  fontSize: '14px',
  lineHeight: '1.5',
  margin: '4px 0',
};

const questionTime = {
  color: '#94a3b8',
  fontSize: '12px',
  margin: '4px 0 0',
};

const summarySection = {
  margin: '32px 0',
  padding: '20px',
  backgroundColor: '#fef3c7',
  borderRadius: '8px',
  border: '1px solid #fbbf24',
};

const button = {
  backgroundColor: '#6366f1',
  borderRadius: '6px',
  color: '#fff',
  fontSize: '15px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  padding: '12px 24px',
  margin: '24px 0',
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
