/**
 * @OnlyCurrentDoc
 * ============================================================================
 * LIFESIGN-WATCHER — CENTRALE ZERO-KNOWLEDGE CLOUD-WACHTER (v1.3 — Zonder DriveApp!)
 * ============================================================================
 * Speciaal ontworpen om GEEN volledige Google Drive-rechten (DriveApp) nodig
 * te hebben, zodat Google dit script ook op nieuwe gratis Gmail-accounts
 * probleemloos toestaat!
 *
 * NIEUW IN v1.3:
 * - Directe groene knop in de Stap-2 e-mail ("Dossier Openen in Browser") die
 *   met 1 klik werkt op Mac, Windows, Android, iPhone en iPad (100% Zero-Knowledge:
 *   ontsleuteling gebeurt lokaal in de browser van de begunstigde!).
 * - Duidelijke uitleg bij de bijlage LifeSign_Dossier.html dat men NIET op
 *   "Voorvertoning" in de mail moet klikken, maar op Downloaden + Dubbelklikken.
 * ============================================================================
 */

const TABBLAD_NAAM = 'LifeSign_Kluizen';
const AFZENDER_NAAM = 'Lifesign-Watcher';
const CHUNK_GROOTTE = 40000; // Veilig onder de 50.000 tekens per cel in Google Sheets

const MAIL_I18N = {
  nl: {
    remSubj: 'Lifesign-Watcher Herinnering: Bevestig dat alles goed gaat (nog {days} dagen)',
    remTitle: 'Lifesign-Watcher Controle',
    remText: 'Beste {owner}, uw controle staat open. Klik op de groene knop hieronder om te bevestigen dat alles goed met u gaat (anders wordt over {days} dagen uw contactpersoon {ben} verwittigd).',
    remBtn: '✔ JA, ALLES IS OK (Nu bevestigen)',
    okTitle: '✔ Lifesign-Watcher Bevestigd!',
    okText: 'Fijn dat alles goed met u gaat! Er wordt géén e-mail naar uw begunstigde gestuurd. Uw volgende controle is op: ',
    testPrefix: '[PROEFRUN / TEST] ',
    s1Subj: 'Dringende welzijnscheck betreffende {owner}',
    s1GpsTitle: '📍 Laatst bekende GPS-locatie van {owner}:',
    s1GpsTime: 'Tijdstip laatste meting:',
    s1GpsCoords: 'GPS-coördinaten:',
    s1GpsAcc: 'Nauwkeurigheid: ±{acc} meter',
    s1GpsBatt: 'Batterij op dat moment: {pct}%',
    s1GpsBtn: '📍 Open locatie in Google Maps',
    s2Subj: 'Belangrijk persoonlijk dossier van {owner} (Lifesign-Watcher)',
    s2IntroLead:
      '<p>Beste <strong>{ben}</strong>,</p>' +
      '<p>U ontvangt deze automatische e-mail omdat <strong>{owner}</strong> u heeft aangeduid als vertrouwenspersoon (begunstigde) in <strong>Lifesign-Watcher</strong> en zijn/haar controle niet meer heeft bevestigd.</p>' +
      '<p>Het persoonlijke dossier van {owner} is voor de veiligheid versleuteld. U kunt het op <strong>twee manieren</strong> openen met de persoonlijke ontsleutelcode die {owner} voor u heeft bewaard (op een kaartje, in een envelop of in de woning):</p>',
    s2M1Title: '1. Makkelijkste manier (1 klik — werkt op computer, gsm én iPad):',
    s2M1Btn: '🔓 Klik hier om het dossier in uw browser te openen',
    s2M1Sub: 'Er opent een veilig scherm in uw internetbrowser waar u de persoonlijke ontsleutelcode invult.',
    s2M2Title: '2. Reservekopie via het bijgevoegde bestand (LifeSign_Dossier.html):',
    s2M2Warn:
      '<strong>⚠️ Belangrijk bij de bijlage:</strong> Klik in uw mailprogramma <u>niet</u> rechtstreeks op de bijlage ("Voorvertoning"), want mailprogramma’s blokkeren daar het invulvakje en tonen dan enkel onleesbare beveiligingscode.<br>' +
      'Klik bij de bijlage <code>LifeSign_Dossier.html</code> eerst op <strong>Downloaden / Opslaan (⬇)</strong> en <strong>dubbelklik</strong> daarna op het gedownloade bestand in uw map <em>Downloads</em>.',
    s2IntroTxt:
      'Beste {ben},\n\nU ontvangt deze e-mail omdat {owner} u heeft aangeduid als begunstigde in Lifesign-Watcher en zijn/haar controle niet meer heeft bevestigd.\n\nMANIER 1 (Aanbevolen - open direct in uw browser):\n{openUrl}\n\nMANIER 2 (Via de bijlage LifeSign_Dossier.html):\nBELANGRIJK: Klik NIET op "Voorvertoning" in uw mailprogramma (dan ziet u enkel onleesbare code), maar klik op DOWNLOADEN / OPSLAAN en dubbelklik daarna op het gedownloade bestand LifeSign_Dossier.html in uw map Downloads.\n\nVul daarna de persoonlijke ontsleutelcode in die {owner} voor u heeft bewaard.\n\nBELANGRIJKE WETTELIJKE OPMERKING (ERFENIS & BELASTINGEN):\nWanneer u toegang krijgt tot de woning, kluis of goederen van de overledene, houd dan altijd rekening met de wettelijke regels van het land waarin de overledene woonde. U mag als begunstigde nooit zomaar geld of goederen meenemen zonder de erfenis officieel aan te geven bij de notaris en de belastingdienst (fiscus). In de meeste landen moeten er erfenisrechten (erfbelasting) betaald worden op wat u ontvangt.',
    s2LegalHtml:
      '<strong>⚖️ Belangrijke wettelijke opmerking (erfenis &amp; belastingen):</strong><br>' +
      'Wanneer u toegang krijgt tot de woning, de kluis of andere goederen van de overledene, houd dan altijd rekening met de wettelijke regels van het land waarin de overledene woonde. U mag als begunstigde nooit zomaar geld of goederen meenemen zonder de erfenis officieel aan te geven bij een notaris en de belastingdienst (fiscus). In de meeste landen moeten er namelijk erfenisrechten (erfbelasting / successierechten) betaald worden op wat men uit een nalatenschap krijgt.',
    dossierInvalid: 'Ongeldige of verlopen dossier-link. Gebruik het bijgevoegde bestand LifeSign_Dossier.html uit uw e-mail (eerst downloaden en dan dubbelklikken).'
  },
  fr: {
    remSubj: 'Rappel Lifesign-Watcher : Confirmez que tout va bien ({days} jours restants)',
    remTitle: 'Contrôle Lifesign-Watcher',
    remText: 'Bonjour {owner}, votre contrôle est ouvert. Cliquez sur le bouton vert ci-dessous pour confirmer que tout va bien (sans réponse sous {days} jours, {ben} sera prévenu(e)).',
    remBtn: '✔ OUI, TOUT VA BIEN (Confirmer maintenant)',
    okTitle: '✔ Lifesign-Watcher Confirmé !',
    okText: 'Heureux que tout aille bien ! Aucun e-mail ne sera envoyé à votre bénéficiaire. Prochain contrôle : ',
    testPrefix: '[ESSAI / TEST] ',
    s1Subj: 'Vérification urgente de bien-être concernant {owner}',
    s1GpsTitle: '📍 Dernière position GPS connue de {owner} :',
    s1GpsTime: 'Heure du dernier relevé :',
    s1GpsCoords: 'Coordonnées GPS :',
    s1GpsAcc: 'Précision : ±{acc} mètres',
    s1GpsBatt: 'Batterie à ce moment : {pct} %',
    s1GpsBtn: '📍 Ouvrir la position dans Google Maps',
    s2Subj: 'Dossier personnel important de {owner} (Lifesign-Watcher)',
    s2IntroLead:
      '<p>Bonjour <strong>{ben}</strong>,</p>' +
      '<p>Vous recevez cet e-mail automatique car <strong>{owner}</strong> vous a désigné(e) comme personne de confiance dans <strong>Lifesign-Watcher</strong> et n’a plus confirmé son contrôle.</p>' +
      '<p>Le dossier personnel de {owner} est chiffré par sécurité. Vous pouvez l’ouvrir de <strong>deux façons</strong> avec le code personnel de déverrouillage laissé par {owner} :</p>',
    s2M1Title: '1. Méthode la plus simple (en 1 clic — sur ordinateur, téléphone ou tablette) :',
    s2M1Btn: '🔓 Cliquez ici pour ouvrir le dossier dans votre navigateur',
    s2M1Sub: 'Une page sécurisée s’ouvrira dans votre navigateur Internet pour saisir le code personnel.',
    s2M2Title: '2. Copie de secours en pièce jointe (LifeSign_Dossier.html) :',
    s2M2Warn:
      '<strong>⚠️ Important pour la pièce jointe :</strong> Ne cliquez <u>pas</u> directement sur l’aperçu dans votre messagerie (les messageries bloquent le champ de saisie et affichent du texte illisible).<br>' +
      'Cliquez d’abord sur <strong>Télécharger / Enregistrer (⬇)</strong> sur le fichier <code>LifeSign_Dossier.html</code>, puis <strong>double-cliquez</strong> sur le fichier téléchargé dans votre dossier <em>Téléchargements</em>.',
    s2IntroTxt:
      'Bonjour {ben},\n\nVous recevez cet e-mail car {owner} vous a désigné(e) comme bénéficiaire dans Lifesign-Watcher.\n\nMÉTHODE 1 (Recommandée - ouvrir directement dans le navigateur) :\n{openUrl}\n\nMÉTHODE 2 (Pièce jointe LifeSign_Dossier.html) :\nIMPORTANT : Ne cliquez PAS sur l’aperçu dans votre messagerie (texte illisible), mais cliquez sur TÉLÉCHARGER puis double-cliquez sur le fichier téléchargé.\n\nSaisissez ensuite le code personnel laissé par {owner}.\n\nAVERTISSEMENT LÉGAL (SUCCESSION & IMPÔTS) :\nSi vous accédez au domicile, au coffre-fort ou aux biens du défunt, respectez toujours les règles légales de son pays de résidence. Vous ne pouvez jamais simplement prendre des biens sans déclarer officiellement l’héritage au notaire et à l’administration fiscale (des droits de succession sont dus dans la plupart des pays).',
    s2LegalHtml:
      '<strong>⚖️ Avertissement légal important (succession &amp; impôts) :</strong><br>' +
      'Si vous accédez au domicile, au coffre-fort ou aux biens de la personne décédée, tenez toujours compte des règles légales du pays où résidait le défunt. En tant que bénéficiaire, vous ne pouvez jamais simplement prendre de l’argent ou des biens sans déclarer officiellement l’héritage auprès d’un notaire et de l’administration fiscale (les impôts). Dans la plupart des pays, des droits de succession doivent être payés sur ce que l’on reçoit.',
    dossierInvalid: 'Lien de dossier invalide. Veuillez télécharger la pièce jointe LifeSign_Dossier.html depuis l’e-mail puis double-cliquer dessus.'
  },
  de: {
    remSubj: 'Lifesign-Watcher Erinnerung: Bitte bestätigen Sie, dass alles OK ist (noch {days} Tage)',
    remTitle: 'Lifesign-Watcher Kontrolle',
    remText: 'Hallo {owner}, Ihre Kontrolle ist offen. Klicken Sie unten auf den grünen Knopf, um zu bestätigen, dass alles in Ordnung ist (andernfalls wird in {days} Tagen {ben} benachrichtigt).',
    remBtn: '✔ JA, ALLES IST OK (Jetzt bestätigen)',
    okTitle: '✔ Lifesign-Watcher Bestätigt!',
    okText: 'Schön, dass alles in Ordnung ist! Es wird keine Nachricht an Ihren Begünstigten gesendet. Nächster Termin: ',
    testPrefix: '[TESTLAUF] ',
    s1Subj: 'Dringender Wohlfühl-Check bezüglich {owner}',
    s1GpsTitle: '📍 Letzter bekannter GPS-Standort von {owner}:',
    s1GpsTime: 'Zeitpunkt der letzten Messung:',
    s1GpsCoords: 'GPS-Koordinaten:',
    s1GpsAcc: 'Genauigkeit: ±{acc} Meter',
    s1GpsBatt: 'Akkustand zu diesem Zeitpunkt: {pct} %',
    s1GpsBtn: '📍 Standort in Google Maps öffnen',
    s2Subj: 'Wichtiges persönliches Dossier von {owner} (Lifesign-Watcher)',
    s2IntroLead:
      '<p>Hallo <strong>{ben}</strong>,</p>' +
      '<p>Sie erhalten diese automatische E-Mail, weil <strong>{owner}</strong> Sie in <strong>Lifesign-Watcher</strong> als Vertrauensperson hinterlegt hat und die Bestätigung ausgeblieben ist.</p>' +
      '<p>Das persönliche Dossier von {owner} ist sicher verschlüsselt. Sie können es auf <strong>zwei Arten</strong> mit dem persönlichen Entschlüsselungscode von {owner} öffnen:</p>',
    s2M1Title: '1. Einfachste Methode (1 Klick — funktioniert auf Computer, Smartphone & Tablet):',
    s2M1Btn: '🔓 Hier klicken, um das Dossier im Browser zu öffnen',
    s2M1Sub: 'Es öffnet sich eine sichere Seite in Ihrem Browser, auf der Sie den Entschlüsselungscode eingeben können.',
    s2M2Title: '2. Sicherheitskopie im Anhang (LifeSign_Dossier.html):',
    s2M2Warn:
      '<strong>⚠️ Wichtig zum Anhang:</strong> Klicken Sie in Ihrem E-Mail-Programm <u>nicht</u> direkt auf die Dateivorschau (E-Mail-Programme blockieren dort das Eingabefeld und zeigen nur unleserlichen Sicherheitscode).<br>' +
      'Klicken Sie beim Anhang <code>LifeSign_Dossier.html</code> zuerst auf <strong>Herunterladen / Speichern (⬇)</strong> und <strong>doppelklicken</strong> Sie danach auf die heruntergeladene Datei in Ihrem Ordner <em>Downloads</em>.',
    s2IntroTxt:
      'Hallo {ben},\n\nSie erhalten diese E-Mail, weil {owner} Sie in Lifesign-Watcher als Begünstigten eingetragen hat.\n\nMETHODE 1 (Empfohlen - direkt im Browser öffnen):\n{openUrl}\n\nMETHODE 2 (Anhang LifeSign_Dossier.html):\nWICHTIG: Öffnen Sie den Anhang NICHT in der E-Mail-Vorschau (unleserlicher Code), sondern klicken Sie auf HERUNTERLADEN und doppelklicken Sie danach auf die Datei in Ihrem Ordner Downloads.\n\nGeben Sie anschließend den persönlichen Code von {owner} ein.\n\nWICHTIGER RECHTLICHER HINWEIS (ERBSCHAFT & STEUERN):\nWenn Sie Zugang zum Haus, Tresor oder zu anderen Gütern der verstorbenen Person erhalten, beachten Sie stets die gesetzlichen Vorschriften des Wohnsitzlandes. Als Begünstigter dürfen Sie niemals einfach Güter an sich nehmen, ohne das Erbe offiziell beim Notar bzw. Finanzamt anzugeben (in den meisten Ländern fällt Erbschaftsteuer an).',
    s2LegalHtml:
      '<strong>⚖️ Wichtiger rechtlicher Hinweis (Erbschaft &amp; Steuern):</strong><br>' +
      'Wenn Sie Zugang zur Wohnung, zum Tresor oder zu anderen Gütern der verstorbenen Person erhalten, beachten Sie stets die gesetzlichen Vorschriften des Landes, in dem die verstorbene Person gewohnt hat. Als Begünstigter dürfen Sie niemals einfach Geld oder Güter an sich nehmen, ohne das Erbe offiziell beim Notar bzw. beim Finanzamt anzugeben. In den meisten Ländern fällt auf Erbschaften Erbschaftsteuer an.',
    dossierInvalid: 'Ungültiger Dossier-Link. Bitte laden Sie den Anhang LifeSign_Dossier.html aus Ihrer E-Mail herunter und doppelklicken Sie darauf.'
  },
  en: {
    remSubj: 'Lifesign-Watcher Reminder: Confirm everything is OK ({days} days remaining)',
    remTitle: 'Lifesign-Watcher Check-in',
    remText: 'Hello {owner}, your check-in is due. Click the green button below to confirm everything is fine (otherwise {ben} will be notified in {days} days).',
    remBtn: '✔ YES, EVERYTHING IS OK (Confirm now)',
    okTitle: '✔ Lifesign-Watcher Confirmed!',
    okText: 'Glad everything is fine! No email will be sent to your beneficiary. Next check-in date: ',
    testPrefix: '[TEST RUN] ',
    s1Subj: 'Urgent Wellness Check regarding {owner}',
    s1GpsTitle: '📍 Last known GPS location of {owner}:',
    s1GpsTime: 'Time of last reading:',
    s1GpsCoords: 'GPS coordinates:',
    s1GpsAcc: 'Accuracy: ±{acc} meters',
    s1GpsBatt: 'Battery level at that time: {pct}%',
    s1GpsBtn: '📍 Open location in Google Maps',
    s2Subj: 'Important Personal Dossier from {owner} (Lifesign-Watcher)',
    s2IntroLead:
      '<p>Dear <strong>{ben}</strong>,</p>' +
      '<p>You are receiving this automated email because <strong>{owner}</strong> designated you as their trusted beneficiary in <strong>Lifesign-Watcher</strong> and has no longer confirmed their check-in.</p>' +
      '<p>The personal dossier of {owner} is encrypted for security. You can open it in <strong>two ways</strong> using the personal unlock code that {owner} left for you:</p>',
    s2M1Title: '1. Easiest way (1 click — works on computer, phone, and tablet):',
    s2M1Btn: '🔓 Click here to open the dossier in your browser',
    s2M1Sub: 'A secure screen will open in your web browser where you can enter the personal unlock code.',
    s2M2Title: '2. Backup copy attached to this email (LifeSign_Dossier.html):',
    s2M2Warn:
      '<strong>⚠️ Important regarding the attachment:</strong> Do <u>not</u> click the attachment preview directly inside your email app (email apps block the unlock box and display unreadable raw code).<br>' +
      'First click <strong>Download / Save (⬇)</strong> on <code>LifeSign_Dossier.html</code>, and then <strong>double-click</strong> the downloaded file in your <em>Downloads</em> folder.',
    s2IntroTxt:
      'Dear {ben},\n\nYou are receiving this email because {owner} designated you as their beneficiary in Lifesign-Watcher.\n\nOPTION 1 (Recommended - open directly in your browser):\n{openUrl}\n\nOPTION 2 (Attached file LifeSign_Dossier.html):\nIMPORTANT: Do NOT open the attachment inside your email preview (it will only show raw encrypted code). First click DOWNLOAD / SAVE and then double-click the downloaded file in your Downloads folder.\n\nThen enter the personal unlock code left by {owner}.\n\nIMPORTANT LEGAL NOTICE (INHERITANCE & TAXES):\nIf you gain access to the home, safe, or belongings of the deceased, always follow the legal rules of the country where the deceased lived. As a beneficiary, you may never simply take property without officially declaring the inheritance to the tax authorities and a notary/probate office (inheritance tax applies in most countries).',
    s2LegalHtml:
      '<strong>⚖️ Important legal notice (inheritance &amp; taxes):</strong><br>' +
      'If you gain access to the home, safe, or other belongings of the deceased, always follow the legal rules of the country where the deceased lived. As a beneficiary, you may never simply take money or belongings without officially declaring the inheritance (estate) to the tax authorities and a notary or probate office. In most countries, inheritance tax must be paid on what you receive.',
    dossierInvalid: 'Invalid dossier link. Please download the attached LifeSign_Dossier.html file from your email and double-click it.'
  },
  es: {
    remSubj: 'Recordatorio Lifesign-Watcher: Confirme que todo está bien (quedan {days} días)',
    remTitle: 'Control Lifesign-Watcher',
    remText: 'Hola {owner}, su control está pendiente. Pulse el botón verde abajo para confirmar que se encuentra bien (de lo contrario se avisará a {ben} en {days} días).',
    remBtn: '✔ SÍ, TODO ESTÁ BIEN (Confirmar ahora)',
    okTitle: '✔ ¡Lifesign-Watcher Confirmado!',
    okText: '¡Nos alegra que todo vaya bien! No se enviará ningún correo a su beneficiario. Próxima fecha: ',
    testPrefix: '[PRUEBA] ',
    s1Subj: 'Comprobación urgente de bienestar sobre {owner}',
    s1GpsTitle: '📍 Última ubicación GPS conocida de {owner}:',
    s1GpsTime: 'Hora de la última medición:',
    s1GpsCoords: 'Coordenadas GPS:',
    s1GpsAcc: 'Precisión: ±{acc} metros',
    s1GpsBatt: 'Batería en ese momento: {pct} %',
    s1GpsBtn: '📍 Abrir ubicación en Google Maps',
    s2Subj: 'Dossier personal importante de {owner} (Lifesign-Watcher)',
    s2IntroLead:
      '<p>Hola <strong>{ben}</strong>,</p>' +
      '<p>Recibe este correo automático porque <strong>{owner}</strong> le designó como persona de confianza en <strong>Lifesign-Watcher</strong> y ya no ha confirmado su control.</p>' +
      '<p>El dossier personal de {owner} está cifrado por seguridad. Puede abrirlo de <strong>dos maneras</strong> con el código personal de desbloqueo que {owner} dejó para usted:</p>',
    s2M1Title: '1. Forma más sencilla (1 clic — funciona en ordenador, móvil y tableta):',
    s2M1Btn: '🔓 Pulse aquí para abrir el dossier en su navegador',
    s2M1Sub: 'Se abrirá una página segura en su navegador donde podrá introducir el código personal de desbloqueo.',
    s2M2Title: '2. Copia de respaldo adjunta en este correo (LifeSign_Dossier.html):',
    s2M2Warn:
      '<strong>⚠️ Importante sobre el archivo adjunto:</strong> <u>No</u> abra la vista previa directamente dentro de su correo (los programas de correo bloquean la casilla de código y muestran texto ilegible).<br>' +
      'Pulse primero en <strong>Descargar / Guardar (⬇)</strong> en el archivo <code>LifeSign_Dossier.html</code> y después haga <strong>doble clic</strong> en el archivo descargado en su carpeta <em>Descargas</em>.',
    s2IntroTxt:
      'Hola {ben},\n\nRecibe este correo porque {owner} le designó como beneficiario en Lifesign-Watcher.\n\nOPCIÓN 1 (Recomendada - abrir directamente en su navegador):\n{openUrl}\n\nOPCIÓN 2 (Archivo adjunto LifeSign_Dossier.html):\nIMPORTANTE: NO abra la vista previa en su correo (verá texto ilegible). Primero DESCARGUE el archivo y luego haga doble clic sobre él en su carpeta Descargas.\n\nDespués introduzca el código personal dejado por {owner}.\n\nAVISO LEGAL IMPORTANTE (HERENCIA E IMPUESTOS):\nSi obtiene acceso a la vivienda, caja fuerte u otros bienes de la persona fallecida, respete siempre las leyes del país donde residía. Como beneficiario, nunca debe tomar dinero ni bienes sin declarar oficialmente la herencia ante un notario y la administración tributaria / el fisco (en la mayoría de los países deben pagarse impuestos de sucesiones).',
    s2LegalHtml:
      '<strong>⚖️ Aviso legal importante (herencia e impuestos):</strong><br>' +
      'Si obtiene acceso a la vivienda, la caja fuerte u otros bienes de la persona fallecida, respete siempre las leyes del país donde residía la persona fallecida. Como beneficiario, nunca debe tomar dinero ni bienes sin declarar oficialmente la herencia ante un notario y la administración tributaria (Hacienda / el fisco). En la mayoría de los países es obligatorio pagar impuestos de sucesiones sobre lo que se recibe.',
    dossierInvalid: 'Enlace no válido. Descargue el archivo adjunto LifeSign_Dossier.html de su correo y haga doble clic en él.'
  }
};

/**
 * VOER DEZE FUNCTIE EENMALIG UIT (klik bovenaan op "Uitvoeren" bij startCentraleWachter)
 */
function startCentraleWachter() {
  const sheet = getOrCreateSheet_();

  // Verwijder ALLE bestaande triggers zodat er nooit 2 triggers tegelijk actief zijn
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    ScriptApp.deleteTrigger(triggers[i]);
  }

  ScriptApp.newTrigger('dagelijkseControleAlleGebruikers')
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .create();

  const opgeruimd = ruimDubbeleKluizenOp();
  const quota = MailApp.getRemainingDailyQuota();
  Logger.log('Lifesign-Watcher Centrale Cloud-Wachter is ACTIEF op tabblad "' + sheet.getName() + '"! Dubbele test-rijen opgeruimd: ' + opgeruimd + '. Dagelijks mailquota: ' + quota);
}

/**
 * Ruimt oudere dubbele test-rijen voor dezelfde gebruiker op in de spreadsheet
 * (bewaart altijd de meest recent gebruikte rij).
 */
function ruimDubbeleKluizenOp() {
  const sheet = getOrCreateSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 3) return 0;

  const data = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  const bestRowByOwner = {};
  const parsedRows = [];

  for (let r = 0; r < data.length; r++) {
    const vaultId = String(data[r][0] || '');
    const rawJson = String(data[r][1] || '');
    if (!vaultId || !rawJson) continue;
    let vault;
    try { vault = JSON.parse(rawJson); } catch (_) { continue; }
    const ownerEmail = String(vault.ownerEmail || '').trim().toLowerCase();
    if (!ownerEmail) continue;
    const benEmail = getVaultRecipientsKey_(vault);
    const pairKey = ownerEmail + '|' + benEmail;
    const ts = getVaultActivityTimestamp_(vault, data[r][2]);
    parsedRows.push({ sheetRow: r + 2, ownerEmail: ownerEmail, pairKey: pairKey, hasBen: Boolean(benEmail), ts: ts });

    if (!bestRowByOwner[pairKey] || ts >= bestRowByOwner[pairKey].ts) {
      bestRowByOwner[pairKey] = { sheetRow: r + 2, ts: ts };
    }
  }

  // Verzamel rijen om te verwijderen (oudere duplicaten van hetzelfde owner+beneficiary paar, of lege test-rijen naast een echte rij)
  const newestAnyForOwner = {};
  for (let i = 0; i < parsedRows.length; i++) {
    const p = parsedRows[i];
    if (!newestAnyForOwner[p.ownerEmail] || p.ts >= newestAnyForOwner[p.ownerEmail].ts) {
      newestAnyForOwner[p.ownerEmail] = p;
    }
  }

  const rowsToDelete = [];
  for (let i = 0; i < parsedRows.length; i++) {
    const p = parsedRows[i];
    const bestPair = bestRowByOwner[p.pairKey];
    if (bestPair && bestPair.sheetRow !== p.sheetRow) {
      rowsToDelete.push(p.sheetRow);
    } else if (!p.hasBen && newestAnyForOwner[p.ownerEmail] && newestAnyForOwner[p.ownerEmail].sheetRow !== p.sheetRow) {
      rowsToDelete.push(p.sheetRow);
    }
  }

  rowsToDelete.sort(function(a, b) { return b - a; });
  for (let i = 0; i < rowsToDelete.length; i++) {
    sheet.deleteRow(rowsToDelete[i]);
  }
  return rowsToDelete.length;
}

function getVaultActivityTimestamp_(vault, sheetUpdatedCell) {
  const t1 = Date.parse((vault && vault.status && vault.status.lastCheckIn) || '') || 0;
  const t2 = Date.parse((vault && vault.updatedAt) || '') || 0;
  const t3 = Date.parse(String(sheetUpdatedCell || '')) || 0;
  return Math.max(t1, t2, t3);
}

/**
 * Dagelijkse automatische controle over alle rijen in de spreadsheet
 * - Met LockService zodat twee triggers nooit tegelijk kunnen draaien
 * - Met ontdubbeling zodat 1 persoon NOOIT 2 herinneringsmails op dezelfde dag krijgt
 */
function dagelijkseControleAlleGebruikers() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    Logger.log('Controle draait al in een andere trigger; overgeslagen.');
    return;
  }

  try {
    const sheet = getOrCreateSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;

    const lastCol = Math.max(sheet.getLastColumn(), 4);
    const data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    const now = new Date();
    const todayYmd = Utilities.formatDate(now, Session.getScriptTimeZone() || 'Europe/Brussels', 'yyyy-MM-dd');
    const props = PropertiesService.getScriptProperties();
    let serviceUrl = '';
    try { serviceUrl = ScriptApp.getService().getUrl() || ''; } catch (_) {}

    // Stap 1: Bepaal per gebruiker (ownerEmail + beneficiaryEmail, én per ownerEmail) wat de meest recente actieve kluis-rij is.
    // Zo sturen oude/dubbele test-rijen (bv. van een losse installatie zonder koppelcode) NOOIT een 2de mail!
    const bestRowForPair = {};
    const bestRowForOwner = {};
    const entries = [];

    for (let r = 0; r < data.length; r++) {
      const row = data[r];
      const vaultId = String(row[0] || '');
      const rawJson = String(row[1] || '');
      if (!vaultId || !rawJson) continue;
      let vault;
      try { vault = JSON.parse(rawJson); } catch (_) { continue; }

      const ownerEmail = String(vault.ownerEmail || '').trim().toLowerCase();
      const benEmail = getVaultRecipientsKey_(vault);
      const ts = getVaultActivityTimestamp_(vault, row[2]);
      const pairKey = (ownerEmail && benEmail) ? (ownerEmail + '|' + benEmail) : '';

      entries.push({ r: r, row: row, vaultId: vaultId, vault: vault, ownerEmail: ownerEmail, pairKey: pairKey, ts: ts });

      if (pairKey && (!bestRowForPair[pairKey] || ts >= bestRowForPair[pairKey].ts)) {
        bestRowForPair[pairKey] = { r: r, ts: ts };
      }
      if (ownerEmail && (!bestRowForOwner[ownerEmail] || ts >= bestRowForOwner[ownerEmail].ts)) {
        bestRowForOwner[ownerEmail] = { r: r, ts: ts };
      }
    }

    const sentOwnerReminderInRun = {};

    for (let idx = 0; idx < entries.length; idx++) {
      const item = entries[idx];
      const r = item.r;
      const row = item.row;
      const vaultId = item.vaultId;
      const vault = item.vault;

      // Sla verouderde dubbele rijen van dezelfde persoon over
      if (item.pairKey && bestRowForPair[item.pairKey] && bestRowForPair[item.pairKey].r !== r) {
        continue;
      }
      if (item.ownerEmail && !item.pairKey && bestRowForOwner[item.ownerEmail] && bestRowForOwner[item.ownerEmail].r !== r) {
        continue;
      }

      const webUrl = String(vault.webAppUrl || serviceUrl || '').trim();
      const due = new Date(vault.status && vault.status.nextDueDate);
      if (isNaN(due.getTime()) || now.getTime() < due.getTime()) continue;

      const daysOverdue = Math.floor((now.getTime() - due.getTime()) / (1000 * 3600 * 24));
      let changed = false;

      // Stuur MAXIMAAL 1 herinneringsmail per ownerEmail per kalenderdag
      const isPrimaryOwnerRow = !item.ownerEmail || !bestRowForOwner[item.ownerEmail] || bestRowForOwner[item.ownerEmail].r === r;
      const ownerPropKey = item.ownerEmail ? ('rem_' + sha256Hex_(item.ownerEmail).slice(0, 24)) : '';
      const alreadyMailedToday = Boolean(
        (item.ownerEmail && sentOwnerReminderInRun[item.ownerEmail]) ||
        (ownerPropKey && props.getProperty(ownerPropKey) === todayYmd) ||
        (vault.status && vault.status.lastOwnerReminderDate === todayYmd)
      );

      if (
        isPrimaryOwnerRow &&
        !alreadyMailedToday &&
        (daysOverdue === 0 || daysOverdue === 3 || daysOverdue === 5) &&
        vault.status.lastOwnerReminderDay !== daysOverdue
      ) {
        try {
          stuurEigenaarHerinnering_(vault, daysOverdue, webUrl);
          vault.status.lastOwnerReminderDay = daysOverdue;
          vault.status.lastOwnerReminderDate = todayYmd;
          if (item.ownerEmail) sentOwnerReminderInRun[item.ownerEmail] = true;
          if (ownerPropKey) props.setProperty(ownerPropKey, todayYmd);
          changed = true;
        } catch (e) {
          Logger.log('Herinnering fout (' + vaultId + '): ' + e.message);
        }
      }

      const stage1Days = Number(vault.stage1Days) || 7;
      const stage2Days = Number(vault.stage2Days) || 14;

      if (vault.enableStage1 !== false && daysOverdue >= stage1Days && !vault.status.stage1Sent) {
        try {
          verstuurStap1_(vault, false, false);
          vault.status.stage1Sent = true;
          changed = true;
        } catch (e) {
          Logger.log('Stap 1 fout (' + vaultId + '): ' + e.message);
        }
      }

      const effStage2 = vault.enableStage1 !== false ? stage2Days : stage1Days;
      if (daysOverdue >= effStage2 && !vault.status.stage2Sent) {
        try {
          if (!vault.dossierToken) {
            vault.dossierToken = makeDossierToken_();
            changed = true;
          }
          const encryptedHtml = joinChunks_(row.slice(3));
          verstuurStap2_(vault, encryptedHtml, false, false, webUrl);
          vault.status.stage2Sent = true;
          changed = true;
        } catch (e) {
          Logger.log('Stap 2 fout (' + vaultId + '): ' + e.message);
        }
      }

      if (changed) {
        sheet.getRange(r + 2, 2).setValue(JSON.stringify(vault));
        sheet.getRange(r + 2, 3).setValue(new Date().toISOString());
      }
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * Browser-weergave:
 * 1) 1-klik OK-bevestiging vanuit herinneringsmail (?action=confirm)
 * 2) 1-klik Zero-Knowledge Dossier-ontsleutelscherm vanuit Stap-2 mail (?action=dossier)
 */
function doGet(e) {
  const params = (e && e.parameter) || {};

  // 1-klik Zero-Knowledge Dossier openen in browser (ontsleuteling gebeurt 100% lokaal in browser!)
  if (params.action === 'dossier' && params.vault && params.dtoken) {
    const sheet = getOrCreateSheet_();
    const safeId = sanitizeId_(params.vault);
    const found = findVaultRow_(sheet, safeId);
    const bLang = (found && found.vault && MAIL_I18N[found.vault.beneficiaryLang])
      ? found.vault.beneficiaryLang
      : ((found && found.vault && MAIL_I18N[found.vault.ownerLang]) ? found.vault.ownerLang : 'nl');
    const L = MAIL_I18N[bLang] || MAIL_I18N.nl;

    if (!found || !found.vault || !found.vault.dossierToken || found.vault.dossierToken !== params.dtoken || !found.encryptedHtml) {
      return HtmlService.createHtmlOutput(
        '<div style="font-family:sans-serif;max-width:540px;margin:40px auto;padding:28px;border-radius:14px;background:#fef2f2;border:2px solid #dc2626;color:#7f1d1d;">' +
        '<h3>Lifesign-Watcher</h3><p>' + L.dossierInvalid + '</p></div>'
      ).setTitle('Lifesign-Watcher').addMetaTag('viewport', 'width=device-width, initial-scale=1');
    }

    return HtmlService.createHtmlOutput(found.encryptedHtml)
      .setTitle('Lifesign-Watcher — Dossier')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  // 1-klik Levensteken bevestiging door eigenaar
  if (params.action === 'confirm' && params.vault && params.token) {
    const sheet = getOrCreateSheet_();
    const safeId = sanitizeId_(params.vault);
    const found = findVaultRow_(sheet, safeId);
    if (!found) {
      return HtmlService.createHtmlOutput('<h3>Kluis niet gevonden / Vault not found.</h3>');
    }
    const vault = found.vault;
    if (vault.confirmToken !== params.token) {
      return HtmlService.createHtmlOutput('<h3>Ongeldige link / Invalid confirmation link.</h3>');
    }

    const now = new Date();
    const nextDue = computeNextMonthDue_(now, vault.checkInDay, vault.checkInTime, vault);
    vault.status = {
      lastCheckIn: now.toISOString(),
      lastCheckInSource: 'E-mail 1-klik bevestiging',
      nextDueDate: nextDue.toISOString(),
      stage1Sent: false,
      stage2Sent: false,
      lastOwnerReminderDay: -1
    };
    sheet.getRange(found.rowIndex, 2).setValue(JSON.stringify(vault));
    sheet.getRange(found.rowIndex, 3).setValue(now.toISOString());

    const L = MAIL_I18N[vault.ownerLang] || MAIL_I18N.nl;
    return HtmlService.createHtmlOutput(
      '<div style="font-family:sans-serif;max-width:520px;margin:40px auto;padding:30px;border-radius:16px;background:#ffffff;border-top:6px solid #10856a;box-shadow:0 6px 20px rgba(0,0,0,0.08);text-align:center;">' +
      '<h1 style="color:#10856a;">' + L.okTitle + '</h1>' +
      '<p style="font-size:16px;color:#1a2421;line-height:1.6;">' + L.okText + '<strong>' + nextDue.toISOString().slice(0, 10) + '</strong></p>' +
      '</div>'
    ).setTitle('Lifesign-Watcher').addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  return HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;max-width:540px;margin:40px auto;padding:28px;border-radius:14px;background:#ecfdf5;border:2px solid #10856a;text-align:center;">' +
    '<h2 style="color:#065f46;margin-top:0;">&#10004; Lifesign-Watcher Centrale Cloud-Wachter (v2.2) is actief!</h2>' +
    '<p style="color:#1f2937;">Plak deze Web-app URL onderaan in uw Lifesign-Watcher app bij <em>Cloud-Wachter verbinding</em>.</p>' +
    '</div>'
  ).setTitle('Lifesign-Watcher Cloud-Wachter').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Ontvangt versleutelde synchronisatie, OK-klikken en testmails vanuit de Lifesign-Watcher Mac & Android apps
 */
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action || '';
    const rawVaultId = String(body.vaultId || '');
    const authKey = String(body.authKey || '');

    if (!rawVaultId || !authKey || rawVaultId.length < 8) {
      return jsonOut_({ ok: false, error: 'Missing vaultId or authKey' });
    }

    const safeId = sanitizeId_(rawVaultId);
    const incomingHash = sha256Hex_(authKey);
    const sheet = getOrCreateSheet_();
    const found = findVaultRow_(sheet, safeId);

    if (found && found.vault.authKeyHash !== incomingHash) {
      return jsonOut_({ ok: false, error: 'Unauthorized vault key' });
    }

    let serviceUrl = '';
    try { serviceUrl = ScriptApp.getService().getUrl() || ''; } catch (_) {}

    if (action === 'sync') {
      const existing = found ? found.vault : null;
      const confirmToken = (existing && existing.confirmToken) || Utilities.getUuid();
      const dossierToken = (existing && existing.dossierToken) || makeDossierToken_();
      const webAppUrl = String(body.webAppUrl || (existing && existing.webAppUrl) || serviceUrl || '').trim().slice(0, 300);
      const nowIso = new Date().toISOString();
      const record = {
        vaultId: safeId,
        authKeyHash: incomingHash,
        confirmToken: confirmToken,
        dossierToken: dossierToken,
        webAppUrl: webAppUrl,
        updatedAt: nowIso,
        ownerName: String(body.ownerName || '').slice(0, 120),
        ownerEmail: String(body.ownerEmail || '').slice(0, 160),
        ownerLang: String(body.ownerLang || 'nl').slice(0, 5),
        stage1BeneficiaryName: String(body.stage1BeneficiaryName || body.beneficiaryName || '').slice(0, 500),
        stage1BeneficiaryEmails: sanitizeEmailList_(body.stage1BeneficiaryEmails !== undefined ? body.stage1BeneficiaryEmails : body.beneficiaryEmail, body.beneficiaryCc),
        stage2BeneficiaryName: String(body.stage2BeneficiaryName || body.beneficiaryName || '').slice(0, 500),
        stage2BeneficiaryEmails: sanitizeEmailList_(body.stage2BeneficiaryEmails !== undefined ? body.stage2BeneficiaryEmails : body.beneficiaryEmail, body.beneficiaryCc),
        beneficiaryName: String(body.stage2BeneficiaryName || body.beneficiaryName || '').slice(0, 500),
        beneficiaryEmail: sanitizeEmailList_(body.stage2BeneficiaryEmails !== undefined ? body.stage2BeneficiaryEmails : body.beneficiaryEmail, body.beneficiaryCc),
        beneficiaryCc: '',
        beneficiaryLang: String(body.beneficiaryLang || 'nl').slice(0, 5),
        checkInFrequency: String(body.checkInFrequency || 'monthly').slice(0, 20),
        checkInWeekday: Number(body.checkInWeekday !== undefined ? body.checkInWeekday : 1),
        checkInDay: Number(body.checkInDay) || 1,
        checkInTime: String(body.checkInTime || '10:00').slice(0, 8),
        dailyTime1: String(body.dailyTime1 || '09:00').slice(0, 8),
        dailyTime2: String(body.dailyTime2 || '20:00').slice(0, 8),
        enableDailyTime3: Boolean(body.enableDailyTime3),
        dailyTime3: String(body.dailyTime3 || '14:00').slice(0, 8),
        enableStage1: body.enableStage1 !== false,
        enableGpsInStage1: body.enableGpsInStage1 !== undefined ? Boolean(body.enableGpsInStage1) : Boolean(existing && existing.enableGpsInStage1),
        lastLocation: pickNewerLocation_(sanitizeLocation_(body.lastLocation), existing && existing.lastLocation),
        stage1Days: Number(body.stage1Days) || 7,
        stage2Days: Number(body.stage2Days) || 14,
        stage1Text: String(body.stage1Text || ''),
        status: body.status || (existing && existing.status) || {}
      };

      // ZERO-KNOWLEDGE: Splits het AES-256 versleutelde HTML-bestand netjes over cellen
      const encHtml = body.encryptedDossierHtml ? String(body.encryptedDossierHtml) : (found ? found.encryptedHtml : '');
      const chunks = splitIntoChunks_(encHtml, CHUNK_GROOTTE);
      const rowValues = [safeId, JSON.stringify(record), nowIso].concat(chunks);

      if (found) {
        if (rowValues.length > sheet.getMaxColumns()) {
          sheet.insertColumnsAfter(sheet.getMaxColumns(), rowValues.length - sheet.getMaxColumns());
        }
        const clearWidth = Math.max(sheet.getLastColumn(), rowValues.length);
        sheet.getRange(found.rowIndex, 1, 1, clearWidth).clearContent();
        sheet.getRange(found.rowIndex, 1, 1, rowValues.length).setValues([rowValues]);
      } else {
        if (rowValues.length > sheet.getMaxColumns()) {
          sheet.insertColumnsAfter(sheet.getMaxColumns(), rowValues.length - sheet.getMaxColumns());
        }
        sheet.appendRow(rowValues);
      }

      return jsonOut_({ ok: true, status: record.status });
    }

    if (action === 'location') {
      if (!found) return jsonOut_({ ok: false, error: 'Vault not found' });
      const existing = found.vault;
      const incomingLoc = sanitizeLocation_(body.lastLocation);
      if (incomingLoc) {
        existing.lastLocation = pickNewerLocation_(incomingLoc, existing.lastLocation);
      }
      if (body.enableGpsInStage1 !== undefined) {
        existing.enableGpsInStage1 = Boolean(body.enableGpsInStage1);
      }
      const nowIso = new Date().toISOString();
      sheet.getRange(found.rowIndex, 2).setValue(JSON.stringify(existing));
      sheet.getRange(found.rowIndex, 3).setValue(nowIso);
      return jsonOut_({ ok: true, lastLocation: existing.lastLocation || null });
    }

    if (action === 'checkin') {
      if (!found) return jsonOut_({ ok: false, error: 'Vault not found' });
      const existing = found.vault;
      const now = new Date();
      const nextDue = computeNextMonthDue_(now, existing.checkInDay, existing.checkInTime, existing);
      const incomingLoc = sanitizeLocation_(body.lastLocation);
      if (incomingLoc) {
        existing.lastLocation = pickNewerLocation_(incomingLoc, existing.lastLocation);
      }
      existing.status = {
        lastCheckIn: now.toISOString(),
        lastCheckInSource: String(body.device || 'Lifesign-Watcher App'),
        nextDueDate: nextDue.toISOString(),
        stage1Sent: false,
        stage2Sent: false,
        lastOwnerReminderDay: -1
      };
      sheet.getRange(found.rowIndex, 2).setValue(JSON.stringify(existing));
      sheet.getRange(found.rowIndex, 3).setValue(now.toISOString());
      return jsonOut_({ ok: true, status: existing.status, lastLocation: existing.lastLocation || null });
    }

    if (action === 'status') {
      if (!found) return jsonOut_({ ok: false, error: 'Vault not found' });
      return jsonOut_({ ok: true, status: found.vault.status, lastLocation: found.vault.lastLocation || null });
    }

    if (action === 'test') {
      if (!found) {
        return jsonOut_({ ok: false, error: 'Sla eerst uw brief en begunstigde eenmaal op.' });
      }
      const vault = found.vault;
      let vaultChanged = false;
      if (!vault.dossierToken) {
        vault.dossierToken = makeDossierToken_();
        vaultChanged = true;
      }
      if (body.webAppUrl && !vault.webAppUrl) {
        vault.webAppUrl = String(body.webAppUrl).trim().slice(0, 300);
        vaultChanged = true;
      }
      if (vaultChanged) {
        sheet.getRange(found.rowIndex, 2).setValue(JSON.stringify(vault));
      }
      const baseUrl = String(body.webAppUrl || vault.webAppUrl || serviceUrl || '').trim();
      const sentTo = Number(body.stage) === 1
        ? verstuurStap1_(vault, true, Boolean(body.sendToSelf))
        : verstuurStap2_(vault, found.encryptedHtml, true, Boolean(body.sendToSelf), baseUrl);
      return jsonOut_({ ok: true, sentTo: sentTo });
    }

    if (action === 'delete') {
      if (found) sheet.deleteRow(found.rowIndex);
      return jsonOut_({ ok: true });
    }

    return jsonOut_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message });
  }
}

function sanitizeEmailList_(primaryStr, extraCcStr) {
  const combined = String(primaryStr || '') + ',' + String(extraCcStr || '');
  const parts = combined.split(/[,;\s]+/);
  const seen = {};
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const tok = String(parts[i] || '').trim();
    if (!tok) continue;
    if (/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(tok)) {
      const low = tok.toLowerCase();
      if (!seen[low]) {
        seen[low] = true;
        out.push(tok);
      }
    }
  }
  return out.join(', ').slice(0, 2000);
}

function getStage1Emails_(vault) {
  const v = vault || {};
  if (v.stage1BeneficiaryEmails !== undefined && String(v.stage1BeneficiaryEmails).trim() !== '') {
    return sanitizeEmailList_(v.stage1BeneficiaryEmails, '');
  }
  return sanitizeEmailList_(v.beneficiaryEmail, v.beneficiaryCc);
}

function getStage2Emails_(vault) {
  const v = vault || {};
  if (v.stage2BeneficiaryEmails !== undefined && String(v.stage2BeneficiaryEmails).trim() !== '') {
    return sanitizeEmailList_(v.stage2BeneficiaryEmails, '');
  }
  return sanitizeEmailList_(v.beneficiaryEmail, v.beneficiaryCc);
}

function getVaultRecipientsKey_(vault) {
  return (getStage1Emails_(vault) + ';' + getStage2Emails_(vault)).toLowerCase().replace(/^;+$/, '');
}

// E-mail hulpfuncties
function stuurEigenaarHerinnering_(vault, daysOverdue, baseUrl) {
  if (!vault.ownerEmail) return;
  const L = MAIL_I18N[vault.ownerLang] || MAIL_I18N.nl;
  const remaining = Math.max(0, (Number(vault.stage1Days) || 7) - daysOverdue);
  const firstContact = vault.enableStage1 !== false
    ? (vault.stage1BeneficiaryName || getStage1Emails_(vault) || vault.beneficiaryName || vault.beneficiaryEmail || '')
    : (vault.stage2BeneficiaryName || getStage2Emails_(vault) || vault.beneficiaryName || vault.beneficiaryEmail || '');
  const vars = {
    owner: vault.ownerName || '',
    ben: firstContact,
    days: String(remaining)
  };
  const confirmUrl = baseUrl
    ? (baseUrl + '?action=confirm&vault=' + encodeURIComponent(vault.vaultId) + '&token=' + encodeURIComponent(vault.confirmToken))
    : '';

  const html =
    '<div style="font-family:sans-serif;max-width:560px;padding:24px;border:1px solid #d5e0dc;border-radius:14px;">' +
    '<h2 style="color:#146c5b;margin-top:0;">' + L.remTitle + '</h2>' +
    '<p style="font-size:15px;line-height:1.6;">' + fmt_(L.remText, vars) + '</p>' +
    (confirmUrl
      ? '<p style="margin:24px 0;"><a href="' + confirmUrl + '" style="background:#10856a;color:#ffffff;padding:16px 26px;border-radius:12px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">' + L.remBtn + '</a></p>'
      : '') +
    '</div>';

  MailApp.sendEmail({
    to: vault.ownerEmail,
    name: AFZENDER_NAAM,
    subject: fmt_(L.remSubj, vars),
    htmlBody: html,
    body: fmt_(L.remText, vars) + (confirmUrl ? '\n\n' + confirmUrl : '')
  });
}

function sanitizeLocation_(loc) {
  if (!loc || typeof loc !== 'object') return null;
  const lat = Number(loc.lat);
  const lng = Number(loc.lng);
  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  const out = {
    lat: Math.round(lat * 1000000) / 1000000,
    lng: Math.round(lng * 1000000) / 1000000,
    accuracy: Math.max(1, Math.round(Number(loc.accuracy) || 20)),
    capturedAt: String(loc.capturedAt || new Date().toISOString()).slice(0, 40),
    device: String(loc.device || '').slice(0, 40)
  };
  if (loc.batteryPct !== undefined && !isNaN(Number(loc.batteryPct))) {
    out.batteryPct = Math.min(Math.max(Math.round(Number(loc.batteryPct)), 1), 100);
  }
  return out;
}

function pickNewerLocation_(cand, existing) {
  const c = sanitizeLocation_(cand);
  const e = sanitizeLocation_(existing);
  if (!c) return e;
  if (!e) return c;
  const tc = Date.parse(c.capturedAt || '') || 0;
  const te = Date.parse(e.capturedAt || '') || 0;
  return tc >= te ? c : e;
}

function escapeHtml_(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function verstuurStap1_(vault, isTest, sendToSelf) {
  const bLang = MAIL_I18N[vault.beneficiaryLang] ? vault.beneficiaryLang : (MAIL_I18N[vault.ownerLang] ? vault.ownerLang : 'nl');
  const L = MAIL_I18N[bLang];
  const s1Emails = getStage1Emails_(vault);
  const doelEmail = (isTest && sendToSelf) ? vault.ownerEmail : s1Emails;
  if (!doelEmail) throw new Error('Geen e-mailadres ingevuld voor Brief 1 (Welzijnscheck).');

  const ownerLbl = vault.ownerName || 'Lifesign-Watcher';
  const prefix = isTest ? L.testPrefix : '';
  const onderwerp = prefix + fmt_(L.s1Subj, { owner: ownerLbl });

  let plainBody = String(vault.stage1Text || '');
  let htmlBody = '';

  const loc = sanitizeLocation_(vault.lastLocation);
  if (vault.enableGpsInStage1 && loc) {
    const mapsUrl = 'https://www.google.com/maps?q=' + loc.lat + ',' + loc.lng;
    let formattedTime = loc.capturedAt;
    try {
      const dt = new Date(loc.capturedAt);
      if (!isNaN(dt.getTime())) {
        formattedTime = Utilities.formatDate(dt, Session.getScriptTimeZone() || 'Europe/Brussels', 'dd-MM-yyyy HH:mm');
      }
    } catch (_) {}

    const accTxt = fmt_(L.s1GpsAcc, { acc: String(loc.accuracy) });
    const battTxt = loc.batteryPct ? fmt_(L.s1GpsBatt, { pct: String(loc.batteryPct) }) : '';
    const titleTxt = fmt_(L.s1GpsTitle, { owner: ownerLbl });

    plainBody +=
      '\n\n--------------------------------------------------\n' +
      titleTxt + '\n' +
      '- ' + L.s1GpsTime + ' ' + formattedTime + '\n' +
      '- ' + L.s1GpsCoords + ' ' + loc.lat.toFixed(5) + ', ' + loc.lng.toFixed(5) + ' (' + accTxt + ')\n' +
      (battTxt ? ('- ' + battTxt + '\n') : '') +
      '- Google Maps: ' + mapsUrl + '\n' +
      '--------------------------------------------------';

    htmlBody =
      '<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;max-width:620px;line-height:1.65;color:#1a2421;padding:8px;">' +
      '<div style="white-space:pre-wrap;font-size:15.5px;">' + escapeHtml_(vault.stage1Text || '') + '</div>' +
      '<div style="margin-top:22px;background:#fffbeb;border:2px solid #d97706;border-radius:14px;padding:18px 20px;">' +
      '<h3 style="margin:0 0 10px 0;color:#92400e;font-size:16.5px;">' + escapeHtml_(titleTxt) + '</h3>' +
      '<p style="margin:4px 0;font-size:14.5px;color:#1f2937;"><strong>' + escapeHtml_(L.s1GpsTime) + '</strong> ' + escapeHtml_(formattedTime) + '</p>' +
      '<p style="margin:4px 0;font-size:14.5px;color:#1f2937;"><strong>' + escapeHtml_(L.s1GpsCoords) + '</strong> ' + loc.lat.toFixed(5) + ', ' + loc.lng.toFixed(5) + ' (' + escapeHtml_(accTxt) + ')</p>' +
      (battTxt ? ('<p style="margin:4px 0;font-size:14.5px;color:#1f2937;">' + escapeHtml_(battTxt) + '</p>') : '') +
      '<p style="margin:16px 0 4px 0;"><a href="' + mapsUrl + '" target="_blank" style="background:#10856a;color:#ffffff;padding:14px 22px;border-radius:11px;text-decoration:none;font-weight:bold;font-size:15.5px;display:inline-block;">' + escapeHtml_(L.s1GpsBtn) + '</a></p>' +
      '</div></div>';
  }

  const mailOpts = {
    to: doelEmail,
    name: AFZENDER_NAAM,
    subject: onderwerp,
    body: plainBody
  };
  if (htmlBody) {
    mailOpts.htmlBody = htmlBody;
  }
  MailApp.sendEmail(mailOpts);
  return doelEmail;
}

function verstuurStap2_(vault, encryptedHtml, isTest, sendToSelf, baseUrlOpt) {
  const bLang = MAIL_I18N[vault.beneficiaryLang] ? vault.beneficiaryLang : (MAIL_I18N[vault.ownerLang] ? vault.ownerLang : 'nl');
  const L = MAIL_I18N[bLang];
  const s2Emails = getStage2Emails_(vault);
  const doelEmail = (isTest && sendToSelf) ? vault.ownerEmail : s2Emails;
  if (!doelEmail) throw new Error('Geen e-mailadres ingevuld voor Brief 2 (Beveiligd Dossier).');
  if (!encryptedHtml) throw new Error('Versleuteld dossier nog niet gevonden. Klik eerst op Mijn Brief Opslaan.');

  let baseUrl = String(baseUrlOpt || vault.webAppUrl || '').trim();
  if (!baseUrl) {
    try { baseUrl = ScriptApp.getService().getUrl() || ''; } catch (_) {}
  }
  const openUrl = (baseUrl && vault.dossierToken)
    ? (baseUrl + '?action=dossier&vault=' + encodeURIComponent(vault.vaultId) + '&dtoken=' + encodeURIComponent(vault.dossierToken))
    : '';

  const prefix = isTest ? L.testPrefix : '';
  const s2Names = vault.stage2BeneficiaryName || vault.beneficiaryName || '';
  const vars = {
    owner: vault.ownerName || 'Lifesign-Watcher',
    ben: s2Names,
    openUrl: openUrl || '-'
  };
  const bijlage = Utilities.newBlob(encryptedHtml, 'text/html', 'LifeSign_Dossier.html');

  const method1Html = openUrl
    ? ('<div style="background:#ecfdf5;border:2px solid #10856a;border-radius:14px;padding:20px;margin:20px 0;">' +
       '<p style="margin:0 0 14px 0;font-weight:bold;color:#065f46;font-size:15px;">' + L.s2M1Title + '</p>' +
       '<p style="margin:14px 0;"><a href="' + openUrl + '" target="_blank" style="background:#10856a;color:#ffffff;padding:16px 24px;border-radius:12px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">' + L.s2M1Btn + '</a></p>' +
       '<p style="margin:10px 0 0 0;font-size:13.5px;color:#1f2937;">' + L.s2M1Sub + '</p>' +
       '</div>')
    : '';

  const method2Html =
    '<div style="background:#fffbeb;border:1.5px solid #d97706;border-radius:12px;padding:16px 18px;margin:18px 0;color:#78350f;font-size:14px;line-height:1.6;">' +
    '<p style="margin:0 0 8px 0;font-weight:bold;color:#92400e;">' + L.s2M2Title + '</p>' +
    '<p style="margin:0;">' + L.s2M2Warn + '</p>' +
    '</div>';

  const legalHtml = L.s2LegalHtml
    ? ('<div style="background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:15px 18px;margin:18px 0;color:#334155;font-size:13.5px;line-height:1.6;">' +
       L.s2LegalHtml +
       '</div>')
    : '';

  const fullHtml =
    '<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;max-width:620px;line-height:1.6;color:#1a2421;padding:8px;">' +
    fmt_(L.s2IntroLead, vars) +
    method1Html +
    method2Html +
    legalHtml +
    '</div>';

  MailApp.sendEmail({
    to: doelEmail,
    name: AFZENDER_NAAM,
    subject: prefix + fmt_(L.s2Subj, vars),
    body: fmt_(L.s2IntroTxt, vars),
    htmlBody: fullHtml,
    attachments: [bijlage]
  });
  return doelEmail;
}

// Spreadsheet & Crypto hulpfuncties (GEEN DriveApp nodig!)
function makeDossierToken_() {
  return Utilities.getUuid() + '-' + Utilities.getUuid().slice(0, 12);
}

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Open dit script vanuit een Google Spreadsheet (sheets.google.com -> Uitbreidingen -> Apps Script)!');
  }
  let sheet = ss.getSheetByName(TABBLAD_NAAM);
  if (!sheet) {
    sheet = ss.insertSheet(TABBLAD_NAAM);
    sheet.appendRow(['Vault_ID', 'Config_JSON', 'Updated_At', 'Encrypted_Dossier_AES256']);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function findVaultRow_(sheet, safeId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const lastCol = Math.max(sheet.getLastColumn(), 4);
  const data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][0]) === safeId) {
      let parsed = {};
      try { parsed = JSON.parse(String(data[i][1] || '{}')); } catch (_) {}
      return {
        rowIndex: i + 2,
        vault: parsed,
        encryptedHtml: joinChunks_(data[i].slice(3))
      };
    }
  }
  return null;
}

function splitIntoChunks_(str, size) {
  const s = String(str || '');
  if (!s) return [''];
  const out = [];
  for (let i = 0; i < s.length; i += size) {
    out.push(s.slice(i, i + size));
  }
  return out;
}

function joinChunks_(arr) {
  let out = '';
  for (let i = 0; i < arr.length; i++) {
    if (arr[i]) out += String(arr[i]);
  }
  return out;
}

function sanitizeId_(str) {
  return String(str || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

function sha256Hex_(text) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  let out = '';
  for (let i = 0; i < digest.length; i++) {
    const b = (digest[i] < 0 ? digest[i] + 256 : digest[i]).toString(16);
    out += (b.length === 1 ? '0' + b : b);
  }
  return out;
}

function computeNextMonthDue_(fromDate, dayOfMonth, timeStr, vaultOpt) {
  const v = vaultOpt || {};
  const freq = v.checkInFrequency || 'monthly';
  const parts = String(timeStr || v.checkInTime || '10:00').split(':');
  const hour = Number(parts[0]) || 10;
  const min = Number(parts[1]) || 0;
  const y = fromDate.getFullYear(), m = fromDate.getMonth(), d = fromDate.getDate();

  if (freq === 'multiple_daily') {
    const raw = [v.dailyTime1 || '09:00', v.dailyTime2 || '20:00'];
    if (v.enableDailyTime3) raw.push(v.dailyTime3 || '14:00');
    const slots = raw.map(function(s) {
      const p = String(s).split(':');
      return { h: Number(p[0]) || 9, m: Number(p[1]) || 0 };
    }).sort(function(a, b) { return (a.h * 60 + a.m) - (b.h * 60 + b.m); });
    for (let i = 0; i < slots.length; i++) {
      const cand = new Date(y, m, d, slots[i].h, slots[i].m, 0);
      if (cand.getTime() > fromDate.getTime() + 90000) return cand;
    }
    return new Date(y, m, d + 1, slots[0].h, slots[0].m, 0);
  }
  if (freq === 'daily') {
    return new Date(y, m, d + 1, hour, min, 0);
  }
  if (freq === 'weekly') {
    const dow = Number(v.checkInWeekday !== undefined ? v.checkInWeekday : 1);
    let diff = (dow - fromDate.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    return new Date(y, m, d + diff, hour, min, 0);
  }
  const day = Math.min(Math.max(Number(dayOfMonth) || 1, 1), 28);
  return new Date(y, m + 1, day, hour, min, 0);
}

function fmt_(str, vars) {
  let out = String(str || '');
  const keys = Object.keys(vars || {});
  for (let i = 0; i < keys.length; i++) {
    out = out.split('{' + keys[i] + '}').join(vars[keys[i]] || '');
  }
  return out;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
