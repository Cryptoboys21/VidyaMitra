import React from "react";
import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Heading,
  Text,
  Button,
  Hr,
} from "https://esm.sh/@react-email/components@0.0.7";

interface ExpertReviewAssignmentProps {
  expertName: string;
  reviewCount: number;
  subjects: string[];
  dashboardUrl: string;
  priority?: 'high' | 'normal' | 'low';
}

export default function ExpertReviewAssignment({
  expertName,
  reviewCount,
  subjects,
  dashboardUrl,
  priority = 'normal',
}: ExpertReviewAssignmentProps) {
  const priorityColors = {
    high: { bg: '#fee2e2', border: '#ef4444', text: '#991b1b' },
    normal: { bg: '#dbeafe', border: '#3b82f6', text: '#1e40af' },
    low: { bg: '#e0e7ff', border: '#6366f1', text: '#3730a3' },
  };

  const priorityLabels = {
    high: '🔴 High Priority',
    normal: '🔵 Normal Priority',
    low: '🟣 Low Priority',
  };

  return (
    <Html>
      <Head />
      <Body style={main}>
        <Container style={container}>
          <Section style={header}>
            <Heading style={h1}>New Reviews Assigned</Heading>
          </Section>

          <Section style={content}>
            <Text style={greeting}>Hi {expertName},</Text>

            <Text style={paragraph}>
              You have <strong>{reviewCount} new evaluation{reviewCount > 1 ? 's' : ''}</strong> waiting 
              for your expert review.
            </Text>

            <Section style={{
              ...priorityBox,
              backgroundColor: priorityColors[priority].bg,
              borderColor: priorityColors[priority].border,
            }}>
              <Text style={{
                ...priorityText,
                color: priorityColors[priority].text,
              }}>
                {priorityLabels[priority]}
              </Text>
            </Section>

            <Section style={detailsBox}>
              <Text style={detailsTitle}>Assignment Details</Text>
              <Text style={detailsText}>
                <strong>Number of Reviews:</strong> {reviewCount}
              </Text>
              <Text style={detailsText}>
                <strong>Subjects:</strong> {subjects.join(', ')}
              </Text>
              <Text style={detailsText}>
                <strong>Estimated Time:</strong> {reviewCount * 5}-{reviewCount * 10} minutes
              </Text>
              <Text style={detailsText}>
                <strong>Potential Earnings:</strong> ₹{reviewCount * 100}-₹{reviewCount * 150}
              </Text>
            </Section>

            <Text style={paragraph}>
              These evaluations have been matched to your expertise and are ready for review. 
              Please complete them at your earliest convenience.
            </Text>

            {priority === 'high' && (
              <Section style={urgentBox}>
                <Text style={urgentText}>
                  ⚠️ <strong>Time-Sensitive:</strong> These evaluations are flagged as high priority. 
                  Students are waiting for feedback. Please review within 24 hours if possible.
                </Text>
              </Section>
            )}

            <Button style={button} href={dashboardUrl}>
              Review Now
            </Button>

            <Hr style={divider} />

            <Text style={paragraph}>
              <strong>Quick Tips:</strong>
            </Text>

            <Section style={tipsList}>
              <Text style={tipItem}>
                ✓ Review the AI evaluation first to understand the context
              </Text>
              <Text style={tipItem}>
                ✓ Focus on accuracy, completeness, and pedagogical value
              </Text>
              <Text style={tipItem}>
                ✓ Provide specific feedback when you disagree with AI
              </Text>
              <Text style={tipItem}>
                ✓ Quality over speed - accuracy builds your expert rating
              </Text>
            </Section>

            <Text style={footer}>
              Thank you for your valuable contribution to student learning!
            </Text>

            <Text style={footer}>
              Best regards,<br />
              The Platform Team
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
};

const header = {
  padding: '32px 20px',
  backgroundColor: '#3b82f6',
  textAlign: 'center' as const,
};

const h1 = {
  color: '#ffffff',
  fontSize: '32px',
  fontWeight: 'bold',
  margin: '0',
  padding: '0',
};

const content = {
  padding: '0 48px',
};

const greeting = {
  fontSize: '18px',
  lineHeight: '26px',
  fontWeight: '600',
  color: '#1f2937',
};

const paragraph = {
  fontSize: '16px',
  lineHeight: '26px',
  color: '#4b5563',
};

const priorityBox = {
  borderRadius: '8px',
  padding: '12px 16px',
  margin: '20px 0',
  border: '2px solid',
  textAlign: 'center' as const,
};

const priorityText = {
  fontSize: '16px',
  fontWeight: '700',
  margin: '0',
};

const detailsBox = {
  backgroundColor: '#f9fafb',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '20px',
  margin: '24px 0',
};

const detailsTitle = {
  fontSize: '14px',
  fontWeight: '600',
  color: '#6b7280',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.5px',
  margin: '0 0 12px 0',
};

const detailsText = {
  fontSize: '15px',
  lineHeight: '24px',
  color: '#1f2937',
  margin: '8px 0',
};

const urgentBox = {
  backgroundColor: '#fef2f2',
  border: '2px solid #ef4444',
  borderRadius: '8px',
  padding: '16px',
  margin: '20px 0',
};

const urgentText = {
  fontSize: '15px',
  lineHeight: '24px',
  color: '#991b1b',
  margin: '0',
};

const button = {
  backgroundColor: '#3b82f6',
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

const tipsList = {
  margin: '16px 0',
};

const tipItem = {
  fontSize: '14px',
  lineHeight: '24px',
  color: '#4b5563',
  margin: '8px 0',
};

const divider = {
  borderColor: '#e5e7eb',
  margin: '32px 0',
};

const footer = {
  color: '#6b7280',
  fontSize: '14px',
  lineHeight: '24px',
  marginTop: '16px',
};