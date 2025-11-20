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

interface ExpertApplicationReceivedProps {
  expertName: string;
  specialization: string[];
  applicationDate: string;
}

export default function ExpertApplicationReceived({
  expertName,
  specialization,
  applicationDate,
}: ExpertApplicationReceivedProps) {
  return (
    <Html>
      <Head />
      <Body style={main}>
        <Container style={container}>
          <Section style={header}>
            <Heading style={h1}>Application Received ✓</Heading>
          </Section>

          <Section style={content}>
            <Text style={greeting}>Dear {expertName},</Text>

            <Text style={paragraph}>
              Thank you for applying to join our expert reviewer network! We're excited about the 
              possibility of working with you to shape the future of UPSC/MPSC preparation.
            </Text>

            <Section style={detailsBox}>
              <Text style={detailsTitle}>Application Summary</Text>
              <Text style={detailsText}>
                <strong>Specialization:</strong> {specialization.join(', ')}
              </Text>
              <Text style={detailsText}>
                <strong>Submitted:</strong> {applicationDate}
              </Text>
              <Text style={detailsText}>
                <strong>Status:</strong> Under Review
              </Text>
            </Section>

            <Text style={paragraph}>
              <strong>What happens next?</strong>
            </Text>

            <Section style={stepsList}>
              <Text style={stepItem}>✓ Application received (Complete)</Text>
              <Text style={stepItem}>⏳ Verification in progress (1-2 days)</Text>
              <Text style={stepItem}>📞 Interview call (if selected)</Text>
              <Text style={stepItem}>📚 Training module completion</Text>
              <Text style={stepItem}>🎯 Start reviewing and earning</Text>
            </Section>

            <Text style={paragraph}>
              Our team will review your application and verify your credentials within <strong>48 hours</strong>. 
              You'll receive an update via email once the review is complete.
            </Text>

            <Text style={paragraph}>
              In the meantime, feel free to explore more about our platform and the review process.
            </Text>

            <Button style={button} href="https://yourplatform.com/become-expert">
              Learn More About Expert Role
            </Button>

            <Hr style={divider} />

            <Text style={footer}>
              Have questions? Reply to this email or contact us at experts@yourplatform.com
            </Text>

            <Text style={footer}>
              Best regards,<br />
              The Expert Recruitment Team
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
  backgroundColor: '#6366f1',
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

const stepsList = {
  margin: '16px 0',
};

const stepItem = {
  fontSize: '15px',
  lineHeight: '28px',
  color: '#4b5563',
  margin: '4px 0',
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
  padding: '12px 24px',
  margin: '32px 0',
};

const divider = {
  borderColor: '#e5e7eb',
  margin: '32px 0',
};

const footer = {
  color: '#6b7280',
  fontSize: '14px',
  lineHeight: '24px',
};