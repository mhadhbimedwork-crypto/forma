// Agente: sito-vivo. Controlla che l'app pubblicata risponda e sia all'ultima versione (nessun token, solo richieste pubbliche).
const c = require('./comune');
const base = process.env.SITO_URL || 'https://mhadhbimedwork-crypto.github.io/forma/';
(async () => {
  const mio = JSON.parse(c.leggi('version.json'));
  for (const f of ['', 'version.json', 'sw.js', 'app.js']) {
    try {
      const r = await fetch(base + f + '?c=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) { c.segnala('sito-vivo', 'alta', `${f || 'index'}: risposta ${r.status}`); continue; }
      if (f === 'version.json') { const v = await r.json(); if (v.build < mio.build) c.segnala('sito-vivo', 'media', `online build ${v.build}, repository build ${mio.build}: pubblicazione in ritardo o ferma`); }
    } catch (e) { c.segnala('sito-vivo', 'alta', `${f || 'index'}: non raggiungibile (${e.message})`); }
  }
  console.log('sito controllato:', base); c.salva();
})();
