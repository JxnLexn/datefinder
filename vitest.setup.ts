import "@testing-library/jest-dom/vitest";

process.env.DATABASE_URL ??= "mysql://user:pass@localhost:3306/datefinder";
process.env.NEXTAUTH_SECRET ??= "test-secret-should-be-long-enough-123456";
process.env.NEXTAUTH_URL ??= "http://localhost:3000";
process.env.SMTP_HOST ??= "smtp.example.com";
process.env.SMTP_PORT ??= "587";
process.env.SMTP_USER ??= "user";
process.env.SMTP_PASSWORD ??= "password";
process.env.SMTP_FROM ??= "noreply@example.com";
process.env.ADMIN_EMAIL ??= "admin@example.com";
process.env.ADMIN_PASSWORD ??= "super-secure";
