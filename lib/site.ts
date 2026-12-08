/**
 * Where DataDraft lives: the site and the public repo. Their own tiny module
 * so client components can link out without bundling the project catalogue,
 * and so the next rename is one edit. The repo has to stay public: "Open in
 * Colab" opens notebooks only from a public repo.
 */
export const SITE_URL = "https://data-draft.vercel.app";
export const REPO = "jomckinney1999/datadraft";
export const REPO_URL = `https://github.com/${REPO}`;

/**
 * The Google OAuth client the "Sign in with Google" button uses. It's public
 * by design (it ships in every page that shows the button); the secret that
 * goes with it lives only in Supabase. NEXT_PUBLIC_GOOGLE_CLIENT_ID overrides it.
 */
export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "890755959069-fich6uur73uu3t581q0pn6r7eef81j3m.apps.googleusercontent.com";

/** Where beta feedback, bug reports and support questions go (the owner's call, 2026-12-07). */
export const SUPPORT_EMAIL = "datadraftofficial@gmail.com";

/**
 * A mailto link with the page filled in, so a report says where it happened.
 * `ref` is an error digest when there is one. Nothing else about the visitor
 * goes in: the email client shows the message before anything is sent.
 */
export function feedbackHref(path?: string, ref?: string): string {
  const subject = ref ? "DataDraft beta: something broke" : "DataDraft beta feedback";
  const lines = [path ? `Page: ${path}` : "", ref ? `Ref: ${ref}` : "", "", "What happened (or what you'd change):", ""];
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    lines.filter((l, i) => l || i > 1).join("\n"),
  )}`;
}
