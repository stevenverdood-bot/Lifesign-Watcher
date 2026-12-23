/**
 * ============================================================================
 * LIFESIGN-WATCHER — ZERO-KNOWLEDGE CLOUD-WACHTER (Cloudflare Worker)
 * ============================================================================
 * - 100% Gratis te draaien op Cloudflare Workers + KV + Brevo gratis e-mail.
 * - ZERO-KNOWLEDGE PRIVACY: De inhoud van de nalatenschapsbrief wordt OP HET
 *   TOESTEL van de gebruiker versleuteld met AES-256. De ontsleutelcode verlaat
 *   het toestel NOOIT. De beheerder van deze server kan geen enkele brief lezen!
 * - Draait 24/7 op internet: verstuurt herinneringen, Trap 1 (Welzijnscheck)
 *   en Trap 2 (Versleuteld Dossier) óók als de gsm plat is en de Mac uitstaat.
 * ============================================================================
 */

const MAIL_I18N = {
  nl: {
    remSubj: 'Lifesign-Watcher Herinnering: Bevestig dat alles goed gaat (nog {days} dagen)',
    remTitle: 'Maandelijkse Lifesign-Watcher Controle',
    remText: 'Beste {owner}, uw maandelijkse controle staat open. Klik op de groene knop hieronder om te bevestigen dat alles goed met u gaat (anders wordt over {days} dagen uw contactpersoon {ben} verwittigd).',
    remBtn: '✔ JA, ALLES GAAT GOED (Nu bevestigen)',
    okTitle: '✔ Lifesign-Watcher Bevestigd!',
    okText: 'Fijn dat alles goed met u gaat! Er wordt géén e-mail naar uw begunstigde gestuurd. Uw volgende maandelijkse controle is op: ',
    testPrefix: '[PROEFRUN / TEST] ',
    s1Subj: 'Dringende welzijnscheck betreffende {owner}',
    s2Subj: 'Belangrijk persoonlijk dossier van {owner} (Lifesign-Watcher)',
    s2IntroHtml:
      '<p>Beste <strong>{ben}</strong>,</p>' +
      '<p>U ontvangt deze automatische e-mail omdat <strong>{owner}</strong> u heeft aangeduid als vertrouwenspersoon (begunstigde) in <strong>Lifesign-Watcher</strong> en zijn/haar maandelijkse controle niet meer heeft bevestigd.</p>' +
      '<p>In de bijlage van deze e-mail vindt u het persoonlijke dossier (<code>LifeSign_Dossier.html</code>). Dit bestand is voor de veiligheid versleuteld:</p>' +
      '<ol><li>Download of dubbelklik op het bijgevoegde bestand <strong>LifeSign_Dossier.html</strong> (opent gewoon in uw internetbrowser).</li>' +
      '<li>Vul de <strong>persoonlijke ontsleutelcode</strong> in die {owner} voor u heeft achtergelaten (bijvoorbeeld op een kaartje/envelop of in de woning).</li></ol>',
    s2IntroTxt:
      'Beste {ben},\n\nU ontvangt deze e-mail omdat {owner} u heeft aangeduid als begunstigde in Lifesign-Watcher en zijn/haar maandelijkse controle niet meer heeft bevestigd.\n\nOpen het bijgevoegde bestand LifeSign_Dossier.html en vul de persoonlijke ontsleutelcode in die {owner} voor u heeft bewaard.'
  },
  fr: {
    remSubj: 'Rappel Lifesign-Watcher : Confirmez que tout va bien ({days} jours restants)',
    remTitle: 'Contrôle Mensuel Lifesign-Watcher',
    remText: 'Bonjour {owner}, votre contrôle mensuel est ouvert. Cliquez sur le bouton vert ci-dessous pour confirmer que tout va bien (sans réponse sous {days} jours, {ben} sera prévenu(e)).',
    remBtn: '✔ OUI, TOUT VA BIEN (Confirmer maintenant)',
    okTitle: '✔ Lifesign-Watcher Confirmé !',
    okText: 'Heureux que tout aille bien ! Aucun e-mail ne sera envoyé à votre bénéficiaire. Prochain contrôle : ',
    testPrefix: '[ESSAI / TEST] ',
    s1Subj: 'Vérification urgente de bien-être concernant {owner}',
    s2Subj: 'Dossier personnel important de {owner} (Lifesign-Watcher)',
    s2IntroHtml:
      '<p>Bonjour <strong>{ben}</strong>,</p>' +
      '<p>Vous recevez cet e-mail automatique car <strong>{owner}</strong> vous a désigné(e) comme personne de confiance dans <strong>Lifesign-Watcher</strong> et n’a plus confirmé son contrôle mensuel.</p>' +
      '<p>Vous trouverez en pièce jointe son dossier personnel chiffré (<code>LifeSign_Dossier.html</code>) :</p>' +
      '<ol><li>Ouvrez la pièce jointe <strong>LifeSign_Dossier.html</strong> dans votre navigateur Internet.</li>' +
      '<li>Saisissez le <strong>code personnel de déverrouillage</strong> que {owner} vous a transmis ou laissé à son domicile.</li></ol>',
    s2IntroTxt:
      'Bonjour {ben},\n\nVous recevez cet e-mail car {owner} vous a désigné(e) comme bénéficiaire dans Lifesign-Watcher.\nOuvrez la pièce jointe LifeSign_Dossier.html avec le code personnel laissé par {owner}.'
  },
  de: {
    remSubj: 'Lifesign-Watcher Erinnerung: Bitte bestätigen Sie, dass alles OK ist (noch {days} Tage)',
    remTitle: 'Monatlicher Lifesign-Watcher Check-in',
    remText: 'Hallo {owner}, Ihre monatliche Kontrolle ist offen. Klicken Sie unten auf den grünen Knopf, um zu bestätigen, dass alles in Ordnung ist (andernfalls wird in {days} Tagen {ben} benachrichtigt).',
    remBtn: '✔ JA, ALLES IST OK (Jetzt bestätigen)',
    okTitle: '✔ Lifesign-Watcher Bestätigt!',
    okText: 'Schön, dass alles in Ordnung ist! Es wird keine Nachricht an Ihren Begünstigten gesendet. Nächster Termin: ',
    testPrefix: '[TESTLAUF] ',
    s1Subj: 'Dringender Wohlfühl-Check bezüglich {owner}',
    s2Subj: 'Wichtiges persönliches Dossier von {owner} (Lifesign-Watcher)',
    s2IntroHtml:
      '<p>Hallo <strong>{ben}</strong>,</p>' +
      '<p>Sie erhalten diese automatische E-Mail, weil <strong>{owner}</strong> Sie in <strong>Lifesign-Watcher</strong> als Vertrauensperson hinterlegt hat und die monatliche Bestätigung ausgeblieben ist.</p>' +
      '<p>Im Anhang finden Sie das verschlüsselte persönliche Dossier (<code>LifeSign_Dossier.html</code>):</p>' +
      '<ol><li>Öffnen Sie die angehängte Datei <strong>LifeSign_Dossier.html</strong> in Ihrem Internetbrowser.</li>' +
      '<li>Geben Sie den <strong>persönlichen Entschlüsselungscode</strong> ein, den {owner} für Sie hinterlegt hat.</li></ol>',
    s2IntroTxt:
      'Hallo {ben},\n\nSie erhalten diese E-Mail, weil {owner} Sie in Lifesign-Watcher als Begünstigten eingetragen hat.\nÖffnen Sie den Anhang LifeSign_Dossier.html mit dem persönlichen Code von {owner}.'
  },
  en: {
    remSubj: 'Lifesign-Watcher Reminder: Confirm everything is OK ({days} days remaining)',
    remTitle: 'Monthly Lifesign-Watcher Check-in',
    remText: 'Hello {owner}, your monthly check-in is due. Click the green button below to confirm everything is fine (otherwise {ben} will be notified in {days} days).',
    remBtn: '✔ YES, EVERYTHING IS OK (Confirm now)',
    okTitle: '✔ Lifesign-Watcher Confirmed!',
    okText: 'Glad everything is fine! No email will be sent to your beneficiary. Next check-in date: ',
    testPrefix: '[TEST RUN] ',
    s1Subj: 'Urgent Wellness Check regarding {owner}',
    s2Subj: 'Important Personal Dossier from {owner} (Lifesign-Watcher)',
    s2IntroHtml:
      '<p>Dear <strong>{ben}</strong>,</p>' +
      '<p>You are receiving this automated email because <strong>{owner}</strong> designated you as their trusted beneficiary in <strong>Lifesign-Watcher</strong> and has no longer confirmed their monthly check-in.</p>' +
      '<p>Attached to this email is their encrypted personal dossier (<code>LifeSign_Dossier.html</code>):</p>' +
      '<ol><li>Open the attached file <strong>LifeSign_Dossier.html</strong> in any web browser.</li>' +
      '<li>Enter the <strong>personal unlock code</strong> that {owner} gave you or left at home.</li></ol>',
    s2IntroTxt:
      'Dear {ben},\n\nYou are receiving this email because {owner} designated you as their beneficiary in Lifesign-Watcher.\nOpen the attached file LifeSign_Dossier.html using the personal unlock code left by {owner}.'
  },
  es: {
    remSubj: 'Recordatorio Lifesign-Watcher: Confirme que todo está bien (quedan {days} días)',
    remTitle: 'Control Mensual Lifesign-Watcher',
    remText: 'Hola {owner}, su control mensual está pendiente. Pulse el botón verde abajo para confirmar que se encuentra bien (de lo contrario se avisará a {ben} en {days} días).',
    remBtn: '✔ SÍ, TODO ESTÁ BIEN (Confirmar ahora)',
    okTitle: '✔ ¡Lifesign-Watcher Confirmado!',
    okText: '¡Nos alegra que todo vaya bien! No se enviará ningún correo a su beneficiario. Próxima fecha: ',
    testPrefix: '[PRUEBA] ',
    s1Subj: 'Comprobación urgente de bienestar sobre {owner}',
    s2Subj: 'Dossier personal importante de {owner} (Lifesign-Watcher)',
    s2IntroHtml:
      '<p>Hola <strong>{ben}</strong>,</p>' +
      '<p>Recibe este correo automático porque <strong>{owner}</strong> le designó como persona de confianza en <strong>Lifesign-Watcher</strong> y ya no ha confirmado su control mensual.</p>' +
      '<p>Adjunto encontrará su dossier personal cifrado (<code>LifeSign_Dossier.html</code>):</p>' +
      '<ol><li>Abra el archivo adjunto <strong>LifeSign_Dossier.html</strong> en cualquier navegador web.</li>' +
      '<li>Introduzca el <strong>código personal de desbloqueo</strong> que {owner} dejó para usted.</li></ol>',
    s2IntroTxt:
      'Hola {ben},\n\nRecibe este correo porque {owner} le designó como beneficiario en Lifesign-Watcher.\nAbra el archivo adjunto LifeSign_Dossier.html con el código personal dejado por {owner}.'
  }
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function jsonResp(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json;charset=utf-8' }, CORS_HEADERS)
  });
}

function fmt(str, vars) {
  let out = String(str || '');
  Object.keys(vars || {}).forEach((k) => {
    out = out.split('{' + k + '}').join(vars[k] || '');
  });
  return out;
}

function computeNextMonthDue(fromDate, dayOfMonth, timeStr) {
  const day = Math.min(Math.max(Number(dayOfMonth) || 1, 1), 28);
  const parts = String(timeStr || '10:00').split(':');
  const hour = Number(parts[0]) || 10;
  const min = Number(parts[1]) || 0;
  return new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth() + 1, day, Math.max(hour - 1, 0), min, 0));
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

async function sendEmailViaBrevo(env, { to, cc, subject, htmlContent, textContent, attachmentName, attachmentContentUtf8 }) {
  if (!env.BREVO_API_KEY || !env.SENDER_EMAIL) {
    throw new Error('Server mist BREVO_API_KEY of SENDER_EMAIL in Cloudflare instellingen.');
  }
  const payload = {
    sender: { name: env.SENDER_NAME || 'Lifesign-Watcher Wachter', email: env.SENDER_EMAIL },
    to: [{ email: to }],
    subject,
    htmlContent: htmlContent || `<pre style="font-family:sans-serif;white-space:pre-wrap;">${textContent}</pre>`,
    textContent: textContent || ''
  };
  if (cc && cc.includes('@') && cc.toLowerCase() !== to.toLowerCase()) {
    payload.cc = [{ email: cc }];
  }
  if (attachmentName && attachmentContentUtf8) {
    payload.attachment = [
      {
        name: attachmentName,
        content: utf8ToBase64(attachmentContentUtf8)
      }
    ];
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'content-type': 'application/json',
      'api-key': env.BREVO_API_KEY
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error('Brevo verzendfout (' + res.status + '): ' + errTxt);
  }
  return await res.json();
}

async function deliverStage1(env, vault, isTest, sendToSelf) {
  const bLang = MAIL_I18N[vault.beneficiaryLang] ? vault.beneficiaryLang : (MAIL_I18N[vault.ownerLang] ? vault.ownerLang : 'nl');
  const L = MAIL_I18N[bLang];
  const targetEmail = (isTest && sendToSelf) ? vault.ownerEmail : vault.beneficiaryEmail;
  if (!targetEmail) throw new Error('Geen ontvanger e-mailadres beschikbaar.');

  const prefix = isTest ? L.testPrefix : '';
  const subj = prefix + fmt(L.s1Subj, { owner: vault.ownerName || 'Lifesign-Watcher' });
  const body = vault.stage1Text || '';

  await sendEmailViaBrevo(env, {
    to: targetEmail,
    cc: (!isTest && vault.beneficiaryCc) ? vault.beneficiaryCc : '',
    subject: subj,
    textContent: body
  });
  return targetEmail;
}

async function deliverStage2(env, vault, isTest, sendToSelf) {
  const bLang = MAIL_I18N[vault.beneficiaryLang] ? vault.beneficiaryLang : (MAIL_I18N[vault.ownerLang] ? vault.ownerLang : 'nl');
  const L = MAIL_I18N[bLang];
  const targetEmail = (isTest && sendToSelf) ? vault.ownerEmail : vault.beneficiaryEmail;
  if (!targetEmail) throw new Error('Geen ontvanger e-mailadres beschikbaar.');
  if (!vault.encryptedDossierHtml) throw new Error('Nog geen versleuteld dossier opgeslagen.');

  const prefix = isTest ? L.testPrefix : '';
  const vars = { owner: vault.ownerName || 'Lifesign-Watcher', ben: vault.beneficiaryName || '' };
  const subj = prefix + fmt(L.s2Subj, vars);

  await sendEmailViaBrevo(env, {
    to: targetEmail,
    cc: (!isTest && vault.beneficiaryCc) ? vault.beneficiaryCc : '',
    subject: subj,
    htmlContent: `<div style="font-family:sans-serif;max-width:600px;line-height:1.6;color:#1a2421;">${fmt(L.s2IntroHtml, vars)}</div>`,
    textContent: fmt(L.s2IntroTxt, vars),
    attachmentName: 'LifeSign_Dossier.html',
    attachmentContentUtf8: vault.encryptedDossierHtml
  });
  return targetEmail;
}

async function sendOwnerReminder(env, vault, daysOverdue, baseUrl) {
  if (!vault.ownerEmail) return;
  const oLang = MAIL_I18N[vault.ownerLang] ? vault.ownerLang : 'nl';
  const L = MAIL_I18N[oLang];
  const remaining = Math.max(0, (Number(vault.stage1Days) || 7) - daysOverdue);
  const vars = {
    owner: vault.ownerName || '',
    ben: vault.beneficiaryName || vault.beneficiaryEmail || '',
    days: String(remaining)
  };
  const confirmUrl = `${baseUrl}/confirm?vault=${encodeURIComponent(vault.vaultId)}&token=${encodeURIComponent(vault.confirmToken)}`;

  const html =
    `<div style="font-family:sans-serif;max-width:560px;padding:24px;border:1px solid #d5e0dc;border-radius:14px;">` +
    `<h2 style="color:#146c5b;margin-top:0;">${L.remTitle}</h2>` +
    `<p style="font-size:15px;line-height:1.6;">${fmt(L.remText, vars)}</p>` +
    `<p style="margin:24px 0;"><a href="${confirmUrl}" style="background:#10856a;color:#ffffff;padding:15px 24px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">${L.remBtn}</a></p>` +
    `</div>`;

  await sendEmailViaBrevo(env, {
    to: vault.ownerEmail,
    subject: fmt(L.remSubj, vars),
    htmlContent: html,
    textContent: fmt(L.remText, vars) + '\n\n' + confirmUrl
  });
}

async function processAllVaults(env, baseUrl) {
  const now = new Date();
  let cursor = undefined;
  do {
    const list = await env.LIFESIGN_KV.list({ prefix: 'vault:', cursor });
    for (const keyObj of list.keys) {
      const raw = await env.LIFESIGN_KV.get(keyObj.name);
      if (!raw) continue;
      let vault;
      try { vault = JSON.parse(raw); } catch (_) { continue; }

      const due = new Date(vault.status && vault.status.nextDueDate);
      if (isNaN(due.getTime()) || now.getTime() < due.getTime()) continue;

      const daysOverdue = Math.floor((now.getTime() - due.getTime()) / (1000 * 3600 * 24));
      let changed = false;

      if ((daysOverdue === 0 || daysOverdue === 3 || daysOverdue === 5) && vault.status.lastOwnerReminderDay !== daysOverdue) {
        try {
          await sendOwnerReminder(env, vault, daysOverdue, baseUrl || env.PUBLIC_WORKER_URL || '');
          vault.status.lastOwnerReminderDay = daysOverdue;
          changed = true;
        } catch (e) { console.error('Reminder err:', e); }
      }

      const stage1Days = Number(vault.stage1Days) || 7;
      const stage2Days = Number(vault.stage2Days) || 14;

      if (vault.enableStage1 !== false && daysOverdue >= stage1Days && !vault.status.stage1Sent) {
        try {
          await deliverStage1(env, vault, false, false);
          vault.status.stage1Sent = true;
          changed = true;
        } catch (e) { console.error('Stage1 err:', e); }
      }

      const effStage2 = vault.enableStage1 !== false ? stage2Days : stage1Days;
      if (daysOverdue >= effStage2 && !vault.status.stage2Sent) {
        try {
          await deliverStage2(env, vault, false, false);
          vault.status.stage2Sent = true;
          changed = true;
        } catch (e) { console.error('Stage2 err:', e); }
      }

      if (changed) {
        await env.LIFESIGN_KV.put(keyObj.name, JSON.stringify(vault));
      }
    }
    cursor = list.list_complete ? undefined : list.cursor;
  } while (cursor);
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const baseUrl = `${url.protocol}//${url.host}`;

    if (url.pathname === '/health') {
      return jsonResp({ ok: true, service: 'Lifesign-Watcher Zero-Knowledge Cloud-Wachter' });
    }

    // 1-klik bevestiging vanuit herinneringsmail
    if (request.method === 'GET' && url.pathname === '/confirm') {
      const vaultId = url.searchParams.get('vault') || '';
      const token = url.searchParams.get('token') || '';
      const raw = await env.LIFESIGN_KV.get('vault:' + vaultId);
      if (!raw) return new Response('Niet gevonden / Not found', { status: 404 });
      const vault = JSON.parse(raw);
      if (!token || vault.confirmToken !== token) {
        return new Response('Ongeldige link / Invalid link', { status: 403 });
      }
      const now = new Date();
      const nextDue = computeNextMonthDue(now, vault.checkInDay, vault.checkInTime);
      vault.status = {
        lastCheckIn: now.toISOString(),
        lastCheckInSource: 'E-mail 1-klik bevestiging',
        nextDueDate: nextDue.toISOString(),
        stage1Sent: false,
        stage2Sent: false,
        lastOwnerReminderDay: -1
      };
      await env.LIFESIGN_KV.put('vault:' + vaultId, JSON.stringify(vault));
      const L = MAIL_I18N[vault.ownerLang] || MAIL_I18N.nl;
      return new Response(
        `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lifesign-Watcher</title></head>` +
        `<body style="font-family:sans-serif;background:#f3f6f5;padding:32px;text-align:center;">` +
        `<div style="max-width:500px;margin:30px auto;background:#fff;padding:30px;border-radius:16px;border-top:6px solid #10856a;box-shadow:0 6px 20px rgba(0,0,0,0.08);">` +
        `<h1 style="color:#10856a;">${L.okTitle}</h1>` +
        `<p style="font-size:16px;color:#1a2421;line-height:1.6;">${L.okText}<strong>${nextDue.toISOString().slice(0, 10)}</strong></p>` +
        `</div></body></html>`,
        { status: 200, headers: { 'Content-Type': 'text/html;charset=utf-8' } }
      );
    }

    if (request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch (_) {
        return jsonResp({ ok: false, error: 'Invalid JSON' }, 400);
      }

      const { vaultId, authKey } = body;
      if (!vaultId || !authKey || String(vaultId).length < 8) {
        return jsonResp({ ok: false, error: 'Missing vaultId or authKey' }, 400);
      }

      const kvKey = 'vault:' + vaultId;
      const incomingHash = await sha256Hex(authKey);
      const existingRaw = await env.LIFESIGN_KV.get(kvKey);
      let existing = existingRaw ? JSON.parse(existingRaw) : null;

      if (existing && existing.authKeyHash !== incomingHash) {
        return jsonResp({ ok: false, error: 'Unauthorized vault key' }, 403);
      }

      if (url.pathname === '/api/sync') {
        const confirmToken = (existing && existing.confirmToken) || crypto.randomUUID();
        const record = {
          vaultId,
          authKeyHash: incomingHash,
          confirmToken,
          updatedAt: new Date().toISOString(),
          ownerName: String(body.ownerName || '').slice(0, 120),
          ownerEmail: String(body.ownerEmail || '').slice(0, 160),
          ownerLang: String(body.ownerLang || 'nl').slice(0, 5),
          beneficiaryName: String(body.beneficiaryName || '').slice(0, 120),
          beneficiaryEmail: String(body.beneficiaryEmail || '').slice(0, 160),
          beneficiaryCc: String(body.beneficiaryCc || '').slice(0, 160),
          beneficiaryLang: String(body.beneficiaryLang || 'nl').slice(0, 5),
          checkInDay: Number(body.checkInDay) || 1,
          checkInTime: String(body.checkInTime || '10:00').slice(0, 8),
          enableStage1: body.enableStage1 !== false,
          stage1Days: Number(body.stage1Days) || 7,
          stage2Days: Number(body.stage2Days) || 14,
          stage1Text: String(body.stage1Text || ''),
          // ZERO-KNOWLEDGE: Enkel het AES-256 versleutelde HTML-bestand wordt opgeslagen!
          encryptedDossierHtml: String(body.encryptedDossierHtml || ''),
          status: body.status || (existing && existing.status) || {}
        };
        await env.LIFESIGN_KV.put(kvKey, JSON.stringify(record));
        return jsonResp({ ok: true, status: record.status });
      }

      if (url.pathname === '/api/checkin') {
        if (!existing) return jsonResp({ ok: false, error: 'Vault not found' }, 404);
        const now = new Date();
        const nextDue = computeNextMonthDue(now, existing.checkInDay, existing.checkInTime);
        existing.status = {
          lastCheckIn: now.toISOString(),
          lastCheckInSource: String(body.device || 'Lifesign-Watcher App'),
          nextDueDate: nextDue.toISOString(),
          stage1Sent: false,
          stage2Sent: false,
          lastOwnerReminderDay: -1
        };
        await env.LIFESIGN_KV.put(kvKey, JSON.stringify(existing));
        return jsonResp({ ok: true, status: existing.status });
      }

      if (url.pathname === '/api/status') {
        if (!existing) return jsonResp({ ok: false, error: 'Vault not found' }, 404);
        return jsonResp({ ok: true, status: existing.status });
      }

      if (url.pathname === '/api/test') {
        if (!existing) return jsonResp({ ok: false, error: 'Sla eerst uw brief en begunstigde op.' }, 404);
        try {
          const sentTo = body.stage === 1
            ? await deliverStage1(env, existing, true, Boolean(body.sendToSelf))
            : await deliverStage2(env, existing, true, Boolean(body.sendToSelf));
          return jsonResp({ ok: true, sentTo });
        } catch (e) {
          return jsonResp({ ok: false, error: e.message }, 500);
        }
      }

      if (url.pathname === '/api/delete') {
        await env.LIFESIGN_KV.delete(kvKey);
        return jsonResp({ ok: true });
      }
    }

    return jsonResp({ ok: false, error: 'Route not found' }, 404);
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(processAllVaults(env, env.PUBLIC_WORKER_URL || ''));
  }
};
