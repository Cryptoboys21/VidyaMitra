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

interface ExpertApplicationApprovedProps {
  expertName: string;
  specialization: string[];
  loginUrl: string;
  tempPassword?: string;
}

export default function ExpertApplicationApproved({
  expertName,
  specialization,
  loginUrl,
  tempPassword,
}: ExpertApplicationApprovedProps) {
  return (
    <Html>
      <Head />
      <Body style={main}>
        <Container style={container}>
          <Section style={header}>
            <Heading style={h1}>🎉 Welcome to the Team!</Heading>
          </Section>

          <Section style={content}>
            <Text style={greeting}>Congratulations {expertName}!</Text>

            <Text style={paragraph}>
              We're thrilled to inform you that your application has been <strong>approved</strong>! 
              You're now officially part of our expert reviewer network.
            </Text>

            <Section style={successBox}>
              <Text style={successTitle}>✓ Application Approved</Text>
              <Text style={detailsText}>
                <strong>Specialization:</strong> {specialization.join(', ')}
              </Text>
              <Text style={detailsText}>
                <strong>Status:</strong> Expert Reviewer
              </Text>
            </Section>

            <Text style={paragraph}>
              <strong>Your Next Steps:</strong>
            </Text>

            <Section style={stepsList}>
              <Text style={stepItem}>
                <strong>1. Log in to your expert dashboard</strong><br />
                Access your personalized dashboard to start reviewing evaluations.
              </Text>
              {tempPassword && (
                <Text style={credentialsBox}>
                  <strong>Temporary Password:</strong> {tempPassword}<br />
                  <em style={{ fontSize: '13px', color: '#6b7280' }}>
                    Please change this password after your first login
                  </em>
                </Text>
              )}
              <Text style={stepItem}>
                <strong>2. Complete the training module (30 minutes)</strong><br />
                Learn our quality standards and review guidelines.
              </Text>
              <Text style={stepItem}>
                <strong>3. Start reviewing evaluations</strong><br />
                Begin earning ₹100-150 per review immediately after training.
              </Text>
            </Section>

            <Button style={button} href={loginUrl}>
              Access Expert Dashboard
            </Button>

            <Text style={paragraph}>
              <strong>Compensation Details:</strong>
            </Text>

            <Section style={compensationBox}>
              <Text style={compensationItem}>💰 ₹100-150 per evaluation reviewed</Text>
              <Text style={compensationItem}>💳 Monthly payouts on the 5th of each month</Text>
              <Text style={compensationItem}>⏰ Flexible hours - review on your schedule</Text>
              <Text style={compensationItem}>🎯 Quality bonuses for high accuracy ratings</Text>
            </Section>

            <Hr style={divider} />

            <Text style={paragraph}>
              <strong>Need Help?</strong>
            </Text>

            <Text style={paragraph}>
              • Training videos and documentation are available in your dashboard<br />
              • Contact us anytime at experts@yourplatform.com<br />
              • Join our expert community WhatsApp group (link in dashboard)
            </Text>

            <Text style={footer}>
              We're excited to have you on board and look forward to your valuable contributions!
            </Text>

            <Text style={footer}>
              Best regards,<br />
              The Expert Team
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
  backgroundColor: '#10b981',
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
  fontSize: '20px',
  lineHeight: '28px',
  fontWeight: '700',
  color: '#1f2937',
  marginTop: '24px',
};

const paragraph = {
  fontSize: '16px',
  lineHeight: '26px',
  color: '#4b5563',
};

const successBox = {
  backgroundColor: '#d1fae5',
  border: '2px solid #10b981',
  borderRadius: '8px',
  padding: '20px',
  margin: '24px 0',
};

const successTitle = {
  fontSize: '18px',
  fontWeight: '700',
  color: '#065f46',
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
  margin: '16px 0',
  paddingLeft: '12px',
  borderLeft: '3px solid #6366f1',
};

const credentialsBox = {
  backgroundColor: '#fef3c7',
  padding: '16px',
  borderRadius: '6px',
  margin: '12px 0 12px 12px',
  fontSize: '15px',
  color: '#92400e',
};

const button = {
  backgroundColor: '#10b981',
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

const compensationBox = {
  backgroundColor: '#f9fafb',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '20px',
  margin: '16px 0',
};

const compensationItem = {
  fontSize: '15px',
  lineHeight: '28px',
  color: '#1f2937',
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