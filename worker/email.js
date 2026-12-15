// Sends email through Resend (https://resend.com). Needs two settings in Cloudflare:
//   RESEND_API_KEY  (secret)   and   EMAIL_FROM  (variable, e.g. "House Hunter <hello@yourdomain.com>")
// If either is missing, sending is skipped and callers are told so.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const emailConfigured = (env) => Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);

export async function sendEmail(env, { to, subject, text, html }) {
  if (!emailConfigured(env)) return false;
  try {
    const res = await fetch(env.EMAIL_API_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const wrap = (body) => `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#061A3A;line-height:1.5">${body}</div>`;
const button = (href, label) => `<p><a href="${esc(href)}" style="display:inline-block;background:#C9902E;color:#061A3A;font-weight:700;padding:12px 22px;border-radius:999px;text-decoration:none">${esc(label)}</a></p>`;

export const resetEmail = (name, link) => ({
  subject: 'Reset your House Hunter password',
  text: `Hi ${name},\n\nUse this link to choose a new password. It works for 1 hour:\n${link}\n\nIf you did not ask for this, you can ignore this email. Your password will not change.`,
  html: wrap(`<p>Hi ${esc(name)},</p><p>Use this button to choose a new password. It works for 1 hour.</p>${button(link, 'Reset password')}<p style="color:#666;font-size:13px">If you did not ask for this, you can ignore this email. Your password will not change.</p>`),
});

export const verifyEmail = (name, link) => ({
  subject: 'Confirm your email for House Hunter',
  text: `Hi ${name},\n\nConfirm your email address with this link (good for 3 days):\n${link}\n\nIf you did not create an account, you can ignore this email.`,
  html: wrap(`<p>Hi ${esc(name)},</p><p>Please confirm your email address.</p>${button(link, 'Confirm email')}<p style="color:#666;font-size:13px">If you did not create an account, you can ignore this email.</p>`),
});

export const leadEmail = (lead) => {
  const rows = [
    ['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone], ['Type', lead.intent],
    ['Town', lead.town], ['Address', lead.address], ['Page', lead.sourceUrl],
    ...Object.entries(lead.detailsObj || {}),
  ].filter(([, v]) => v);
  return {
    subject: `New lead (${lead.intent}): ${lead.name}`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: wrap(`<h3>New lead</h3><table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`).join('')}</table>`),
  };
};

// Tells an agent a lead was assigned. Deliberately carries no personal details: the agent signs in to see them.
export const agentLeadEmail = (name, link) => ({
  subject: 'You have a new lead on House Hunter',
  text: `Hi ${name},\n\nA new lead was assigned to you. Sign in to see it:\n${link}\n\nPlease follow up promptly.`,
  html: wrap(`<p>Hi ${esc(name)},</p><p>A new lead was assigned to you.</p>${button(link, 'Open your dashboard')}`),
});
