// Lifesign-Watcher — Vereenvoudigde, niet-technische versie voor macOS & Android (5 talen, Zero-Knowledge, zonder SMS)

(function () {
  'use strict';

  const isElectron = Boolean(window.electronAPI && window.electronAPI.isElectron);
  const isCapacitor = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const CapPlugins = (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins : {};
  if (isCapacitor && window.Capacitor.registerPlugin) {
    ['Filesystem', 'Preferences', 'LocalNotifications', 'Share', 'CapacitorHttp'].forEach((pluginName) => {
      if (!CapPlugins[pluginName]) {
        CapPlugins[pluginName] = window.Capacitor.registerPlugin(pluginName);
      }
    });
  }

  // Centraal versienummer (pas hier aan bij nieuwe updates, bv. 'v2.2'):
  const APP_VERSION = 'v2.2';
  const COPYRIGHT_YEAR = '2026';

  const uaString = String(navigator.userAgent || '');
  const isIosBrowser = !isElectron && !isCapacitor && (
    /iPhone|iPad|iPod/i.test(uaString) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
  const isStandalonePwa = !isElectron && !isCapacitor && (
    Boolean(window.navigator.standalone) ||
    Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
  );

  // Standaard ingebakken Cloud-Wachter URL (werkt direct voor alle gebruikers zonder instellingen):
  const DEFAULT_CLOUD_SERVER_URL = 'https://script.google.com/macros/s/AKfycbw87dW4r2YIztNjzVpxmPa19tOtxIDPUfM-F7FGo5g0BUpoH1c8KFfdIVmWBcEiR6Ks/exec';

  const SUPPORTED_LANGS = ['nl', 'fr', 'de', 'en', 'es'];
  const I18N = window.LIFE_SIGN_I18N || {};

  function detectInitialLang() {
    const nav = String(navigator.language || 'nl').slice(0, 2).toLowerCase();
    return SUPPORTED_LANGS.includes(nav) ? nav : 'nl';
  }

  function generateReadableUnlockCode() {
    const digits = () => String(Math.floor(1000 + Math.random() * 9000));
    return `LS-${digits()}-${digits()}-${digits()}`;
  }

  function generateHexId(len) {
    const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function formatTemplate(str, vars) {
    let out = String(str || '');
    if (vars) {
      Object.keys(vars).forEach((k) => {
        out = out.split('{' + k + '}').join(vars[k]);
      });
    }
    return out;
  }

  function parseHHMM(timeStr, fallbackH = 10, fallbackM = 0) {
    const parts = String(timeStr || '').split(':');
    const hour = parts.length >= 1 && !isNaN(Number(parts[0])) ? Number(parts[0]) : fallbackH;
    const minute = parts.length >= 2 && !isNaN(Number(parts[1])) ? Number(parts[1]) : fallbackM;
    return {
      hour: Math.min(Math.max(hour, 0), 23),
      minute: Math.min(Math.max(minute, 0), 59),
      label: `${String(Math.min(Math.max(hour, 0), 23)).padStart(2, '0')}:${String(Math.min(Math.max(minute, 0), 59)).padStart(2, '0')}`
    };
  }

  function getSortedMultiDailyTimes(cfg) {
    const rawList = [(cfg && cfg.dailyTime1) || '09:00', (cfg && cfg.dailyTime2) || '20:00'];
    if (cfg && cfg.enableDailyTime3) {
      rawList.push(cfg.dailyTime3 || '14:00');
    }
    const map = new Map();
    rawList.forEach((ts) => {
      const p = parseHHMM(ts);
      map.set(p.label, p);
    });
    return Array.from(map.values()).sort((a, b) => (a.hour * 60 + a.minute) - (b.hour * 60 + b.minute));
  }

  function formatDaysForLang(langCode, daysNum) {
    const d = I18N[langCode] || I18N.nl;
    const n = Math.max(Number(daysNum) || 1, 1);
    return n === 1 ? (d.dayOne || '1 dag') : formatTemplate(d.daysMany || '{days} dagen', { days: n });
  }

  function getWeekdayForLetter(langCode, dow) {
    const d = I18N[langCode] || I18N.nl;
    const keys = ['daySun', 'dayMon', 'dayTue', 'dayWed', 'dayThu', 'dayFri', 'daySat'];
    const raw = d[keys[Number(dow) % 7] || 'dayMon'] || 'Maandag';
    return (langCode === 'de' || langCode === 'en') ? raw : raw.toLowerCase();
  }

  function buildLetterSchedulePhrase(langCode, cfg) {
    const d = I18N[langCode] || I18N.nl;
    const c = cfg || {};
    const freq = c.checkInFrequency || 'monthly';
    if (freq === 'multiple_daily') {
      const times = getSortedMultiDailyTimes(c).map((s) => s.label).join(' & ');
      return formatTemplate(d.letterSchedMultiDaily, { times });
    }
    const time = parseHHMM(c.checkInTime || '10:00').label;
    if (freq === 'daily') {
      return formatTemplate(d.letterSchedDaily, { time });
    }
    if (freq === 'weekly') {
      const weekday = getWeekdayForLetter(langCode, c.checkInWeekday !== undefined ? c.checkInWeekday : 1);
      return formatTemplate(d.letterSchedWeekly, { weekday, time });
    }
    const day = Math.min(Math.max(Number(c.checkInDay) || 1, 1), 28);
    return formatTemplate(d.letterSchedMonthly, { day, time });
  }

  function buildStage1TimingLine(langCode, cfg) {
    const d = I18N[langCode] || I18N.nl;
    const c = cfg || {};
    return formatTemplate(d.stage1TimingLine, {
      schedPhrase: buildLetterSchedulePhrase(langCode, c),
      daysStr: formatDaysForLang(langCode, c.stage1Days || 7)
    });
  }

  function buildStage2TimingLine(langCode, cfg) {
    const d = I18N[langCode] || I18N.nl;
    const c = cfg || {};
    const effDays = c.enableStage1 !== false ? (c.stage2Days || 14) : (c.stage1Days || 7);
    return formatTemplate(d.stage2TimingLine, {
      schedPhrase: buildLetterSchedulePhrase(langCode, c),
      daysStr: formatDaysForLang(langCode, effDays)
    });
  }

  function buildDefaultStage1(langCode, cfg) {
    const d = I18N[langCode] || I18N.nl;
    return formatTemplate(d.defaultStage1, { timingLine: buildStage1TimingLine(langCode, cfg) });
  }

  function buildDefaultStage2Legacy(langCode, cfg) {
    const d = I18N[langCode] || I18N.nl;
    const intro = formatTemplate(d.defaultStage2Intro, { timingLine: buildStage2TimingLine(langCode, cfg) });
    return intro + d.templates.kluis + d.templates.digitaal + d.templates.notaris;
  }

  function buildDefaultStage2(langCode, cfg) {
    const d = I18N[langCode] || I18N.nl;
    return buildDefaultStage2Legacy(langCode, cfg) + (d.templates.disclaimer || '');
  }

  const STAGE1_TIMING_PATTERNS = [
    /Ik heb mijn [^\n.]+? al \d+ dag(?:en)? niet bevestigd\./,
    /Je n[’']ai pas confirmé mon [^\n.]+? depuis \d+ jours?\./,
    /Ich habe meine [^\n]+? seit \d+ Tag(?:en)? nicht bestätigt\./,
    /I have not confirmed my [^\n.]+? for \d+ days?\./,
    /Llevo \d+ días? sin confirmar mi [^\n.]+?\./
  ];

  const STAGE2_TIMING_PATTERNS = [
    /Als je deze brief leest, heb ik mijn [^\n.]+? niet meer kunnen bevestigen en ben ik wellicht overleden\./,
    /Si tu lis cette lettre, c[’']est que je n[’']ai plus pu confirmer mon [^\n.]+? et que je suis probablement décédé\(e\)\./,
    /wenn du diesen Brief liest, konnte ich meine [^\n]+? nicht mehr bestätigen und bin vermutlich verstorben\./,
    /If you are reading this letter, I was no longer able to confirm my [^\n.]+? and have likely passed away\./,
    /Si estás leyendo esta carta, significa que (?:ya no he podido confirmar mi [^\n.]+?|llevo \d+ días? sin poder confirmar mi [^\n.]+?) y probablemente haya fallecido\./
  ];

  function updateTimingSentenceInText(txt, isStage1, langCode, cfg) {
    let out = String(txt || '');
    if (!out.trim()) return out;
    const newLine = isStage1 ? buildStage1TimingLine(langCode, cfg) : buildStage2TimingLine(langCode, cfg);
    const patterns = isStage1 ? STAGE1_TIMING_PATTERNS : STAGE2_TIMING_PATTERNS;
    for (let i = 0; i < patterns.length; i++) {
      if (patterns[i].test(out)) {
        return out.replace(patterns[i], newLine);
      }
    }
    return out;
  }

  function isUntouchedDefaultStage1(txt, cfgOpt) {
    const trimmed = String(txt || '').trim();
    if (!trimmed) return true;
    const c = cfgOpt || state;
    return SUPPORTED_LANGS.some((code) => {
      if (!I18N[code]) return false;
      const normalized = updateTimingSentenceInText(trimmed, true, code, c);
      return buildDefaultStage1(code, c).trim() === normalized;
    });
  }

  function isUntouchedDefaultStage2(txt, cfgOpt) {
    const trimmed = String(txt || '').trim();
    if (!trimmed) return true;
    const c = cfgOpt || state;
    return SUPPORTED_LANGS.some((code) => {
      if (!I18N[code]) return false;
      const normalized = updateTimingSentenceInText(trimmed, false, code, c);
      return (
        buildDefaultStage2(code, c).trim() === normalized ||
        buildDefaultStage2Legacy(code, c).trim() === normalized
      );
    });
  }

  function computeNextScheduleDue(fromDate, cfg, isConfirmAction = false) {
    const freq = cfg.checkInFrequency || 'monthly';
    const y = fromDate.getFullYear();
    const m = fromDate.getMonth();
    const d = fromDate.getDate();

    if (freq === 'multiple_daily') {
      const slots = getSortedMultiDailyTimes(cfg);
      const minLeadMs = isConfirmAction ? 90 * 1000 : 30 * 1000;
      for (let i = 0; i < slots.length; i++) {
        const cand = new Date(y, m, d, slots[i].hour, slots[i].minute, 0, 0);
        if (cand.getTime() > fromDate.getTime() + minLeadMs) {
          return cand;
        }
      }
      return new Date(y, m, d + 1, slots[0].hour, slots[0].minute, 0, 0);
    }

    const { hour, minute } = parseHHMM(cfg.checkInTime || '10:00');

    if (freq === 'daily') {
      if (isConfirmAction) {
        return new Date(y, m, d + 1, hour, minute, 0, 0);
      }
      const candToday = new Date(y, m, d, hour, minute, 0, 0);
      if (candToday.getTime() > fromDate.getTime() + 60 * 1000) {
        return candToday;
      }
      return new Date(y, m, d + 1, hour, minute, 0, 0);
    }

    if (freq === 'weekly') {
      const targetDow = Number(cfg.checkInWeekday !== undefined ? cfg.checkInWeekday : 1);
      let diff = (targetDow - fromDate.getDay() + 7) % 7;
      let cand = new Date(y, m, d + diff, hour, minute, 0, 0);
      if ((isConfirmAction && diff === 0) || cand.getTime() <= fromDate.getTime() + 60 * 1000) {
        cand = new Date(y, m, d + diff + 7, hour, minute, 0, 0);
      }
      return cand;
    }

    // monthly (default)
    const day = Math.min(Math.max(Number(cfg.checkInDay) || 1, 1), 28);
    if (isConfirmAction) {
      return new Date(y, m + 1, day, hour, minute, 0, 0);
    }
    const candidateThisMonth = new Date(y, m, day, hour, minute, 0, 0);
    if (candidateThisMonth.getTime() > fromDate.getTime() + 60 * 1000) {
      return candidateThisMonth;
    }
    return new Date(y, m + 1, day, hour, minute, 0, 0);
  }

  function computeUpcomingOccurrences(cfg, firstDueDate, count) {
    const list = [];
    if (!firstDueDate || isNaN(firstDueDate.getTime())) return list;
    let cursor = firstDueDate;
    for (let i = 0; i < count; i++) {
      list.push(cursor);
      cursor = computeNextScheduleDue(new Date(cursor.getTime() + 2 * 60 * 1000), cfg, true);
    }
    return list;
  }

  const initLang = detectInitialLang();

  let state = {
    appLanguage: initLang,
    beneficiaryLang: 'same',
    folderPath: '',
    ownerName: '',
    ownerEmail: '',
    beneficiaryName: '',
    beneficiaryEmail: '',
    beneficiaryCc: '',
    stage1Recipients: null,
    stage2Recipients: null,
    checkInFrequency: 'monthly',
    checkInWeekday: 1,
    checkInDay: 1,
    checkInTime: '10:00',
    dailyTime1: '09:00',
    dailyTime2: '20:00',
    enableDailyTime3: false,
    dailyTime3: '14:00',
    enableLowBatteryPopup: false,
    lowBatteryThreshold: 10,
    enableGpsInStage1: false,
    enableAndroidBgGps: false,
    lastLocation: null,
    enableStage1: true,
    stage1Days: 7,
    stage2Days: 14,
    unlockCode: generateReadableUnlockCode(),
    cloudServerUrl: DEFAULT_CLOUD_SERVER_URL,
    vaultId: 'v-' + generateHexId(16),
    authKey: 'k-' + generateHexId(24),
    stage1Text: '',
    stage2Text: '',
    signedAttachment: null,
    status: {
      lastCheckIn: new Date().toISOString(),
      lastCheckInSource: 'Lifesign-Watcher',
      nextDueDate: '',
      stage1Sent: false,
      stage2Sent: false,
      popupShownForDue: ''
    }
  };
  state.stage1Text = buildDefaultStage1(initLang, state);
  state.stage2Text = buildDefaultStage2(initLang, state);
  state.status.nextDueDate = computeNextScheduleDue(new Date(), state, false).toISOString();

  function getAppLang() {
    return SUPPORTED_LANGS.includes(state.appLanguage) ? state.appLanguage : 'nl';
  }

  function getEffectiveBenLang() {
    if (state.beneficiaryLang && state.beneficiaryLang !== 'same' && SUPPORTED_LANGS.includes(state.beneficiaryLang)) {
      return state.beneficiaryLang;
    }
    return getAppLang();
  }

  function syncLettersToCurrentSchedule() {
    const targetLang = getEffectiveBenLang();
    if (isUntouchedDefaultStage1(state.stage1Text, state)) {
      state.stage1Text = buildDefaultStage1(targetLang, state);
    } else {
      state.stage1Text = updateTimingSentenceInText(state.stage1Text, true, targetLang, state);
    }
    if (isUntouchedDefaultStage2(state.stage2Text, state)) {
      state.stage2Text = buildDefaultStage2(targetLang, state);
    } else {
      state.stage2Text = updateTimingSentenceInText(state.stage2Text, false, targetLang, state);
    }
    if ($('stage1Editor')) $('stage1Editor').value = state.stage1Text;
    if ($('stage2Editor')) $('stage2Editor').value = state.stage2Text;
  }

  function t(key, vars) {
    const dict = I18N[getAppLang()] || I18N.nl;
    const val = dict[key] !== undefined ? dict[key] : (I18N.nl[key] || key);
    return formatTemplate(val, vars);
  }

  function bt(key, vars) {
    const dict = I18N[getEffectiveBenLang()] || I18N[getAppLang()] || I18N.nl;
    const val = dict[key] !== undefined ? dict[key] : (I18N.nl[key] || key);
    return formatTemplate(val, vars);
  }

  function $(id) {
    return document.getElementById(id);
  }

  let toastTimer = null;
  function showToast(msg) {
    const box = $('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('show'), 4500);
  }

  function formatLocalizedDate(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '-';
    const locale = (I18N[getAppLang()] && I18N[getAppLang()].locale) || 'nl-BE';
    return d.toLocaleString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applyStaticTranslations() {
    const lang = getAppLang();
    document.documentElement.lang = lang;
    document.title = t('windowTitle');

    const effS2Days = state.enableStage1 !== false ? (state.stage2Days || 14) : (state.stage1Days || 7);
    const dynVars = {
      daysStr: formatDaysForLang(lang, state.stage1Days || 7),
      stage2DaysStr: formatDaysForLang(lang, effS2Days)
    };

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key, dynVars);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    $('btnOpenAbout').textContent = t('btnAboutShort', { version: APP_VERSION });
    $('aboutVersionBadge').textContent = t('aboutVersionLbl', { version: APP_VERSION });
    $('aboutCopyrightLine').textContent = t('aboutCopyright', { year: COPYRIGHT_YEAR });

    if (isElectron) {
      $('platformBadge').textContent = t('platformMac');
      if (window.electronAPI.setUiLanguage) {
        window.electronAPI.setUiLanguage({
          windowTitle: `${t('windowTitle')} (${APP_VERSION})`,
          trayTooltip: `${t('trayTooltip')} (${APP_VERSION})`,
          trayOpen: t('trayOpen'),
          trayConfirm: t('trayConfirm'),
          traySimulate: t('traySimulate'),
          trayAbout: t('trayAbout', { version: APP_VERSION }),
          trayQuit: t('trayQuit'),
          folderDialogTitle: t('folderDialogTitle'),
          folderDialogBtn: t('folderDialogBtn')
        });
      }
    } else if (isCapacitor) {
      $('platformBadge').textContent = t('platformAndroid');
    } else {
      $('platformBadge').textContent = (isIosBrowser || isStandalonePwa) ? t('platformIosPwa') : t('platformWeb');
      state.folderPath = t('webVaultPath');
      if ($('btnPickFolder')) $('btnPickFolder').style.display = 'none';
      if ($('btnOpenFolder')) $('btnOpenFolder').textContent = t('btnWebDownloadCopy');
      if ($('btnDashOpenFolder')) $('btnDashOpenFolder').textContent = t('btnWebDownloadCopy');
    }
  }

  function buildFormattedLetterHtml(plainText, ownerName, signedAtt) {
    const benLang = getEffectiveBenLang();
    const ownerLabel = escapeHtml(ownerName || 'Lifesign-Watcher');
    const title = escapeHtml(bt('htmlDocTitle'));
    const sub = escapeHtml(bt('htmlDocSub', { owner: ownerName || 'Lifesign-Watcher' }));
    const attHeading = escapeHtml(bt('encAttHeading'));
    const attBtnLbl = escapeHtml(bt('encAttDownloadBtn'));

    let attHtml = '';
    if (signedAtt && signedAtt.dataUrl) {
      const safeAttName = escapeHtml(signedAtt.name || 'ondertekend_document');
      const isImg = String(signedAtt.mimeType || '').indexOf('image/') === 0;
      attHtml = `
    <hr style="border:none;border-top:1px solid #e2ece9;margin:24px 0;">
    <div style="background:#f3f8f6;border:1.5px solid #10856a;border-radius:12px;padding:18px;">
      <h3 style="color:#146c5b;margin:0 0 10px 0;font-size:17px;">${attHeading} ${safeAttName}</h3>
      <p style="margin:0 0 12px 0;"><a href="${signedAtt.dataUrl}" download="${safeAttName}" style="display:inline-block;padding:10px 16px;background:#10856a;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;font-size:14px;">${attBtnLbl}</a></p>
      ${isImg ? `<img src="${signedAtt.dataUrl}" alt="${safeAttName}" style="max-width:100%;border-radius:10px;border:1px solid #cbd5e1;display:block;">` : ''}
    </div>`;
    }

    return `<!DOCTYPE html>
<html lang="${benLang}">
<head>
<meta charset="UTF-8">
<title>${title} - ${ownerLabel}</title>
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f4f7f6;padding:24px;color:#1a2421;">
  <div style="max-width:680px;margin:0 auto;background:#ffffff;border-radius:14px;padding:32px;border:1px solid #d5e0dc;">
    <h2 style="color:#146c5b;margin-top:0;">${title}</h2>
    <p style="color:#52635e;font-size:13px;">${sub}</p>
    <hr style="border:none;border-top:1px solid #e2ece9;margin:18px 0;">
    <div style="white-space:pre-wrap;line-height:1.65;font-size:15px;">${escapeHtml(plainText)}</div>${attHtml}
  </div>
</body>
</html>`;
  }

  // AES-256-GCM Zero-Knowledge Versleuteling (gebeurt 100% op het toestel zelf — versleutelt zowel brief als ondertekende scan/PDF!)
  async function buildEncryptedHtml(plainText, unlockCode, ownerName, signedAtt) {
    const cleanCode = String(unlockCode || '').trim();
    if (!cleanCode || !window.crypto || !window.crypto.subtle) return null;
    const enc = new TextEncoder();
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const keyMaterial = await window.crypto.subtle.importKey('raw', enc.encode(cleanCode), 'PBKDF2', false, ['deriveKey']);
    const key = await window.crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );

    const hasAtt = Boolean(signedAtt && signedAtt.dataUrl);
    const secretPayloadStr = hasAtt
      ? JSON.stringify({
          v: 2,
          letter: plainText,
          attachment: {
            name: signedAtt.name || 'ondertekend_document',
            mimeType: signedAtt.mimeType || 'application/octet-stream',
            dataUrl: signedAtt.dataUrl
          }
        })
      : plainText;

    const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(secretPayloadStr));

    const toB64 = (bytes) => {
      const arr = new Uint8Array(bytes);
      let bin = '';
      for (let i = 0; i < arr.length; i += 8192) {
        bin += String.fromCharCode.apply(null, arr.subarray(i, i + 8192));
      }
      return btoa(bin);
    };
    const payloadJson = JSON.stringify({
      salt: toB64(salt),
      iv: toB64(iv),
      ct: toB64(cipherBuf)
    });

    const benLang = getEffectiveBenLang();
    const encTitle = escapeHtml(bt('encDocTitle'));
    const encDesc = escapeHtml(bt('encDocDesc', { owner: ownerName || 'Lifesign-Watcher' }));
    const encPh = escapeHtml(bt('encDocPlaceholder'));
    const encBtn = escapeHtml(bt('encDocButton'));
    const encWrong = JSON.stringify(bt('encDocWrongPw'));
    const encRawComment = String(bt('encRawComment') || '').replace(/--/g, '-');
    const encPreviewWarn = escapeHtml(bt('encPreviewWarn'));
    const encCopyBtn = escapeHtml(bt('encCopyBtn'));
    const encCopiedMsg = JSON.stringify(bt('encCopiedMsg'));
    const encPrintBtn = escapeHtml(bt('encPrintBtn'));
    const encAttHeading = escapeHtml(bt('encAttHeading'));
    const encAttDownloadBtn = escapeHtml(bt('encAttDownloadBtn'));

    return `<!DOCTYPE html>
<!-- =========================================================================
${encRawComment}
========================================================================== -->
<html lang="${benLang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${encTitle}</title>
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f3f6f5;margin:0;padding:20px;color:#1a2421;">
  <div style="max-width:660px;margin:12px auto;background:#ffffff;padding:28px;border-radius:16px;border:1px solid #d5e0dc;box-shadow:0 6px 22px rgba(0,0,0,0.07);">
    <div id="previewWarn" style="background:#fffbeb;border:2px solid #d97706;color:#78350f;padding:16px;border-radius:12px;margin-bottom:20px;line-height:1.55;font-size:15px;font-weight:500;">${encPreviewWarn}</div>
    <h2 style="color:#146c5b;margin-top:0;font-size:22px;">${encTitle}</h2>
    <p style="line-height:1.6;font-size:15.5px;">${encDesc}</p>
    <div id="unlockBox" style="margin-top:18px;">
      <input type="text" id="pw" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${encPh}" onkeydown="if(event.key==='Enter')ontsleutel()" style="box-sizing:border-box;padding:14px 16px;width:100%;font-size:18px;font-family:monospace;letter-spacing:1px;border-radius:10px;border:2px solid #b8cbc4;margin-bottom:12px;">
      <button type="button" onclick="ontsleutel()" style="box-sizing:border-box;width:100%;padding:16px 20px;background:#10856a;color:#ffffff;border:none;border-radius:10px;font-size:17px;font-weight:bold;cursor:pointer;">${encBtn}</button>
      <p id="err" style="color:#b83227;font-weight:bold;margin-top:12px;line-height:1.4;"></p>
    </div>
    <div id="resultWrap" style="display:none;margin-top:18px;">
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <button type="button" onclick="kopieerBrief()" style="padding:10px 16px;background:#ecfdf5;color:#065f46;border:1.5px solid #10856a;border-radius:8px;font-size:14px;font-weight:bold;cursor:pointer;">${encCopyBtn}</button>
        <button type="button" onclick="drukBriefAf()" style="padding:10px 16px;background:#f3f6f5;color:#1a2421;border:1.5px solid #c5d3ce;border-radius:8px;font-size:14px;font-weight:bold;cursor:pointer;">${encPrintBtn}</button>
        <span id="copyMsg" style="align-self:center;color:#10856a;font-weight:bold;font-size:14px;"></span>
      </div>
      <pre id="out" style="white-space:pre-wrap;word-break:break-word;line-height:1.7;font-family:inherit;font-size:15.5px;background:#f9fbfa;padding:22px;border-radius:12px;border:1px solid #d5e0dc;margin:0;"></pre>
      <div id="attWrap" style="display:none;margin-top:18px;background:#ecfdf5;border:2px solid #10856a;border-radius:14px;padding:18px;">
        <h3 style="margin:0 0 12px 0;color:#065f46;font-size:17px;">${encAttHeading} <span id="attName"></span></h3>
        <button type="button" onclick="downloadBijlage()" style="padding:13px 18px;background:#10856a;color:#ffffff;border:none;border-radius:10px;font-size:15px;font-weight:bold;cursor:pointer;margin-bottom:12px;">${encAttDownloadBtn}</button>
        <img id="attImg" alt="Signed document" style="display:none;max-width:100%;border-radius:10px;border:1px solid #b8cbc4;background:#fff;" />
      </div>
    </div>
  </div>
<script>
(function(){var w=document.getElementById('previewWarn');if(w)w.style.display='none';})();
const DATA = ${payloadJson};
const WRONG_MSG = ${encWrong};
const COPIED_MSG = ${encCopiedMsg};
let UNLOCKED_ATT = null;
function fromB64(b){const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
async function tryDecryptWith(code){
  const enc=new TextEncoder();
  const km=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:fromB64(DATA.salt),iterations:100000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(DATA.iv)},k,fromB64(DATA.ct));
  return new TextDecoder().decode(pt);
}
async function ontsleutel(){
  try{
    document.getElementById('err').textContent='';
    const pw=document.getElementById('pw').value.trim();
    if(!pw)return;
    let raw;
    try{raw=await tryDecryptWith(pw);}catch(e1){
      if(pw.toUpperCase()!==pw){raw=await tryDecryptWith(pw.toUpperCase());}else{throw e1;}
    }
    let letterTxt=raw;
    UNLOCKED_ATT=null;
    if(raw&&raw.charAt(0)==='{'){
      try{
        const obj=JSON.parse(raw);
        if(obj&&obj.v===2&&typeof obj.letter==='string'){
          letterTxt=obj.letter;
          UNLOCKED_ATT=obj.attachment||null;
        }
      }catch(_){}
    }
    document.getElementById('out').textContent=letterTxt;
    if(UNLOCKED_ATT&&UNLOCKED_ATT.dataUrl){
      document.getElementById('attName').textContent=UNLOCKED_ATT.name||'document';
      document.getElementById('attWrap').style.display='block';
      const imgEl=document.getElementById('attImg');
      if(String(UNLOCKED_ATT.mimeType||'').indexOf('image/')===0){
        imgEl.src=UNLOCKED_ATT.dataUrl;
        imgEl.style.display='block';
      }else{
        imgEl.style.display='none';
      }
    }
    document.getElementById('resultWrap').style.display='block';
    document.getElementById('unlockBox').style.display='none';
  }catch(e){
    document.getElementById('err').textContent=WRONG_MSG;
  }
}
function downloadBijlage(){
  if(!UNLOCKED_ATT||!UNLOCKED_ATT.dataUrl)return;
  try{
    const parts=UNLOCKED_ATT.dataUrl.split(',');
    const bytes=fromB64(parts[1]);
    const blob=new Blob([bytes],{type:UNLOCKED_ATT.mimeType||'application/octet-stream'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download=UNLOCKED_ATT.name||'ondertekend_document';
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(url);},5000);
  }catch(_){
    window.open(UNLOCKED_ATT.dataUrl,'_blank');
  }
}
function kopieerBrief(){
  const txt=document.getElementById('out').textContent||'';
  const done=function(){const m=document.getElementById('copyMsg');m.textContent=COPIED_MSG;setTimeout(function(){m.textContent='';},3000);};
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(done).catch(function(){fallbackCopy(txt,done);});
  }else{fallbackCopy(txt,done);}
}
function fallbackCopy(txt,cb){
  const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.focus();ta.select();
  try{document.execCommand('copy');cb();}catch(_){}
  document.body.removeChild(ta);
}
function drukBriefAf(){
  const txt=document.getElementById('out').textContent||'';
  if(window.self!==window.top){
    const w=window.open('','_blank');
    if(w){
      const d=w.document;d.open();
      d.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Lifesign-Watcher</title></head><body style="font-family:sans-serif;padding:32px;line-height:1.65;font-size:15px;"><div id="pTxt" style="white-space:pre-wrap;"></div></body></html>');
      d.close();
      d.getElementById('pTxt').textContent=txt;
      if(UNLOCKED_ATT&&UNLOCKED_ATT.dataUrl&&String(UNLOCKED_ATT.mimeType||'').indexOf('image/')===0){
        const im=d.createElement('img');im.src=UNLOCKED_ATT.dataUrl;im.style.maxWidth='100%';im.style.marginTop='24px';
        d.body.appendChild(im);
        im.onload=function(){w.focus();w.print();};
        return;
      }
      w.focus();w.print();return;
    }
  }
  window.print();
}
</script>
</body>
</html>`;
  }

  async function performHttpRequest(url, method, headers, bodyObj) {
    if (isElectron) {
      return await window.electronAPI.httpRequest({ url, method, headers, body: bodyObj });
    }
    if (isCapacitor && CapPlugins.CapacitorHttp) {
      try {
        let res = await CapPlugins.CapacitorHttp.request({
          url,
          method: method || 'POST',
          headers: headers || { 'Content-Type': 'text/plain;charset=utf-8' },
          data: typeof bodyObj === 'string' ? bodyObj : JSON.stringify(bodyObj),
          disableRedirects: true
        });
        // Google Apps Script stuurt na POST een 302-redirect naar script.googleusercontent.com (GET)
        if (res.status >= 300 && res.status < 400 && res.headers) {
          const loc = res.headers.Location || res.headers.location;
          if (loc) {
            res = await CapPlugins.CapacitorHttp.request({
              url: Array.isArray(loc) ? loc[0] : loc,
              method: 'GET'
            });
          }
        }
        let parsed = res.data;
        if (typeof parsed === 'string') {
          try { parsed = JSON.parse(parsed); } catch (_) {}
        }
        return { ok: res.status >= 200 && res.status < 400, status: res.status, data: parsed };
      } catch (e) {
        return { ok: false, error: e.message };
      }
    }
    try {
      const response = await fetch(url, {
        method: method || 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: bodyObj ? JSON.stringify(bodyObj) : undefined,
        redirect: 'follow'
      });
      const txt = await response.text();
      let parsed = txt;
      try { parsed = JSON.parse(txt); } catch (_) {}
      return { ok: response.ok, status: response.status, data: parsed };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  function getCleanCloudUrl() {
    return String(state.cloudServerUrl || DEFAULT_CLOUD_SERVER_URL || '').trim().replace(/\/+$/, '');
  }

  async function callCloudWatcher(endpointPath, extraPayload = {}) {
    const base = getCleanCloudUrl();
    if (!base) return { ok: false, noUrl: true };
    const actionName = endpointPath.replace(/^\/api\//, '');
    const isGoogleScript = base.includes('script.google.com');
    const targetUrl = isGoogleScript ? base : `${base}${endpointPath}`;
    const payload = Object.assign(
      {
        action: actionName,
        vaultId: state.vaultId,
        authKey: state.authKey,
        webAppUrl: base,
        device: isElectron ? 'macOS' : isCapacitor ? 'Android' : 'Web'
      },
      extraPayload
    );
    return await performHttpRequest(targetUrl, 'POST', { 'Content-Type': 'text/plain;charset=utf-8' }, payload);
  }

  async function loadAllConfigAndFiles() {
    if (isElectron) {
      const defaultDir = await window.electronAPI.getDefaultFolder();
      state.folderPath = defaultDir;
      const savedCfg = await window.electronAPI.loadAppConfig();
      if (savedCfg) {
        state = Object.assign({}, state, savedCfg);
        if (!state.folderPath) state.folderPath = defaultDir;
      }
      if (!state.cloudServerUrl || !state.cloudServerUrl.trim()) state.cloudServerUrl = DEFAULT_CLOUD_SERVER_URL;
      if (!state.unlockCode) state.unlockCode = generateReadableUnlockCode();
      if (!state.vaultId) state.vaultId = 'v-' + generateHexId(16);
      if (!state.authKey) state.authKey = 'k-' + generateHexId(24);

      const vault = await window.electronAPI.loadVaultFiles(state.folderPath);
      if (vault && vault.ok && vault.exists) {
        if (vault.stage1Text) state.stage1Text = vault.stage1Text;
        if (vault.stage2Text) state.stage2Text = vault.stage2Text;
        if (vault.statusObj) state.status = Object.assign({}, state.status, vault.statusObj);
      } else {
        await persistFilesToVault(false);
      }
    } else if (isCapacitor) {
      $('btnExportShare').style.display = 'inline-flex';
      state.folderPath = 'Documents/LifeSign_Kluis';
      if (CapPlugins.Preferences) {
        const res = await CapPlugins.Preferences.get({ key: 'lifesign_config' });
        if (res && res.value) {
          try {
            state = Object.assign({}, state, JSON.parse(res.value));
          } catch (_) {}
        }
      }
      if (!state.cloudServerUrl || !state.cloudServerUrl.trim()) state.cloudServerUrl = DEFAULT_CLOUD_SERVER_URL;
      if (!state.unlockCode) state.unlockCode = generateReadableUnlockCode();
      if (!state.vaultId) state.vaultId = 'v-' + generateHexId(16);
      if (!state.authKey) state.authKey = 'k-' + generateHexId(24);

      await loadAndroidVaultFiles();
      await scheduleAndroidNotifications();
    } else {
      const raw = localStorage.getItem('lifesign_config');
      if (raw) {
        try { state = Object.assign({}, state, JSON.parse(raw)); } catch (_) {}
      }
      state.folderPath = t('webVaultPath');
      if (!state.cloudServerUrl || !state.cloudServerUrl.trim()) state.cloudServerUrl = DEFAULT_CLOUD_SERVER_URL;
      if (!state.unlockCode) state.unlockCode = generateReadableUnlockCode();
      if (!state.vaultId) state.vaultId = 'v-' + generateHexId(16);
      if (!state.authKey) state.authKey = 'k-' + generateHexId(24);
      if (navigator.storage && navigator.storage.persist) {
        try { navigator.storage.persist().catch(() => {}); } catch (_) {}
      }
    }
    ensureRecipientsMigrated();
    pullCachedAndroidNativeLocation();
  }

  function hasAndroidNativeGps() {
    return Boolean(isCapacitor && window.AndroidGpsBridge && typeof window.AndroidGpsBridge.hasLocationPermission === 'function');
  }

  function isNewerLocation(cand, current) {
    if (!cand || typeof cand.lat !== 'number' || typeof cand.lng !== 'number' || isNaN(cand.lat) || isNaN(cand.lng)) {
      return false;
    }
    if (!current || typeof current.lat !== 'number' || typeof current.lng !== 'number') {
      return true;
    }
    const tCand = Date.parse(cand.capturedAt || '') || 0;
    const tCurr = Date.parse(current.capturedAt || '') || 0;
    return tCand >= tCurr;
  }

  function pullCachedAndroidNativeLocation() {
    if (!hasAndroidNativeGps()) return;
    try {
      const raw = window.AndroidGpsBridge.getSavedLocationJson();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isNewerLocation(parsed, state.lastLocation)) {
          state.lastLocation = parsed;
        }
      }
    } catch (_) {}
  }

  function syncAndroidBackgroundGpsService() {
    if (!hasAndroidNativeGps()) return;
    try {
      pullCachedAndroidNativeLocation();
      const shouldRun = Boolean(state.enableGpsInStage1 && state.enableAndroidBgGps);
      window.AndroidGpsBridge.configureBackgroundGps(
        shouldRun,
        getCleanCloudUrl(),
        state.vaultId || '',
        state.authKey || '',
        t('bgGpsNotifTitle'),
        t('bgGpsNotifBody')
      );
    } catch (_) {}
  }

  async function readCurrentBatteryPct() {
    if (navigator.getBattery) {
      try {
        const b = await navigator.getBattery();
        if (b && typeof b.level === 'number') {
          return Math.round(b.level * 100);
        }
      } catch (_) {}
    }
    return null;
  }

  let lastAutoGpsCaptureTs = 0;
  let gpsCaptureInFlight = false;

  function requestBrowserGeolocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject({ code: 2 });
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos),
        (err1) => {
          if (err1 && err1.code === 1) {
            return reject(err1);
          }
          navigator.geolocation.getCurrentPosition(
            (pos2) => resolve(pos2),
            (err2) => reject(err2 || err1),
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
          );
        },
        { enableHighAccuracy: true, timeout: 14000, maximumAge: 60000 }
      );
    });
  }

  function requestAndroidNativeFix() {
    return new Promise((resolve, reject) => {
      if (!hasAndroidNativeGps()) {
        return reject({ code: 2 });
      }
      let settled = false;
      const finish = (ok, val) => {
        if (settled) return;
        settled = true;
        window.removeEventListener('lifesign-native-gps', onFix);
        window.removeEventListener('lifesign-gps-perm', onPerm);
        if (ok) resolve(val); else reject(val);
      };
      const onFix = (evt) => {
        const d = (evt && evt.detail) || {};
        if (d.ok && d.loc) {
          finish(true, d.loc);
        } else {
          finish(false, { code: d.reason === 'denied' ? 1 : 2 });
        }
      };
      const onPerm = (evt) => {
        const d = (evt && evt.detail) || {};
        if (d.granted) {
          try { window.AndroidGpsBridge.triggerImmediateFix(); } catch (_) { finish(false, { code: 2 }); }
        } else {
          finish(false, { code: 1 });
        }
      };
      window.addEventListener('lifesign-native-gps', onFix);
      window.addEventListener('lifesign-gps-perm', onPerm);
      setTimeout(() => finish(false, { code: 3 }), 15000);

      try {
        if (window.AndroidGpsBridge.hasLocationPermission()) {
          window.AndroidGpsBridge.triggerImmediateFix();
        } else {
          window.AndroidGpsBridge.requestLocationPermission();
        }
      } catch (_) {
        finish(false, { code: 2 });
      }
    });
  }

  async function captureAndUploadGpsLocation(silent = true) {
    // Op Mac thuis meten we bewust GEEN desktop-locatie zodat de buitenlocatie van gsm/iPhone nooit wordt overschreven
    if (isElectron) return false;
    if (silent && !state.enableGpsInStage1) return false;
    if (gpsCaptureInFlight) return false;

    const nowMs = Date.now();
    if (silent && (nowMs - lastAutoGpsCaptureTs) < 4 * 60 * 1000) {
      return false;
    }

    gpsCaptureInFlight = true;
    if (!silent && $('gpsStatusLine')) {
      $('gpsStatusLine').textContent = t('gpsStatusFetching');
    }

    try {
      let locObj = null;
      if (hasAndroidNativeGps()) {
        try {
          locObj = await requestAndroidNativeFix();
        } catch (nativeErr) {
          if (nativeErr && nativeErr.code === 1) throw nativeErr;
          const pos = await requestBrowserGeolocation();
          locObj = {
            lat: Math.round(pos.coords.latitude * 1000000) / 1000000,
            lng: Math.round(pos.coords.longitude * 1000000) / 1000000,
            accuracy: Math.max(1, Math.round(pos.coords.accuracy || 25)),
            capturedAt: new Date(pos.timestamp || Date.now()).toISOString(),
            device: 'Android'
          };
        }
      } else {
        const pos = await requestBrowserGeolocation();
        locObj = {
          lat: Math.round(pos.coords.latitude * 1000000) / 1000000,
          lng: Math.round(pos.coords.longitude * 1000000) / 1000000,
          accuracy: Math.max(1, Math.round(pos.coords.accuracy || 25)),
          capturedAt: new Date(pos.timestamp || Date.now()).toISOString(),
          device: isIosBrowser ? 'iPhone/iPad' : 'Web'
        };
      }

      const battPct = await readCurrentBatteryPct();
      if (battPct !== null && !locObj.batteryPct) {
        locObj.batteryPct = battPct;
      }

      state.lastLocation = locObj;
      lastAutoGpsCaptureTs = Date.now();
      await saveConfigOnly();
      syncAndroidBackgroundGpsService();
      renderGpsStatusUI();

      if (getCleanCloudUrl()) {
        await callCloudWatcher('/api/location', {
          enableGpsInStage1: Boolean(state.enableGpsInStage1),
          lastLocation: state.lastLocation
        });
      }

      if (!silent) {
        showToast(t('toastGpsUpdated'));
      }
      return true;
    } catch (err) {
      renderGpsStatusUI();
      if (!silent) {
        const msg = (err && err.code === 1) ? t('errGpsDenied') : t('errGpsUnavailable');
        showToast(msg);
      }
      return false;
    } finally {
      gpsCaptureInFlight = false;
    }
  }

  function renderGpsStatusUI() {
    if (!$('gpsStage1DetailsBox')) return;
    pullCachedAndroidNativeLocation();
    const gpsOn = Boolean($('enableGpsInStage1') ? $('enableGpsInStage1').checked : state.enableGpsInStage1);
    $('gpsStage1DetailsBox').style.display = gpsOn ? 'block' : 'none';

    if ($('androidBgGpsRow')) $('androidBgGpsRow').style.display = isCapacitor ? 'block' : 'none';
    if ($('iosGpsHintEl')) $('iosGpsHintEl').style.display = (!isCapacitor && !isElectron) ? 'block' : 'none';
    if ($('macGpsHintEl')) $('macGpsHintEl').style.display = isElectron ? 'block' : 'none';
    if ($('btnTestGpsNow')) $('btnTestGpsNow').style.display = isElectron ? 'none' : 'inline-flex';

    const loc = state.lastLocation;
    const statusEl = $('gpsStatusLine');
    const mapsBtn = $('btnOpenGpsMaps');
    if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
      const coordsStr = `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`;
      const accStr = String(Math.max(1, Math.round(Number(loc.accuracy) || 20)));
      const timeStr = formatLocalizedDate(loc.capturedAt);
      if (statusEl) {
        statusEl.textContent = t('gpsStatusSaved', { coords: coordsStr, acc: accStr, time: timeStr });
      }
      if (mapsBtn) {
        mapsBtn.href = `https://www.google.com/maps?q=${encodeURIComponent(loc.lat + ',' + loc.lng)}`;
        mapsBtn.style.display = 'inline-flex';
      }
    } else {
      if (statusEl) statusEl.textContent = t('gpsStatusNone');
      if (mapsBtn) mapsBtn.style.display = 'none';
    }
  }

  function buildStage1GpsTextAppend() {
    if (!state.enableGpsInStage1) return '';
    pullCachedAndroidNativeLocation();
    const loc = state.lastLocation;
    if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return '';
    const ownerLbl = state.ownerName || 'Lifesign-Watcher';
    const mapsUrl = `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
    const benLang = getEffectiveBenLang();
    const locale = (I18N[benLang] && I18N[benLang].locale) || 'nl-BE';
    let timeStr = loc.capturedAt || '-';
    try {
      const dt = new Date(loc.capturedAt);
      if (!isNaN(dt.getTime())) {
        timeStr = dt.toLocaleString(locale, {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
      }
    } catch (_) {}
    const battLine = loc.batteryPct ? `\n- ${bt('mailGpsBattLbl', { pct: loc.batteryPct })}` : '';
    return (
      `\n\n--------------------------------------------------\n` +
      `${bt('mailGpsHeader', { owner: ownerLbl })}\n` +
      `- ${bt('mailGpsTimeLbl')} ${timeStr}\n` +
      `- ${bt('mailGpsCoordsLbl')} ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)} (${bt('mailGpsAccLbl', { acc: Math.max(1, Math.round(loc.accuracy || 20)) })})` +
      battLine +
      `\n- Google Maps: ${mapsUrl}\n` +
      `--------------------------------------------------`
    );
  }

  function splitEmailTokens(rawStr) {
    return String(rawStr || '')
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function isValidSingleEmail(token) {
    return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(String(token || '').trim());
  }

  function ensureRecipientsMigrated() {
    const buildLegacyRows = () => {
      const rows = [];
      const legName = String(state.beneficiaryName || '').trim();
      const legEmail = String(state.beneficiaryEmail || '').trim();
      const legCc = String(state.beneficiaryCc || '').trim();
      if (legName || legEmail) {
        rows.push({ name: legName, email: legEmail });
      }
      if (legCc) {
        rows.push({ name: '', email: legCc });
      }
      if (rows.length === 0) {
        rows.push({ name: '', email: '' });
      }
      return rows;
    };

    const sanitizeRows = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return null;
      const cleaned = arr.map((r) => ({
        name: String((r && r.name) || '').trim(),
        email: String((r && r.email) || '').trim()
      }));
      return cleaned.length > 0 ? cleaned : null;
    };

    state.stage1Recipients = sanitizeRows(state.stage1Recipients) || buildLegacyRows();
    state.stage2Recipients = sanitizeRows(state.stage2Recipients) || buildLegacyRows().map((r) => ({ name: r.name, email: r.email }));
    syncLegacyBeneficiaryFields();
  }

  function getCleanEmailsForRecipients(list) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((row) => {
      splitEmailTokens(row && row.email).forEach((tok) => {
        if (isValidSingleEmail(tok)) {
          const low = tok.toLowerCase();
          if (!seen.has(low)) {
            seen.add(low);
            out.push(tok);
          }
        }
      });
    });
    return out;
  }

  function findInvalidEmailInRecipients(list) {
    const rows = Array.isArray(list) ? list : [];
    for (let i = 0; i < rows.length; i++) {
      const tokens = splitEmailTokens(rows[i] && rows[i].email);
      for (let j = 0; j < tokens.length; j++) {
        if (!isValidSingleEmail(tokens[j])) {
          return tokens[j];
        }
      }
    }
    return null;
  }

  function getNamesForRecipients(list) {
    const names = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach((row) => {
      const nm = String((row && row.name) || '').trim();
      if (nm && !seen.has(nm.toLowerCase())) {
        seen.add(nm.toLowerCase());
        names.push(nm);
      }
    });
    if (names.length > 0) return names.join(', ');
    return getCleanEmailsForRecipients(list).join(', ');
  }

  function syncLegacyBeneficiaryFields() {
    const s1Emails = getCleanEmailsForRecipients(state.stage1Recipients);
    const s2Emails = getCleanEmailsForRecipients(state.stage2Recipients);
    const s1Names = getNamesForRecipients(state.stage1Recipients);
    const s2Names = getNamesForRecipients(state.stage2Recipients);
    state.beneficiaryName = s2Names || s1Names || '';
    state.beneficiaryEmail = s2Emails.join(', ') || s1Emails.join(', ') || '';
    state.beneficiaryCc = '';
  }

  function formatRecipientsForDashboard(list) {
    const lines = [];
    (Array.isArray(list) ? list : []).forEach((row) => {
      const nm = String((row && row.name) || '').trim();
      const emails = splitEmailTokens(row && row.email).filter(isValidSingleEmail);
      if (emails.length > 0) {
        if (nm) {
          lines.push(`<strong>${escapeHtml(nm)}</strong> (${escapeHtml(emails.join(', '))})`);
        } else {
          lines.push(escapeHtml(emails.join(', ')));
        }
      }
    });
    return lines.join('<br>');
  }

  function renderRecipientRows(stageNum) {
    const container = $(stageNum === 1 ? 'stage1RecipientsList' : 'stage2RecipientsList');
    if (!container) return;
    ensureRecipientsMigrated();
    const list = stageNum === 1 ? state.stage1Recipients : state.stage2Recipients;
    container.innerHTML = '';

    list.forEach((row, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'recipient-row';

      const nameCol = document.createElement('div');
      const nameLbl = document.createElement('label');
      nameLbl.style.cssText = 'display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;';
      nameLbl.textContent = `${t('lblRecNameShort')} #${idx + 1}`;
      const nameInp = document.createElement('input');
      nameInp.type = 'text';
      nameInp.value = row.name || '';
      nameInp.placeholder = t('phBenName');
      nameInp.style.cssText = 'padding:9px 11px; font-size:14px;';
      nameInp.addEventListener('input', () => {
        row.name = nameInp.value;
      });
      nameCol.appendChild(nameLbl);
      nameCol.appendChild(nameInp);

      const emailCol = document.createElement('div');
      emailCol.className = 'rec-email-col';
      const emailLbl = document.createElement('label');
      emailLbl.style.cssText = 'display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;';
      emailLbl.textContent = `${t('lblRecEmailShort')} #${idx + 1}`;
      const emailInp = document.createElement('input');
      emailInp.type = 'text';
      emailInp.setAttribute('inputmode', 'email');
      emailInp.setAttribute('autocapitalize', 'off');
      emailInp.setAttribute('spellcheck', 'false');
      emailInp.value = row.email || '';
      emailInp.placeholder = t('phBenEmail');
      emailInp.style.cssText = 'padding:9px 11px; font-size:14px;';
      emailInp.addEventListener('input', () => {
        row.email = emailInp.value;
      });
      emailCol.appendChild(emailLbl);
      emailCol.appendChild(emailInp);

      const btnCol = document.createElement('div');
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-secondary';
      delBtn.title = t('btnRemoveRecTitle');
      delBtn.textContent = '✕';
      delBtn.style.cssText = 'padding:8px 11px; font-size:13.5px; color:var(--danger); border-color:#e8b4b0; min-width:38px;';
      if (list.length <= 1) {
        delBtn.style.visibility = (row.name || row.email) ? 'visible' : 'hidden';
      }
      delBtn.addEventListener('click', () => {
        if (list.length > 1) {
          list.splice(idx, 1);
        } else {
          list[0] = { name: '', email: '' };
        }
        syncLegacyBeneficiaryFields();
        renderRecipientRows(stageNum);
      });
      btnCol.appendChild(delBtn);

      wrap.appendChild(nameCol);
      wrap.appendChild(emailCol);
      wrap.appendChild(btnCol);
      container.appendChild(wrap);
    });
  }

  async function saveConfigOnly() {
    if (isElectron) {
      await window.electronAPI.saveAppConfig(state);
    } else if (isCapacitor && CapPlugins.Preferences) {
      await CapPlugins.Preferences.set({ key: 'lifesign_config', value: JSON.stringify(state) });
    } else {
      localStorage.setItem('lifesign_config', JSON.stringify(state));
    }
  }

  async function loadAndroidVaultFiles() {
    if (!CapPlugins.Filesystem) return;
    const subDir = state.folderPath.replace(/^Documents\//, '') || 'LifeSign_Kluis';
    try {
      const s2 = await CapPlugins.Filesystem.readFile({
        path: `${subDir}/nalatenschap_brief.txt`,
        directory: 'DOCUMENTS',
        encoding: 'utf8'
      });
      if (s2 && s2.data) state.stage2Text = s2.data;
    } catch (_) {}
    try {
      const s1 = await CapPlugins.Filesystem.readFile({
        path: `${subDir}/welzijnscheck_trap1.txt`,
        directory: 'DOCUMENTS',
        encoding: 'utf8'
      });
      if (s1 && s1.data) state.stage1Text = s1.data;
    } catch (_) {}
    try {
      const st = await CapPlugins.Filesystem.readFile({
        path: `${subDir}/lifesign_status.json`,
        directory: 'DOCUMENTS',
        encoding: 'utf8'
      });
      if (st && st.data) {
        const parsedSt = JSON.parse(st.data);
        const fileCheck = new Date(parsedSt && parsedSt.lastCheckIn);
        const prefCheck = new Date(state.status && state.status.lastCheckIn);
        // Alleen overnemen als het bestand recenter is dan Preferences (voorkomt oude nextDueDate na app-update!)
        if (!isNaN(fileCheck.getTime()) && (isNaN(prefCheck.getTime()) || fileCheck.getTime() > prefCheck.getTime())) {
          state.status = Object.assign({}, state.status, parsedSt);
        }
      }
    } catch (_) {}
  }

  async function persistFilesToVault(syncCloud = true) {
    if (!state.unlockCode || !state.unlockCode.trim()) {
      state.unlockCode = generateReadableUnlockCode();
      $('unlockCodeInput').value = state.unlockCode;
    }

    const stage2Html = buildFormattedLetterHtml(state.stage2Text, state.ownerName, state.signedAttachment);
    const encryptedHtml = await buildEncryptedHtml(state.stage2Text, state.unlockCode, state.ownerName, state.signedAttachment);

    await saveConfigOnly();

    if (isElectron) {
      const res = await window.electronAPI.saveVaultFiles({
        folderPath: state.folderPath,
        stage1Text: state.stage1Text,
        stage2Text: state.stage2Text,
        stage2Html,
        encryptedHtml,
        signedAttachment: state.signedAttachment || null,
        removeEncrypted: false,
        statusObj: state.status
      });
      if (!res.ok) {
        showToast('Error: ' + res.error);
        return false;
      }
    } else if (isCapacitor && CapPlugins.Filesystem) {
      const subDir = state.folderPath.replace(/^Documents\//, '') || 'LifeSign_Kluis';
      const writeVaultToDir = async (dirName) => {
        try {
          await CapPlugins.Filesystem.mkdir({ path: subDir, directory: dirName, recursive: true });
        } catch (_) {}
        await CapPlugins.Filesystem.writeFile({
          path: `${subDir}/welzijnscheck_trap1.txt`,
          data: state.stage1Text,
          directory: dirName,
          encoding: 'utf8',
          recursive: true
        });
        await CapPlugins.Filesystem.writeFile({
          path: `${subDir}/nalatenschap_brief.txt`,
          data: state.stage2Text,
          directory: dirName,
          encoding: 'utf8',
          recursive: true
        });
        await CapPlugins.Filesystem.writeFile({
          path: `${subDir}/nalatenschap_brief.html`,
          data: stage2Html,
          directory: dirName,
          encoding: 'utf8',
          recursive: true
        });
        if (encryptedHtml) {
          await CapPlugins.Filesystem.writeFile({
            path: `${subDir}/nalatenschap_versleuteld.html`,
            data: encryptedHtml,
            directory: dirName,
            encoding: 'utf8',
            recursive: true
          });
        }
        await CapPlugins.Filesystem.writeFile({
          path: `${subDir}/lifesign_status.json`,
          data: JSON.stringify(state.status, null, 2),
          directory: dirName,
          encoding: 'utf8',
          recursive: true
        });
      };

      // Veilige try/catch zodat Android 13/14/15 Scoped Storage nooit het bevestigen of herplannen van meldingen blokkeert
      try {
        await writeVaultToDir('DOCUMENTS');
      } catch (fsErr) {
        try {
          await writeVaultToDir('DATA');
        } catch (fallbackErr) {
          console.warn('Android Filesystem write warning:', fallbackErr);
        }
      }
    }

    // ZERO-KNOWLEDGE CLOUD SYNC: stuurt ALLEEN het met AES-256 versleutelde bestand (NOOIT de ontsleutelcode of leesbare brief!)
    if (syncCloud && getCleanCloudUrl()) {
      ensureRecipientsMigrated();
      syncLegacyBeneficiaryFields();
      const s1EmailsStr = getCleanEmailsForRecipients(state.stage1Recipients).join(', ');
      const s2EmailsStr = getCleanEmailsForRecipients(state.stage2Recipients).join(', ');
      const s1NamesStr = getNamesForRecipients(state.stage1Recipients);
      const s2NamesStr = getNamesForRecipients(state.stage2Recipients);
      const syncRes = await callCloudWatcher('/api/sync', {
        ownerName: state.ownerName,
        ownerEmail: state.ownerEmail,
        ownerLang: getAppLang(),
        stage1BeneficiaryName: s1NamesStr,
        stage1BeneficiaryEmails: s1EmailsStr,
        stage2BeneficiaryName: s2NamesStr,
        stage2BeneficiaryEmails: s2EmailsStr,
        beneficiaryName: s2NamesStr || s1NamesStr,
        beneficiaryEmail: s2EmailsStr || s1EmailsStr,
        beneficiaryCc: '',
        beneficiaryLang: getEffectiveBenLang(),
        checkInFrequency: state.checkInFrequency || 'monthly',
        checkInWeekday: state.checkInWeekday,
        checkInDay: state.checkInDay,
        checkInTime: state.checkInTime,
        dailyTime1: state.dailyTime1,
        dailyTime2: state.dailyTime2,
        enableDailyTime3: state.enableDailyTime3,
        dailyTime3: state.dailyTime3,
        enableStage1: state.enableStage1,
        enableGpsInStage1: Boolean(state.enableGpsInStage1),
        lastLocation: (!isElectron && state.lastLocation) ? state.lastLocation : undefined,
        stage1Days: state.stage1Days,
        stage2Days: state.stage2Days,
        stage1Text: state.stage1Text,
        encryptedDossierHtml: encryptedHtml,
        status: state.status
      });
      if (syncRes && syncRes.ok) {
        return 'cloud_ok';
      }
      return 'cloud_err';
    }
    return true;
  }

  async function scheduleAndroidNotifications() {
    if (!isCapacitor || !CapPlugins.LocalNotifications) return;
    try {
      const perm = await CapPlugins.LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') return;

      if (CapPlugins.LocalNotifications.createChannel) {
        try {
          await CapPlugins.LocalNotifications.createChannel({
            id: 'lifesign_urgent',
            name: 'Lifesign-Watcher Controls',
            description: 'Belangrijke controle-meldingen van Lifesign-Watcher',
            importance: 5,
            visibility: 1,
            vibration: true,
            lights: true
          });
        } catch (_) {}
      }

      await CapPlugins.LocalNotifications.cancel({
        notifications: [
          { id: 101 }, { id: 102 }, { id: 103 },
          { id: 104 }, { id: 105 }, { id: 106 },
          { id: 201 }, { id: 202 },
          { id: 301 }, { id: 302 }
        ]
      });
      if (CapPlugins.LocalNotifications.removeAllDeliveredNotifications) {
        try { await CapPlugins.LocalNotifications.removeAllDeliveredNotifications(); } catch (_) {}
      }

      const due = new Date(state.status.nextDueDate);
      if (isNaN(due.getTime())) return;
      const now = new Date();

      const upcoming = computeUpcomingOccurrences(state, due, 6);
      const notifications = [];
      upcoming.forEach((dt, idx) => {
        if (dt.getTime() > now.getTime() + 5000) {
          notifications.push({
            id: 101 + idx,
            channelId: 'lifesign_urgent',
            title: t('notifCheckinTitle'),
            body: t('notifCheckinBody'),
            schedule: { at: dt, allowWhileIdle: true }
          });
        }
      });

      const rem1 = new Date(due.getTime() + 1 * 24 * 3600 * 1000);
      if (rem1.getTime() > now.getTime() && state.checkInFrequency === 'monthly') {
        notifications.push({
          id: 201,
          title: t('notifRem1Title'),
          body: t('notifRem1Body'),
          schedule: { at: rem1, allowWhileIdle: true }
        });
      }
      const rem2 = new Date(due.getTime() + 3 * 24 * 3600 * 1000);
      if (rem2.getTime() > now.getTime() && (state.checkInFrequency === 'monthly' || state.checkInFrequency === 'weekly')) {
        notifications.push({
          id: 202,
          title: t('notifRem2Title'),
          body: t('notifRem2Body'),
          schedule: { at: rem2, allowWhileIdle: true }
        });
      }
      if (notifications.length > 0) {
        await CapPlugins.LocalNotifications.schedule({ notifications });
      }
    } catch (e) {
      console.warn('Android notification error:', e);
    }
  }

  async function sendCloudTestEmail(stageNum, sendToSelf) {
    collectFormValues();
    const targetList = stageNum === 1 ? state.stage1Recipients : state.stage2Recipients;
    const badEmail = findInvalidEmailInRecipients(targetList);
    if (!sendToSelf && badEmail) {
      return { ok: false, message: t('errInvalidEmailFmt', { email: badEmail }) };
    }
    const stageEmails = getCleanEmailsForRecipients(targetList).join(', ');
    const targetEmail = sendToSelf ? state.ownerEmail : stageEmails;
    if (!targetEmail) {
      return {
        ok: false,
        message: sendToSelf ? t('errFillOwnEmail') : (stageNum === 1 ? t('errFillBenStage1') : t('errFillBenStage2'))
      };
    }
    if (sendToSelf && !isValidSingleEmail(state.ownerEmail)) {
      return { ok: false, message: t('errInvalidEmailFmt', { email: state.ownerEmail }) };
    }
    if (!getCleanCloudUrl()) {
      return { ok: false, message: t('errNeedCloudUrl') };
    }

    await persistFilesToVault(true);
    const res = await callCloudWatcher('/api/test', {
      stage: stageNum,
      sendToSelf: Boolean(sendToSelf)
    });

    if (res && res.ok && res.data && res.data.ok) {
      return { ok: true, message: t('msgTestSent', { email: res.data.sentTo || targetEmail }) };
    }
    const errDetail = (res && res.data && res.data.error) || (res && res.error) || t('toastCloudError');
    return { ok: false, message: errDetail };
  }

  let lastConfirmActionTs = 0;

  async function confirmAliveCheckin(sourceLabel = 'Lifesign-Watcher App') {
    const nowMs = Date.now();
    if (nowMs - lastConfirmActionTs < 1500) return;
    lastConfirmActionTs = nowMs;

    const now = new Date(nowMs);
    const nextDue = computeNextScheduleDue(now, state, true);

    lowBatteryWarnedInCycle = true;
    state.status = {
      lastCheckIn: now.toISOString(),
      lastCheckInSource: sourceLabel,
      nextDueDate: nextDue.toISOString(),
      stage1Sent: false,
      stage2Sent: false,
      popupShownForDue: '',
      lastOwnerReminderDay: -1,
      lastLowBattAckAt: nowMs
    };

    // Sluit de grote groene knop METEEN (0 ms vertraging) en wis openstaande Android-meldingen
    closeCheckinModal();
    renderUI();
    showToast(t('toastConfirmed', { date: formatLocalizedDate(state.status.nextDueDate) }));

    if (isCapacitor && CapPlugins.LocalNotifications) {
      try {
        if (CapPlugins.LocalNotifications.removeAllDeliveredNotifications) {
          await CapPlugins.LocalNotifications.removeAllDeliveredNotifications();
        }
      } catch (_) {}
      await scheduleAndroidNotifications();
    }

    // Sla eerst lokaal op en stuur daarna /api/checkin naar de Cloud-Wachter
    // (zodat een OK-klik op uw 2de toestel/gsm ALLEEN de gedeelde klok bijwerkt en NOOIT de brief van uw hoofdtoestel/Mac overschrijft!)
    if (!isElectron && state.enableGpsInStage1) {
      captureAndUploadGpsLocation(true).catch(() => {});
    }
    await persistFilesToVault(false);
    if (getCleanCloudUrl()) {
      pullCachedAndroidNativeLocation();
      const checkinRes = await callCloudWatcher('/api/checkin', {
        lastLocation: (!isElectron && state.lastLocation) ? state.lastLocation : undefined
      });
      if (checkinRes && checkinRes.ok && checkinRes.data && checkinRes.data.ok && checkinRes.data.status) {
        state.status = Object.assign({}, state.status, checkinRes.data.status, {
          popupShownForDue: '',
          lastLowBattAckAt: nowMs
        });
        await persistFilesToVault(false);
        if (isCapacitor && CapPlugins.LocalNotifications) {
          await scheduleAndroidNotifications();
        }
        renderUI();
      } else {
        // Fallback als de kluis nog nooit eerder in de Cloud-Wachter stond
        await persistFilesToVault(true);
      }
    }
  }

  let lowBatteryWarnedInCycle = false;

  function openCheckinModal(opts = false) {
    const modal = $('checkinModal');
    if (!modal) return;

    const isObj = opts && typeof opts === 'object';
    const simulated = isObj ? Boolean(opts.simulated) : Boolean(opts);
    const fromNotificationTap = isObj ? Boolean(opts.fromNotificationTap) : false;
    const lowBatteryPct = isObj && opts.lowBatteryPct !== undefined ? opts.lowBatteryPct : null;

    const battPill = $('modalBatteryPill');
    let notifTitle = simulated ? t('modalTitleSim') : t('notifCheckinTitle');
    let notifBody = t('notifCheckinBody');

    if (lowBatteryPct !== null) {
      battPill.style.display = 'inline-block';
      battPill.textContent = t('lowBattPill', { pct: lowBatteryPct });
      $('modalTitle').textContent = t('lowBattModalTitle', { pct: lowBatteryPct });
      $('modalDescription').textContent = t('lowBattModalDesc');
      notifTitle = t('notifLowBattTitle', { pct: lowBatteryPct });
      notifBody = t('notifLowBattBody');
    } else {
      battPill.style.display = 'none';
      $('modalTitle').textContent = simulated ? t('modalTitleSim') : t('modalTitle');
      $('modalDescription').textContent = t('modalDesc');
    }

    modal.classList.add('open');

    if (isElectron) {
      if (window.electronAPI.presentCheckinOverlay) {
        window.electronAPI.presentCheckinOverlay();
      }
      window.electronAPI.showNativeNotification({
        title: notifTitle,
        body: notifBody,
        bringToFront: true,
        openPopup: false
      });
    } else if (isCapacitor && CapPlugins.LocalNotifications) {
      // BELANGRIJK: Plan op Android GEEN extra melding (301) wanneer het scherm al openstaat of vanuit een melding is aangetikt!
      // Dat voorkwam niet alleen dubbele meldingen, maar lost ook de oneindige meldingslus bij aantikken op.
      if (!simulated && !fromNotificationTap && lowBatteryPct !== null && document.visibilityState === 'hidden') {
        CapPlugins.LocalNotifications.schedule({
          notifications: [
            {
              id: 302,
              channelId: 'lifesign_urgent',
              title: notifTitle,
              body: notifBody,
              schedule: { at: new Date(Date.now() + 500), allowWhileIdle: true }
            }
          ]
        }).catch(() => {});
      }
    } else if (!isCapacitor && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(notifTitle, { body: notifBody });
    }
  }

  function closeCheckinModal() {
    $('checkinModal').classList.remove('open');
    if (isElectron && window.electronAPI.dismissCheckinOverlay) {
      window.electronAPI.dismissCheckinOverlay();
    }
  }

  async function evaluateBatteryState(percent, charging) {
    if (!isElectron && state.enableGpsInStage1 && !charging && typeof percent === 'number' && percent <= 15) {
      captureAndUploadGpsLocation(true).catch(() => {});
    }
    if (!state.enableLowBatteryPopup) return;
    if (typeof percent !== 'number' || isNaN(percent)) return;
    const threshold = Math.min(Math.max(Number(state.lowBatteryThreshold) || 10, 2), 50);

    if (charging || percent > threshold + 3) {
      lowBatteryWarnedInCycle = false;
      return;
    }

    // Niet direct opnieuw tonen als gebruiker de afgelopen 4 uur al op OK heeft geklikt
    const lastAck = Number(state.status && state.status.lastLowBattAckAt) || 0;
    if (lastAck && Date.now() - lastAck < 4 * 3600 * 1000) {
      return;
    }

    if (!charging && percent <= threshold && !lowBatteryWarnedInCycle) {
      lowBatteryWarnedInCycle = true;
      openCheckinModal({ simulated: false, lowBatteryPct: Math.round(percent) });
    }
  }

  async function pollNativeBattery() {
    if (!state.enableLowBatteryPopup) return;
    if (isElectron && window.electronAPI.getBatteryStatus) {
      try {
        const b = await window.electronAPI.getBatteryStatus();
        if (b && b.ok && b.hasBattery) {
          await evaluateBatteryState(b.percent, b.charging);
          return;
        }
      } catch (_) {}
    }
    if (navigator.getBattery) {
      try {
        const batt = await navigator.getBattery();
        if (batt && typeof batt.level === 'number') {
          await evaluateBatteryState(Math.round(batt.level * 100), Boolean(batt.charging));
        }
      } catch (_) {}
    }
  }

  function initBatteryWatcher() {
    if (navigator.getBattery) {
      navigator.getBattery().then((batt) => {
        const onBattChange = () => {
          evaluateBatteryState(Math.round(batt.level * 100), Boolean(batt.charging));
        };
        batt.addEventListener('levelchange', onBattChange);
        batt.addEventListener('chargingchange', onBattChange);
        onBattChange();
      }).catch(() => {});
    }
    pollNativeBattery();
    setInterval(pollNativeBattery, 60 * 1000);
  }

  let lastRemotePullTs = 0;

  async function pullRemoteStatusIfNewer(force = false) {
    if (!getCleanCloudUrl()) return false;
    const nowMs = Date.now();
    if (!force && nowMs - lastRemotePullTs < 25000) return false;
    lastRemotePullTs = nowMs;

    const pullStartConfirmTs = lastConfirmActionTs;
    try {
      const res = await callCloudWatcher('/api/status');
      if (lastConfirmActionTs !== pullStartConfirmTs) return false;
      if (res && res.ok && res.data && res.data.ok && res.data.status) {
        if (res.data.lastLocation && isNewerLocation(res.data.lastLocation, state.lastLocation)) {
          state.lastLocation = res.data.lastLocation;
          await saveConfigOnly();
          renderGpsStatusUI();
        }
        const remoteStatus = res.data.status;
        const remoteCheck = new Date(remoteStatus.lastCheckIn);
        const localCheck = new Date(state.status.lastCheckIn);
        const remoteDue = new Date(remoteStatus.nextDueDate);
        const localDue = new Date(state.status.nextDueDate);

        const isNewerCheck = !isNaN(remoteCheck.getTime()) && (isNaN(localCheck.getTime()) || remoteCheck.getTime() > localCheck.getTime());
        const isNewerDue = !isNaN(remoteDue.getTime()) && (isNaN(localDue.getTime()) || remoteDue.getTime() > localDue.getTime() + 1000);

        if (isNewerCheck || isNewerDue) {
          state.status = Object.assign({}, state.status, remoteStatus, { popupShownForDue: '' });
          await persistFilesToVault(false);
          if (isCapacitor) {
            await scheduleAndroidNotifications();
          }
          // Als op de gsm (op het werk) al op OK is geklikt terwijl de pop-up thuis op de Mac openstond: sluit de pop-up op de Mac automatisch!
          const updatedDue = new Date(state.status.nextDueDate);
          if (!isNaN(updatedDue.getTime()) && Date.now() < updatedDue.getTime()) {
            if ($('checkinModal') && $('checkinModal').classList.contains('open')) {
              closeCheckinModal();
            }
          }
          renderUI();
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  async function checkScheduleTick() {
    let now = new Date();
    let due = new Date(state.status.nextDueDate);
    if (isNaN(due.getTime())) return;

    if (now.getTime() >= due.getTime()) {
      // Controleer eerst bij de Cloud-Wachter of er intussen al op het andere toestel (bv. gsm op het werk) op OK is geklikt!
      await pullRemoteStatusIfNewer(false);
      now = new Date();
      due = new Date(state.status.nextDueDate);
      if (isNaN(due.getTime()) || now.getTime() < due.getTime()) {
        renderUI();
        return;
      }

      if (state.status.popupShownForDue !== state.status.nextDueDate) {
        state.status.popupShownForDue = state.status.nextDueDate;
        await saveConfigOnly();
        openCheckinModal(false);
      }
      renderUI();
    }
  }

  function updateFrequencyFieldsVisibility() {
    const freq = $('checkInFrequency').value || 'monthly';
    $('freqSingleRow').style.display = freq === 'multiple_daily' ? 'none' : 'grid';
    $('freqMonthlyBox').style.display = freq === 'monthly' ? 'block' : 'none';
    $('freqWeeklyBox').style.display = freq === 'weekly' ? 'block' : 'none';
    $('freqSingleTimeBox').style.display = freq === 'multiple_daily' ? 'none' : 'block';
    $('freqMultiDailyBox').style.display = freq === 'multiple_daily' ? 'block' : 'none';
    $('dailyTime3Group').style.display = $('enableDailyTime3').checked ? 'block' : 'none';
  }

  function getWeekdayName(dow) {
    const keys = ['daySun', 'dayMon', 'dayTue', 'dayWed', 'dayThu', 'dayFri', 'daySat'];
    return t(keys[Number(dow) % 7] || 'dayMon');
  }

  function populateFormFields() {
    $('appLangSelect').value = getAppLang();
    $('beneficiaryLang').value = state.beneficiaryLang || 'same';

    $('stage1Editor').value = state.stage1Text || '';
    $('stage2Editor').value = state.stage2Text || '';
    $('unlockCodeInput').value = state.unlockCode || '';

    ensureRecipientsMigrated();
    renderRecipientRows(1);
    renderRecipientRows(2);

    $('ownerName').value = state.ownerName || '';
    $('ownerEmail').value = state.ownerEmail || '';
    $('checkInFrequency').value = state.checkInFrequency || 'monthly';
    $('checkInWeekday').value = String(state.checkInWeekday !== undefined ? state.checkInWeekday : 1);
    $('checkInDay').value = state.checkInDay || 1;
    $('checkInTime').value = state.checkInTime || '10:00';
    $('dailyTime1').value = state.dailyTime1 || '09:00';
    $('dailyTime2').value = state.dailyTime2 || '20:00';
    $('enableDailyTime3').checked = Boolean(state.enableDailyTime3);
    $('dailyTime3').value = state.dailyTime3 || '14:00';
    $('enableLowBatteryPopup').checked = Boolean(state.enableLowBatteryPopup);
    $('lowBatteryThreshold').value = state.lowBatteryThreshold || 10;
    if ($('enableGpsInStage1')) $('enableGpsInStage1').checked = Boolean(state.enableGpsInStage1);
    if ($('enableAndroidBgGps')) $('enableAndroidBgGps').checked = Boolean(state.enableAndroidBgGps);

    $('enableStage1').checked = state.enableStage1 !== false;
    $('stage1Days').value = state.stage1Days || 7;
    $('stage2Days').value = state.stage2Days || 14;

    $('cloudServerUrl').value = state.cloudServerUrl || DEFAULT_CLOUD_SERVER_URL || '';
    $('devicePairCode').value = `${state.vaultId}:${state.authKey}`;

    updateFrequencyFieldsVisibility();
    updateLowBatteryVisibility();
    updateStage2Visibility();
    renderGpsStatusUI();
  }

  function updateLowBatteryVisibility() {
    $('lowBatteryThresholdGroup').style.display = $('enableLowBatteryPopup').checked ? 'block' : 'none';
  }

  function collectFormValues() {
    state.appLanguage = $('appLangSelect').value || 'nl';
    state.beneficiaryLang = $('beneficiaryLang').value || 'same';

    state.stage1Text = $('stage1Editor').value;
    state.stage2Text = $('stage2Editor').value;
    state.unlockCode = $('unlockCodeInput').value.trim() || state.unlockCode;

    ensureRecipientsMigrated();
    state.stage1Recipients = state.stage1Recipients.map((r) => ({
      name: String((r && r.name) || '').trim(),
      email: String((r && r.email) || '').trim()
    }));
    state.stage2Recipients = state.stage2Recipients.map((r) => ({
      name: String((r && r.name) || '').trim(),
      email: String((r && r.email) || '').trim()
    }));
    syncLegacyBeneficiaryFields();

    state.ownerName = $('ownerName').value.trim();
    state.ownerEmail = $('ownerEmail').value.trim();
    state.checkInFrequency = $('checkInFrequency').value || 'monthly';
    state.checkInWeekday = Number($('checkInWeekday').value);
    if (isNaN(state.checkInWeekday)) state.checkInWeekday = 1;
    state.checkInDay = Math.min(Math.max(Number($('checkInDay').value) || 1, 1), 28);
    state.checkInTime = $('checkInTime').value || '10:00';
    state.dailyTime1 = $('dailyTime1').value || '09:00';
    state.dailyTime2 = $('dailyTime2').value || '20:00';
    state.enableDailyTime3 = $('enableDailyTime3').checked;
    state.dailyTime3 = $('dailyTime3').value || '14:00';
    state.enableLowBatteryPopup = $('enableLowBatteryPopup').checked;
    state.lowBatteryThreshold = Math.min(Math.max(Number($('lowBatteryThreshold').value) || 10, 2), 50);
    if ($('enableGpsInStage1')) state.enableGpsInStage1 = $('enableGpsInStage1').checked;
    if ($('enableAndroidBgGps')) state.enableAndroidBgGps = $('enableAndroidBgGps').checked;

    state.enableStage1 = $('enableStage1').checked;
    state.stage1Days = Math.max(Number($('stage1Days').value) || 7, 1);
    state.stage2Days = Math.max(Number($('stage2Days').value) || 14, state.stage1Days + 1);

    state.cloudServerUrl = $('cloudServerUrl').value.trim();
    const pairRaw = $('devicePairCode').value.trim();
    if (pairRaw && pairRaw.includes(':')) {
      const [vid, akey] = pairRaw.split(':');
      if (vid && akey && vid.length >= 8 && akey.length >= 8) {
        state.vaultId = vid.trim();
        state.authKey = akey.trim();
      }
    }
  }

  function updateStage2Visibility() {
    const s1On = $('enableStage1').checked;
    $('stage2DaysGroup').style.display = s1On ? 'block' : 'none';
    if ($('stage1DisabledNote')) $('stage1DisabledNote').style.display = s1On ? 'none' : 'block';
    if ($('stage1RecipientsBox')) $('stage1RecipientsBox').style.opacity = s1On ? '1' : '0.72';
  }

  function renderSignedDocCard() {
    const card = $('signedDocCard');
    if (!card) return;
    const att = state.signedAttachment;
    if (!att || !att.dataUrl) {
      card.style.display = 'none';
      if ($('signedDocThumbWrap')) $('signedDocThumbWrap').style.display = 'none';
      if ($('signedDocThumb')) $('signedDocThumb').removeAttribute('src');
      return;
    }
    card.style.display = 'block';
    const kb = Math.max(1, Math.round((Number(att.sizeBytes) || Math.round(att.dataUrl.length * 0.75)) / 1024));
    $('signedDocMeta').textContent = `📄 ${att.name || 'document'} (${kb} KB)`;

    const isImg = String(att.mimeType || '').indexOf('image/') === 0;
    if (isImg) {
      $('signedDocThumb').src = att.dataUrl;
      $('signedDocThumbWrap').style.display = 'block';
    } else {
      $('signedDocThumbWrap').style.display = 'none';
      $('signedDocThumb').removeAttribute('src');
    }
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsDataURL(file);
    });
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Text read error'));
      reader.readAsText(file, 'UTF-8');
    });
  }

  function compressImageFileToDataUrl(file, maxEdge = 1600, maxBytes = 550 * 1024) {
    return new Promise((resolve, reject) => {
      readFileAsDataUrl(file).then((rawUrl) => {
        const img = new Image();
        img.onload = () => {
          let w = img.naturalWidth || img.width || 1200;
          let h = img.naturalHeight || img.height || 1600;
          if (w > maxEdge || h > maxEdge) {
            if (w >= h) {
              h = Math.round((h * maxEdge) / w);
              w = maxEdge;
            } else {
              w = Math.round((w * maxEdge) / h);
              h = maxEdge;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          const qualities = [0.80, 0.68, 0.55, 0.42];
          let outUrl = canvas.toDataURL('image/jpeg', 0.80);
          for (let i = 0; i < qualities.length; i++) {
            outUrl = canvas.toDataURL('image/jpeg', qualities[i]);
            const approxBytes = Math.round((outUrl.length - outUrl.indexOf(',') - 1) * 0.75);
            if (approxBytes <= maxBytes) {
              return resolve({ dataUrl: outUrl, sizeBytes: approxBytes, mimeType: 'image/jpeg' });
            }
          }
          const finalBytes = Math.round((outUrl.length - outUrl.indexOf(',') - 1) * 0.75);
          resolve({ dataUrl: outUrl, sizeBytes: finalBytes, mimeType: 'image/jpeg' });
        };
        img.onerror = () => reject(new Error('Image decode error'));
        img.src = rawUrl;
      }).catch(reject);
    });
  }

  function renderUI() {
    applyStaticTranslations();
    renderRecipientRows(1);
    renderRecipientRows(2);
    renderSignedDocCard();
    renderGpsStatusUI();

    const now = new Date();
    const due = new Date(state.status.nextDueDate);
    const isOverdue = !isNaN(due.getTime()) && now.getTime() >= due.getTime();

    const hero = $('statusHeroCard');
    const badge = $('statusBadge');
    if (isOverdue) {
      const daysLate = Math.floor((now.getTime() - due.getTime()) / (1000 * 3600 * 24));
      hero.classList.add('overdue');
      badge.classList.add('warning');
      badge.textContent = t('badgeWarn');
      $('statusHeadline').textContent = t('headlineOverdue', { days: daysLate });
    } else {
      hero.classList.remove('overdue');
      badge.classList.remove('warning');
      badge.textContent = t('badgeOk');
      $('statusHeadline').textContent = t('headlineNext', { date: formatLocalizedDate(state.status.nextDueDate) });
    }

    $('statusSubtext').textContent = t('subLastCheckin', {
      date: formatLocalizedDate(state.status.lastCheckIn)
    });

    const hasCloud = Boolean(getCleanCloudUrl());
    $('cloudConnectionStatus').textContent = hasCloud ? t('cloudActivePill') : t('cloudLocalPill');
    $('cloudConnectionStatus').style.color = hasCloud ? 'var(--primary)' : 'var(--accent-amber)';

    $('dashFolderPath').textContent = state.folderPath;
    $('editorFolderPath').textContent = state.folderPath;

    const freq = state.checkInFrequency || 'monthly';
    if (freq === 'multiple_daily') {
      const slotsText = getSortedMultiDailyTimes(state).map((s) => s.label).join(' & ');
      $('summaryStep0Badge').textContent = t('step0BadgeMultiDaily');
      $('summaryScheduleTitle').textContent = t('step0TitleMultiDaily', { times: slotsText });
    } else if (freq === 'daily') {
      $('summaryStep0Badge').textContent = t('step0BadgeDaily');
      $('summaryScheduleTitle').textContent = t('step0TitleDaily', { time: state.checkInTime });
    } else if (freq === 'weekly') {
      $('summaryStep0Badge').textContent = t('step0BadgeWeekly');
      $('summaryScheduleTitle').textContent = t('step0TitleWeekly', {
        weekday: getWeekdayName(state.checkInWeekday),
        time: state.checkInTime
      });
    } else {
      $('summaryStep0Badge').textContent = t('step0Badge');
      $('summaryScheduleTitle').textContent = t('step0Title', {
        day: state.checkInDay,
        time: state.checkInTime
      });
    }

    if (state.enableStage1) {
      $('summaryStage1Badge').textContent = t('step1Badge2Stage', { days: state.stage1Days });
      $('summaryStage1Title').textContent = t('step1Title2Stage');
      $('summaryStage2Badge').textContent = t('step2Badge2Stage', { days: state.stage2Days });
    } else {
      $('summaryStage1Badge').textContent = t('step1Badge1Stage');
      $('summaryStage1Title').textContent = t('step1Title1Stage');
      $('summaryStage2Badge').textContent = t('step2Badge1Stage', { days: state.stage1Days });
    }

    const benLangDict = I18N[getEffectiveBenLang()] || I18N.nl;
    const s1Emails = getCleanEmailsForRecipients(state.stage1Recipients);
    const s2Emails = getCleanEmailsForRecipients(state.stage2Recipients);
    if (s1Emails.length > 0 || s2Emails.length > 0) {
      const s1Part = !state.enableStage1
        ? `<em>${escapeHtml(t('dashBenSkipped'))}</em>`
        : (s1Emails.length > 0 ? formatRecipientsForDashboard(state.stage1Recipients) : `<em>-</em>`);
      const s2Part = s2Emails.length > 0 ? formatRecipientsForDashboard(state.stage2Recipients) : `<em>-</em>`;
      $('dashBeneficiarySummary').innerHTML =
        `<div style="margin-bottom:8px;"><span style="font-weight:700; color:#92400e;">${escapeHtml(t('dashBenS1Lbl'))}:</span><br>${s1Part}</div>` +
        `<div style="margin-bottom:8px;"><span style="font-weight:700; color:var(--primary);">${escapeHtml(t('dashBenS2Lbl'))}:</span><br>${s2Part}</div>` +
        `<div>${escapeHtml(t('dashBenLangLbl'))}: <strong>${escapeHtml(benLangDict.langName)}</strong></div>`;
    } else {
      $('dashBeneficiarySummary').innerHTML = `<em>${escapeHtml(t('dashBenEmpty'))}</em>`;
    }
  }

  async function handleLanguageChange(newLang) {
    if (!SUPPORTED_LANGS.includes(newLang)) return;
    const currentS1 = $('stage1Editor').value;
    const currentS2 = $('stage2Editor').value;

    state.appLanguage = newLang;
    const targetBenLang = getEffectiveBenLang();

    if (isUntouchedDefaultStage1(currentS1, state)) {
      state.stage1Text = buildDefaultStage1(targetBenLang, state);
      $('stage1Editor').value = state.stage1Text;
    } else if (state.beneficiaryLang === 'same' || !state.beneficiaryLang) {
      state.stage1Text = updateTimingSentenceInText(currentS1, true, targetBenLang, state);
      $('stage1Editor').value = state.stage1Text;
    }
    if (isUntouchedDefaultStage2(currentS2, state)) {
      state.stage2Text = buildDefaultStage2(targetBenLang, state);
      $('stage2Editor').value = state.stage2Text;
    } else if (state.beneficiaryLang === 'same' || !state.beneficiaryLang) {
      state.stage2Text = updateTimingSentenceInText(currentS2, false, targetBenLang, state);
      $('stage2Editor').value = state.stage2Text;
    }

    await saveConfigOnly();
    if (isCapacitor) {
      await scheduleAndroidNotifications();
    }
    renderUI();
  }

  function bindEvents() {
    $('appLangSelect').addEventListener('change', (e) => handleLanguageChange(e.target.value));

    $('beneficiaryLang').addEventListener('change', async () => {
      collectFormValues();
      const targetBenLang = getEffectiveBenLang();
      if (isUntouchedDefaultStage1($('stage1Editor').value, state)) {
        state.stage1Text = buildDefaultStage1(targetBenLang, state);
        $('stage1Editor').value = state.stage1Text;
      } else {
        state.stage1Text = updateTimingSentenceInText($('stage1Editor').value, true, targetBenLang, state);
        $('stage1Editor').value = state.stage1Text;
      }
      if (isUntouchedDefaultStage2($('stage2Editor').value, state)) {
        state.stage2Text = buildDefaultStage2(targetBenLang, state);
        $('stage2Editor').value = state.stage2Text;
      } else {
        state.stage2Text = updateTimingSentenceInText($('stage2Editor').value, false, targetBenLang, state);
        $('stage2Editor').value = state.stage2Text;
      }
      await saveConfigOnly();
      renderUI();
    });

    $('btnResetLangDefault').addEventListener('click', () => {
      collectFormValues();
      const targetLang = getEffectiveBenLang();
      const currentVal = $('stage2Editor').value.trim();
      if (!currentVal || isUntouchedDefaultStage2(currentVal, state) || confirm(t('confirmReplaceLetter'))) {
        state.stage1Text = buildDefaultStage1(targetLang, state);
        state.stage2Text = buildDefaultStage2(targetLang, state);
        $('stage1Editor').value = state.stage1Text;
        $('stage2Editor').value = state.stage2Text;
        showToast(t('toastTemplateReplaced'));
      }
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });

    document.querySelectorAll('[data-goto-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-goto-tab')));
    });

    $('btnConfirmNow').addEventListener('click', () => confirmAliveCheckin('Lifesign-Watcher App'));
    $('btnModalConfirmOk').addEventListener('click', () => confirmAliveCheckin('Pop-up OK'));
    $('btnModalSnooze').addEventListener('click', () => closeCheckinModal());

    // Ontsleutelcode genereren & Kaartje tonen/afdrukken
    $('btnGenerateCode').addEventListener('click', () => {
      state.unlockCode = generateReadableUnlockCode();
      $('unlockCodeInput').value = state.unlockCode;
    });

    $('btnShowUnlockCard').addEventListener('click', () => {
      collectFormValues();
      $('cardOwnerVal').textContent = state.ownerName || '-';
      $('cardBenVal').textContent = getNamesForRecipients(state.stage2Recipients) || '-';
      $('cardCodeVal').textContent = state.unlockCode;
      $('unlockCardModal').classList.add('open');
    });

    $('btnCloseCardModal').addEventListener('click', () => {
      $('unlockCardModal').classList.remove('open');
    });

    $('btnPrintCardNow').addEventListener('click', async () => {
      if (isCapacitor && CapPlugins.Share) {
        await CapPlugins.Share.share({
          title: t('cardPrintTitle'),
          text: `${t('cardPrintTitle')}\n${t('cardPrintOwner')} ${state.ownerName || '-'}\n${t('cardPrintCodeLbl')} ${state.unlockCode}\n\n${t('cardPrintHow')}`
        });
      } else {
        window.print();
      }
    });

    // v2.0: Voorbeeld Persoonlijk Testament & Ondertekende Brief inladen
    if ($('btnOpenWillExample')) {
      $('btnOpenWillExample').addEventListener('click', () => {
        collectFormValues();
        const locale = (I18N[getEffectiveBenLang()] && I18N[getEffectiveBenLang()].locale) || 'nl-BE';
        const todayStr = new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
        $('willTemplateEditor').value = bt('willSampleBody', {
          owner: state.ownerName || '[Naam / Name]',
          ben: getNamesForRecipients(state.stage2Recipients) || '[Begunstigde / Beneficiary]',
          date: todayStr
        });
        $('willTemplateModal').classList.add('open');
      });
    }

    if ($('btnCloseWillModal')) {
      $('btnCloseWillModal').addEventListener('click', () => {
        $('willTemplateModal').classList.remove('open');
      });
    }
    if ($('willTemplateModal')) {
      $('willTemplateModal').addEventListener('click', (e) => {
        if (e.target === $('willTemplateModal')) $('willTemplateModal').classList.remove('open');
      });
    }

    if ($('btnInsertWillIntoLetter')) {
      $('btnInsertWillIntoLetter').addEventListener('click', () => {
        const val = ($('willTemplateEditor').value || '').trim();
        if (val) {
          const ed = $('stage2Editor');
          ed.value = ed.value.trimEnd() + '\n\n' + val + '\n';
          state.stage2Text = ed.value;
          showToast(t('toastChipAdded'));
        }
        $('willTemplateModal').classList.remove('open');
      });
    }

    if ($('btnPrintWillTemplate')) {
      $('btnPrintWillTemplate').addEventListener('click', async () => {
        const val = $('willTemplateEditor').value || '';
        if (isCapacitor && CapPlugins.Share) {
          await CapPlugins.Share.share({ title: t('willModalTitle'), text: val });
          return;
        }
        const w = window.open('', '_blank');
        if (w) {
          w.document.open();
          w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Lifesign-Watcher</title></head><body style="font-family:Georgia,serif;max-width:680px;margin:36px auto;padding:24px;white-space:pre-wrap;line-height:1.75;font-size:15px;color:#111;"></body></html>');
          w.document.close();
          w.document.body.textContent = val;
          w.focus();
          w.print();
        } else {
          window.print();
        }
      });
    }

    if ($('btnLoadSignedDoc') && $('signedDocFileInput')) {
      $('btnLoadSignedDoc').addEventListener('click', () => {
        $('signedDocFileInput').value = '';
        $('signedDocFileInput').click();
      });

      $('signedDocFileInput').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const fname = String(file.name || 'document');
        const mime = String(file.type || '').toLowerCase();

        // 1. Tekstbestand (.txt) -> rechtstreeks inladen in de brief-editor
        if (mime === 'text/plain' || /\.txt$/i.test(fname)) {
          try {
            const txt = await readFileAsText(file);
            if (txt.trim()) {
              const append = confirm(t('confirmImportTxt', { name: fname }));
              const ed = $('stage2Editor');
              ed.value = append ? (ed.value.trimEnd() + '\n\n' + txt.trim() + '\n') : txt;
              state.stage2Text = ed.value;
              await saveConfigOnly();
              showToast(t('toastTxtImported'));
            }
          } catch (err) {
            showToast(err.message);
          }
          return;
        }

        // 2. Foto / Scan (JPG, PNG, WEBP, Camera) -> automatisch scherp schalen & comprimeren
        if (mime.indexOf('image/') === 0 || /\.(jpe?g|png|webp|bmp)$/i.test(fname)) {
          try {
            const compressed = await compressImageFileToDataUrl(file, 1600, 550 * 1024);
            const cleanBase = fname.replace(/\.[^.]+$/, '');
            state.signedAttachment = {
              name: cleanBase + '.jpg',
              mimeType: compressed.mimeType,
              dataUrl: compressed.dataUrl,
              sizeBytes: compressed.sizeBytes
            };
            await saveConfigOnly();
            renderSignedDocCard();
            showToast(t('toastSignedDocAdded', { name: state.signedAttachment.name }));
          } catch (err) {
            showToast(err.message);
          }
          return;
        }

        // 3. PDF-bestand (tot 600 KB)
        if (mime === 'application/pdf' || /\.pdf$/i.test(fname)) {
          const maxPdfBytes = 600 * 1024;
          if (file.size > maxPdfBytes) {
            const sizeKb = Math.round(file.size / 1024);
            alert(t('errPdfTooLarge', { size: sizeKb }));
            return;
          }
          try {
            const dataUrl = await readFileAsDataUrl(file);
            state.signedAttachment = {
              name: fname,
              mimeType: 'application/pdf',
              dataUrl: dataUrl,
              sizeBytes: file.size
            };
            await saveConfigOnly();
            renderSignedDocCard();
            showToast(t('toastSignedDocAdded', { name: fname }));
          } catch (err) {
            showToast(err.message);
          }
          return;
        }

        showToast(t('errUnsupportedFile'));
      });
    }

    if ($('btnViewSignedDoc')) {
      $('btnViewSignedDoc').addEventListener('click', () => {
        const att = state.signedAttachment;
        if (!att || !att.dataUrl) return;
        const commaIdx = att.dataUrl.indexOf(',');
        if (commaIdx === -1) return;
        try {
          const bstr = atob(att.dataUrl.slice(commaIdx + 1));
          const bytes = new Uint8Array(bstr.length);
          for (let i = 0; i < bstr.length; i++) bytes[i] = bstr.charCodeAt(i);
          const blob = new Blob([bytes], { type: att.mimeType || 'application/octet-stream' });
          const blobUrl = URL.createObjectURL(blob);
          const win = window.open(blobUrl, '_blank');
          if (!win) {
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = att.name || 'ondertekend_document';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }
          setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
        } catch (_) {}
      });
    }

    if ($('btnRemoveSignedDoc')) {
      $('btnRemoveSignedDoc').addEventListener('click', async () => {
        state.signedAttachment = null;
        await saveConfigOnly();
        renderSignedDocCard();
        showToast(t('toastSignedDocRemoved'));
      });
    }

    // Map kiezen & openen
    $('btnPickFolder').addEventListener('click', async () => {
      if (isElectron) {
        const picked = await window.electronAPI.pickFolder(state.folderPath);
        if (picked) {
          state.folderPath = picked;
          const existing = await window.electronAPI.loadVaultFiles(picked);
          if (existing && existing.exists && existing.stage2Text) {
            state.stage2Text = existing.stage2Text;
            if (existing.stage1Text) state.stage1Text = existing.stage1Text;
            if (existing.statusObj) state.status = Object.assign({}, state.status, existing.statusObj);
            populateFormFields();
            showToast(t('toastFolderLoaded'));
          } else {
            await persistFilesToVault(false);
            showToast(t('toastFolderSet', { path: picked }));
          }
          renderUI();
        }
      } else if (isCapacitor) {
        const customSub = prompt(
          t('folderDialogTitle'),
          state.folderPath.replace(/^Documents\//, '') || 'LifeSign_Kluis'
        );
        if (customSub) {
          state.folderPath = 'Documents/' + customSub.replace(/[^a-zA-Z0-9_-]/g, '_');
          await persistFilesToVault(false);
          renderUI();
          showToast(t('toastFolderSet', { path: state.folderPath }));
        }
      }
    });

    const openFolderHandler = async () => {
      if (isElectron) {
        await persistFilesToVault(false);
        await window.electronAPI.openFolder(state.folderPath);
      } else if (isCapacitor) {
        await persistFilesToVault(false);
        showToast(t('toastAndroidFolderInfo', { folder: state.folderPath.replace(/^Documents\//, '') }));
      } else {
        collectFormValues();
        await persistFilesToVault(false);
        const readableHtml = buildFormattedLetterHtml(state.stage2Text, state.ownerName, state.signedAttachment);
        const fileName = 'Lifesign_Mijn_Brief.html';
        try {
          const fileObj = new File([readableHtml], fileName, { type: 'text/html' });
          if (isIosBrowser && navigator.canShare && navigator.canShare({ files: [fileObj] })) {
            await navigator.share({ files: [fileObj], title: 'Lifesign-Watcher' });
            return;
          }
        } catch (_) {}
        const blob = new Blob([readableHtml], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        showToast(t('toastWebCopyDownloaded'));
      }
    };
    $('btnOpenFolder').addEventListener('click', openFolderHandler);
    $('btnDashOpenFolder').addEventListener('click', openFolderHandler);

    $('btnExportShare').addEventListener('click', async () => {
      collectFormValues();
      await persistFilesToVault(false);
      if (isCapacitor && CapPlugins.Share && CapPlugins.Filesystem) {
        try {
          const subDir = state.folderPath.replace(/^Documents\//, '') || 'LifeSign_Kluis';
          const uriRes = await CapPlugins.Filesystem.getUri({
            path: `${subDir}/nalatenschap_versleuteld.html`,
            directory: 'DOCUMENTS'
          });
          await CapPlugins.Share.share({ title: 'Lifesign-Watcher', url: uriRes.uri });
        } catch (e) {
          showToast(e.message);
        }
      }
    });

    document.querySelectorAll('[data-template]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.getAttribute('data-template');
        const langDict = I18N[getEffectiveBenLang()] || I18N.nl;
        const snippet = langDict.templates && langDict.templates[key];
        if (!snippet) return;
        const editor = $('stage2Editor');
        editor.value = editor.value.trimEnd() + '\n' + snippet;
        editor.focus();
        editor.scrollTop = editor.scrollHeight;
        showToast(t('toastChipAdded'));
      });
    });

    $('btnSaveLetter').addEventListener('click', async () => {
      collectFormValues();
      const res = await persistFilesToVault(true);
      if (res) {
        const locale = (I18N[getAppLang()] && I18N[getAppLang()].locale) || 'nl-BE';
        const nowStr = new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
        $('saveLetterFeedback').textContent = t('savedAtFeedback', { time: nowStr });
        renderUI();
        if (res === 'cloud_ok') {
          showToast(t('toastCloudSynced'));
        } else if (res === 'cloud_err') {
          showToast(t('toastCloudError'));
        } else {
          showToast(t('toastLetterSaved'));
        }
      }
    });

    const onLiveScheduleChange = () => {
      updateFrequencyFieldsVisibility();
      updateStage2Visibility();
      collectFormValues();
      if ($('stage2Days')) $('stage2Days').value = state.stage2Days;
      syncLettersToCurrentSchedule();
      renderUI();
    };

    [
      'checkInFrequency',
      'checkInWeekday',
      'checkInDay',
      'checkInTime',
      'dailyTime1',
      'dailyTime2',
      'enableDailyTime3',
      'dailyTime3',
      'enableStage1',
      'stage1Days',
      'stage2Days'
    ].forEach((fieldId) => {
      const el = $(fieldId);
      if (el) {
        el.addEventListener('change', onLiveScheduleChange);
      }
    });

    if ($('btnAddStage1Rec')) {
      $('btnAddStage1Rec').addEventListener('click', () => {
        ensureRecipientsMigrated();
        state.stage1Recipients.push({ name: '', email: '' });
        renderRecipientRows(1);
      });
    }
    if ($('btnAddStage2Rec')) {
      $('btnAddStage2Rec').addEventListener('click', () => {
        ensureRecipientsMigrated();
        state.stage2Recipients.push({ name: '', email: '' });
        renderRecipientRows(2);
      });
    }
    if ($('btnCopyS1ToS2')) {
      $('btnCopyS1ToS2').addEventListener('click', () => {
        ensureRecipientsMigrated();
        state.stage2Recipients = state.stage1Recipients.map((r) => ({
          name: String((r && r.name) || '').trim(),
          email: String((r && r.email) || '').trim()
        }));
        if (state.stage2Recipients.length === 0) {
          state.stage2Recipients = [{ name: '', email: '' }];
        }
        syncLegacyBeneficiaryFields();
        renderRecipientRows(2);
        showToast(t('toastCopiedS1ToS2'));
      });
    }

    if ($('enableGpsInStage1')) {
      $('enableGpsInStage1').addEventListener('change', async () => {
        state.enableGpsInStage1 = $('enableGpsInStage1').checked;
        if (!state.enableGpsInStage1) {
          syncAndroidBackgroundGpsService();
        }
        renderGpsStatusUI();
        await saveConfigOnly();
        if (state.enableGpsInStage1 && !isElectron) {
          await captureAndUploadGpsLocation(false);
        }
      });
    }
    if ($('enableAndroidBgGps')) {
      $('enableAndroidBgGps').addEventListener('change', async () => {
        state.enableAndroidBgGps = $('enableAndroidBgGps').checked;
        await saveConfigOnly();
        syncAndroidBackgroundGpsService();
        if (state.enableAndroidBgGps && state.enableGpsInStage1) {
          await captureAndUploadGpsLocation(false);
        }
      });
    }
    if ($('btnTestGpsNow')) {
      $('btnTestGpsNow').addEventListener('click', async () => {
        await captureAndUploadGpsLocation(false);
      });
    }

    $('enableLowBatteryPopup').addEventListener('change', updateLowBatteryVisibility);
    $('btnSaveSchedule').addEventListener('click', async () => {
      collectFormValues();
      syncAndroidBackgroundGpsService();
      const badS1 = findInvalidEmailInRecipients(state.stage1Recipients);
      if (badS1) {
        alert(t('errInvalidEmailFmt', { email: badS1 }));
        return;
      }
      const badS2 = findInvalidEmailInRecipients(state.stage2Recipients);
      if (badS2) {
        alert(t('errInvalidEmailFmt', { email: badS2 }));
        return;
      }
      if (state.ownerEmail && !isValidSingleEmail(state.ownerEmail)) {
        alert(t('errInvalidEmailFmt', { email: state.ownerEmail }));
        return;
      }
      if ($('stage2Days')) $('stage2Days').value = state.stage2Days;
      syncLettersToCurrentSchedule();
      state.status.nextDueDate = computeNextScheduleDue(new Date(), state, false).toISOString();
      state.status.popupShownForDue = '';
      const res = await persistFilesToVault(true);
      if (isCapacitor) {
        await scheduleAndroidNotifications();
      }
      renderUI();
      showToast(res === 'cloud_ok' ? t('toastCloudSynced') : t('toastScheduleSaved'));
    });

    $('btnSaveAdmin').addEventListener('click', async () => {
      collectFormValues();
      $('devicePairCode').value = `${state.vaultId}:${state.authKey}`;
      // Controleer eerst of deze koppelcode al een bestaande kluis van het hoofdtoestel in de Cloud-Wachter heeft
      // (zodat een 2de toestel nooit per ongeluk de brief van het hoofdtoestel overschrijft!)
      let ok = false;
      if (getCleanCloudUrl()) {
        const statusRes = await callCloudWatcher('/api/status');
        if (statusRes && statusRes.ok && statusRes.data && statusRes.data.ok && statusRes.data.status) {
          state.status = Object.assign({}, state.status, statusRes.data.status, { popupShownForDue: '' });
          await persistFilesToVault(false);
          if (isCapacitor) await scheduleAndroidNotifications();
          ok = true;
        } else {
          const res = await persistFilesToVault(true);
          ok = (res === 'cloud_ok');
        }
      }
      renderUI();
      showToast(ok ? t('toastCloudSynced') : t('toastCloudError'));
    });

    function showTestResultAndScroll(titleText, bodyText, alsoOpenPreviewModal = false, modalTitleText = '') {
      const area = $('testResultArea');
      area.style.display = 'block';
      $('testResultTitle').textContent = titleText;
      $('testResultBox').textContent = bodyText;

      if (alsoOpenPreviewModal) {
        $('previewModalTitle').textContent = modalTitleText || titleText;
        $('previewModalContent').textContent = bodyText;
        $('previewModal').classList.add('open');
      } else {
        area.classList.remove('highlight-flash');
        void area.offsetWidth;
        area.classList.add('highlight-flash');
        setTimeout(() => {
          area.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
      }
    }

    $('btnClosePreviewModal').addEventListener('click', () => {
      $('previewModal').classList.remove('open');
    });
    $('previewModal').addEventListener('click', (e) => {
      if (e.target === $('previewModal')) $('previewModal').classList.remove('open');
    });

    // Testen
    $('btnSimPopup').addEventListener('click', () => openCheckinModal({ simulated: true }));
    $('btnSimLowBatt').addEventListener('click', () => {
      collectFormValues();
      const testPct = Math.max((Number(state.lowBatteryThreshold) || 10) - 2, 1);
      openCheckinModal({ simulated: true, lowBatteryPct: testPct });
    });

    $('btnPreviewStage1').addEventListener('click', () => {
      collectFormValues();
      syncLettersToCurrentSchedule();
      const ownerLbl = state.ownerName || 'Lifesign-Watcher';
      const s1To = getCleanEmailsForRecipients(state.stage1Recipients).join(', ') || '-';
      const content =
        `TO: ${s1To}\n` +
        `SUBJECT: ${bt('mailStage1Subject', { owner: ownerLbl })}\n` +
        `--------------------------------------------------\n` +
        state.stage1Text +
        buildStage1GpsTextAppend();
      showTestResultAndScroll(t('lblTestResult'), content, true, t('previewModalHeading1'));
    });

    $('btnPreviewStage2').addEventListener('click', async () => {
      collectFormValues();
      syncLettersToCurrentSchedule();
      await persistFilesToVault(false);
      let diskText = state.stage2Text;
      if (isElectron) {
        const v = await window.electronAPI.loadVaultFiles(state.folderPath);
        if (v && v.stage2Text) diskText = v.stage2Text;
      }
      const ownerLbl = state.ownerName || 'Lifesign-Watcher';
      const s2To = getCleanEmailsForRecipients(state.stage2Recipients).join(', ') || '-';
      const signedLine = (state.signedAttachment && state.signedAttachment.name)
        ? `SIGNED DOCUMENT: ${state.signedAttachment.name} (${Math.max(1, Math.round((state.signedAttachment.sizeBytes || 0) / 1024))} KB, AES-256)\n`
        : '';
      const content =
        `ATTACHMENT: LifeSign_Dossier.html (AES-256 Zero-Knowledge)\n` +
        signedLine +
        `FOLDER: ${state.folderPath}\n` +
        `TO: ${s2To}\n` +
        `SUBJECT: ${bt('mailStage2Subject', { owner: ownerLbl })}\n` +
        `--------------------------------------------------\n` +
        diskText;
      showTestResultAndScroll(`${t('lblTestResult')} (${state.folderPath})`, content, true, t('previewModalHeading2'));
    });

    $('btnSendTestStage1').addEventListener('click', async () => {
      const toSelf = $('testSendToSelf').checked;
      const res = await sendCloudTestEmail(1, toSelf);
      showTestResultAndScroll(res.ok ? '✔ OK' : '⚠ Info', res.message, false);
      showToast(res.message);
    });

    $('btnSendTestStage2').addEventListener('click', async () => {
      const toSelf = $('testSendToSelf').checked;
      const res = await sendCloudTestEmail(2, toSelf);
      showTestResultAndScroll(res.ok ? '✔ OK' : '⚠ Info', res.message, false);
      showToast(res.message);
    });

    // Over / About Lifesign-Watcher pop-up
    $('btnOpenAbout').addEventListener('click', () => {
      $('aboutModal').classList.add('open');
    });
    $('btnCloseAbout').addEventListener('click', () => {
      $('aboutModal').classList.remove('open');
    });
    $('aboutModal').addEventListener('click', (e) => {
      if (e.target === $('aboutModal')) $('aboutModal').classList.remove('open');
    });

    if (isElectron) {
      window.electronAPI.onTriggerCheckinPopup((data) => {
        openCheckinModal(Boolean(data && data.simulated));
      });
      window.electronAPI.onQuickConfirmCheckin(() => {
        confirmAliveCheckin('macOS Menu');
      });
      if (window.electronAPI.onOpenAboutModal) {
        window.electronAPI.onOpenAboutModal(() => {
          $('aboutModal').classList.add('open');
        });
      }
    }

    if (isCapacitor && CapPlugins.LocalNotifications) {
      CapPlugins.LocalNotifications.addListener('localNotificationActionPerformed', (evt) => {
        if (CapPlugins.LocalNotifications.removeAllDeliveredNotifications) {
          CapPlugins.LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
        }
        // Als gebruiker zojuist al op OK klikte en de volgende datum al in de toekomst ligt, niet opnieuw openen
        if (Date.now() - lastConfirmActionTs < 10000) return;
        const notifId = evt && evt.notification && Number(evt.notification.id);
        const due = new Date(state.status && state.status.nextDueDate);
        if (notifId !== 302 && !isNaN(due.getTime()) && Date.now() < due.getTime() - 30000) {
          return;
        }
        openCheckinModal({ simulated: false, fromNotificationTap: true });
      });
    }
  }

  function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === tabId);
    });
  }

  async function init() {
    await loadAllConfigAndFiles();
    syncLettersToCurrentSchedule();
    populateFormFields();
    bindEvents();
    renderUI();

    if ($('iosInstallBanner')) {
      if (isIosBrowser && !isStandalonePwa && localStorage.getItem('lifesign_hide_ios_tip') !== '1') {
        $('iosInstallBanner').style.display = 'flex';
      }
      if ($('btnDismissIosBanner')) {
        $('btnDismissIosBanner').addEventListener('click', () => {
          $('iosInstallBanner').style.display = 'none';
          try { localStorage.setItem('lifesign_hide_ios_tip', '1'); } catch (_) {}
        });
      }
    }

    if (!isElectron && !isCapacitor && 'serviceWorker' in navigator && /^https?:/i.test(window.location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Haal eerst de nieuwste OK-status uit de Cloud-Wachter op vóór we controleren of er een pop-up moet verschijnen!
    syncAndroidBackgroundGpsService();
    if (!isElectron && state.enableGpsInStage1) {
      captureAndUploadGpsLocation(true).catch(() => {});
    }
    await pullRemoteStatusIfNewer(true);
    await checkScheduleTick();

    setInterval(checkScheduleTick, 30 * 1000);
    setInterval(() => { pullRemoteStatusIfNewer(false); }, 3 * 60 * 1000);
    window.addEventListener('focus', () => {
      pullRemoteStatusIfNewer(false);
      if (!isElectron && state.enableGpsInStage1) captureAndUploadGpsLocation(true).catch(() => {});
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        pullRemoteStatusIfNewer(false);
        renderGpsStatusUI();
        if (!isElectron && state.enableGpsInStage1) captureAndUploadGpsLocation(true).catch(() => {});
      }
    });
    initBatteryWatcher();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
