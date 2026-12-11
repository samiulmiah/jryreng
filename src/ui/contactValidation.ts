// Shared by the browser form and api/contact.ts.
export interface ContactInput { name?: string; email: string; subject?: string; message: string; website?: string }
export type ContactErrors = Partial<Record<"email" | "message" | "name" | "subject", string>>;

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

export function validateContact(c: ContactInput): ContactErrors {
  const e: ContactErrors = {};
  const email = (c.email || "").trim(), message = (c.message || "").trim();
  if (!email) e.email = "Please add your email address so a reply can reach you.";
  else if (email.length > 200 || !EMAIL.test(email)) e.email = "That email address doesn't look complete.";
  if (!message) e.message = "Please write a message.";
  else if (message.length < 10) e.message = "A little more detail, please (at least 10 characters).";
  else if (message.length > 5000) e.message = "Please keep it under 5000 characters.";
  if ((c.name || "").length > 120) e.name = "Name is too long.";
  if ((c.subject || "").length > 160) e.subject = "Subject is too long.";
  return e;
}

/** honeypot: real people never fill the hidden "website" field */
export const isBot = (c: ContactInput) => !!(c.website && c.website.trim());

export function mailtoHref(to: string, c: ContactInput) {
  const subject = (c.subject || "").trim() || "Hello from the JRYRENG site";
  const body = `${c.message.trim()}\n\n— ${(c.name || "").trim() || "Someone"} (${c.email.trim()})`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
