// POST /api/contact — manda el formulario por Cloudflare Email Service (REST API).
// Pages no soporta el binding send_email; el REST funciona con un token.
// Variables del proyecto en Pages: CF_ACCOUNT_ID y CF_EMAIL_TOKEN (secrets).
// Opcional: CONTACT_TO para cambiar el destinatario (default contacto@zon.net.ar).
// shortcut: sin Reply-To (no está confirmado el nombre del campo en el REST); el mail
// del remitente va en el asunto y en el cuerpo, alcanza para responder a mano.
const MIN_WORDS = 10;
const MAX_CHARS = 4000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export async function onRequestPost({ request, env }) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ error: 'Formato inválido' }, 400);
  }

  // honeypot: un bot completa el campo oculto; respondemos 200 pero no mandamos nada
  if (data?.website) return json({ ok: true });

  const mail = String(data?.mail ?? '').trim();
  const idea = String(data?.idea ?? '').trim();

  if (mail.length > 200 || !EMAIL.test(mail)) {
    return json({ error: 'Mail inválido' }, 400);
  }
  if (idea.split(/\s+/).filter(Boolean).length < MIN_WORDS) {
    return json({ error: 'Mensaje demasiado corto' }, 400);
  }
  if (idea.length > MAX_CHARS) {
    return json({ error: 'Mensaje demasiado largo' }, 400);
  }

  const account = env.CF_ACCOUNT_ID;
  const token = env.CF_EMAIL_TOKEN;
  if (!account || !token) {
    console.error('faltan CF_ACCOUNT_ID o CF_EMAIL_TOKEN');
    return json({ error: 'Error enviando el correo' }, 500);
  }

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/email/sending/send`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: env.CONTACT_TO || 'contacto@zon.net.ar',
        from: 'web@zon.net.ar',
        subject: `Nuevo contacto de ${mail}`,
        text: `Mail: ${mail}\n\n${idea}`,
      }),
    },
  );

  if (!res.ok) {
    console.error('email sending falló', res.status, await res.text());
    return json({ error: 'Error enviando el correo' }, 500);
  }

  return json({ ok: true });
}
