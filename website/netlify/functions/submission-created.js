// Netlify event-triggered function.
// Fires automatically whenever a Netlify Form is submitted (the filename
// "submission-created" is the event name — do not rename it).
//
// On a "brave-letter" signup it sends the subscriber a welcome email via
// Resend (https://resend.com). Requires two Netlify environment variables:
//   RESEND_API_KEY   - your Resend API key
//   WELCOME_FROM      - verified sender, e.g. "The Brave Letter <hello@bravevoice.app>"
//                       (optional; falls back to the value below)
//
// Uses the global fetch (Node 18+ on Netlify) so there are no npm deps to install.

const DEFAULT_FROM = "The Brave Letter <hello@bravevoice.app>";
const REPLY_TO = "supportbravevoice@gmail.com";

exports.handler = async (event) => {
  let email, formName;
  try {
    const body = JSON.parse(event.body || "{}");
    const payload = body.payload || {};
    email = (payload.data && payload.data.email) || payload.email;
    formName = payload.form_name;
  } catch (e) {
    console.error("Could not parse submission payload:", e);
    return { statusCode: 200, body: "bad payload (ignored)" };
  }

  // Only react to the newsletter form, and only with a real email.
  if (formName !== "brave-letter" || !email || !/.+@.+\..+/.test(email)) {
    return { statusCode: 200, body: "not a brave-letter signup (ignored)" };
  }

  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  if (!RESEND_API_KEY) {
    // Don't fail the submission — it's already saved. Just log it.
    console.error("RESEND_API_KEY is not set — welcome email NOT sent to", email);
    return { statusCode: 200, body: "no api key (submission still saved)" };
  }

  const from = process.env.WELCOME_FROM || DEFAULT_FROM;

  const html = `
  <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;color:#1f2430;line-height:1.6">
    <h1 style="font-size:24px;margin:0 0 8px">You're in. Welcome to The Brave Letter 💌</h1>
    <p>Thanks for joining! Once a month we'll send you one gentle email:</p>
    <ul>
      <li>A new BraveVoice game world to try</li>
      <li>A real strategy tip from speech therapy</li>
      <li>One brave kid story</li>
    </ul>
    <p>No noise, ever — and you can unsubscribe anytime.</p>
    <p style="margin-top:24px">We're building BraveVoice to make speech practice feel like play for kids ages 4&ndash;12. We're glad you're here.</p>
    <p style="margin-top:24px;color:#6b7280;font-size:14px">
      &mdash; The BraveVoice team<br/>
      Questions? Just reply to this email.
    </p>
  </div>`;

  const text =
    "You're in. Welcome to The Brave Letter!\n\n" +
    "Once a month we'll send one gentle email: a new BraveVoice game world, a real strategy tip from speech therapy, and one brave kid story. No noise, ever — unsubscribe anytime.\n\n" +
    "We're building BraveVoice to make speech practice feel like play for kids ages 4–12. We're glad you're here.\n\n" +
    "— The BraveVoice team\nQuestions? Just reply to this email.";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        reply_to: REPLY_TO,
        subject: "Welcome to The Brave Letter 💌",
        html,
        text,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("Resend send failed", res.status, detail);
      return { statusCode: 200, body: "send failed (submission still saved)" };
    }

    console.log("Welcome email sent to", email);
    return { statusCode: 200, body: "welcome email sent" };
  } catch (e) {
    console.error("Error sending welcome email:", e);
    return { statusCode: 200, body: "send error (submission still saved)" };
  }
};
