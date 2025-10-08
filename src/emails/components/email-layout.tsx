import { Body, Container, Head, Html, Link, Preview } from "@react-email/components";
import type { ReactNode } from "react";

interface EmailLayoutProps {
  preview: string;
  children: ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>{children}</Container>
        <footer style={footerStyle}>
          <p style={footerTextStyle}>
            Datefinder{" · "}
            <Link href="https://datefinder.jxnlexn.de">datefinder.jxnlexn.de</Link>
          </p>
        </footer>
      </Body>
    </Html>
  );
}

const bodyStyle: React.CSSProperties = {
  backgroundColor: "#f3f4f6",
  fontFamily: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
};

const containerStyle: React.CSSProperties = {
  backgroundColor: "#ffffff",
  borderRadius: "12px",
  padding: "32px",
  margin: "32px auto",
  maxWidth: "600px",
  width: "100%",
  boxShadow: "0 20px 60px rgba(15, 23, 42, 0.08)",
};

const footerStyle: React.CSSProperties = {
  textAlign: "center",
  color: "#6b7280",
  fontSize: "12px",
};

const footerTextStyle: React.CSSProperties = {
  marginTop: "12px",
};
