import { site } from "../config/site.ts";
import { validateContact, isBot, mailtoHref, type ContactInput } from "./contactValidation.ts";

export function setupContact(form: HTMLFormElement) {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const status = $<HTMLParagraphElement>("c-status");
  const send = $<HTMLButtonElement>("c-send");
  const email = $<HTMLAnchorElement>("contact-email");
  email.textContent = site.contactEmail;
  email.href = `mailto:${site.contactEmail}`;
  if (!site.contactEndpoint) send.textContent = "Open in email app";

  const say = (msg: string, ok: boolean | null, html = false) => {
    status.className = ok === null ? "" : ok ? "ok" : "bad";
    if (html) status.innerHTML = msg; else status.textContent = msg;
  };

  form.addEventListener("submit", async ev => {
    ev.preventDefault();
    const fd = new FormData(form);
    const c: ContactInput = { name: `${fd.get("name") || ""}`, email: `${fd.get("email") || ""}`, subject: `${fd.get("subject") || ""}`, message: `${fd.get("message") || ""}`, website: `${fd.get("website") || ""}` };
    const errs = validateContact(c);
    for (const k of ["email", "message"] as const) {
      const input = $<HTMLInputElement>(`c-${k}`);
      input.setAttribute("aria-invalid", errs[k] ? "true" : "false");
      $<HTMLParagraphElement>(`c-${k}-err`).textContent = errs[k] || "";
    }
    if (Object.keys(errs).length) { say("Please fix the highlighted fields.", false); (form.querySelector('[aria-invalid="true"]') as HTMLElement)?.focus(); return; }
    if (isBot(c)) { say("Thanks.", null); return; }

    const href = mailtoHref(site.contactEmail, c);
    if (!site.contactEndpoint) {
      // no delivery backend configured: hand the message to the visitor's own email app, and say so honestly
      location.href = href;
      say(`Your email app should open with this message ready. <strong>Nothing has been sent yet</strong>: press send there. If nothing opened, <a href="${href}">try this link</a> or write to ${site.contactEmail}.`, null, true);
      return;
    }
    send.disabled = true;
    say("Sending…", null);
    try {
      const res = await fetch(site.contactEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
      if (!res.ok) throw new Error(`${res.status}`);
      say("Message sent. Thank you, a reply will come to the address you gave.", true);
      form.reset();
    } catch {
      say(`The message could not be sent. Nothing was delivered. You can <a href="${href}">send it from your email app</a> instead.`, false, true);
    } finally { send.disabled = false; }
  });
}
