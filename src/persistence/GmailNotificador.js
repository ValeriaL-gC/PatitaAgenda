import nodemailer from 'nodemailer';

const VARIABLES_GMAIL = ['GMAIL_USER', 'GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN'];

// Envía correos mediante la Gmail API (HTTPS + OAuth 2.0).
// Si no hay variables GMAIL_* configuradas, la notificación queda como simulada.
export class GmailNotificador {
  // mensaje: { para, asunto, texto }. Devuelve { estado, error } y nunca lanza.
  async enviar(mensaje) {
    try {
      if (!VARIABLES_GMAIL.some((variable) => process.env[variable])) {
        return { estado: 'simulada', error: '' };
      }
      if (!VARIABLES_GMAIL.every((variable) => process.env[variable]?.trim())) {
        throw new Error('Configuración Gmail incompleta');
      }

      const token = await this.obtenerAccessToken();
      const mime = await this.armarMime(mensaje);
      const respuesta = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: mime.toString('base64url') }),
        signal: AbortSignal.timeout(30000),
      });
      if (!respuesta.ok) throw new Error(`Gmail API: HTTP ${respuesta.status}`);

      console.log('Notificación aceptada por Gmail');
      return { estado: 'enviada', error: '' };
    } catch (error) {
      const detalle = String(error.message).slice(0, 300);
      console.error('Fallo Gmail API:', detalle);
      return { estado: 'fallida', error: detalle };
    }
  }

  async obtenerAccessToken() {
    const respuesta = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        client_id: process.env.GMAIL_CLIENT_ID.trim(),
        client_secret: process.env.GMAIL_CLIENT_SECRET.trim(),
        refresh_token: process.env.GMAIL_REFRESH_TOKEN.trim(),
        grant_type: 'refresh_token',
      }),
      signal: AbortSignal.timeout(30000),
    });
    const datos = await respuesta.json();
    if (!respuesta.ok || !datos.access_token) {
      const codigo = typeof datos.error === 'string' && /^[a-z_]+$/.test(datos.error) ? datos.error : respuesta.status;
      throw new Error(`OAuth: ${codigo}`);
    }
    return datos.access_token;
  }

  // Prepara el mensaje MIME sin usar SMTP.
  async armarMime({ para, asunto, texto }) {
    const transporte = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' });
    const resultado = await transporte.sendMail({
      from: process.env.GMAIL_USER.trim(),
      to: para,
      subject: asunto,
      text: texto,
    });
    return resultado.message;
  }
}
