// Recibe las solicitudes de consejo asesor y las reenvía por correo desde tu propia cuenta de Gmail (gratis).
// Ni el correo ni la contraseña aparecen en la web: se guardan en las variables de entorno de Vercel.
//   GMAIL_USER          cuenta de Gmail que envía las solicitudes
//   GMAIL_APP_PASSWORD  contraseña de aplicación de esa cuenta (myaccount.google.com/apppasswords)
//   CONTACT_EMAIL       opcional; correo que recibe copia de lo que llega a branka@branka.es (por defecto, GMAIL_USER)
// Las confirmaciones a quien se inscribe en un encuentro salen de branka@branka.es, nunca de Gmail:
//   BRANKA_SMTP_HOST    servidor de envío autorizado para branka.es (puerto 465)
//   BRANKA_SMTP_USER    usuario de ese servidor
//   BRANKA_SMTP_PASS    contraseña o clave de ese servidor
// Si faltan, la inscripción se registra igual, pero no se envía la confirmación.

const nodemailer = require("nodemailer");

const BRANKA_EMAIL = "branka@branka.es";

const brankaTransport = () => {
  const { BRANKA_SMTP_HOST: host, BRANKA_SMTP_USER: user, BRANKA_SMTP_PASS: pass } = process.env;
  if (!host || !user || !pass) throw new Error("branka_smtp_not_configured");
  return nodemailer.createTransport({ host: host.trim(), port: 465, secure: true, auth: { user: user.trim(), pass: pass.trim() }, connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 8000 });
};

const clean = (v, max) => String(v || "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }

  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  // Los avisos llegan al buzón de Branka, con copia a CONTACT_EMAIL.
  const NOTIFY = [...new Set([BRANKA_EMAIL, process.env.CONTACT_EMAIL || GMAIL_USER])];
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    return res.status(503).json({ ok: false, error: "not_configured" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  // Campo trampa para bots: las personas no lo ven ni lo rellenan.
  if (body.website) return res.status(200).json({ ok: true });

  if (body.kind === "meetup") {
    const events = {
      "2026-12-09": {title:"Contrasta tu modelo de negocio", start:"20261209T160000Z", end:"20261209T170000Z", meet:"https://meet.google.com/zki-etoq-fdg"},
      "2026-12-15": {title:"Retos y crecimiento de tu negocio", start:"20261215T160000Z", end:"20261215T170000Z", meet:"https://meet.google.com/rzo-aque-xct"}
    };
    const event = Object.prototype.hasOwnProperty.call(events, body.event) ? events[body.event] : null;
    const email = clean(body.email, 200);
    if (!event || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ok:false});
    const date = body.event;
    if (Date.now() >= Date.parse(date + "T17:00:00+01:00")) return res.status(410).json({ok:false});
    const transporter = nodemailer.createTransport({service:"gmail",auth:{user:GMAIL_USER,pass:GMAIL_APP_PASSWORD.replace(/\s+/g,"")}});
    const title = "Branka Abierta · " + event.title;
    const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Branka//Encuentros//ES","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT","UID:branka-abierta-"+date+"@branka.es","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),"DTSTART:"+event.start,"DTEND:"+event.end,"SUMMARY:"+title,"LOCATION:"+event.meet,"DESCRIPTION:Encuentro gratuito de Branka. Acceso: "+event.meet,"END:VEVENT","END:VCALENDAR",""].join("\r\n");
    try {
      await transporter.sendMail({from:`"Branka" <${GMAIL_USER}>`,to:NOTIFY,replyTo:email,subject:"Branka Abierta · Inscripción · "+date,text:"Encuentro: "+title+"\nFecha: "+date+" a las 17:00 (Madrid)\nEmail: "+email});
      // The organizer receives the registration even if the confirmation email fails.
      let confirmationSent = true;
      try { await brankaTransport().sendMail({from:`"Branka" <${BRANKA_EMAIL}>`,replyTo:BRANKA_EMAIL,to:email,subject:"Tu inscripción · "+title,text:"Hemos recibido tu inscripción para el "+date+" de 17:00 a 18:00 (hora peninsular). Acceso: "+event.meet+"\nPuedes guardar el encuentro con el archivo de calendario adjunto. Si hubiera algún cambio, te contactaremos.",attachments:[{filename:"branka-abierta-"+date+".ics",content:ics,contentType:"text/calendar; charset=utf-8"}]}); }
      catch(err) { confirmationSent = false; console.error("meetup_confirmation_failed",err && err.message); }
      return res.status(200).json({ok:true,confirmationSent});
    } catch(err) { console.error("meetup_registration_failed",err && err.message); return res.status(502).json({ok:false}); }
  }

  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 35);
  const project = clean(body.project, 200);
  const stage = clean(body.stage, 60);
  const msg = String(body.msg || "").trim().slice(0, 3000);

  if (!name || !project || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || phone.replace(/\D/g, "").length < 7) {
    return res.status(400).json({ ok: false, error: "invalid" });
  }

  // Filtro de contenido: pitch de directorio/catálogo con llamada tipo
  // «send yes» / «no commission», o ese pitch con teléfono ficticio 555-01xx.
  // Se descarta en silencio, como el honeypot, sin avisar al remitente.
  const haystack = `${project} ${msg} ${email}`.toLowerCase();
  const directoryPitch = /(add your (business|company|listing)|directory|catalogue|catalog|list your business|get listed)/.test(haystack);
  const pitchCall = /(send (us )?(a )?["'“”]?yes|reply (with )?["'“”]?yes|no commission|free for you|completely free|at no cost)/.test(haystack);
  const fakePhone = /555[\s.-]?01\d\d/.test(phone);
  if (directoryPitch && (pitchCall || fakePhone)) return res.status(200).json({ ok: true });

  const text = [
    `Nombre: ${name}`,
    `Email: ${email}`,
    `Móvil: ${phone}`,
    `Proyecto: ${project}`,
    `Etapa del proyecto: ${stage}`,
    "",
    "Mensaje:",
    msg || "(sin indicar)",
  ].join("\n");

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s+/g, "") },
    });
    await transporter.sendMail({
      from: `"Branka" <${GMAIL_USER}>`,
      to: NOTIFY,
      replyTo: `"${name.replace(/"/g, "")}" <${email}>`,
      subject: `Branka · Solicitud de consejo asesor · ${project}`,
      text,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("send_failed", err && err.code, err && err.responseCode, err && err.message);
    // Solo el código técnico (p. ej. EAUTH = Gmail rechaza la contraseña de aplicación), sin datos sensibles.
    return res.status(502).json({ ok: false, error: "send_failed", code: (err && (err.code || err.responseCode)) || null });
  }
};
