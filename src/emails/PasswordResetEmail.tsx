import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export interface PasswordResetEmailProps {
  name: string;
  resetUrl: string;
}

export function PasswordResetEmail({
  name,
  resetUrl,
}: PasswordResetEmailProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>
        Reset your password for Yakshamitraru Germany e.V. Admin. This link
        expires in 1 hour.
      </Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Heading as="h1" style={headingStyle}>
            Reset your admin password
          </Heading>

          <Text style={paragraphStyle}>Hello {name},</Text>

          <Text style={paragraphStyle}>
            We received a request to reset the password for your Yakshamitraru
            Germany e.V. admin account. Use the button below to choose a new
            password.
          </Text>

          <Section style={ctaSectionStyle}>
            <Button href={resetUrl} style={buttonStyle}>
              Reset password
            </Button>
          </Section>

          <Text style={paragraphStyle}>
            This link expires in 1 hour and can only be used once. If the button
            above does not work, copy and paste this link into your browser:
          </Text>

          <Text style={urlStyle}>
            <Link href={resetUrl} style={linkStyle}>
              {resetUrl}
            </Link>
          </Text>

          <Text style={noteStyle}>
            If you did not request this email, you can safely ignore it. Your
            password will not be changed.
          </Text>

          <Hr style={hrStyle} />

          <Text style={footerStyle}>Yakshamitraru Germany e.V.</Text>
        </Container>
      </Body>
    </Html>
  );
}

const bodyStyle = {
  backgroundColor: "#f8f6f0",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  margin: "0",
  padding: "24px 12px",
};

const containerStyle = {
  backgroundColor: "#ffffff",
  border: "1px solid #e5e1d8",
  borderRadius: "8px",
  margin: "0 auto",
  maxWidth: "580px",
  padding: "32px 28px",
};

const headingStyle = {
  color: "#1b3a30",
  fontSize: "22px",
  fontWeight: "600",
  lineHeight: "1.3",
  margin: "0 0 20px",
};

const paragraphStyle = {
  color: "#222926",
  fontSize: "15px",
  lineHeight: "1.6",
  margin: "0 0 16px",
};

const ctaSectionStyle = {
  margin: "24px 0",
};

const buttonStyle = {
  backgroundColor: "#d9a74a",
  borderRadius: "6px",
  color: "#1b3a30",
  display: "inline-block",
  fontSize: "14px",
  fontWeight: "600",
  padding: "12px 24px",
  textDecoration: "none",
};

const urlStyle = {
  color: "#55615c",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0 0 20px",
  wordBreak: "break-all" as const,
};

const linkStyle = {
  color: "#1b3a30",
  textDecoration: "underline",
};

const noteStyle = {
  color: "#55615c",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "20px 0 0",
};

const hrStyle = {
  borderColor: "#e5e1d8",
  margin: "24px 0 16px",
};

const footerStyle = {
  color: "#55615c",
  fontSize: "13px",
  fontWeight: "500",
  margin: "0",
};

export default PasswordResetEmail;
