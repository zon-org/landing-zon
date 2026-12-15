// POST /api/contact — manda el formulario por Cloudflare Email Service (REST API).
// Pages no soporta el binding send_email; el REST funciona con un token.
// Variables del proyecto en Pages: CF_ACCOUNT_ID y CF_EMAIL_TOKEN (secrets).
// CONTACT_TO: destinatarios separados por coma; default mateodellungo@gmail.com.
// Todos tienen que ser destination addresses verificadas en la cuenta (plan Free).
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
  try {
    let data;
    try {
      data = await request.json();
    } catch {
      return json({ error: 'Formato inválido' }, 400);
    }

    // honeypot: un bot completa el campo oculto; respondemos 200 pero no mandamos nada
    if (data?.website) return json({ ok: true });

    const nombre = String(data?.nombre ?? '').trim();
    const mail = String(data?.mail ?? '').trim();
    const idea = String(data?.idea ?? '').trim();

    if (!nombre || nombre.length > 100) {
      return json({ error: 'Falta el nombre' }, 400);
    }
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

    // CONTACT_TO acepta una lista separada por comas; default a la casilla de Mateo
    const to = (env.CONTACT_TO || 'mateodellungo@gmail.com')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${account}/email/sending/send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to,
          from: { email: 'noreply@zon.net.ar', name: 'ZON Landing' },
          replyTo: mail,
          // el mail en el asunto evita que Gmail apile todas las consultas en un hilo
          subject: `Consulta a ZON — ${mail}`,
          text: `Nombre: ${nombre}\nMail: ${mail}\n\n${idea}`,
        }),
      },
    );

    const resText = await res.text();
    if (!res.ok) {
      console.error('email sending falló', res.status, resText);
      return json({ error: 'Error enviando el correo', detail: resText, status: res.status }, 500);
    }

    return json({ ok: true });
  } catch (err) {
    console.error('contact error', err);
    return json({ error: err?.message || String(err) }, 500);
  }
}
