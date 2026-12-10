// Transactional email. With RESEND_API_KEY set it sends through Resend's HTTP API; without it, it
// logs the message (local development) and the editor shows the invite link to copy instead.
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function makeMailer(env = process.env, log = console) {
  const key = env.RESEND_API_KEY, from = env.MAIL_FROM || 'Terrafold <hello@terrafold.app>';
  return {
    enabled: !!key,
    async send({ to, subject, text, html }) {
      if (!key) { log.info?.(`[mail] to=${to} subject=${subject}\n${text}`); return { sent: false }; }
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, subject, text, html }),
      });
      if (!r.ok) { log.warn?.(`[mail] Resend ${r.status}: ${await r.text()}`); return { sent: false }; }
      return { sent: true };
    },
  };
}

export function inviteEmail({ inviter, workspace, link, role }) {
  const what = role === 'viewer' ? 'view' : 'edit';
  return {
    subject: `${inviter} invited you to ${workspace} on Terrafold`,
    text: `${inviter} invited you to ${what} maps in ${workspace} on Terrafold.\n\nAccept the invite: ${link}\n\nThe link works for 7 days.`,
    html: `<p>${esc(inviter)} invited you to ${what} maps in <b>${esc(workspace)}</b> on Terrafold.</p><p><a href="${esc(link)}">Accept the invite</a></p><p style="color:#777">The link works for 7 days.</p>`,
  };
}
