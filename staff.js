/* FORGIA / THE LIFTING ZONE – schermate di: storico dolori, export/import Excel e CSV, accesso, area allenatore e area sviluppatore.
   Caricato prima di app.js; app.js lo collega passandogli le sue funzioni (F.mountExtras). */
(function (F) {
  'use strict';
  const DAY = 864e5, T = s => new Date(s + 'T00:00:00').getTime();
  F.mountExtras = function (c) {
    const { esc, ui, fmt, toast } = c, A = F.Account, views = {}, acts = {}, X = { views, acts };
    const S = () => c.S(), P = () => c.P();
    const chipCls = st => st === 'up' ? 'danger' : st === 'new' ? 'warn' : st === 'down' || st === 'clear' ? 'ok' : '';
    const tr = d => d ? new Date(d + 'T00:00:00').toLocaleDateString((window.LOC || 'it-IT'), { day: 'numeric', month: 'short' }) : '';
    const arrow = st => ({ up: '▲', down: '▼', clear: '✓', new: '●', flat: '■' }[st] || '');
    const staffMode = () => A.enabled ? A.staff() : !!S().settings.staffMode;
    const devMode = () => A.enabled ? A.isAdmin() : !!S().settings.devMode;
    X.showClients = staffMode; X.showDev = devMode;
    X.forms = ['loginForm', 'pwForm', 'newClientForm', 'assignForm', 'mfaForm', 'newGymForm', 'setupForm', 'linkForm'];
    X.tabs = I => {
      if (!staffMode()) return [];
      if (!A.enabled) return [['clients', 'Clienti', I.user]];
      const r = A.me.role, t = []; if (r === 'admin') t.push(['gyms', 'Palestre', I.chart]); if (r === 'admin') t.push(['agents', 'Agenti', I.plan]); t.push(['clients', 'Clienti', I.user]); if (r === 'head' || r === 'admin') t.push(['team', 'Team', I.plan]); if (A.isNutri()) t.push(['nutri', 'Nutrizione', I.plan]); return t;
    };
    X.homeTab = () => (A.enabled && A.me && A.me.role === 'admin' ? 'gyms' : 'clients');

    /* ---------- storico dolori ---------- */
    function spark(days, today) {
      if (!days.length) return '';
      const W = 130, H = 30, t0 = T(days[0].date), t1 = Math.max(T(today), T(days[days.length - 1].date), t0 + DAY), X0 = d => 3 + (T(d) - t0) / (t1 - t0) * (W - 6), Y = l => H - 3 - l / 10 * (H - 6);
      const pts = [`M${X0(days[0].date).toFixed(1)} ${Y(days[0].level).toFixed(1)}`];
      days.forEach((e, i) => { if (i) { pts.push(`L${X0(e.date).toFixed(1)} ${Y(days[i - 1].level).toFixed(1)}`); pts.push(`L${X0(e.date).toFixed(1)} ${Y(e.level).toFixed(1)}`); } });
      pts.push(`L${X0(today).toFixed(1)} ${Y(days[days.length - 1].level).toFixed(1)}`);
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Andamento del dolore" style="flex:none"><line x1="3" y1="${H - 3}" x2="${W - 3}" y2="${H - 3}" stroke="var(--line)"/><path d="${pts.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/></svg>`;
    };
    function painChart(h, today) {
      const pts = []; h.days.forEach(e => pts.push({ x: e.date, y: e.level })); pts.push({ x: today, y: h.days[h.days.length - 1].level });
      const uniq = pts.filter((p, i) => !i || p.x !== pts[i - 1].x);
      return uniq.length >= 2 ? c.lineChart(uniq, '/10') : '';
    }
    /** Cronologia dei dolori: stato, variazione, durata e date di ogni cambiamento (compresi gli azzeramenti). */
    X.painHistoryCard = function (p, opt) {
      opt = opt || {}; const today = F.todayISO(), hs = F.painHistory(p, today);
      if (!hs.length) return `<div class="card"><h2>Storico dolori</h2><p class="mute small">Ogni volta che segnali o cambi un dolore l'app registra data e livello, così vedi quando aumenta, quando cala e quando sparisce.</p></div>`;
      return `<div class="card"><h2>Storico dolori</h2><p class="mute small" style="margin-top:0">Registrato con data e livello (0-10) a ogni modifica.</p>
        ${hs.map(h => `<details style="border-top:1px solid var(--line);padding:8px 0"><summary style="cursor:pointer;list-style:none"><div class="row" style="gap:8px"><div class="grow"><b>${esc(h.label)}</b>
          <div class="small mute">${h.level > 0 ? `${h.level}/10 · da ${h.daysActive} giorn${h.daysActive === 1 ? 'o' : 'i'} (dal ${tr(h.openSince)})` : `Azzerato${h.clearedOn ? ' il ' + tr(h.clearedOn) : ''} · durato ${h.daysActive} giorn${h.daysActive === 1 ? 'o' : 'i'}`} · picco ${h.peak}/10${h.level > 0 && h.delta7 ? ` · ${h.delta7 > 0 ? '+' : ''}${h.delta7} negli ultimi 7 giorni` : ''}</div></div>
          ${spark(h.days, today)}<span class="chip ${chipCls(h.status)}">${arrow(h.status)} ${esc(h.statusLabel)}</span></div></summary>
          ${painChart(h, today)}
          <table class="sets" style="text-align:left;margin-top:6px"><thead><tr><th style="text-align:left">Data</th><th>Da</th><th>A</th><th style="text-align:left">Evento</th></tr></thead><tbody>${h.changes.slice().reverse().map(ch => { const ss = F.sessionsOn(p, ch.date); return `<tr><td style="text-align:left">${tr(ch.date)}</td><td>${ch.from}</td><td><b>${ch.to}</b></td><td style="text-align:left">${{ new: 'Nuovo dolore', up: 'Aumento', down: 'Calo', clear: 'Azzerato' }[ch.kind]}${ss.length ? `<div class="small mute">dopo: ${esc(ss.map(s => s.dayName).join(', '))}</div>` : ''}</td></tr>`; }).join('')}</tbody></table></details>`).join('')}</div>`;
    };

    /* ---------- export / import ---------- */
    async function deliver(blob, filename) {
      if (F.isNative()) {
        try {
          const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
          const FS = Capacitor.Plugins.Filesystem, path = 'FORGIA-Export/' + filename; await FS.writeFile({ path, data: b64, directory: 'CACHE', recursive: true });
          await Capacitor.Plugins.Share.share({ title: filename, files: [(await FS.getUri({ path, directory: 'CACHE' })).uri], dialogTitle: 'Salva o invia il file' }); return;
        } catch (e) { /* ripiega sul download */ }
      }
      F.saveBlob(blob, filename);
    }
    const stamp = () => F.todayISO();
    async function exportXlsx(list, base) { await deliver(F.xlsxBuild(F.datasets(list)), `${base}_${stamp()}.xlsx`); toast('File Excel pronto'); }
    function exportCsv(list, base) { F.download(F.datasets(list).map(s => ({ path: `${base}_${s.name}_${stamp()}.csv`, mime: 'text/csv', text: F.csvBuild(s) }))); toast('CSV scaricati: uno per ogni foglio'); }
    async function importFile(file, targets, defaultName) {
      let sheets; try { sheets = await F.readTableFile(file); } catch (e) { return toast('Import non riuscito: ' + e.message); }
      const dry = F.importTables(sheets, JSON.parse(JSON.stringify(targets)), { defaultName });
      if (!dry.sheets.length) return toast('Nessun foglio riconosciuto: usa i file esportati da questa app');
      if (!dry.sessions && !dry.pain && !dry.weights && !dry.measures) return toast(dry.unknown.length ? 'Nessun dato importato: clienti non trovati (' + dry.unknown.slice(0, 3).join(', ') + '). Il nome nel file deve essere uguale a quello del profilo.' : 'Nessun dato nuovo: è già tutto presente.');
      const msg = `Dal file (${dry.sheets.join(', ')}) verranno aggiunti:\n• ${dry.sessions} sedute (${dry.sets} serie)\n• ${dry.pain} registrazioni di dolore\n• ${dry.weights} pesi · ${dry.measures} misure\nSaltate ${dry.skipped} righe (duplicate o non valide)${dry.unknown.length ? '\nClienti non trovati: ' + dry.unknown.slice(0, 5).join(', ') : ''}.\nI dati esistenti non vengono cancellati. Procedere?`;
      if (!confirm(msg)) return;
      F.importTables(sheets, targets, { defaultName }); c.save(); c.afterImport && c.afterImport(); c.render(); toast('Importazione completata');
    }
    /** Scheda "Excel e CSV" per il profilo in uso (cliente: solo i suoi dati). */
    X.dataCard = function (p) {
      return `<div class="card"><h2>Excel e CSV dei tuoi dati</h2><p class="mute small" style="margin-top:0">Un file ordinato con fogli separati: sedute (serie, kg, ripetizioni, RPE, volume, 1RM stimato), riepilogo per seduta, progressi per esercizio, volume per muscolo, dolori (registro e andamento), peso, misure e schede.</p>
        <div class="row wrap"><button class="sm primary" data-act="xlsxMine">Scarica Excel</button><button class="sm" data-act="csvMine">Scarica CSV</button>
        <label class="btn sm" style="margin:0;display:inline-flex;align-items:center">Importa Excel/CSV<input type="file" id="impTab" accept=".xlsx,.csv" hidden></label></div>
        <p class="mute small">L'importazione aggiunge i dati senza cancellare quelli esistenti e senza duplicare le righe già presenti.${A.enabled ? ' Vedi e scarichi solo i dati del tuo profilo.' : ''}</p></div>`;
    };
    acts.xlsxMine = () => exportXlsx([P()], F.safeName(P().name));
    acts.csvMine = () => exportCsv([P()], F.safeName(P().name));

    /* ---------- accesso (versione con server) ---------- */
    views.login = function () {
      if (ui.setupAvail === undefined) { ui.setupAvail = false; A.bootstrapStatus().then(v => { ui.setupAvail = v; if (v) c.render(); }).catch(() => { }); }
      if (ui.setupOpen) return `<div class="card hero"><h1>Prima configurazione</h1><p>Crea l'amministratore. Scegli tu nome, cognome e password. Il codice di installazione ti è stato dato da chi ha installato il server e vale una sola volta.</p></div>
        <form class="card" id="setupForm" autocomplete="off"><label for="su_n">Nome</label><input id="su_n" name="name" autocomplete="given-name" required value="${esc(ui.lgN || '')}">
        <label for="su_s">Cognome</label><input id="su_s" name="surname" autocomplete="family-name" required value="${esc(ui.lgS || '')}">
        <label for="su_p">Password (almeno 10 caratteri)</label><input id="su_p" name="password" type="password" autocomplete="new-password" minlength="10" required>
        <label for="su_p2">Ripeti la password</label><input id="su_p2" name="password2" type="password" autocomplete="new-password" minlength="10" required>
        <label for="su_c">Codice di installazione</label><input id="su_c" name="code" autocomplete="off" autocapitalize="characters" required placeholder="XXXX-XXXX-XXXX">
        ${ui.authErr ? `<div class="msg danger small" style="margin-top:8px">${esc(ui.authErr)}</div>` : ''}
        <button class="primary" style="margin-top:12px;width:100%" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Creazione…' : 'Crea amministratore'}</button>
        <button type="button" class="ghost" style="margin-top:8px;width:100%" data-act="setupClose">Indietro</button></form>`;
      return `<div class="card hero"><h1>${A.mode === 'admin' ? 'Console amministratore' : 'Accedi'}</h1><p>${A.mode === 'admin' ? 'Accesso riservato. Serve la verifica a due passaggi.' : 'Usa nome, cognome e password ricevuti dalla palestra.'}</p></div>
        <form class="card" id="loginForm" autocomplete="on"><label for="lg_n">Nome</label><input id="lg_n" name="name" autocomplete="given-name" required value="${esc(ui.lgN || '')}">
        <label for="lg_s">Cognome</label><input id="lg_s" name="surname" autocomplete="family-name" required value="${esc(ui.lgS || '')}">
        <label for="lg_p">Password</label><input id="lg_p" name="password" type="password" autocomplete="current-password" required>
        ${ui.authErr ? `<div class="msg danger small" style="margin-top:8px">${esc(ui.authErr)}</div>` : ''}
        <button class="primary" style="margin-top:12px;width:100%" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Accesso…' : 'Accedi'}</button>
        <p class="mute small">Non hai le credenziali? Chiedile al titolare della palestra. Puoi cambiare la password dopo il primo accesso.</p>
        <details style="margin-top:6px"><summary class="small"><b>Password dimenticata?</b></summary><p class="small mute" style="margin:8px 0 0">La password è cifrata e nessuno può leggerla, nemmeno l'amministratore. Chiedi al tuo allenatore o al titolare di reimpostarla: ti dà una password temporanea e, entrando, scegli la tua nuova. I tuoi dati restano tutti. Dopo l'accesso, in Profilo puoi attivare l'impronta per non riscriverla più.</p></details></form>${ui.setupAvail ? '<div class="card"><b>Prima volta?</b><p class="mute small">Nessun amministratore esiste ancora.</p><button class="primary" style="width:100%" data-act="setupOpen">Prima configurazione</button></div>' : ''}`;
    };
    views.newPassword = function () {
      return `<div class="card hero"><h1>Scegli la tua password</h1><p>È la prima volta che entri: imposta una password personale (almeno 8 caratteri).</p></div>
        <form class="card" id="pwForm"><label for="pw1">Nuova password</label><input id="pw1" name="pw1" type="password" autocomplete="new-password" minlength="8" required>
        <label for="pw2">Ripeti la password</label><input id="pw2" name="pw2" type="password" autocomplete="new-password" minlength="8" required>
        ${ui.authErr ? `<div class="msg danger small" style="margin-top:8px">${esc(ui.authErr)}</div>` : ''}
        <button class="primary" style="margin-top:12px;width:100%">Salva password</button></form>`;
    };
    F.CONSENT_VERSION = '1-bozza';
    views.consent = function () {
      const minor = A.me && A.me.birth && F.ageOf(A.me.birth) < 18;
      return `<div class="card hero"><h1>Consenso al trattamento dei dati</h1><p>Per usare l'app la palestra tratta i tuoi dati di allenamento e, se li inserisci, di salute (dolori, misure, peso).</p></div>
        <div class="card"><p class="small">I dati sono visibili a te, all'allenatore e al titolare della palestra, che li usano per seguire il tuo allenamento. Il gestore dell'app (amministratore) può accedervi solo per assistenza, sicurezza e manutenzione; ogni accesso è registrato. Puoi scaricarli in ogni momento e chiederne la cancellazione.</p>
        <p class="msg warn small">Testo provvisorio: va sostituito con l'informativa privacy ufficiale della palestra (versione ${esc(F.CONSENT_VERSION)}).</p>
        ${minor ? '<div class="msg danger small">Sei minorenne: il consenso deve essere dato da un genitore o tutore. Chiedi alla palestra di registrarlo.</div>' : `<label class="row" style="gap:8px"><input type="checkbox" id="cs_ok" style="width:auto"> <span class="small">Ho letto l'informativa e acconsento al trattamento dei miei dati, compresi quelli sulla salute.</span></label>
        <button class="primary" style="margin-top:10px" data-act="consentOk">Acconsento e continuo</button>`}
        <button class="ghost" style="margin-top:8px" data-act="logout">Esci</button></div>`;
    };
    acts.setupOpen = () => { ui.setupOpen = true; ui.authErr = ''; c.render(); };
    acts.setupClose = () => { ui.setupOpen = false; ui.authErr = ''; c.render(); };
    acts.logout = () => { A.signOut(); c.onSignOut(); };

    X.onSubmit = async function (form) {
      if (form.id === 'linkForm') {
        const fd = Object.fromEntries(new FormData(form).entries()); ui.linkErr = '';
        try { const row = await A.linkAccount(fd.name, fd.surname, fd.password); ui.linkOpen = false; toast('Profilo collegato: ' + row.full_name); } catch (e) { ui.linkErr = e.message; }
        c.render(); return true;
      }
      if (form.id === 'setupForm') {
        const fd = Object.fromEntries(new FormData(form).entries()); ui.lgN = fd.name; ui.lgS = fd.surname; ui.authErr = '';
        if (fd.password !== fd.password2) { ui.authErr = 'Le due password non coincidono'; c.render(); return true; }
        ui.busy = true; c.render();
        try { await A.bootstrap({ name: fd.name, surname: fd.surname, password: fd.password, code: fd.code }); await A.signIn(fd.name, fd.surname, fd.password); ui.busy = false; ui.setupOpen = false; ui.setupAvail = false; toast('Amministratore creato'); await c.onSignIn(); }
        catch (e) { ui.busy = false; ui.authErr = e.message; c.render(); }
        return true;
      }
      if (form.id === 'loginForm') {
        const fd = Object.fromEntries(new FormData(form).entries()); ui.lgN = fd.name; ui.lgS = fd.surname; ui.authErr = ''; ui.busy = true; c.render();
        try { await A.signIn(fd.name, fd.surname, fd.password); ui.busy = false; await c.onSignIn(); } catch (e) { ui.busy = false; ui.authErr = e.message; c.render(); }
        return true;
      }
      if (form.id === 'pwForm') {
        const fd = Object.fromEntries(new FormData(form).entries()); ui.authErr = '';
        if (fd.pw1 !== fd.pw2) { ui.authErr = 'Le due password non coincidono'; c.render(); return true; }
        try { await A.changePassword(fd.pw1); toast('Password aggiornata'); await c.onSignIn(); } catch (e) { ui.authErr = e.message; c.render(); } return true;
      }
      if (form.id === 'mfaForm') {
        const fd = Object.fromEntries(new FormData(form).entries());
        try { await A.mfaVerify(ui.mfa.id, fd.code); X.mfaDone(); ui.mfa = null; await c.onSignIn(); } catch (e) { ui.mfa.err = e.message; c.render(); } return true;
      }
      if (form.id === 'newGymForm') {
        const fd = Object.fromEntries(new FormData(form).entries());
        try { const r = await A.createGym({ gym_name: fd.gym, name: fd.name, surname: fd.surname, password: fd.password, birth: fd.birth || null }); ui.sub = null; ui.tab = 'gyms'; ui.admLoaded = false; toast('Palestra creata. Accesso: ' + r.username); c.render(); } catch (e) { toast('Creazione non riuscita: ' + e.message); } return true;
      }
      if (form.id === 'newClientForm') {
        const fd0 = Object.fromEntries(new FormData(form).entries());
        if (fd0.role === 'client') {
          const nm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), full = nm(fd0.name + ' ' + fd0.surname);
          if (['head', 'coach'].includes(A.me.role) && full === nm(A.me.full_name)) { toast('È il tuo nome: creo il tuo profilo atleta personale, senza altra password'); acts.ownCreate(); return true; }
          const dup = (ui.cl || []).find(p => nm(p.name) === full);
          if (dup && !confirm(dup.name + ' è già tra i clienti. Creare comunque un altro profilo con lo stesso nome?')) return true;
        }
        const fd = Object.fromEntries(new FormData(form).entries()), minor = fd.role === 'client' && fd.birth && F.ageOf(fd.birth) < 18, back = ui.sub && ui.sub.back || 'clients';
        if (minor && (!fd.guardian || !fd.guardianOk)) { toast('Per un minorenne servono nome del genitore e conferma del consenso'); return true; }
        try {
          let gym_id, coach_id; if (A.me.role === 'admin') { if (fd.role === 'client') { const co = (ui.accts || []).find(a => a.id === fd.coach); if (!co) { toast('Scegli un allenatore'); return true; } gym_id = co.gym_id; coach_id = co.id; } else gym_id = fd.gym; if (!gym_id) { toast('Scegli la palestra'); return true; } }
          if (fd.role !== 'client') { const nm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), full = nm(fd.name + ' ' + fd.surname); const dup = (ui.accts || []).find(a => a.gym_id === gym_id && a.role !== 'client' && nm(a.full_name) === full); if (dup) { toast(dup.full_name + ' esiste già in questa palestra: usa "Abilita anche come…" nell\'elenco, senza creare un nuovo account'); return true; } }
          const r = await A.createUser({ gym_id, coach_id, name: fd.name, surname: fd.surname, birth: fd.birth || null, password: fd.password, role: fd.role || 'client', modules: fd.modules || 'both', can_see_all: !!fd.canSeeAll, is_nutri: !!fd.isNutri, consent: fd.role === 'client' && (fd.consentOk || minor) ? { version: F.CONSENT_VERSION, is_minor: !!minor, guardian_name: fd.guardian || null, guardian_contact: fd.guardianContact || null } : null });
          ui.sub = null; ui.tab = back; ui.admLoaded = false; toast('Account creato: ' + r.username); await loadClients(); c.render();
        } catch (e) { toast('Creazione non riuscita: ' + e.message); } return true;
      }
      if (form.id === 'assignForm') {
        const fd = Object.fromEntries(new FormData(form).entries());
        if (!fd.title.trim() || !fd.body.trim()) { toast('Scrivi titolo e testo della scheda'); return true; }
        const r = F.parseScheda(fd.body); if (!r.days.length || !r.days.some(d => d.exercises.length)) { toast('Non riesco a leggere esercizi in questo testo'); return true; }
        { const tc = find(ui.sub.uid); if (tc && F.isMinor(tc) && !F.rmActive(tc) && (r.days.some(d => d.exercises.some(x => x.pct)) || /\b1\s*rm\b|massimal/i.test(fd.body)) && !confirm('Attenzione: ' + tc.name + ' è minorenne e il sistema massimali non è attivo. La scheda chiede massimali o percentuali di 1RM, che per lui non verranno calcolati.\n\nInviare la scheda lo stesso?')) return true; }
        if (!A.enabled) {
          const cl = find(ui.sub.uid); if (!cl) return true;
          const key = fd.title.trim().toLowerCase(), prevN = (cl.plans || []).filter(x => x.assignedLocal && (x.baseTitle || x.title).toLowerCase() === key).length;
          const pl = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: fd.title.trim() + (prevN ? ' (v' + (prevN + 1) + ')' : ''), baseTitle: fd.title.trim(), body: fd.body, assignedLocal: true, source: 'allenatore', createdAt: F.todayISO(), notes: ['Scheda assegnata dal tuo allenatore.'], days: r.days.filter(d => d.exercises.length), block: r.block, comp: r.comp || undefined };
          pl.days.forEach(d => d.exercises.forEach(x => { x.setsEarly = Math.max(2, x.sets - 1); }));
          const had = cl.plans.find(x => x.id === cl.activePlan); cl.plans.forEach(x => { if (x.offer) x.offer = false; });
          if (had) pl.offer = true; cl.plans.push(pl); if (!had) cl.activePlan = pl.id;
          c.save(); toast(prevN ? 'Scheda modificata e assegnata: versione ' + (prevN + 1) : 'Scheda assegnata a ' + cl.name); form.reset(); ui.asgDraft = null; c.render(); return true;
        }
        try { const prevN = ((ui.ph || {})[ui.sub.uid] || []).filter(m => keyT(m.title) === keyT(fd.title)).length; await A.assignPlan(ui.sub.uid, fd.title.trim(), fd.body); toast(prevN ? 'Scheda modificata e inviata: versione ' + (prevN + 1) : 'Scheda inviata al cliente'); form.reset(); ui.asgDraft = null; if (ui.ph) delete ui.ph[ui.sub.uid]; c.render(); } catch (e) { toast('Invio non riuscito: ' + e.message); } return true;
      }
      return false;
    };

    /* ---------- area allenatore ---------- */
    const lsg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lss = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
    async function loadClients() {
      try {
        ui.cl = await A.listClients(); if (A.me && A.me.role !== 'admin' && A.me.gym_id) ui.cl = ui.cl.filter(p => !p._acct || p._acct.gym_id === A.me.gym_id); ui.clErr = null; ui.clStale = null;
        try { ui.own = await A.listOwn(); } catch (e) { ui.own = ui.own || []; }
        if (F.kvSet && A.me) F.kvSet('cache.cl.' + A.me.id, { at: Date.now(), cl: ui.cl, own: ui.own || [] });
      } catch (e) {
        ui.clErr = e.message;
        if (!(ui.cl && ui.cl.length) && F.kvGet && A.me) { const k = await F.kvGet('cache.cl.' + A.me.id); if (k && k.cl) { ui.cl = k.cl; ui.own = k.own || []; ui.clStale = k.at; ui.clErr = null; } }
        else if (e.offline && ui.cl && ui.cl.length) ui.clStale = ui.clStale || Date.now();
      }
      ui.clLoaded = true;
      setTimeout(() => autoBackup(), 800);
    }
    X.clients = () => A.enabled ? (ui.cl || []) : S().profiles;
    const uidOf = p => p._uid || p.id;
    const find = id => X.clients().find(p => uidOf(p) === id);
    X.ensureClients = async function () { if (A.enabled && staffMode() && !ui.clLoaded && !ui.clBusy) { ui.clBusy = true; await loadClients(); ui.clBusy = false; c.render(); } };

    /* ---------- dashboard del cliente: schede scorrevoli di lato ---------- */
    const bar = (v, mx, col) => `<div style="height:6px;border-radius:3px;background:#0a0e14;margin-top:3px"><div style="height:6px;border-radius:3px;width:${mx ? Math.max(2, Math.round(v / mx * 100)) : 0}%;background:${col || 'var(--accent)'}"></div></div>`;
    const kv = (v, l, col) => `<div class="kpi"><b ${col ? `style="color:${col}"` : ''}>${v}</b><span>${l}</span></div>`;
    X.dashSlides = function (p) {
      const today = F.todayISO(), st = F.clientStats(p, today), out = [];
      const ss = (p.sessions || []).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.at || 0) - (b.at || 0));
      /* 1 sintesi */
      const from56 = F.isoAddDays(today, -56), wk = {}; ss.filter(s => s.date >= from56).forEach(s => { const k = F.mondayOf(s.date); wk[k] = (wk[k] || 0) + 1; });
      const weeks = []; for (let i = 7; i >= 0; i--) weeks.push(F.mondayOf(F.isoAddDays(today, -7 * i))); const wmax = Math.max(1, ...weeks.map(k => wk[k] || 0));
      out.push(['Sintesi', `<div class="grid3 k4">${kv(st.sessions7, 'sedute 7 giorni')}${kv(st.sessions28, 'sedute 4 sett.')}${kv(st.adherence + '%', 'aderenza', st.adherence < 50 && st.sessions ? 'var(--warn)' : '')}${kv(st.daysSince == null ? '–' : st.daysSince, 'giorni fermo', st.daysSince > 10 ? 'var(--warn)' : '')}</div>
        <div class="grid3 k4" style="margin-top:8px">${kv(st.sessions, 'sedute totali')}${kv(fmt(st.totalSets), 'serie totali')}${kv(fmt(st.volume28), 'kg volume 4 sett.')}${kv(st.rpe28 == null ? '–' : st.rpe28, 'RPE medio')}</div>
        <div class="small mute" style="margin:10px 0 2px">Sedute per settimana (ultime 8)</div><div style="display:flex;gap:4px;align-items:flex-end;height:48px">${weeks.map(k => `<div title="${tr(k)}: ${wk[k] || 0}" style="flex:1;background:var(--accent);height:${Math.max(3, Math.round((wk[k] || 0) / wmax * 48))}px;border-radius:2px;opacity:${wk[k] ? 1 : .25}"></div>`).join('')}</div>`]);
      /* 2 forza */
      const exs = F.exerciseStats(p).filter(o => o.bestE1).slice(0, 6), recent = F.exerciseStats(p).filter(o => o.prDate && o.prDate >= F.isoAddDays(today, -28));
      out.push(['Forza', exs.length ? `<table class="sets" style="text-align:left"><thead><tr><th style="text-align:left">Esercizio</th><th>Miglior kg</th><th>1RM stim.</th><th>Var.</th></tr></thead><tbody>${exs.map(o => `<tr><td style="text-align:left">${esc(o.name)}<div class="mute small">${o.sessions} sedute</div></td><td>${o.bestKg ? fmt(o.bestKg, 1) : '–'}</td><td>${fmt(o.bestE1, 1)}</td><td style="color:${o.change > 0 ? 'var(--ok)' : o.change < 0 ? 'var(--danger)' : 'inherit'}">${o.change == null ? '–' : (o.change > 0 ? '+' : '') + o.change + '%'}</td></tr>`).join('')}</tbody></table>
        <p class="small" style="margin:8px 0 0">${recent.length ? '<b>Record ultimi 28 giorni:</b> ' + recent.map(o => esc(o.name) + ' (' + tr(o.prDate) + ')').join(', ') : 'Nessun nuovo record negli ultimi 28 giorni.'}</p>` : '<p class="mute small">Servono sedute con peso e ripetizioni.</p>']);
      /* 3 dolori */
      const ph = st.painAll;
      out.push(['Dolori', ph.length ? ph.map(h => `<div style="padding:6px 0;border-top:1px solid var(--line)"><div class="row" style="gap:8px"><b class="grow">${esc(h.label)}</b><span class="chip ${chipCls(h.status)}">${arrow(h.status)} ${esc(h.statusLabel)}</span> <b>${h.level}/10</b></div>
        <div class="mute small">Picco ${h.peak}/10 · dal ${tr(h.first)}${h.level > 0 ? ` · ${h.daysActive} giorni attivo · ${h.delta7 > 0 ? '+' : ''}${h.delta7} negli ultimi 7 giorni` : h.clearedOn ? ` · azzerato il ${tr(h.clearedOn)}` : ''}</div>${bar(h.level, 10, h.level >= 7 ? 'var(--danger)' : h.level >= 4 ? 'var(--warn)' : 'var(--ok)')}</div>`).join('') : '<p class="mute small">Nessun dolore registrato.</p>']);
      /* 4 peso e misure */
      const ws = (p.weights || []).slice().sort((a, b) => a.date < b.date ? -1 : 1), ms = (p.measures || []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
      const mrows = ms.length > 1 ? (F.MEASURES || []).map(m => { const a = ms[0].v[m[0]], b = ms[ms.length - 1].v[m[0]]; return a && b && a !== b ? [m[1] + ' ' + (m[2] || ''), b, Math.round((b - a) * 10) / 10] : null; }).filter(Boolean).slice(0, 6) : [];
      out.push(['Peso e corpo', `<div class="grid3 k4">${kv(fmt(st.weight, 1) + ' kg', 'peso attuale')}${kv((st.weightDelta > 0 ? '+' : '') + st.weightDelta, 'kg dall\'inizio')}${kv(ws.length, 'pesate')}${kv(ms.length, 'misure prese')}</div>${ws.length > 1 ? c.lineChart(ws.map(w => ({ x: w.date, y: w.kg })), 'kg') : ''}
        ${mrows.length ? `<table class="sets" style="text-align:left;margin-top:6px"><thead><tr><th style="text-align:left">Misura</th><th>Ora</th><th>Variazione</th></tr></thead><tbody>${mrows.map(r => `<tr><td style="text-align:left">${esc(r[0])}</td><td>${r[1]}</td><td>${r[2] > 0 ? '+' : ''}${r[2]}</td></tr>`).join('')}</tbody></table>` : ''}`]);
      /* 5 muscoli */
      const w0 = F.mondayOf(today), w1 = F.mondayOf(F.isoAddDays(today, -7)), wm = F.weeklyMuscleSets(p), cur = wm.filter(x => x.week === w0), prv = wm.filter(x => x.week === w1);
      const labs = [...new Set(cur.concat(prv).map(x => x.label))], get = (arr, l) => (arr.find(x => x.label === l) || {}).sets || 0, mx = Math.max(1, ...labs.map(l => Math.max(get(cur, l), get(prv, l))));
      out.push(['Muscoli', labs.length ? `<div class="small mute">Serie ponderate: questa settimana · scorsa</div>${labs.sort((a, b) => get(cur, b) - get(cur, a)).map(l => `<div style="margin-top:6px"><div class="row small"><span class="grow">${esc(l)}</span><b>${get(cur, l)}</b><span class="mute">&nbsp;· ${get(prv, l)}</span></div>${bar(get(cur, l), mx)}</div>`).join('')}` : '<p class="mute small">Nessuna seduta nelle ultime due settimane.</p>']);
      /* 6 scheda */
      const pl = (p.plans || []).find(x => x.id === p.activePlan), given = (p.plans || []).filter(x => x.assignedLocal || x.assignedId);
      out.push(['Scheda', pl ? `<b>${esc(pl.title)}</b><div class="mute small">${pl.days.length} giorni · ${pl.days.reduce((a, d) => a + d.exercises.filter(x => !x.alt).length, 0)} esercizi · dal ${tr(pl.createdAt)}</div>
        ${pl.days.map(d => { const n = ss.filter(s => s.planId === pl.id && s.dayName === d.name).length; return `<div class="row small" style="padding:4px 0;border-top:1px solid var(--line)"><span class="grow">${esc(d.name)}</span><span class="mute">${n} sedute</span></div>`; }).join('')}
        <p class="small" style="margin:8px 0 0">${given.length ? 'Schede dell\'allenatore: <b>' + given.length + '</b> · ultima ' + tr(given[given.length - 1].createdAt) + (given.some(x => x.offer) ? ' (il cliente non l\'ha ancora attivata)' : '') : 'Nessuna scheda inviata dall\'allenatore.'}</p>` : '<p class="mute small">Nessuna scheda attiva.</p>']);
      /* 7 ultime sedute */
      out.push(['Ultime sedute', ss.length ? ss.slice(-4).reverse().map(s => { const x = F.sessionStats(s); return `<div style="padding:6px 0;border-top:1px solid var(--line)"><b>${tr(s.date)}</b> · ${esc(s.dayName)}<div class="mute small">${x.exercises} esercizi · ${x.sets} serie · ${fmt(x.volume)} kg${x.rpe ? ' · RPE ' + x.rpe : ''}</div><div class="small">${s.ex.slice(0, 4).map(e => esc(e.name)).join(', ')}${s.ex.length > 4 ? '…' : ''}</div></div>`; }).join('') : '<p class="mute small">Nessuna seduta.</p>']);
      return out;
    };
    X.dashStrip = function (p) {
      const sl = X.dashSlides(p);
      return `<div class="dashw"><div class="dtabs" role="tablist">${sl.map((x, i) => `<button class="dtab${i === 0 ? ' on' : ''}" role="tab" data-act="dashTo" data-i="${i}">${esc(x[0])}</button>`).join('')}</div>
        <div class="dashbox"><button class="dnav l" data-act="dashGo" data-d="-1" aria-label="Pagina precedente" hidden>‹</button><button class="dnav r" data-act="dashGo" data-d="1" aria-label="Pagina successiva">›</button>
        <div class="dash" tabindex="0" aria-label="Dashboard del cliente (frecce sinistra e destra per scorrere)">${sl.map(x => `<section class="dslide"><h3>${esc(x[0])}</h3>${x[1]}</section>`).join('')}</div></div></div>`;
    };
    /* navigazione con mouse, frecce e tastiera */
    const dashOf = el => el.closest('.dashw');
    const dashStep = d => { const s = d.querySelector('.dslide'); return s ? s.getBoundingClientRect().width + 10 : 300; };
    const dashSync = d => {
      const w = dashOf(d); if (!w) return; const n = d.children.length, i = Math.min(n - 1, Math.max(0, Math.round(d.scrollLeft / dashStep(d))));
      w.querySelectorAll('.dtab').forEach((b, k) => b.classList.toggle('on', k === i));
      const l = w.querySelector('.dnav.l'), r = w.querySelector('.dnav.r'); if (l) l.hidden = d.scrollLeft < 4; if (r) r.hidden = d.scrollLeft + d.clientWidth >= d.scrollWidth - 4;
      const act = w.querySelector('.dtab.on'); if (act && act.scrollIntoView) { const tb = w.querySelector('.dtabs'); tb.scrollTo({ left: act.offsetLeft - 20, behavior: 'smooth' }); }
    };
    acts.dashGo = t => { const d = dashOf(t).querySelector('.dash'); d.scrollBy({ left: +t.dataset.d * dashStep(d), behavior: 'smooth' }); };
    acts.dashTo = t => { const d = dashOf(t).querySelector('.dash'); d.scrollTo({ left: +t.dataset.i * dashStep(d), behavior: 'smooth' }); };
    document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('dash')) dashSync(e.target); }, true);
    document.addEventListener('keydown', e => { const d = e.target.closest && e.target.closest('.dash'); if (!d || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault(); d.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * dashStep(d), behavior: 'smooth' }); });
    let drag = null;
    document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; const d = e.target.closest && e.target.closest('.dash'); if (!d || e.target.closest('button,a,input,select,textarea,summary')) return; drag = { d, x: e.clientX, l: d.scrollLeft, moved: false }; });
    document.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) { drag.moved = true; drag.d.classList.add('drag'); } if (drag.moved) drag.d.scrollLeft = drag.l - dx; });
    const dragEnd = () => { if (!drag) return; const d = drag.d, moved = drag.moved; drag = null; if (moved) { d.classList.remove('drag'); d.scrollTo({ left: Math.round(d.scrollLeft / dashStep(d)) * dashStep(d), behavior: 'smooth' }); } };
    document.addEventListener('pointerup', dragEnd); document.addEventListener('pointercancel', dragEnd);
    /* ---------- corpo del cliente: recupero muscolare e dolori, con i tempi ---------- */
    X.rmCard = function (p) {
      const rows = F.rmTable(p), on = F.rmActive(p), minor = F.isMinor(p), st = F.clientStats(p), bw = st.weight, d = x => x == null ? '–' : fmt(x, 1);
      const plan = (p.plans || []).find(x => x.id === p.activePlan), usesPct = plan && plan.days.some(dd => dd.exercises.some(x => x.pct || /\b1\s*rm\b|massimal/i.test((x.note || '') + ' ' + (x.name || ''))));
      const can = A.me && ['admin', 'head', 'coach'].includes(A.me.role);
      const tog = minor && can ? `<div class="row wrap" style="gap:8px;margin:6px 0"><label style="margin:0;display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:auto" data-act="rmToggle" data-id="${esc(uidOf(p))}" ${p.rmOn ? 'checked' : ''}> Attiva i massimali per questo minorenne</label></div>` : '';
      const warn = minor && !on && usesPct ? '<div class="msg warn small"><b>Attenzione:</b> la scheda attiva chiede massimali o percentuali di 1RM, ma il sistema massimali non è attivo per questo minorenne. Attivalo qui sopra oppure cambia la scheda.</div>' : '';
      const head = `<h2>Massimali (1RM) <span class="chip ${on ? '' : 'warn'}">${on ? 'attivi' : 'non attivi'}</span></h2>`;
      const table = rows.length ? `<div style="overflow-x:auto"><table class="small" style="width:100%;border-collapse:collapse"><thead><tr class="mute"><th align="left">Esercizio</th><th>Inserito</th><th>Stimato</th><th>Ultimo</th>${bw ? '<th>× peso</th>' : ''}<th align="left">Ultima volta</th></tr></thead><tbody>${rows.map(r => `<tr style="border-top:1px solid var(--line)"><td style="padding:5px 4px">${esc(r.name)}</td><td align="center">${d(r.manual)}</td><td align="center">${d(r.est)}</td><td align="center">${d(r.last)}</td>${bw ? `<td align="center">${r.use ? fmt(r.use / bw, 2) : '–'}</td>` : ''}<td>${esc(tr(r.lastDate || ''))}</td></tr>`).join('')}</tbody></table></div><p class="mute small" style="margin:6px 0 0">«Inserito» è il massimale scritto dall'utente, «Stimato» il migliore dalle sue serie (peso × (1 + ripetizioni ÷ 30)), «Ultimo» la stima dell'ultima seduta.${on ? '' : ' Per ora sono solo stime, non da testare.'}</p>` : '<p class="mute small">Nessun dato: appena registra una seduta compaiono le stime.</p>';
      return `<div class="card">${head}${warn}${tog}${table}${on ? '' : `<details style="margin-top:6px"><summary class="small">Come si calcola</summary>${F.rmExplain(p)}</details>`}</div>`;
    };
    X.bodyCard = function (p) {
      const rec = F.recovery(p), rows = Object.keys(F.MUSCLE_LABEL).map(m => [m, rec[m]]).sort((a, b) => a[1].pct - b[1].pct);
      const ph = F.painHistory(p).filter(h => h.level > 0), pain = {}; ph.forEach(h => { pain[h.zone] = h.level; });
      const tired = rows.filter(([, o]) => o.pct < 90 && o.last), mode = ui.cBody || 'rec';
      const fig = opts => { const o2 = v => opts.px ? Object.assign({}, opts, { sideMap: F.pxSideMap(p, v), extra: F.pxMarkers(v, p, {}) }) : opts; return `<div class="bodies"><figure>${F.bodySVG('f', o2('f'))}<figcaption>Fronte</figcaption></figure><figure>${F.bodySVG('b', o2('b'))}<figcaption>Retro</figcaption></figure></div>`; };
      const wait = o => o.hours ? 'pronto tra ' + (o.hours >= 48 ? Math.round(o.hours / 24) + ' g' : o.hours + ' h') : (o.last ? 'pronto' : 'a riposo');
      const seg = `<div class="row" style="margin-bottom:8px"><button class="sm grow ${mode === 'rec' ? 'primary' : ''}" data-act="cBody" data-m="rec">Recupero</button><button class="sm grow ${mode === 'pain' ? 'primary' : ''}" data-act="cBody" data-m="pain">Dolore</button></div>`;
      const body = mode === 'rec'
        ? `${fig({ rec })}<div class="legend"><span><i style="background:#34d399"></i>90-100%</span><span><i style="background:#a3e635"></i>70-89</span><span><i style="background:#facc15"></i>50-69</span><span><i style="background:#f97316"></i>30-49</span><span><i style="background:#ef4444"></i>&lt;30</span></div>
          ${(p.sessions || []).length ? rows.map(([m, o]) => `<div style="margin:6px 0"><div class="row small"><span class="grow">${esc(F.MUSCLE_LABEL[m])}</span><b style="color:${F.recColor(o.pct)}">${o.pct}%</b><span class="mute" style="min-width:96px;text-align:right">${wait(o)}</span></div>${bar(o.pct, 100, F.recColor(o.pct))}</div>`).join('') : `<p class="small mute">Nessuna seduta: niente da recuperare.</p>`}`
        : `${fig({ pain, px: true })}<div class="legend"><span><i style="background:#facc15"></i>1-3</span><span><i style="background:#f97316"></i>4-6</span><span><i style="background:#ef4444"></i>7-10</span></div>
          ${ph.length ? ph.map(h => `<div style="margin:6px 0"><div class="row small"><span class="grow">${esc(h.label)}</span><span class="chip ${chipCls(h.status)}">${arrow(h.status)} ${esc(h.statusLabel)}</span> <b>${h.level}/10</b></div><div class="mute small">attivo da ${h.daysActive} giorni · picco ${h.peak}/10 · ${h.delta7 > 0 ? '+' : ''}${h.delta7} in 7 giorni</div></div>`).join('') : '<p class="small mute">Nessun dolore attivo.</p>'}`;
      const tip = !(p.sessions || []).length ? 'Nessuna seduta registrata: appena ce n\'è una qui si vede il recupero di ogni muscolo.' : !tired.length ? 'Tutti i muscoli sono quasi pronti o pronti: può allenare qualsiasi gruppo.' : `Più affaticati: ${rows.filter(([, o]) => o.pct < 70).slice(0, 3).map(([m, o]) => F.MUSCLE_LABEL[m] + ' ' + o.pct + '%').join(', ') || tired.slice(0, 3).map(([m, o]) => F.MUSCLE_LABEL[m] + ' ' + o.pct + '%').join(', ')}.`;
      const plan = (p.plans || []).find(x => x.id === p.activePlan) || null, an = plan && F.analyzePlan ? F.analyzePlan(plan, Object.assign({}, p, { pain })) : null, bad = an ? an.flags.filter(f => f.k === 'danger') : [];
      const days = mode === 'rec' && plan ? `<div class="card"><h2>Quanto è pronto per ogni giorno</h2>${plan.days.map(d => { const r = F.dayReadiness(p, d, rec); return `<div class="row small" style="border-top:1px solid var(--line);padding:5px 0"><span class="grow">${esc(d.name)}</span><span class="chip" style="border-color:${F.recColor(r.pct)};color:${F.recColor(r.pct)}">${r.pct}% pronto</span></div>`; }).join('')}<p class="mute small" style="margin:6px 0 0">Sopra il 90% può allenarsi a tutta. Tra 70 e 90 allenamento normale. Sotto il 70: altro giorno o meno serie.</p></div>` : '';
      const extra = mode === 'pain' && ph.length ? `<div class="card"><h2>Zone segnalate</h2>${ph.map(h => `<div class="row" style="margin:4px 0"><span class="grow">${esc(h.label)}</span><span class="chip ${h.level >= 7 ? 'danger' : h.level >= 4 ? 'warn' : ''}">${h.level}/10</span></div>`).join('')}${bad.length ? `<h3>La scheda attiva contiene esercizi sconsigliati</h3>${bad.map(f => `<div class="msg danger small">${esc(f.t)}</div>`).join('')}` : plan ? '<div class="msg ok small">La scheda attiva non contiene esercizi sconsigliati per queste zone.</div>' : ''}${ph.some(h => h.level >= 7) ? '<div class="msg danger small">Dolore forte (7 o più): va valutato da un medico o fisioterapista.</div>' : ''}</div>` : '';
      const pxs = F.pxCur(p).filter(e => !e.legacy).sort((x, y) => y.l - x.l), pxc = mode === 'pain' && pxs.length ? `<div class="card"><h2>Dolore per struttura e lato</h2>${pxs.map(e => `<div class="row" style="margin:4px 0"><span class="grow">${esc(F.pxLabel(e))}${e.ty || e.wh ? `<span class="mute small"> · ${esc([e.ty, e.wh].filter(Boolean).join(' · ').toLowerCase())}</span>` : ''}<span class="mute small"> · dal ${esc(e.date)}</span></span><span class="chip ${e.l >= 7 ? 'danger' : e.l >= 4 ? 'warn' : ''}">${e.l}/10</span></div>`).join('')}</div>` : '';
      return `<div class="card"><h2>Corpo: recupero e dolore</h2>${seg}${mode === 'rec' ? `<div class="msg tip small" style="margin:8px 0">${esc(tip)}</div>` : ''}${body}</div>${days}${pxc}${extra}`;
    };
    X.whyCard = function (p) {
      const rows = []; (p.sessions || []).slice().sort((a, b) => a.date < b.date ? 1 : -1).forEach(s => s.ex.forEach(e => e.sets.forEach((t, i) => { if (t.why) rows.push({ date: s.date, ex: e.name, i: i + 1, t }); })));
      if (!rows.length) return '';
      return `<div class="card"><h2>Serie diverse dalla scheda</h2>${rows.slice(0, 15).map(r => { const o = r.t.wz && F.PX && F.PX.by[r.t.wz]; return `<div class="small" style="border-top:1px solid var(--line);padding:5px 0"><b>${esc(r.ex)}</b> · serie ${r.i} · ${r.t.kg ? fmt(r.t.kg, 1) + ' kg × ' : ''}${r.t.reps} <span class="mute">(${esc(r.date)})</span><br>Motivo: <b>${esc(r.t.why)}</b>${o ? ` · ${esc(o.name)} ${r.t.ws === 'L' ? 'sinistro' : r.t.ws === 'R' ? 'destro' : r.t.ws === 'C' ? '' : 'entrambi i lati'} ${r.t.wl}/10` : ''}</div>`; }).join('')}</div>`;
    };
    acts.cBody = t => { ui.cBody = t.dataset.m; c.render(); };
    function clientCard(p) {
      const st = F.clientStats(p), alert = st.alerts.length, late = st.daysSince != null && st.daysSince > 10;
      return `<div class="card" style="${alert ? 'border-color:var(--danger)' : ''}"><div class="row" style="gap:8px"><div class="grow"><b>${esc(p.name)}</b>${(ui.own || []).includes(uidOf(p)) ? ' <span class="chip ok">personale</span>' : ''}${F.isMinor(p) ? ' <span class="chip warn">minorenne</span>' : ''}${p._acct && !p._acct.active ? ' <span class="chip">disattivato</span>' : ''}
        <div class="mute small">${F.ageOf(p.birth)} anni · ${fmt(st.weight, 1)} kg · ${st.sessions} sedute${st.last ? ` · ultima ${tr(st.last)} (${st.daysSince === 0 ? 'oggi' : st.daysSince + ' g fa'})` : ' · nessuna seduta'}</div></div>
        <button class="sm primary" data-act="clientOpen" data-id="${esc(uidOf(p))}">Apri</button></div>
        ${st.pain.length ? `<div style="margin-top:8px">${st.pain.map(h => `<span class="chip ${chipCls(h.status)}">${arrow(h.status)} ${esc(h.label)} ${h.level}/10</span>`).join(' ')}</div>` : ''}
      </div>`;
    }
    /* ---- ripristino da file di backup (amministratore per tutti, allenatore per i suoi utenti) ---- */
    const nTok = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/)[0] || '';
    async function rstMatch(files) {
      X.ensureAdmin(); if (!ui.admLoaded) { try { ui.accts = await A.listAccounts(); } catch (e) { } }
      const found = await F.readBackupFiles(files), targets = (ui.accts || []).filter(a => a.role === 'client'), cur = new Map(X.clients().map(p => [p._uid, p]));
      const groups = new Map(), items = [];
      for (const f of found) {
        const cand = targets.filter(a => nTok(a.full_name) === nTok(f.profile.name) && (!a.birth || !f.profile.birth || a.birth === f.profile.birth));
        if (cand.length !== 1) { items.push({ name: f.profile.name, src: f.src, target: null, why: cand.length ? 'più utenti con questo nome: serve la data di nascita nel backup' : 'nessun utente corrispondente tra quelli che puoi gestire' }); continue; }
        const g = groups.get(cand[0].id); if (g) { g.bk = F.mergeProfiles(g.bk, f.profile); g.srcs.push(f.src); } else groups.set(cand[0].id, { acct: cand[0], bk: f.profile, srcs: [f.src] });
      }
      groups.forEach((g, uid) => {
        const c = cur.get(uid) || null, base = c ? F.shareable(c) : null, merged = base ? F.mergeProfiles(base, F.shareable(g.bk)) : F.shareable(g.bk);
        const add = (k, a, b2) => ((b2 && b2[k]) || []).length - ((a && a[k]) || []).length;
        items.push({ name: g.acct.full_name, uid, src: g.srcs[0], n: g.srcs.length, target: uid, bk: F.shareable(g.bk), merged, curN: c ? (c.sessions || []).length : 0, bkN: (g.bk.sessions || []).length, addS: add('sessions', c, merged), addP: add('plans', c, merged), addW: add('weights', c, merged), has: !!c, on: true });
      });
      return items;
    }
    acts.rstLoad = async (fl, only) => { ui.rst = { busy: true, items: [], mode: ui.rstMode || 'merge' }; c.render(); try { let items = await rstMatch(fl); if (only) { const mine = items.filter(x => x.uid === only); items = mine.length ? mine : [{ name: 'Il file', src: fl[0].name, target: null, why: 'non contiene dati di questo cliente (nome o data di nascita diversi)' }]; } ui.rst = { busy: false, items, mode: ui.rstMode || 'merge', file: fl.map(f => f.name).join(', ') }; } catch (e) { ui.rst = null; toast('Lettura non riuscita: ' + e.message); } c.render(); };
    acts.rstMode = t => { ui.rstMode = t.dataset.m; if (ui.rst) ui.rst.mode = t.dataset.m; c.render(); };
    acts.rstTick = t => { const it = ui.rst.items.find(x => x.uid === t.dataset.u); if (it) it.on = !it.on; c.render(); };
    acts.rstClose = () => { ui.rst = null; c.render(); };
    acts.rstGo = async () => {
      const r = ui.rst; if (!r || r.busy) return; const todo = r.items.filter(x => x.target && x.on); if (!todo.length) return toast('Nessun utente selezionato');
      const names = todo.map(x => x.name).join(', '); if (!confirm(`${r.mode === 'replace' ? 'SOSTITUIRE' : 'Unire'} i dati di: ${names}?`)) return;
      r.busy = true; c.render(); let ok = 0, err = '';
      for (const it of todo) { try { await A.restoreData(it.uid, r.mode === 'replace' ? it.bk : it.merged, 'Ripristino da backup ' + (r.file || it.src)); ok++; } catch (e) { err = e.message; } }
      ui.clLoaded = false; ui.clBusy = false; await loadClients(); ui.rst = null; c.render(); toast(err ? `Ripristinati ${ok}. Errore: ${err}` : `Ripristino completato: ${ok} utent${ok === 1 ? 'e' : 'i'}`);
    };
    /* ---------- cruscotto dell'allenatore: cosa guardare subito + confronto tra clienti ---------- */
    const wkSeries = (p, n, f) => { const t = F.todayISO(), a = new Array(n).fill(0); (p.sessions || []).forEach(x => { const k = Math.floor((new Date(t) - new Date(x.date)) / 864e5 / 7); if (k >= 0 && k < n) a[n - 1 - k] += f(x); }); return a; };
    function spk(a, w, h, col) { const mx = Math.max(1, ...a), bw = w / a.length; return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${a.map((v, i) => `<rect x="${(i * bw + 1).toFixed(1)}" y="${(h - Math.max(v ? 2 : 0, v / mx * h)).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${Math.max(v ? 2 : 0, v / mx * h).toFixed(1)}" fill="${col || 'var(--accent2)'}" opacity="${i === a.length - 1 ? 1 : .6}"/>`).join('')}</svg>`; }
    function boardRows(list) {
      return list.map(p => {
        const st = F.clientStats(p), ws = (p.weights || []).slice().sort((a, b) => a.date < b.date ? -1 : 1), t = F.todayISO(), w14 = ws.filter(w => w.date >= F.isoAddDays(t, -14)), d14 = w14.length > 1 ? Math.round((w14[w14.length - 1].kg - w14[0].kg) * 10) / 10 : 0;
        const flags = [];
        st.alerts.forEach(h => flags.push({ lv: 3, txt: `Dolore ${h.label} ${h.level}/10 (${h.statusLabel.toLowerCase()})` }));
        if (st.sessions === 0) flags.push({ lv: 1, txt: 'Nessuna seduta registrata' });
        else if (st.daysSince > 10) flags.push({ lv: 2, txt: `Fermo da ${st.daysSince} giorni` });
        if (st.sessions >= 3 && st.sessions28 > 0 && st.adherence < 40) flags.push({ lv: 1, txt: `Aderenza bassa (${st.adherence}%)` });
        if (st.rpe28 != null && st.rpe28 >= 9) flags.push({ lv: 2, txt: `RPE medio ${st.rpe28}: rischio sovraccarico, valuta uno scarico` });
        if (Math.abs(d14) >= 2) flags.push({ lv: 1, txt: `Peso ${d14 > 0 ? '+' : ''}${d14} kg in 14 giorni` });
        if (F.isMinor(p) && st.alerts.length) flags.push({ lv: 3, txt: 'Minorenne con dolore: avvisa il tutore' });
        return { p, st, d14, flags, wk: wkSeries(p, 8, () => 1), vol: wkSeries(p, 8, x => F.sessionStats(x).volume) };
      });
    }
    function coachBoard(list, all) {
      if (!list.length) return '';
      const R = boardRows(list), sort = ui.cmpSort || 'flags', dir = ui.cmpDir === 'asc' ? 1 : -1;
      const keyf = { name: r => String(r.p.name).toLowerCase(), last: r => r.st.daysSince == null ? 9999 : r.st.daysSince, s7: r => r.st.sessions7, s28: r => r.st.sessions28, adh: r => r.st.adherence, vol: r => r.st.volume28, rpe: r => r.st.rpe28 || 0, w: r => Math.abs(r.d14), flags: r => r.flags.reduce((a, f) => a + f.lv * 10, 0) + r.flags.length }[sort] || (r => 0);
      const rows = R.slice().sort((a, b) => { const x = keyf(a), y = keyf(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
      const alerts = R.filter(r => r.flags.length).sort((a, b) => b.flags.reduce((s2, f) => s2 + f.lv, 0) - a.flags.reduce((s2, f) => s2 + f.lv, 0));
      const nTrain = R.filter(r => r.st.sessions7 > 0).length, nStop = R.filter(r => r.st.sessions === 0 || r.st.daysSince > 10).length, nPain = R.filter(r => r.st.alerts.length).length, adh = Math.round(R.reduce((a, r) => a + r.st.adherence, 0) / R.length);
      const kp = (n, l, c) => `<div class="kpi" ${c ? `style="border-top-color:${c}"` : ''}><b>${n}</b><span>${l}</span></div>`;
      const th = (k, l) => `<th><button class="ghost sm" data-act="cmpSort" data-k="${k}" style="min-height:0;padding:2px 6px;font-weight:700">${l}${sort === k ? (dir === 1 ? ' ▲' : ' ▼') : ''}</button></th>`;
      const lc = lv => lv >= 3 ? 'danger' : lv === 2 ? 'warn' : '';
      const sel = ui.cmpSel || [];
      const cmp = cmpPicker(all, sel) + (sel.length >= 2 ? cmpPanel(boardRows(all.filter(p => sel.includes(uidOf(p))))) : '');
      return `<div class="coachboard">
        <div class="card"><h2>Cruscotto allenatore</h2><div class="grid3 k4">${kp(R.length, 'clienti')}${kp(nTrain, 'si sono allenati negli ultimi 7 giorni', '#22c55e')}${kp(nPain, 'con avvisi dolore', nPain ? '#ef4444' : '')}${kp(nStop, 'fermi o senza sedute', nStop ? '#f59e0b' : '')}</div><p class="mute small" style="margin:8px 0 0">Aderenza media ultime 4 settimane: <b>${adh}%</b>. Si aggiorna da solo a ogni caricamento.</p></div>
        <div class="card" style="${nPain ? 'border-color:var(--danger)' : ''}"><h2>Da guardare subito${alerts.length ? ` <span class="chip ${nPain ? 'danger' : 'warn'}">${alerts.length}</span>` : ''}</h2>
          ${alerts.length ? alerts.slice(0, 12).map(r => `<div class="row" style="gap:8px;border-top:1px solid var(--line);padding:7px 0;align-items:flex-start"><div class="grow"><b>${esc(r.p.name)}</b>${F.isMinor(r.p) ? ' <span class="chip warn">minorenne</span>' : ''}<div class="small" style="margin-top:3px">${r.flags.sort((a, b) => b.lv - a.lv).map(f => `<span class="chip ${lc(f.lv)}" style="margin:0 4px 4px 0">${esc(f.txt)}</span>`).join('')}</div></div><button class="sm primary" data-act="clientOpen" data-id="${esc(uidOf(r.p))}">Apri</button></div>`).join('') : '<p class="mute small">Nessun avviso: dolori, assenze e carichi sono nella norma.</p>'}
          <p class="mute small" style="margin:8px 0 0">Controllo: dolori nuovi o in aumento, fermi da più di 10 giorni, aderenza sotto il 40%, RPE medio da 9 in su, variazioni di peso di 2 kg in 14 giorni.</p></div>
        <div class="card"><h2>Confronto clienti</h2><div style="overflow-x:auto"><table class="cmp" style="width:100%;border-collapse:collapse;min-width:760px;font-size:.84rem"><thead><tr style="text-align:left">${th('name', 'Cliente')}${th('last', 'Ultima seduta')}${th('s7', 'Sedute 7 g')}${th('s28', 'Sedute 4 sett.')}${th('adh', 'Aderenza')}${th('vol', 'Volume 4 sett. (kg)')}${th('rpe', 'RPE')}${th('w', 'Peso')}<th>Sedute per settimana (8)</th>${th('flags', 'Avvisi')}<th>Confronta</th></tr></thead><tbody>
          ${rows.map(r => { const id = uidOf(r.p), on = sel.includes(id), ad = r.st.adherence; return `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 4px;position:sticky;left:0;background:var(--bg,#05070c)"><button class="ghost sm" data-act="clientOpen" data-id="${esc(id)}" style="padding:0;min-height:0;font-weight:700;text-align:left">${esc(r.p.name)}</button></td>
            <td>${r.st.last ? `${tr(r.st.last)} <span class="mute small">(${r.st.daysSince === 0 ? 'oggi' : r.st.daysSince + ' g'})</span>` : '<span class="mute">mai</span>'}</td><td>${r.st.sessions7}</td><td>${r.st.sessions28}</td>
            <td style="min-width:90px"><div style="height:6px;background:var(--line);border-radius:3px"><div style="height:6px;width:${ad}%;border-radius:3px;background:${ad >= 70 ? '#22c55e' : ad >= 40 ? '#f59e0b' : '#ef4444'}"></div></div><span class="small">${ad}%</span></td>
            <td>${fmt(r.st.volume28)}</td><td>${r.st.rpe28 != null ? `<span class="chip ${r.st.rpe28 >= 9 ? 'danger' : r.st.rpe28 >= 8 ? 'warn' : ''}">${r.st.rpe28}</span>` : '–'}</td>
            <td>${fmt(r.st.weight, 1)} kg ${Math.abs(r.d14) >= 0.1 ? `<span class="mute small">${r.d14 > 0 ? '+' : ''}${r.d14}/14g</span>` : ''}</td><td>${spk(r.wk, 80, 24)}</td>
            <td>${r.flags.length ? r.flags.sort((a, b) => b.lv - a.lv).slice(0, 2).map(f => `<span class="chip ${lc(f.lv)}" title="${esc(f.txt)}">${f.lv >= 3 ? '▲' : '●'}</span>`).join(' ') + (r.flags.length > 2 ? ` +${r.flags.length - 2}` : '') : '<span class="chip ok">✓</span>'}</td>
            <td><input type="checkbox" style="width:auto" data-act="cmpTick" data-id="${esc(id)}" ${on ? 'checked' : ''} aria-label="Confronta ${esc(r.p.name)}"></td></tr>`; }).join('')}
          </tbody></table></div><p class="mute small" style="margin:8px 0 0">Tocca un'intestazione per ordinare. Spunta due o tre clienti per confrontare gli allenamenti.</p></div>
        ${cmp}</div>`;
    }
    const cmpCol = i => `hsl(${(i * 47) % 360} 70% 55%)`;
    function cmpPanel(rs) {
      const W = 520, H = 130, n = 8, mx = Math.max(1, ...rs.flatMap(r => r.vol));
      const lines = rs.map((r, i) => `<polyline fill="none" stroke="${cmpCol(i)}" stroke-width="2.4" points="${r.vol.map((v, k) => `${(k / (n - 1) * (W - 20) + 10).toFixed(1)},${(H - 10 - v / mx * (H - 20)).toFixed(1)}`).join(' ')}"/>`).join('');
      const tabs = rs.map(r => new Map(F.rmTable(r.p).filter(x => x.use).map(x => [String(x.name).toLowerCase(), x])));
      const q = String(ui.cmpEx || '').toLowerCase().trim();
      const keys = [...new Set(tabs.flatMap(m => [...m.keys()]))].filter(k => !q || k.includes(q))
        .sort((a, b) => tabs.filter(m => m.has(b)).length - tabs.filter(m => m.has(a)).length || Math.max(...tabs.map(m => m.has(b) ? m.get(b).use : 0)) - Math.max(...tabs.map(m => m.has(a) ? m.get(a).use : 0)));
      const shown = keys.slice(0, q ? 80 : 20), name = k => { const m = tabs.find(x => x.has(k)); return m.get(k).name; };
      const cell = (r, m, k) => { const o = m.get(k); if (!o) return '<td class="mute">–</td>'; const est = F.isMinor(r.p) && !F.rmActive(r.p), bw = r.st.weight; return `<td>${fmt(o.use, 1)} kg${est ? '*' : ''}${bw ? `<div class="mute small">× ${fmt(o.use / bw, 2)}</div>` : ''}</td>`; };
      const sticky = 'position:sticky;left:0;background:var(--card,var(--bg,#fff));';
      return `<div class="card"><h2>Confronto allenamento <span class="chip">${rs.length} utenti</span></h2>
        <div class="row wrap" style="gap:12px;margin-bottom:6px">${rs.map((r, i) => `<span class="small"><i style="display:inline-block;width:12px;height:4px;background:${cmpCol(i)};margin-right:5px;vertical-align:middle"></i><b>${esc(r.p.name)}</b></span>`).join('')}<button class="ghost sm" data-act="cmpClear" style="margin-left:auto">Chiudi confronto</button></div>
        <div class="mute small">Volume settimanale (kg sollevati), ultime 8 settimane</div><svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:640px;height:auto" role="img" aria-label="Volume settimanale a confronto">${[0, .5, 1].map(f => `<line x1="10" x2="${W - 10}" y1="${(H - 10 - f * (H - 20)).toFixed(1)}" y2="${(H - 10 - f * (H - 20)).toFixed(1)}" stroke="var(--line)"/>`).join('')}${lines}</svg>
        <div style="overflow-x:auto;margin-top:8px"><table style="width:100%;border-collapse:collapse;font-size:.84rem;min-width:${Math.max(420, 120 + rs.length * 96)}px"><thead><tr style="text-align:left"><th style="${sticky}">Dato</th>${rs.map(r => `<th>${esc(String(r.p.name).split(' ')[0])}</th>`).join('')}</tr></thead><tbody>
          ${[['Età', r => F.ageOf(r.p.birth) + (F.isMinor(r.p) ? ' (minorenne)' : '')], ['Sedute totali', r => r.st.sessions], ['Sedute 4 sett.', r => r.st.sessions28], ['Aderenza', r => r.st.adherence + '%'], ['Volume 4 sett.', r => fmt(r.st.volume28) + ' kg'], ['RPE medio', r => r.st.rpe28 != null ? r.st.rpe28 : '–'], ['Serie totali', r => r.st.totalSets], ['Peso', r => fmt(r.st.weight, 1) + ' kg'], ['Massimali', r => F.rmActive(r.p) ? 'attivi' : 'non attivi'], ['Dolori attivi', r => r.st.pain.length ? r.st.pain.map(h => h.label + ' ' + h.level + '/10').join(', ') : 'nessuno']].map(([l, f]) => `<tr style="border-top:1px solid var(--line)"><td class="mute" style="${sticky}">${l}</td>${rs.map(r => `<td>${esc(String(f(r)))}</td>`).join('')}</tr>`).join('')}
          <tr><td colspan="${rs.length + 1}" style="padding-top:10px"><b>Massimali (1RM) per esercizio</b> <input id="cmpEx" type="search" placeholder="Filtra esercizi…" value="${esc(ui.cmpEx || '')}" aria-label="Filtra esercizi" style="max-width:200px;margin-left:8px" autocomplete="off"></td></tr>
          ${shown.length ? shown.map(k => `<tr style="border-top:1px solid var(--line)"><td class="mute" style="${sticky}">${esc(name(k))}</td>${rs.map((r, i) => cell(r, tabs[i], k)).join('')}</tr>`).join('') : '<tr><td colspan="' + (rs.length + 1) + '" class="mute small" style="padding-top:8px">Nessun massimale o stima per questi utenti' + (q ? ' con questo filtro' : '') + '.</td></tr>'}
        </tbody></table></div><p class="mute small" style="margin:6px 0 0">Valore = massimale inserito, altrimenti stima migliore dalle serie; «× n» è il rapporto con il peso corporeo (per confrontare persone di peso diverso). * = stima di un minorenne con massimali non attivi.${keys.length > shown.length ? ` Mostrati ${shown.length} esercizi su ${keys.length}: usa il filtro.` : ''}</p></div>`;
    }
    function cmpPicker(all, sel) {
      const plain = v => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), GL = { recomp: 'ricomposizione', cut: 'definizione dimagrire', mass: 'massa', strength: 'forza' };
      const hay = p => { const a = p._acct || {}, co = (ui.accts || []).find(x => x.id === a.coach_id), g = (ui.gyms || []).find(x => x.id === a.gym_id);
        return plain([p.name, a.full_name, a.username, co && co.full_name, g && g.name, p.birth, F.ageOf(p.birth) + ' anni', F.isMinor(p) ? 'minorenne' : 'maggiorenne', GL[p.goal], p.sex === 'F' ? 'donna femmina' : 'uomo maschio', (p.plans || []).map(x => x.title).join(' ')].join(' ')); };
      const toks = plain(ui.cmpQ || '').split(/\s+/).filter(Boolean), res = toks.length ? all.filter(p => (h => toks.every(t => h.includes(t)))(hay(p))) : [];
      ui.cmpRes = res.map(uidOf);
      const chip = (p, on) => `<button class="sm ${on ? 'primary' : ''}" data-act="cmpTick" data-id="${esc(uidOf(p))}" aria-pressed="${on}">${on ? '✓ ' : '+ '}${esc(p.name)}</button>`;
      return `<div class="card"><h2>Confronta utenti${sel.length ? ` <span class="chip">${sel.length} scelti</span>` : ''}</h2>
        <input id="cmpQ" type="search" placeholder="Cerca chi vuoi confrontare: nome, allenatore, palestra, obiettivo, età, minorenne…" value="${esc(ui.cmpQ || '')}" aria-label="Cerca utenti da confrontare" autocomplete="off">
        ${toks.length ? `<div class="row wrap" style="gap:6px;margin-top:8px">${res.slice(0, 60).map(p => chip(p, sel.includes(uidOf(p)))).join('') || '<span class="mute small">Nessun risultato.</span>'}</div>${res.length ? `<div class="row wrap" style="gap:6px;margin-top:6px"><button class="sm" data-act="cmpAddAll">Aggiungi tutti i ${res.length} risultati</button></div>` : ''}` : '<p class="mute small" style="margin:6px 0 0">Scrivi per cercare. Puoi confrontare quanti utenti vuoi, anche con la tabella qui sotto.</p>'}
        ${sel.length ? `<div class="row wrap" style="gap:6px;margin-top:8px;border-top:1px solid var(--line);padding-top:8px"><span class="mute small">Scelti:</span>${sel.map(id => { const p = all.find(x => uidOf(x) === id); return p ? `<button class="sm" data-act="cmpTick" data-id="${esc(id)}" aria-label="Togli ${esc(p.name)}">${esc(p.name)} ✕</button>` : ''; }).join('')}<button class="ghost sm" data-act="cmpClear">Svuota</button></div>${sel.length < 2 ? '<p class="mute small">Scegline almeno 2 per vedere il confronto.</p>' : ''}` : ''}</div>`;
    }
    acts.cmpSort = t => { const k = t.dataset.k; if (ui.cmpSort === k) ui.cmpDir = ui.cmpDir === 'asc' ? 'desc' : 'asc'; else { ui.cmpSort = k; ui.cmpDir = k === 'name' ? 'asc' : 'desc'; } c.render(); };
    acts.cmpTick = t => { const id = t.dataset.id, a = (ui.cmpSel || []).slice(); const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else { a.push(id); } ui.cmpSel = a; c.render(); };
    acts.cmpClear = () => { ui.cmpSel = []; c.render(); };
    acts.cmpAddAll = () => { const a = new Set(ui.cmpSel || []); (ui.cmpRes || []).forEach(id => a.add(id)); ui.cmpSel = Array.from(a); c.render(); };
    function bkDue() { let t = 0; try { t = +localStorage.getItem('tlz.orgts') || 0; } catch (e) { } const h = (Date.now() - t) / 36e5; return !t || h > 12 ? { h: t ? Math.floor(h) : null } : null; }
    function bkBanner() {
      if (!A.enabled || !A.isAdmin()) return '';   // lo stato dei backup/server lo vede solo l'amministratore
      const d = bkDue(), ab = +lsg('tlz.abts') || 0, hm = t => new Date(t).toLocaleTimeString((window.LOC || 'it-IT'), { hour: '2-digit', minute: '2-digit' });
      if (!d) return `<p class="mute small" style="margin:6px 2px">Backup automatico attivo: ultima copia sul PC alle ${hm(+lsg('tlz.orgts') || 0)}${ab ? ', nel browser alle ' + hm(ab) : ''}. Lo storico di ogni utente resta anche sul server.</p>`;
      const linked = F.fsSupported() && ui.bkDir !== undefined;
      return `<div class="card" style="border:1px solid var(--warn,#c80)"><b>Backup automatico</b><p class="small" style="margin:4px 0">${ab ? 'Copia automatica nel browser alle ' + hm(ab) + ' e storico sul server attivi.' : 'Sto preparando la prima copia automatica.'} ${d.h === null ? 'Sul PC non risulta ancora nessuna copia.' : 'L\'ultima copia sul PC è di oltre ' + d.h + ' ore fa.'} Per salvare da solo anche sul PC collega una cartella una volta sola: dopo si aggiorna in automatico a ogni apertura.</p><div class="row wrap" style="gap:6px">${F.fsSupported() ? '<button class="primary sm" data-act="bkOrgPick">Collega cartella del PC</button>' : ''}${F.canWebShare() ? '<button class="sm primary" data-act="bkShareOrg">Salva su Drive / telefono (Condividi)</button>' : ''}<button class="sm ${F.fsSupported() ? '' : 'primary'}" data-act="bkUpdate">Backup ordinato adesso</button>${ab ? '<button class="sm" data-act="bkLocalDl">Scarica ultima copia automatica</button>' : ''}</div></div>`;
    }
    function rstCard() {
      const r = ui.rst, adm = A.isAdmin();
      if (!r) return `<div class="card"><h2>Ripristina da backup</h2><p class="small mute">Se serve recuperare i dati di uno o più utenti, carica il file di backup (lo ZIP con le cartelle, oppure i file .json). L'app riconosce a chi appartiene ogni profilo e te lo fa controllare prima di ripristinare.${adm ? ' Per scrivere sui dati degli utenti serve il lucchetto sbloccato (Profilo → Console).' : ''}</p>
        <label class="btn sm primary" style="margin:0;display:inline-flex;align-items:center">Scegli file di backup<input type="file" id="rstBk" accept=".zip,.json" multiple hidden></label></div>`;
      if (r.busy) return `<div class="card"><h2>Ripristina da backup</h2><p class="mute">Un momento…</p></div>`;
      return `<div class="card"><h2>Ripristina da backup</h2><p class="mute small">File: ${esc(r.file || '')}</p>
        ${r.items.length ? '' : '<p>Nel file non ho trovato profili di utenti.</p>'}
        ${r.items.map(it => it.target ? `<label class="row" style="gap:8px;border-top:1px solid var(--line);padding:8px 0;align-items:flex-start"><input type="checkbox" style="width:auto;margin-top:4px" data-act="rstTick" data-u="${esc(it.uid)}" ${it.on ? 'checked' : ''}><span><b>${esc(it.name)}</b><div class="mute small">Backup: ${it.bkN} allenament${it.bkN === 1 ? 'o' : 'i'} · Ora sul server: ${it.has ? it.curN : 'nessun dato'}${it.addS || it.addP || it.addW ? `<br>Verrebbero aggiunti: ${it.addS} allenamenti, ${it.addP} schede, ${it.addW} pesate` : '<br>Niente di nuovo da aggiungere'}</div></span></label>` : `<div style="border-top:1px solid var(--line);padding:8px 0"><b>${esc(it.name)}</b> <span class="chip warn">non ripristinabile</span><div class="mute small">${esc(it.why)}</div></div>`).join('')}
        <div class="row wrap" style="gap:6px;margin:10px 0"><button class="sm ${r.mode === 'merge' ? 'primary' : ''}" data-act="rstMode" data-m="merge">Unisci (consigliato)</button><button class="sm ${r.mode === 'replace' ? 'primary' : ''}" data-act="rstMode" data-m="replace">Sostituisci con il backup</button></div>
        <p class="mute small" style="margin:0 0 8px">${r.mode === 'merge' ? 'Unisci: aggiunge ciò che manca senza cancellare niente.' : 'Sostituisci: i dati sul server diventano identici al backup. Una copia di quelli attuali resta nello storico.'}</p>
        <div class="row wrap" style="gap:6px"><button class="primary sm" data-act="rstGo" ${r.items.some(x => x.target && x.on) ? '' : 'disabled'}>Ripristina selezionati</button><button class="ghost sm" data-act="rstClose">Annulla</button></div></div>`;
    }
    /* Vista palestra (solo amministratore): vedi ciò che vede l'allenatore di una palestra, o tutte insieme */
    const lensBar = () => { if (!(A.enabled && A.me && A.me.role === 'admin')) return ''; X.ensureAdmin(); const g = ui.gyms || [];
      return `<div class="card"><div class="mute small" style="margin-bottom:6px">Vista palestra</div><div class="row wrap" style="gap:6px"><button class="sm ${!ui.lens ? 'primary' : ''}" data-act="lensSet" data-id="">Tutte (${g.length})</button>${g.map(x => `<button class="sm ${ui.lens === x.id ? 'primary' : ''}" data-act="lensSet" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div></div>`; };
    acts.lensSet = t => { ui.lens = t.dataset.id || null; ui.coachF = null; c.render(); };
    acts.lensOpen = t => { ui.lens = t.dataset.id; ui.coachF = null; ui.stF = null; ui.sub = null; ui.tab = 'clients'; c.render(); window.scrollTo(0, 0); };
    const inLens = a => !ui.lens || a.gym_id === ui.lens;
    acts.clCoach = t => { ui.coachF = t.dataset.id || null; c.render(); };
    acts.clSt = t => { ui.stF = t.dataset.id || null; c.render(); };
    function clFilters(all, isAct) {
      const a = ui.accts || [], ids = {}; all.forEach(p => { const k = (p._acct || {}).coach_id || 'none'; ids[k] = (ids[k] || 0) + 1; });
      const coaches = Object.keys(ids).filter(k => k !== 'none').map(k => ({ id: k, n: ids[k], name: ((a.find(x => x.id === k) || {}).full_name) || 'Allenatore' })).sort((x, y) => y.n - x.n);
      const B = (act, id, cur, label) => `<button class="sm ${(cur || '') === id ? 'primary' : ''}" data-act="${act}" data-id="${id}">${label}</button>`;
      const cnt = f => all.filter(p => f(p)).length;
      return `<div class="card"><div class="mute small" style="margin-bottom:6px">Allenatore</div><div class="row wrap" style="gap:6px">${B('clCoach', '', ui.coachF, 'Tutti (' + all.length + ')')}${coaches.map(x => B('clCoach', x.id, ui.coachF, esc(x.name) + ' (' + x.n + ')')).join('')}${ids.none ? B('clCoach', 'none', ui.coachF, 'Senza allenatore (' + ids.none + ')') : ''}</div>
        <div class="mute small" style="margin:10px 0 6px">Stato</div><div class="row wrap" style="gap:6px">${B('clSt', '', ui.stF, 'Tutti')}${B('clSt', 'alert', ui.stF, 'Con avvisi (' + cnt(p => F.clientStats(p).alerts.length > 0) + ')')}${B('clSt', 'act', ui.stF, 'Attivi 30 gg (' + cnt(isAct) + ')')}${B('clSt', 'idle', ui.stF, 'Inattivi (' + cnt(p => !isAct(p)) + ')')}${B('clSt', 'off', ui.stF, 'Disattivati (' + cnt(p => (p._acct || {}).active === false) + ')')}</div></div>`;
    }
    views.clients = function () {
      X.ensureClients();
      X.ensureAdmin();
      const GL = { recomp: 'ricomposizione', cut: 'definizione dimagrire', mass: 'massa', strength: 'forza' };
      const plain = v => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const hay = p => { const a = p._acct || {}, co = (ui.accts || []).find(x => x.id === a.coach_id), g = (ui.gyms || []).find(x => x.id === a.gym_id);
        return plain([p.name, a.full_name, a.username, co && co.full_name, g && g.name, p.birth, GL[p.goal], p.sex === 'F' ? 'donna femmina' : 'uomo maschio', (p.plans || []).map(x => x.title).join(' '), a.active === false ? 'disattivato' : ''].join(' ')); };
      const toks = plain(ui.clQ || '').split(/\s+/).filter(Boolean);
      const d30 = Date.now() - 30 * 864e5, isAct = p => !!(p._updated && new Date(p._updated).getTime() > d30);
      const coachOk = p => !ui.coachF || (ui.coachF === 'none' ? !(p._acct || {}).coach_id : (p._acct || {}).coach_id === ui.coachF);
      const stOk = p => !ui.stF || (ui.stF === 'alert' ? F.clientStats(p).alerts.length > 0 : ui.stF === 'act' ? isAct(p) : ui.stF === 'idle' ? !isAct(p) : ui.stF === 'off' ? (p._acct || {}).active === false : true);
      const list = X.clients().filter(p => inLens(p._acct || {}) && coachOk(p) && stOk(p) && (!toks.length || (h => toks.every(t => h.includes(t)))(hay(p))))
        .sort((a, b) => (F.clientStats(b).alerts.length - F.clientStats(a).alerts.length) || a.name.localeCompare(b.name));
      const all = X.clients().filter(p => inLens(p._acct || {}));
      const ver = F.VERSION.version + '.' + F.VERSION.build; let seen = null; try { seen = localStorage.getItem('tlz.bkver'); } catch (e) { }
      const needBk = A.enabled && ui.clLoaded && all.length && seen !== ver;
      if (A.isAdmin() && ui.clLoaded && all.length) setTimeout(dailyOrg, 400);
      return `<h1>Clienti${ui.lens ? ' · ' + esc(((ui.gyms || []).find(g => g.id === ui.lens) || {}).name || '') : ''}</h1>${lensBar()}${staleBanner()}${F.garaBoard ? F.garaBoard(all, uidOf) : ''}${coachBoard(list, X.clients().filter(p => inLens(p._acct || {})))}${bkBanner()}<details class="card" ${ui.rst || needBk ? 'open' : ''} style="padding:10px 14px"><summary><b>Backup, ripristino e importazione</b></summary>${A.enabled ? rstCard() : ''}
        ${needBk ? `<div class="card" style="border-color:var(--warn)"><b>Aggiornamento ${esc(F.VERSION.version)} installato: backup di tutti gli utenti</b><div class="small mute">Salva subito la copia di tutti, ordinata per palestra, allenatore e utente (un Excel per ciascuno). Dopo un aggiornamento è la copia di sicurezza che ti salva in caso di problemi.</div><button class="sm primary" data-act="bkUpdate" style="margin-top:8px">Backup ordinato adesso</button></div>` : ''}
        ${A.enabled ? '' : '<div class="msg tip small">Modalità locale: i clienti sono i profili di questo dispositivo. Con il server collegato qui compaiono tutti i clienti della palestra, ognuno col proprio accesso.</div>'}
        ${ui.clErr ? `<div class="msg danger small">${esc(ui.clErr)}</div>` : ''}
        <div class="card"><div class="row wrap"><button class="sm primary" data-act="bkUpdate">Backup ordinato per utente</button>${F.fsSupported() ? `<button class="sm" data-act="bkOrgPick">${ui.bkDir ? 'Cambia cartella PC' : 'Scegli cartella del PC'}</button>` : ''}<button class="sm" data-act="xlsxAll">Excel di tutti</button><button class="sm" data-act="csvAll">CSV di tutti</button>
          <label class="btn sm" style="margin:0;display:inline-flex;align-items:center">Importa Excel/CSV<input type="file" id="impTabAll" accept=".xlsx,.csv" hidden></label>
</div>
          <p class="mute small" style="margin-bottom:0">${all.length} client${all.length === 1 ? 'e' : 'i'}. L'Excel ha un foglio per tipo di dato con la colonna Cliente; l'importazione riconosce i clienti dal nome.</p></div>
        </details>
        ${A.enabled ? '<div class="row wrap" style="gap:6px;margin:8px 0"><button class="sm primary" data-act="clientNew">+ Nuovo cliente</button><button class="sm" data-act="clientsReload">Aggiorna</button></div>' : ''}
        <input id="clQ" type="search" placeholder="Cerca per nome, cognome, allenatore, palestra, obiettivo…" value="${esc(ui.clQ || '')}" aria-label="Cerca utente" autocomplete="off">${toks.length ? `<p class="mute small" style="margin:4px 2px">${list.length} risultat${list.length === 1 ? 'o' : 'i'} su ${all.length}</p>` : ''}
        ${A.enabled && ui.clLoaded ? clFilters(all, isAct) : ''}
        ${A.enabled && !ui.clLoaded ? '<p class="mute">Caricamento…</p>' : ''}
        <div class="clgrid">${list.map(clientCard).join('') || (ui.clLoaded || !A.enabled ? '<p class="mute">Nessun cliente.</p>' : '')}</div>`;
    };
    function sessionsDetail(p) {
      const ss = (p.sessions || []).slice().sort((a, b) => b.date < a.date ? -1 : 1).slice(0, 10);
      return ss.length ? ss.map(s => { const x = F.sessionStats(s); return `<details style="border-top:1px solid var(--line);padding:6px 0"><summary><b>${tr(s.date)}</b> · ${esc(s.dayName)} <span class="mute small">${x.sets} serie · ${fmt(x.volume)} kg${x.rpe ? ' · RPE ' + x.rpe : ''}</span></summary>${s.ex.map(e => `<div class="small"><b>${esc(e.name)}</b>: ${e.sets.map(t => `${t.kg ? fmt(t.kg, 1) + '×' : ''}${t.reps}${t.rpe ? '@' + t.rpe : ''}`).join(' · ')}</div>`).join('')}</details>`; }).join('') : '<p class="mute small">Nessuna seduta registrata.</p>';
    }
    /* ---------- storico schede inviate (ogni invio resta, con versione e differenze) ---------- */
    const keyT = t => String(t || '').trim().toLowerCase();
    function planVersions(list) {
      const cnt = {}; return list.map(m => { const k = keyT(m.title); cnt[k] = (cnt[k] || 0) + 1; return Object.assign({}, m, { ver: cnt[k] }); });
    }
    function lineDiff(prev, cur) {
      const norm = t => String(t || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean), a = norm(prev), b = norm(cur);
      return { add: b.filter(x => !a.includes(x)), del: a.filter(x => !b.includes(x)) };
    }
    X.planHistoryCard = function (p) {
      const uid = uidOf(p); ui.ph = ui.ph || {};
      if (!A.enabled) ui.ph[uid] = (p.plans || []).filter(x => x.assignedLocal).map(x => ({ id: x.id, title: x.baseTitle || x.title, body: x.body || '', created_at: x.createdAt, imported_at: x.offer === false ? x.createdAt : null, coach: { full_name: 'Allenatore' } }));
      else if (ui.ph[uid] === undefined && !ui.phBusy) { ui.phBusy = true; A.clientPlans(uid).then(r => { ui.ph[uid] = r; ui.phBusy = false; c.render(); }).catch(() => { ui.ph[uid] = null; ui.phBusy = false; c.render(); }); }
      if (ui.ph[uid] === null) return `<div class="card" id="schedeInviate"><h2>Schede inviate</h2><p class="mute small">Non riesco a caricare l'elenco (controlla la connessione).</p><button class="sm" data-act="planHistRetry" data-u="${esc(uid)}">Riprova</button></div>`;
      const list = planVersions(ui.ph[uid] || []);
      if (!list.length) return `<div class="card" id="schedeInviate"><h2>Schede inviate</h2><p class="mute small">${ui.ph[uid] === undefined ? 'Carico…' : 'Nessuna scheda inviata a questo cliente.'}</p></div>`;
      const cplans = p.plans || [], tkey = x => keyT(x.baseTitle || x.title), inUse = m => { const a = cplans.find(x => x.id === p.activePlan); return !!(a && (tkey(a) === keyT(m.title) || String(a.title || '').toLowerCase().indexOf(keyT(m.title)) === 0)); };
      const stat = (m, isLast) => m.imported_at ? (isLast && inUse(m) ? '<span class="chip ok">in uso dal cliente</span>' : '<span class="chip">ricevuta dal cliente</span>') : '<span class="chip warn">in attesa: il cliente non l\'ha ancora aperta</span>';
      const last = {};
      const rows = list.map(m => {
        const k = keyT(m.title), prev = last[k]; last[k] = m; const isLast = m === list[list.length - 1];
        const d = prev ? lineDiff(prev.body, m.body) : null;
        return `<details style="border-top:1px solid var(--line);padding:6px 0"><summary><b>${esc(m.title)}</b> <span class="chip">v${m.ver}</span> <span class="mute small">inviata ${tr(String(m.created_at).slice(0, 10))}${m.coach && m.coach.full_name ? ' da ' + esc(m.coach.full_name) : ''}${m.imported_at ? ' · vista dal cliente il ' + tr(String(m.imported_at).slice(0, 10)) : ''}</span> ${stat(m, isLast)}</summary>
          ${d ? `<p class="small" style="margin:6px 0 2px"><b>Modifiche rispetto alla v${prev.ver}:</b> ${d.add.length} righe nuove o cambiate, ${d.del.length} tolte o cambiate.</p>${d.add.length ? '<div class="small" style="color:var(--ok)">' + d.add.map(x => '+ ' + esc(x)).join('<br>') + '</div>' : ''}${d.del.length ? '<div class="small" style="color:var(--danger)">' + d.del.map(x => '− ' + esc(x)).join('<br>') + '</div>' : ''}` : '<p class="small mute" style="margin:6px 0 2px">Prima versione.</p>'}
          <pre class="small" style="white-space:pre-wrap;font-family:inherit;margin:6px 0;max-height:220px;overflow:auto">${esc(m.body)}</pre>
          ${A.me && A.me.role !== 'admin' ? `<button class="sm" data-act="planReuse" data-id="${m.id}" data-u="${esc(uid)}">Modifica e rinvia</button> <button class="sm danger" data-act="planDel" data-id="${m.id}" data-u="${esc(uid)}">Elimina</button>` : ''}</details>`;
      }).reverse().join('');
      return `<div class="card" id="schedeInviate"><h2>Schede inviate (${list.length})</h2><p class="mute small" style="margin-top:0">Ogni invio resta registrato: se rinvii una scheda con lo stesso titolo diventa una nuova versione.</p>${rows}</div>`;
    };
    acts.planHistRetry = t => { if (ui.ph) delete ui.ph[t.dataset.u]; c.render(); };
    acts.planDel = async t => {
      const uid = t.dataset.u, m = ((ui.ph || {})[uid] || []).find(x => String(x.id) === t.dataset.id); if (!m || ui.planDelBusy) return;
      const v = planVersions((ui.ph || {})[uid] || []).find(x => String(x.id) === t.dataset.id);
      if (!confirm(`Eliminare la scheda «${m.title}»${v ? ' (v' + v.ver + ')' : ''}?\n\n${m.imported_at ? 'Il cliente l\'ha già ricevuta: sul suo telefono resta, ma qui sparisce dall\'elenco.' : 'Il cliente non l\'ha ancora aperta: non la vedrà più.'}\nNon si può annullare.`)) return;
      ui.planDelBusy = true;
      try {
        if (!A.enabled) { const cl = find(uid); if (cl) { cl.plans = (cl.plans || []).filter(x => x.id !== m.id); c.save(); } }
        else await A.deletePlan(uid, m.id);
        if (ui.ph) delete ui.ph[uid]; toast('Scheda eliminata');
      } catch (e) { toast('Non riuscito: ' + e.message); }
      ui.planDelBusy = false; c.render();
    };
    acts.planReuse = t => { const m = ((ui.ph || {})[t.dataset.u] || []).find(x => String(x.id) === t.dataset.id); if (!m) return; ui.asgDraft = { uid: t.dataset.u, title: m.title, body: m.body }; c.render(); setTimeout(() => { const el = document.getElementById('assignForm'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 50); toast('Modifica il testo e invia: sarà una nuova versione'); };

    views.client = function () {
      const p = find(ui.sub.uid); if (!p) return `<div class="row"><button class="ghost" data-act="clientBack">← Clienti</button></div><p class="mute">Cliente non trovato.</p>`;
      const st = F.clientStats(p), ex = F.exerciseStats(p).slice(0, 8), ws = (p.weights || []).slice().sort((a, b) => a.date < b.date ? -1 : 1).map(w => ({ x: w.date, y: w.kg }));
      const acct = p._acct, role = A.me && A.me.role, can = A.enabled && acct;
      return `<div class="row"><button class="ghost" data-act="clientBack">← Clienti</button></div><h1>${esc(p.name)}</h1>
        <div class="card"><div class="mute small">${F.ageOf(p.birth)} anni · ${p.height} cm · ${fmt(st.weight, 1)} kg${st.weightDelta ? ` (${st.weightDelta > 0 ? '+' : ''}${st.weightDelta} dall'inizio)` : ''}${F.isMinor(p) ? ' · minorenne' : ''}${acct ? ` · accesso: ${esc(acct.username)}` : ''}${p._updated ? ` · sincronizzato ${tr(String(p._updated).slice(0, 10))}` : ''}</div>
          <div class="grid3 k4" style="margin-top:8px"><div class="kpi"><b>${st.sessions}</b><span>sedute</span></div><div class="kpi"><b>${st.adherence}%</b><span>aderenza 4 sett.</span></div><div class="kpi"><b>${fmt(st.volume28)}</b><span>kg volume 4 sett.</span></div><div class="kpi"><b>${st.rpe28 == null ? '–' : st.rpe28}</b><span>RPE medio</span></div></div>
          <div class="row wrap" style="margin-top:10px"><button class="sm primary" data-act="xlsxClient" data-id="${esc(uidOf(p))}">Excel del cliente</button><button class="sm" data-act="csvClient" data-id="${esc(uidOf(p))}">CSV</button>${can && acct.role === 'client' ? `<label class="btn sm" style="margin:0;display:inline-flex;align-items:center">Carica backup di ${esc(String(p.name).split(' ')[0])}<input type="file" id="rstOne" data-u="${esc(uidOf(p))}" accept=".zip,.json" multiple hidden></label>` : ''}</div></div>
        ${F.garaCoachCard ? F.garaCoachCard(p, uidOf(p)) : ''}
        ${X.planHistoryCard(p)}
        ${can ? rstCard() : ''}
        <div class="card"><h2>Dashboard</h2>${X.dashStrip(p)}</div>
        ${X.rmCard(p)}
        ${X.bodyCard(p)}
        ${st.alerts.length ? `<div class="msg danger small"><b>Attenzione:</b> ${st.alerts.map(h => `${esc(h.label)} ${h.level}/10 (${esc(h.statusLabel.toLowerCase())})`).join(', ')}.</div>` : ''}
        ${X.painHistoryCard(p)}
        ${X.whyCard(p)}
        <div class="card"><h2>Ultime sedute</h2>${sessionsDetail(p)}</div>
        ${ex.length ? `<div class="card"><h2>Progressi per esercizio</h2><table class="sets" style="text-align:left"><thead><tr><th style="text-align:left">Esercizio</th><th>Sedute</th><th>Miglior 1RM</th><th>Var.</th></tr></thead><tbody>${ex.map(o => `<tr><td style="text-align:left">${esc(o.name)}</td><td>${o.sessions}</td><td>${o.bestE1 || '–'}</td><td>${o.change == null ? '–' : (o.change > 0 ? '+' : '') + o.change + '%'}</td></tr>`).join('')}</tbody></table></div>` : ''}
        ${ws.length > 1 ? `<div class="card"><h2>Peso</h2>${c.lineChart(ws, 'kg')}</div>` : ''}
        ${(can && role !== 'admin') || !A.enabled ? `<div class="card"><h2>${A.enabled ? 'Invia una scheda' : 'Assegna una scheda a ' + esc(p.name)}</h2><form id="assignForm"><label for="as_t">Titolo</label><input id="as_t" name="title" value="${esc((ui.asgDraft && ui.asgDraft.uid === uidOf(p) ? ui.asgDraft.title : '') || '')}" placeholder="Es. Scheda forza novembre">
          <label for="as_b">Testo della scheda (come dal personal trainer)</label><textarea id="as_b" name="body" style="min-height:120px;font-family:inherit" placeholder="Giorno 1&#10;Panca piana 4x6-8 rec 120s&#10;…">${esc((ui.asgDraft && ui.asgDraft.uid === uidOf(p) ? ui.asgDraft.body : '') || '')}</textarea>
          <button class="primary" style="margin-top:8px">${A.enabled ? 'Invia al cliente' : 'Assegna al cliente'}</button></form><p class="mute small">${A.enabled ? '' : 'Modalità locale: la scheda va direttamente nel profilo di questo cliente su questo dispositivo, con la data di oggi; il cliente decide se attivarla subito. '}L'app del cliente la legge da sola (serie, recuperi, timer, alternative) e lo avvisa: sceglie lui se attivarla subito o continuare con la scheda attuale. Ogni invio resta nello storico.</p></div>` : ''}
        ${can ? `<div class="card"><h2>Account</h2>${acctExtra(p)}<div class="row wrap"><button class="sm" data-act="clientReset" data-id="${esc(uidOf(p))}">Password dimenticata: reimposta</button>${isAdm() ? `<button class="sm" data-act="impGo" data-id="${esc(uidOf(p))}">Apri profilo</button><button class="sm" data-act="mfaRst" data-id="${esc(uidOf(p))}" data-nm="${esc(p.name||p.full_name||'')}">Azzera 2 passaggi</button>` : ''}<button class="sm" data-act="bkNow" data-id="${esc(uidOf(p))}" data-nm="${esc(p.name)}">Backup</button><button class="sm" data-act="clientActive" data-id="${esc(uidOf(p))}">${acct.active ? 'Disattiva accesso' : 'Riattiva accesso'}</button>${role === 'head' || role === 'admin' ? `<button class="sm danger" data-act="clientDelete" data-id="${esc(uidOf(p))}">Elimina account e dati</button>` : ''}</div></div>` : ''}`;
    };
    /* Persone già presenti nella palestra scelta: si aggiunge il ruolo allo stesso account, senza nuova password */
    const ncGym = () => { const sel = document.getElementById('nc_g'); if (sel) return sel.value; if (A.me && A.me.role !== 'admin') return A.me.gym_id; const g = (ui.gyms || []).filter(x => x.active)[0]; return g ? g.id : null; };
    function existingPanel(gymId) {
      const gid = gymId || ncGym(), role = (ui.sub && ui.sub.role) || 'coach';
      const l = (ui.accts || []).filter(a => a.gym_id === gid && (a.role === 'head' || a.role === 'coach' || a.role === 'nutri'));
      if (!gid) return '';
      if (!l.length) return '<p class="mute small" style="margin:10px 0 0">In questa palestra non c\'è ancora nessuno: crea il primo con i dati qui sotto.</p>';
      const row = a => { const isN = a.role === 'nutri' || a.is_nutri, isC = a.role === 'coach' || a.role === 'head';
        const chips = (isC ? `<span class="chip">${a.role === 'head' ? 'Allenatore principale' : 'Allenatore'}</span> ` : '') + (isN ? '<span class="chip ok">Nutrizionista</span>' : '') + (a.active ? '' : ' <span class="chip warn">disattivato</span>');
        const can = role === 'nutri' ? !isN : (!isC);
        return `<div class="row" style="gap:8px;border-top:1px solid var(--line);padding:6px 0"><div class="grow small"><b>${esc(a.full_name)}</b><br>${chips}</div>${can ? `<button type="button" class="sm primary" data-act="addRole" data-id="${esc(a.id)}" data-add="${role === 'nutri' ? 'nutri' : 'coach'}">Abilita anche come ${role === 'nutri' ? 'nutrizionista' : 'allenatore'}</button>` : '<span class="mute small">già abilitato</span>'}</div>`; };
      return `<div style="margin-top:12px"><h3 style="margin:0 0 4px">Già presenti in questa palestra</h3><p class="mute small" style="margin:0 0 4px">Se la persona è qui sotto, non creare un nuovo account: abilita il ruolo con lo stesso accesso e la stessa password.</p>${l.map(row).join('')}<p class="mute small" style="margin:8px 0 0">Se è una persona nuova, compila i dati e crea l'account.</p></div>`;
    }
    acts.addRole = async t => {
      try { const r = await A.addRole(t.dataset.id, t.dataset.add); toast('Fatto: stesso account, ruolo aggiunto'); ui.admLoaded = false; await reload(); const n = document.getElementById('ncExisting'); if (n) n.innerHTML = existingPanel(); } catch (e) { toast('Non riuscito: ' + e.message); }
    };
    views.newClient = function () {
      const role = (ui.sub && ui.sub.role) || 'client', isC = role === 'client', isN = role === 'nutri', back = (ui.sub && ui.sub.back) || 'clients';
      return `<div class="row"><button class="ghost" data-act="clientBack">← Indietro</button></div><h1>${isC ? 'Nuovo cliente' : isN ? 'Nuovo nutrizionista' : 'Nuovo allenatore'}</h1>
        <form class="card" id="newClientForm" autocomplete="off"><input type="hidden" name="role" value="${role}"><label for="nc_n">Nome</label><input id="nc_n" name="name" required><label for="nc_s">Cognome</label><input id="nc_s" name="surname" required>
        ${A.me && A.me.role === 'admin' ? (X.ensureAdmin(), isC ? `<label for="nc_c">Allenatore (la palestra è quella dell'allenatore)</label><select id="nc_c" name="coach" required>${(ui.accts || []).filter(a => (a.role === 'head' || a.role === 'coach') && a.active).map(a => `<option value="${esc(a.id)}">${esc(a.full_name)} · ${esc(((ui.gyms || []).find(g => g.id === a.gym_id) || {}).name || '')}</option>`).join('') || '<option value="">Carico…</option>'}</select>` : `<label for="nc_g">Palestra</label><select id="nc_g" name="gym" required>${(ui.gyms || []).filter(g => g.active).map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('') || '<option value="">Carico…</option>'}</select>`) : ''}
        ${isC ? '' : `<div id="ncExisting">${existingPanel()}</div>`}
        ${isC ? `<label for="nc_b">Data di nascita</label><input id="nc_b" name="birth" type="date" required max="${F.todayISO()}">` : ''}
        ${isC ? '' : '<label for="nc_m">Servizi attivi</label><select id="nc_m" name="modules"><option value="both">Allenamento e dieta</option><option value="train">Solo allenamento</option><option value="diet">Solo dieta</option></select><p class="mute small" style="margin:4px 0 0">Decide quali sezioni vede la persona nell’app. Puoi cambiarlo quando vuoi dalla sua scheda.</p>'}
        <label for="nc_p">Password iniziale (min. 8 caratteri)</label><input id="nc_p" name="password" minlength="8" required autocomplete="off"><p class="mute small" style="margin:4px 0 0">Al primo accesso la persona sceglierà la propria password, che nessuno può leggere. Potrai reimpostarla se la dimentica.</p>
        ${isC ? `<h3>Consenso</h3><label class="row" style="gap:8px"><input type="checkbox" name="consentOk" style="width:auto"> <span class="small">Ho raccolto il consenso firmato al trattamento dei dati (anche di salute).</span></label>
        <div class="mute small" style="margin-top:6px">Se la persona è minorenne compila anche i dati del genitore o tutore:</div>
        <input name="guardian" placeholder="Nome e cognome del genitore/tutore"><input name="guardianContact" placeholder="Telefono o email del genitore/tutore">
        <label class="row" style="gap:8px"><input type="checkbox" name="guardianOk" style="width:auto"> <span class="small">Il genitore/tutore ha firmato il consenso.</span></label>`
        : isN ? `<p class="mute small" style="margin:8px 0 0">Il nutrizionista accede da <b>/nutri/</b> e vede solo i clienti che accettano il collegamento. Non vede gli allenatori né gli altri clienti.</p>`
        : `<label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" name="canSeeAll" style="width:auto"> <span class="small">Può vedere i clienti di tutta la palestra (altrimenti solo i suoi)</span></label>${A.me && A.me.role !== 'coach' ? `<label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" name="isNutri" style="width:auto"> <span class="small">È anche dietista / nutrizionista (potrà usare anche l'area nutrizionista con lo stesso accesso)</span></label>` : ''}`}
        <button class="primary" style="margin-top:12px;width:100%">Crea account</button></form>`;
    };
    acts.rmToggle = async t => {
      const p = find(t.dataset.id), on = !!t.checked; if (!p) return;
      try {
        if (A.enabled) { await A.setRm(uidOf(p), on); if (p._acct) p._acct.rm_enabled = on; }
        p.rmOn = on; if (!A.enabled) c.save();
        toast(on ? 'Massimali attivati per ' + p.name : 'Massimali disattivati per ' + p.name);
      } catch (e) { toast('Non riesco a cambiare: ' + e.message); }
      c.render();
    };
    acts.clientOpen = t => { ui.sub = { type: 'client', uid: t.dataset.id }; if (ui.ph) delete ui.ph[t.dataset.id]; const p = find(t.dataset.id); if (A.enabled && p && p._acct) A.logAccess(p._uid, 'view_client'); c.render(); window.scrollTo(0, 0); };
    acts.clientBack = () => { const b = ui.sub && ui.sub.back; ui.sub = null; ui.tab = b || 'clients'; c.render(); };
    acts.clientNew = () => { ui.sub = { type: 'newClient', role: 'client', back: A.me && A.me.role === 'admin' ? 'gyms' : 'clients' }; c.render(); window.scrollTo(0, 0); };
    acts.clientsReload = async () => { ui.clLoaded = false; ui.clBusy = false; await loadClients(); c.render(); toast('Elenco aggiornato'); };
    /* ---- backup ordinato: una cartella per palestra → allenatore → utente, con Excel e dati di ciascuno ---- */
    const dayStr = () => F.todayISO();
    async function orgFiles() {
      const all = X.clients(); if (!all.length) return [];
      if (A.enabled && !ui.admLoaded) { try { ui.gyms = await A.listGyms(); } catch (e) { } try { ui.accts = await A.listAccounts(); } catch (e) { } ui.admLoaded = true; }
      const gy = id => ((ui.gyms || []).find(g => g.id === id) || {}).name || (A.gym && A.gym.id === id ? A.gym.name : '') || 'Palestra', nm = id => ((ui.accts || []).find(a => a.id === id) || {}).full_name || (A.me && A.me.id === id ? A.me.full_name : '');
      const enc = new TextEncoder(), d = dayStr(), root = 'BACKUP_TLZ', out = [];
      const u8 = async blob => new Uint8Array(await blob.arrayBuffer());
      const used = new Set(), uniq = p => { let b = p, i = 2; while (used.has(b)) b = p + '_' + i++; used.add(b); return b; };
      for (const p of all) {
        const a = p._acct || {}, folder = [root, F.safeName(gy(a.gym_id)), F.safeName(nm(a.coach_id) || 'Senza_allenatore'), uniq(F.safeName(p.name))].join('/'), fn = folder.split('/').pop();
        const prof = F.profileObject(Object.assign({}, p, { _uid: undefined, _acct: undefined, _updated: undefined })), json = JSON.stringify(prof, null, 2);
        out.push({ path: folder + '/' + fn + '.xlsx', blob: F.xlsxBuild(F.datasets([p])) });
        out.push({ path: folder + '/' + fn + '.json', prev: folder + '/' + fn + '_precedente.json', text: json, mime: 'application/json' });
      }
      out.unshift({ path: root + '/00_TUTTI_I_CLIENTI.xlsx', blob: F.xlsxBuild(F.datasets(all)) });
      out.unshift({ path: root + '/LEGGIMI.txt', text: 'Backup ordinato per palestra, allenatore e utente.\r\nOgni utente ha la sua cartella: <nome>.xlsx e <nome>.json sono sempre l\'ultima copia (si aggiornano ogni giorno, senza creare nuovi file); <nome>_precedente.json è la copia del giorno prima.\r\n00_TUTTI_I_CLIENTI contiene tutti gli utenti in un solo Excel.\r\nCreato il ' + d + ' con la versione ' + F.VERSION.version + '.\r\n', mime: 'text/plain' });
      void enc; void u8; return out;
    }
    async function orgBackup(interactive) {
      const files = await orgFiles(); if (!files.length) return { ok: false, reason: 'nessun utente' };
      const h = F.fsSupported() ? await F.getDir() : null;
      if (h) { try { const perm = await F.dirPermission(h, !!interactive); if (perm === 'granted') { await F._writeToDir(h, files); return { ok: true, where: 'cartella "' + h.name + '" del PC', n: files.length }; } } catch (e) { if (!interactive) return { ok: false, reason: e.message }; } if (!interactive) return { ok: false, reason: 'permission' }; }
      if (!interactive) return { ok: false, reason: 'nodir' };
      const zf = []; for (const f of files) zf.push({ path: f.path, data: f.blob ? new Uint8Array(await f.blob.arrayBuffer()) : new TextEncoder().encode(f.text) });
      await deliver(F.zipBuild(zf), 'BACKUP_TLZ.zip'); return { ok: true, where: 'file ZIP con le cartelle ordinate', n: files.length };
    }
    acts.bkUpdate = async () => { try { const r = await orgBackup(true); if (r.ok) { localStorage.setItem('tlz.bkver', F.VERSION.version + '.' + F.VERSION.build); localStorage.setItem('tlz.orgday', dayStr()); localStorage.setItem('tlz.orgts', String(Date.now())); toast('Backup ordinato salvato: ' + r.where); c.render(); } else toast('Backup non riuscito: ' + (r.reason || '')); } catch (e) { toast('Backup non riuscito: ' + e.message); } };
    acts.bkOrgPick = async () => { try { await F.pickDir(); ui.bkDir = (await F.getDir()).name; await acts.bkUpdate(); } catch (e) { if (e && e.name !== 'AbortError') toast('Cartella non collegata: ' + e.message); } };
    /* ogni giorno, alla prima apertura, se una cartella del PC è collegata e il permesso c'è ancora: backup silenzioso */
    async function dailyOrg() { if (!A.enabled || !F.fsSupported() || ui.orgAuto) return; ui.orgAuto = true; let seen = null; try { seen = localStorage.getItem('tlz.orgday'); } catch (e) { } if (seen === dayStr()) return; try { const r = await orgBackup(false); if (r.ok) { localStorage.setItem('tlz.orgday', dayStr()); localStorage.setItem('tlz.orgts', String(Date.now())); toast('Backup giornaliero salvato sul PC'); } } catch (e) { } }
    /* backup automatico: copia nel browser (ultime 10) + cartella del PC se collegata + storico per utente già sul server. Parte da solo a ogni aggiornamento dati. */
    const clSig = () => (ui.cl || []).map(p => uidOf(p) + ':' + (p._updated || '') + ':' + (p.rmOn ? 1 : 0)).sort().join('|');
    async function autoBackup(force) {
      if (!A.enabled || !ui.clLoaded || !(ui.cl || []).length || ui.abBusy || ui.clStale || !A.me) return;
      const last = +lsg('tlz.abts') || 0, sig = clSig(), same = sig === lsg('tlz.absig');
      if (!force && (Date.now() - last < 10 * 60e3 || (same && Date.now() - last < 6 * 36e5))) return;
      ui.abBusy = true;
      try {
        let local = false, pc = false;
        if (F.kvSet) {
          const at = Date.now(), snap = { at, n: ui.cl.length, by: A.me.id, cl: JSON.parse(JSON.stringify(ui.cl)) };
          if (await F.kvSet('snap.' + at, snap)) { local = true; const idx = (await F.kvGet('snap.idx') || []).concat(at); while (idx.length > 10) await F.kvDel('snap.' + idx.shift()); await F.kvSet('snap.idx', idx); }
        }
        if (F.fsSupported()) { try { const r = await orgBackup(false); if (r.ok) { pc = true; lss('tlz.orgday', dayStr()); lss('tlz.orgts', String(Date.now())); } } catch (e) { } }
        if (local || pc) { lss('tlz.abts', String(Date.now())); lss('tlz.absig', sig); lss('tlz.abpc', pc ? '1' : '0'); }
      } catch (e) { } finally { ui.abBusy = false; }
    }
    X.autoBackup = autoBackup;
    acts.bkShareOrg = async () => { try { const files = await orgFiles(); if (!files.length) { toast('Nessun utente'); return; } await F.webShareZip(files, 'BACKUP_TLZ.zip', 'Backup utenti'); lss('tlz.orgts', String(Date.now())); lss('tlz.orgday', dayStr()); toast('Backup condiviso'); c.render(); } catch (e) { if (!e || e.name !== 'AbortError') toast('Condivisione non disponibile: uso il download'); if (e && e.name !== 'AbortError') acts.bkUpdate(); } };
    acts.bkLocalDl = async () => {
      const idx = F.kvGet ? await F.kvGet('snap.idx') : null; const k = idx && idx.length ? await F.kvGet('snap.' + idx[idx.length - 1]) : null;
      if (!k) { toast('Nessuna copia automatica nel browser'); return; }
      F.saveBlob(new Blob([JSON.stringify(k.cl)], { type: 'application/json' }), 'COPIA_AUTOMATICA_' + new Date(k.at).toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json');
    };
    /* ogni 5 minuti, con l'app aperta e la rete presente: aggiorna i dati dei clienti da solo e rifà il backup se è cambiato qualcosa */
    setInterval(async () => {
      if (!A.enabled || !A.me || !staffMode() || navigator.onLine === false || document.hidden || ui.clBusy || !ui.clLoaded) return;
      const before = clSig(); ui.clBusy = true; await loadClients(); ui.clBusy = false;
      if (clSig() !== before && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) && !ui.sub) c.render();
    }, 5 * 60e3);
    window.addEventListener('online', async () => { if (A.enabled && A.me && staffMode() && ui.clLoaded && !ui.clBusy) { ui.clBusy = true; await loadClients(); ui.clBusy = false; c.render(); } });
    function staleBanner() { return ui.clStale ? `<div class="msg warn small"><b>Sei offline.</b> Vedi i dati dell'ultimo aggiornamento (${new Date(ui.clStale).toLocaleString((window.LOC || 'it-IT'), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}). Appena torna la rete si aggiornano da soli. Le azioni che cambiano i dati (nuovo cliente, schede, password) richiedono la connessione.</div>` : ''; }
    X.dailyOrg = dailyOrg;
    acts.xlsxAll = () => exportXlsx(X.clients(), (A.enabled ? 'TLZ_clienti' : 'Profili'));
    acts.csvAll = () => exportCsv(X.clients(), (A.enabled ? 'TLZ_clienti' : 'Profili'));
    acts.xlsxClient = t => { const p = find(t.dataset.id); if (p) exportXlsx([p], F.safeName(p.name)); };
    acts.csvClient = t => { const p = find(t.dataset.id); if (p) exportCsv([p], F.safeName(p.name)); };
    const genPw = () => { const w = ['Forza', 'Ferro', 'Corsa', 'Atleta', 'Squat', 'Panca', 'Sprint', 'Leone'], a = new Uint32Array(2); crypto.getRandomValues(a); return w[a[0] % w.length] + (1000 + a[1] % 9000) + '!'; };
    acts.clientReset = async t => { const pw = prompt('Password temporanea generata (puoi cambiarla). Dettala alla persona: al primo accesso ne sceglierà una sua.', genPw()); if (!pw) return; try { await A.resetPassword(t.dataset.id, pw); toast('Password reimpostata'); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.clientActive = async t => { const p = find(t.dataset.id); try { await A.setActive(t.dataset.id, !p._acct.active); await loadClients(); c.render(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.clientDelete = async t => { const p = find(t.dataset.id); if (!confirm(`Eliminare l'account di ${p.name} e TUTTI i suoi dati? Non si può annullare.`) || !confirm('Ultima conferma: scarica prima l\'Excel se ti serve una copia. Eliminare davvero?')) return; try { await A.deleteUser(t.dataset.id); ui.sub = null; await loadClients(); c.render(); toast('Account eliminato'); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.consentOk = async () => {
      if (!document.getElementById('cs_ok').checked) return toast('Spunta la casella per continuare');
      try { for (const kind of ['privacy', 'dati_salute', 'termini']) await F.Account._rest('consents', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: A.me.id, kind, version: F.CONSENT_VERSION, is_minor: false }) }); await c.onSignIn(); } catch (e) { toast('Non riuscito: ' + e.message); }
    };

    /* ---------- palestre, team, account (amministratore e allenatore principale) ---------- */
    async function loadAdmin() { try { ui.gyms = await A.listGyms(); ui.accts = await A.listAccounts(); if (!(A.me && A.me.role === 'admin')) { const gid = A.me && A.me.gym_id; ui.gyms = (ui.gyms || []).filter(g => g.id === gid); ui.accts = (ui.accts || []).filter(x => x.gym_id === gid || x.id === (A.me && A.me.id)); } try { ui.own = await A.listOwn(); } catch (e2) { ui.own = ui.own || []; } ui.admErr = null; } catch (e) { ui.admErr = e.message; } ui.admLoaded = true; }
    X.ensureAdmin = function () { if (A.enabled && !ui.admLoaded && !ui.admBusy) { ui.admBusy = true; loadAdmin().then(() => { ui.admBusy = false; c.render(); }); } };
    const rl = r => esc(A.roles[r] || r);
    const reload = async () => { ui.admLoaded = false; ui.admBusy = false; await loadAdmin(); c.render(); };
    function acctRow(a) {
      const me = A.me && A.me.id === a.id, mgr = !me && (A.me.role === 'admin' || (A.me.role === 'head' && a.role !== 'head') || (A.me.role === 'coach' && a.role === 'client' && a.coach_id === A.me.id));
      return `<div style="border-top:1px solid var(--line);padding:8px 0"><div><b>${esc(a.full_name)}</b> <span class="mute small">${esc(a.username)}</span></div><div style="margin-top:4px"><span class="chip">${rl(a.role)}</span> ${a.is_nutri ? '<span class="chip">Nutrizionista</span> ' : ''}${a.active ? '' : '<span class="chip warn">disattivato</span> '}${a.must_change_password ? '<span class="chip">password da scegliere</span>' : ''} <span class="mute small">Ultimo accesso: ${a.last_seen ? new Date(a.last_seen).toLocaleString((window.LOC || 'it-IT'), { dateStyle: 'short', timeStyle: 'short' }) : 'mai'}</span></div>
        ${mgr ? `<div class="row wrap" style="margin-top:6px"><button class="sm" data-act="acctReset" data-id="${a.id}">Password dimenticata: reimposta</button>${isAdm() && a.active ? `<button class="sm" data-act="impGo" data-id="${a.id}">Apri profilo</button><button class="sm" data-act="mfaRst" data-id="${a.id}" data-nm="${esc(a.full_name)}">Azzera 2 passaggi</button>` : ''}<button class="sm" data-act="bkNow" data-id="${a.id}" data-nm="${esc(a.full_name)}">Backup</button><button class="sm" data-act="acctActive" data-id="${a.id}" data-on="${a.active ? 0 : 1}">${a.active ? 'Disattiva' : 'Riattiva'}</button>${a.role === 'coach' && A.me.role !== 'coach' ? `<label class="small row" style="gap:4px;margin:0"><input type="checkbox" style="width:auto" data-perm="${a.id}" ${a.can_see_all ? 'checked' : ''}> vede tutti i clienti</label>` : ''}${(a.role === 'coach' || a.role === 'head') && A.me.role !== 'coach' ? `<label class="small row" style="gap:4px;margin:0"><input type="checkbox" style="width:auto" data-nutri="${a.id}" ${a.is_nutri ? 'checked' : ''}> anche nutrizionista</label>` : ''}${A.me.role !== 'coach' && a.role !== 'client' ? `<button class="sm danger" data-act="acctDelete" data-id="${a.id}">Elimina</button>` : ''}</div>` : ''}</div>`;
    }
    const gymStats = g => { const l = (ui.accts || []).filter(a => a.gym_id === g.id); return { heads: l.filter(a => a.role === 'head'), coaches: l.filter(a => a.role === 'coach').length, clients: l.filter(a => a.role === 'client').length, list: l }; };
    /* accessi rapidi: l'amministratore entra in un altro profilo con un tocco, senza password */
    function quick() {
      const own = ui.own || [], all = ui.accts || [], me = A.me, gname = a => (((ui.gyms || []).find(g => g.id === a.gym_id) || {}).name || '');
      const tile = (a, cur) => `<div class="card" style="padding:10px;margin:0;${cur ? 'border-color:var(--accent,currentColor)' : ''}"><div><b>${esc(a.full_name)}</b></div><div class="mute small">${a.role === 'client' ? 'Utente' : a.role === 'admin' ? 'Amministratore' : a.role === 'head' ? 'Allenatore principale' : 'Allenatore'}${gname(a) && a.role !== 'admin' ? ' · ' + esc(gname(a)) : ''}</div>
        ${cur ? '<div class="chip" style="margin-top:6px">Sei qui</div>' : `<div class="row" style="gap:6px;margin-top:6px"><button class="sm primary grow" data-act="impGo" data-id="${esc(a.id)}">Entra</button>${a.role === 'client' ? `<button class="sm" data-act="ownToggle" data-id="${esc(a.id)}" data-on="${own.includes(a.id) ? 0 : 1}" title="${own.includes(a.id) ? 'Profilo mio: scrivo io. Tocca per toglierlo' : 'Segna come mio profilo'}">${own.includes(a.id) ? '★' : '☆'}</button>` : ''}</div>`}</div>`;
      const mine = all.filter(a => own.includes(a.id) && a.active), staff = all.filter(a => (a.role === 'head' || a.role === 'coach') && a.active && !own.includes(a.id)), cl = all.filter(a => a.role === 'client' && a.active && !own.includes(a.id));
      return `<div class="card"><h2 style="margin-top:0">Accessi rapidi</h2><p class="mute small">Con un tocco entri nel profilo scelto, senza password e senza uscire. I profili con ★ sono tuoi: ci scrivi normalmente. Negli altri sei in sola visione finché non togli il lucchetto. Gli accessi restano nel registro.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">${tile(me, true)}${mine.map(a => tile(a)).join('')}${staff.map(a => tile(a)).join('')}</div>
        ${cl.length ? `<h3 style="margin:12px 0 6px">Altri clienti</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">${cl.map(a => tile(a)).join('')}</div>` : ''}
        ${!ui.admLoaded ? '<p class="mute small">Caricamento…</p>' : ''}</div>`;
    }
    X.impBanner = function () {
      const i = A.imp && A.imp(); if (!i || (window.FORMA_GYM && !window.FORMA_GYM.mode)) return '';
      return `<div class="msg" role="status" style="margin:8px var(--gutter);display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="small grow"><b>${esc(A.me.full_name)}</b> · ${esc(roleName(A.me.role))} — ${i.write ? 'puoi modificare' : 'sola visione'}</span><button class="sm primary" data-act="impBack">Torna ${esc(i.from ? roleName(i.from.role).toLowerCase() : 'indietro')}</button></div>`;
    };
    acts.impGo = async t => {
      if (ui.impBusy) return; ui.impBusy = true; const a = (ui.accts || []).find(x => x.id === t.dataset.id);
      try { await A.impersonate(t.dataset.id, a ? a.full_name : ''); ui.menu = false; await c.onSignIn(); }
      catch (e) { toast('Non riuscito: ' + e.message); }
      ui.impBusy = false; c.render();
    };
    acts.impBack = async () => {
      try { const me = await A.endImp(); ui.admLoaded = false; ui.admBusy = false; ui.menu = false; if (me) await c.onSignIn(); else { c.onSignOut(); } }
      catch (e) { toast(e.message); }
    };
    acts.ownToggle = async t => {
      const on = t.dataset.on === '1'; try { await A.setOwn(t.dataset.id, on); ui.own = on ? (ui.own || []).concat(t.dataset.id) : (ui.own || []).filter(x => x !== t.dataset.id); c.render(); } catch (e) { toast('Non riuscito: ' + e.message); }
    };
    /* ---------- pagamenti (solo amministratore) ---------- */
    const bl = () => (ui.bill = ui.bill || { rows: {}, pays: [], loaded: false, busy: false, open: null, draft: null });
    const monthNow = () => new Date().toISOString().slice(0, 7);
    const MN = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
    const mLabel = m => MN[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
    const dIt = d => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
    const lastMonths = n => { const o = [], d = new Date(); d.setDate(1); for (let i = 0; i < n; i++) { o.push(d.toISOString().slice(0, 7)); d.setMonth(d.getMonth() - 1); } return o; };
    async function loadBill() { const b = bl(); try { const [r, p] = await Promise.all([A.billingList(), A.payList()]); b.rows = {}; (r || []).forEach(x => b.rows[x.subject_type + ':' + x.subject_id] = x); b.pays = p || []; b.err = null; } catch (e) { b.err = e.message; } b.loaded = true; }
    function ensureBill() { const b = bl(); if (A.enabled && A.me && A.me.role === 'admin' && !b.loaded && !b.busy) { b.busy = true; loadBill().then(() => { b.busy = false; c.render(); }); } }
    const paidOf = (t, id, m) => bl().pays.find(p => p.subject_type === t && p.subject_id === id && p.month === m);
    function billStatus(t, id) {
      const r = bl().rows[t + ':' + id], today = new Date().toISOString().slice(0, 10), m = monthNow();
      if (!r || r.mode === 'off') return { k: 'off', cls: '', t: 'Pagamento non attivato' };
      if (r.mode === 'free') return { k: 'free', cls: 'ok', t: 'Gratuito' };
      if (r.mode === 'trial') { if (!r.trial_until) return { k: 'trial', cls: 'ok', t: 'Prova gratuita' }; if (r.trial_until < today) return { k: 'trialx', cls: 'warn', t: 'Prova scaduta il ' + dIt(r.trial_until) }; return { k: 'trial', cls: 'ok', t: 'Prova gratuita fino al ' + dIt(r.trial_until) }; }
      return paidOf(t, id, m) ? { k: 'paid', cls: 'ok', t: 'Pagato · ' + mLabel(m) } : { k: 'due', cls: 'warn', t: 'Da pagare · ' + mLabel(m) };
    }
    const nutriList = () => (ui.accts || []).filter(a => a.role === 'nutri' || a.is_nutri);
    const subjName = (t, id) => t === 'gym' ? ((ui.gyms || []).find(g => g.id === id) || {}).name || 'Palestra' : (() => { const a = (ui.accts || []).find(x => x.id === id) || {}; return (a.full_name || 'Nutrizionista') + ' (nutrizionista)'; })();
    function billSummary() {
      ensureBill(); const b = bl(); if (!b.loaded) return '<div class="card"><h2>Pagamenti</h2><p class="mute small">Caricamento…</p></div>';
      const subs = (ui.gyms || []).map(g => ['gym', g.id]).concat(nutriList().map(a => ['nutri', a.id])), cnt = { due: [], paid: 0, trial: 0, trialx: [], free: 0, off: 0 };
      subs.forEach(([t, id]) => { const s = billStatus(t, id); if (s.k === 'due') cnt.due.push(subjName(t, id)); else if (s.k === 'trialx') cnt.trialx.push(subjName(t, id)); else cnt[s.k]++; });
      return `<div class="card"><h2>Pagamenti · ${mLabel(monthNow())}</h2>${b.err ? `<div class="msg danger small">${esc(/relation|policy|row-level|JWT|aal/i.test(b.err) ? 'Per vedere i pagamenti serve l\'accesso amministratore con la verifica a due passaggi. ' : '')}${esc(b.err)}</div>` : ''}
        <div class="row wrap" style="gap:6px"><span class="chip ${cnt.due.length ? 'warn' : ''}">Da pagare: ${cnt.due.length}</span><span class="chip">Pagati: ${cnt.paid}</span><span class="chip">In prova: ${cnt.trial}</span><span class="chip ${cnt.trialx.length ? 'warn' : ''}">Prova scaduta: ${cnt.trialx.length}</span><span class="chip">Gratuiti: ${cnt.free}</span><span class="chip">Non attivati: ${cnt.off}</span></div>
        ${cnt.due.length ? `<p class="small" style="margin:8px 0 0"><b>Da pagare:</b> ${cnt.due.map(esc).join(', ')}</p>` : ''}${cnt.trialx.length ? `<p class="small" style="margin:6px 0 0"><b>Prova scaduta:</b> ${cnt.trialx.map(esc).join(', ')}</p>` : ''}
        <p class="mute small" style="margin:8px 0 0">Il pagamento lo attivi tu per ogni palestra e ogni nutrizionista. Se non è attivato, non cambia nulla per loro. Lo stato non blocca nessuno da solo: per sospendere usa "Disattiva".</p></div>`;
    }
    function billPanel(t, id) {
      const b = bl(), key = t + ':' + id, st = billStatus(t, id), open = b.open === key;
      const head = `<div class="row wrap" style="gap:8px;margin-top:6px"><span class="chip ${st.cls}">${esc(st.t)}</span><button class="sm" data-act="billOpen" data-k="${key}">${open ? 'Chiudi' : 'Pagamento'}</button></div>`;
      if (!open) return head;
      const d = b.draft || { mode: 'off' }, M = (m, l) => `<button class="sm ${d.mode === m ? 'primary' : ''}" data-act="billMode" data-m="${m}">${l}</button>`;
      const pays = d.mode === 'paid' ? lastMonths(6).map(m => { const p = paidOf(t, id, m); return `<div class="row" style="gap:8px;border-top:1px solid var(--line);padding:6px 0"><div class="grow small">${mLabel(m)}${p ? ` · pagato il ${dIt(p.paid_at)}${p.amount != null ? ' · € ' + p.amount : ''}` : ''}</div>${p ? `<button class="sm" data-act="billUnpay" data-k="${key}" data-m="${m}">Annulla</button>` : `<button class="sm primary" data-act="billPay" data-k="${key}" data-m="${m}">Segna pagato</button>`}</div>`; }).join('') : '';
      return head + `<div class="card" style="margin-top:8px"><div class="small mute" style="margin-bottom:6px">Come vuoi gestire il pagamento di ${esc(subjName(t, id))}?</div>
        <div class="row wrap" style="gap:6px">${M('off', 'Non attivato')}${M('trial', 'Prova gratuita')}${M('paid', 'A pagamento')}${M('free', 'Gratuito')}</div>
        ${d.mode === 'trial' ? `<div class="row wrap" style="gap:6px;margin-top:8px"><button class="sm" data-act="billTrial" data-d="14">14 giorni da oggi</button><button class="sm" data-act="billTrial" data-d="30">30 giorni da oggi</button><button class="sm" data-act="billTrial" data-d="60">60 giorni da oggi</button></div><label for="bl_tr">Prova fino al</label><input id="bl_tr" type="date" value="${esc(d.trial_until || '')}">` : ''}
        ${d.mode === 'paid' ? `<label for="bl_pr">Importo mensile (€)</label><input id="bl_pr" inputmode="decimal" value="${d.price == null ? '' : esc(d.price)}">` : ''}
        <label for="bl_nt">Nota (facoltativa)</label><input id="bl_nt" value="${esc(d.note || '')}" maxlength="200">
        <div class="row" style="margin-top:10px"><button class="primary" data-act="billSave" data-k="${key}">Salva</button></div>${pays ? `<h3 style="margin:14px 0 4px">Pagamenti</h3>${pays}` : ''}</div>`;
    }
    const readBill = () => { const d = bl().draft || { mode: 'off' }; const g = id => document.getElementById(id); if (g('bl_tr')) d.trial_until = g('bl_tr').value || null; if (g('bl_pr')) { const v = parseFloat(String(g('bl_pr').value).replace(',', '.')); d.price = isFinite(v) && v >= 0 ? v : null; } if (g('bl_nt')) d.note = g('bl_nt').value.trim() || null; bl().draft = d; return d; };
    acts.billOpen = t => { const b = bl(); b.open = b.open === t.dataset.k ? null : t.dataset.k; if (b.open) { const r = b.rows[b.open]; b.draft = r ? { mode: r.mode, price: r.price, trial_until: r.trial_until, note: r.note } : { mode: 'off' }; } c.render(); };
    acts.billMode = t => { const d = readBill(); d.mode = t.dataset.m; if (d.mode === 'trial' && !d.trial_until) { const x = new Date(); x.setDate(x.getDate() + 30); d.trial_until = x.toISOString().slice(0, 10); } c.render(); };
    acts.billTrial = t => { const d = readBill(), x = new Date(); x.setDate(x.getDate() + +t.dataset.d); d.mode = 'trial'; d.trial_until = x.toISOString().slice(0, 10); c.render(); };
    acts.billSave = async t => {
      const d = readBill(), [ty, id] = t.dataset.k.split(':'); if (d.mode === 'paid' && d.price == null && !confirm('Non hai indicato l\'importo mensile. Salvare lo stesso?')) return;
      try { const r = await A.billingSet(ty, id, { mode: d.mode, price: d.mode === 'paid' ? d.price : (d.price == null ? null : d.price), trial_until: d.mode === 'trial' ? d.trial_until : null, note: d.note }); bl().rows[t.dataset.k] = (r && r[0]) || Object.assign({ subject_type: ty, subject_id: id }, d); toast('Salvato'); c.render(); } catch (e) { toast('Non salvato: ' + e.message); }
    };
    acts.billPay = async t => { const [ty, id] = t.dataset.k.split(':'), r = bl().rows[t.dataset.k]; try { const x = await A.paySet(ty, id, t.dataset.m, r && r.price != null ? r.price : null); bl().pays = bl().pays.filter(p => !(p.subject_type === ty && p.subject_id === id && p.month === t.dataset.m)).concat((x && x[0]) ? [x[0]] : [{ subject_type: ty, subject_id: id, month: t.dataset.m, amount: r ? r.price : null, paid_at: new Date().toISOString().slice(0, 10) }]); toast('Pagamento segnato'); c.render(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.billUnpay = async t => { const [ty, id] = t.dataset.k.split(':'); if (!confirm('Annullare questo pagamento?')) return; try { await A.payDel(ty, id, t.dataset.m); bl().pays = bl().pays.filter(p => !(p.subject_type === ty && p.subject_id === id && p.month === t.dataset.m)); c.render(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    const nutriCard = () => { const l = nutriList(); return `<div class="card"><h2>Nutrizionisti (${l.length})</h2>${l.map(a => `<div style="border-top:1px solid var(--line);padding:8px 0"><b>${esc(a.full_name)}</b> <span class="mute small">${esc(a.username)}${a.gym_id ? ' · ' + esc(((ui.gyms || []).find(g => g.id === a.gym_id) || {}).name || '') : ''}</span>${a.active ? '' : ' <span class="chip warn">disattivato</span>'}${billPanel('nutri', a.id)}</div>`).join('') || (ui.admLoaded ? '<p class="mute small">Nessun nutrizionista ancora. Si aggiunge da Team → "+ Nuovo nutrizionista" o spuntando "anche nutrizionista" su un allenatore.</p>' : '')}</div>`; };
    /* ---------- dashboard amministratore: attività, allenatori, nutrizionisti, clienti e pagamenti ---------- */
    const dsh = () => (ui.dsh = ui.dsh || { q: '', sort: 'name', dir: 1, f: 'all', open: null, sortC: 'clients' });
    const plainS = v => String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const D30 = () => Date.now() - 30 * 864e5;
    const act30Of = (pred) => (ui.cl || []).filter(p => p._acct && pred(p._acct) && p._updated && new Date(p._updated).getTime() > D30()).length;
    function gymRow(g) {
      const l = (ui.accts || []).filter(a => a.gym_id === g.id), coaches = l.filter(a => a.role === 'coach' || a.role === 'head'), cl = l.filter(a => a.role === 'client');
      return { g, heads: l.filter(a => a.role === 'head'), coaches, nutris: l.filter(a => a.role === 'nutri' || a.is_nutri), cl, act30: act30Of(a => a.gym_id === g.id), st: billStatus('gym', g.id), free: cl.filter(a => !a.coach_id).length };
    }
    const ST_ORD = { due: 0, trialx: 1, trial: 2, paid: 3, free: 4, off: 5 };
    function dashKpi() {
      const g = ui.gyms || [], a = ui.accts || [], cl = a.filter(x => x.role === 'client'), co = a.filter(x => x.role === 'coach' || x.role === 'head');
      const k = (n, l, w) => `<div class="kpi"><b>${n}</b><span>${l}</span>${w ? `<span class="chip warn" style="margin-top:4px">${w}</span>` : ''}</div>`, free = cl.filter(x => !x.coach_id).length;
      return `<div class="grid3" style="grid-template-columns:repeat(4,1fr);margin-bottom:10px">${k(g.filter(x => x.active).length + '/' + g.length, 'Palestre attive')}${k(co.length, 'Allenatori')}${k(nutriList().length, 'Nutrizionisti')}${k(cl.length, 'Clienti', free ? free + ' senza allenatore' : '')}</div>`;
    }
    const sortBtn = (k, l) => { const d = dsh(); return `<button class="ghost sm" style="padding:2px 4px;font-weight:${d.sort === k ? 700 : 400}" data-act="dSort" data-k="${k}">${l}${d.sort === k ? (d.dir > 0 ? ' ▲' : ' ▼') : ''}</button>`; };
    acts.dSort = t => { const d = dsh(); if (d.sort === t.dataset.k) d.dir = -d.dir; else { d.sort = t.dataset.k; d.dir = t.dataset.k === 'name' ? 1 : -1; } c.render(); };
    acts.dFilter = t => { dsh().f = t.dataset.f; c.render(); };
    acts.dOpen = t => { const d = dsh(); d.open = d.open === t.dataset.id ? null : t.dataset.id; c.render(); };
    acts.dCoach = t => { ui.lens = t.dataset.gym; ui.coachF = t.dataset.id || null; ui.stF = null; ui.sub = null; ui.tab = 'clients'; c.render(); window.scrollTo(0, 0); };
    acts.dSortC = t => { dsh().sortC = t.dataset.k; c.render(); };
    function dashGyms() {
      const d = dsh(), q = plainS(d.q);
      let rows = (ui.gyms || []).map(gymRow).filter(r => {
        if (q && !plainS([r.g.name, r.heads.map(h => h.full_name).join(' '), r.coaches.map(h => h.full_name).join(' ')].join(' ')).includes(q)) return false;
        if (d.f === 'active') return r.g.active; if (d.f === 'inactive') return !r.g.active;
        if (d.f === 'due') return r.st.k === 'due' || r.st.k === 'trialx'; if (d.f === 'trial') return r.st.k === 'trial'; if (d.f === 'paid') return r.st.k === 'paid' || r.st.k === 'free'; if (d.f === 'off') return r.st.k === 'off';
        return true;
      });
      const key = { name: r => plainS(r.g.name), clients: r => r.cl.length, coaches: r => r.coaches.length, act: r => r.act30, st: r => ST_ORD[r.st.k] }[d.sort] || (r => plainS(r.g.name));
      rows.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * d.dir || plainS(a.g.name).localeCompare(plainS(b.g.name)); });
      const F2 = (f, l) => `<button class="sm ${d.f === f ? 'primary' : ''}" data-act="dFilter" data-f="${f}">${l}</button>`;
      const open = r => `<tr><td colspan="7" style="padding:0"><div class="card" style="margin:6px 0;background:var(--card2,transparent)">
        <div class="row wrap" style="gap:8px"><button class="sm primary" data-act="lensOpen" data-id="${r.g.id}">Tutti i clienti (${r.cl.length})</button><button class="sm" data-act="gymOpen" data-id="${r.g.id}">Account e dettagli</button><button class="sm" data-act="bkGym" data-id="${r.g.id}" data-nm="${esc(r.g.name)}">Backup</button><button class="sm" data-act="gymActive" data-id="${r.g.id}" data-on="${r.g.active ? 0 : 1}">${r.g.active ? 'Disattiva' : 'Riattiva'}</button></div>
        <h3 style="margin:12px 0 4px">Allenatori e clienti assegnati</h3>${r.coaches.length ? r.coaches.map(co => { const n = r.cl.filter(x => x.coach_id === co.id).length, a30 = act30Of(a => a.coach_id === co.id); return `<div class="row" style="gap:8px;border-top:1px solid var(--line);padding:6px 0"><div class="grow small"><b>${esc(co.full_name)}</b> <span class="mute">${esc(rl(co.role))}${co.is_nutri ? ' · nutrizionista' : ''}${co.active ? '' : ' · disattivato'}</span><br>${n} client${n === 1 ? 'e' : 'i'} · ${a30} attiv${a30 === 1 ? 'o' : 'i'} negli ultimi 30 giorni</div><button class="sm" data-act="dCoach" data-gym="${r.g.id}" data-id="${co.id}">Vedi clienti</button></div>`; }).join('') : '<p class="mute small">Nessun allenatore.</p>'}
        ${r.free ? `<div class="row" style="gap:8px;border-top:1px solid var(--line);padding:6px 0"><div class="grow small"><b>Senza allenatore</b><br>${r.free} client${r.free === 1 ? 'e' : 'i'}</div><button class="sm" data-act="dCoach" data-gym="${r.g.id}" data-id="none">Vedi clienti</button></div>` : ''}
        ${r.nutris.length ? `<h3 style="margin:12px 0 4px">Nutrizionisti</h3><div class="small">${r.nutris.map(x => esc(x.full_name)).join(', ')}</div>` : ''}
        <h3 style="margin:12px 0 4px">Pagamento</h3>${billPanel('gym', r.g.id)}</div></td></tr>`;
      return `<div class="card"><h2>Attività (${rows.length}/${(ui.gyms || []).length})</h2>
        <input placeholder="Cerca palestra o allenatore" value="${esc(d.q)}" data-dq style="margin-bottom:8px">
        <div class="row wrap" style="gap:6px;margin-bottom:8px">${F2('all', 'Tutte')}${F2('active', 'Attive')}${F2('inactive', 'Disattivate')}${F2('due', 'Da incassare')}${F2('trial', 'In prova')}${F2('paid', 'Pagate o gratuite')}${F2('off', 'Pagamento non attivato')}</div>
        <div style="overflow-x:auto"><table style="width:100%;min-width:640px"><thead><tr><th style="text-align:left">${sortBtn('name', 'Attività')}</th><th style="text-align:left">Principale</th><th>${sortBtn('coaches', 'Allenatori')}</th><th>Nutrizionisti</th><th>${sortBtn('clients', 'Clienti')}</th><th>${sortBtn('act', 'Attivi 30 gg')}</th><th style="text-align:left">${sortBtn('st', 'Pagamento')}</th></tr></thead><tbody>
        ${rows.map(r => `<tr style="cursor:pointer" data-act="dOpen" data-id="${r.g.id}"><td style="text-align:left"><b>${esc(r.g.name)}</b>${r.g.active ? '' : ' <span class="chip warn">disattivata</span>'}</td><td style="text-align:left" class="small">${r.heads.map(h => esc(h.full_name)).join(', ') || '–'}</td><td>${r.coaches.length}</td><td>${r.nutris.length}</td><td><b>${r.cl.length}</b></td><td>${r.act30}</td><td style="text-align:left"><span class="chip ${r.st.cls}">${esc(r.st.t)}</span></td></tr>${d.open === r.g.id ? open(r) : ''}`).join('') || `<tr><td colspan="7" class="mute small">${ui.admLoaded ? 'Nessuna attività con questi filtri.' : 'Caricamento…'}</td></tr>`}</tbody></table></div>
        <p class="mute small" style="margin:8px 0 0">Tocca una riga per vedere allenatori, clienti assegnati e pagamento di quella attività.</p></div>`;
    }
    function dashCoaches() {
      const d = dsh(), q = plainS(d.q), a = ui.accts || [], gname = id => ((ui.gyms || []).find(g => g.id === id) || {}).name || '';
      let rows = a.filter(x => x.role === 'coach' || x.role === 'head').map(co => ({ co, n: a.filter(x => x.role === 'client' && x.coach_id === co.id).length, a30: act30Of(x => x.coach_id === co.id) }))
        .filter(r => !q || plainS(r.co.full_name + ' ' + gname(r.co.gym_id)).includes(q));
      const k = d.sortC === 'name' ? (r => plainS(r.co.full_name)) : d.sortC === 'gym' ? (r => plainS(gname(r.co.gym_id))) : (r => r.n);
      rows.sort((x, y) => { const p = k(x), r = k(y); return d.sortC === 'clients' ? (r - p) || plainS(x.co.full_name).localeCompare(plainS(y.co.full_name)) : (p < r ? -1 : p > r ? 1 : 0); });
      const B = (key, l) => `<button class="ghost sm" style="padding:2px 4px;font-weight:${d.sortC === key ? 700 : 400}" data-act="dSortC" data-k="${key}">${l}${d.sortC === key ? ' ▼' : ''}</button>`;
      return `<div class="card"><h2>Allenatori e carico clienti</h2><p class="mute small" style="margin-top:0">Per trovare l'allenatore giusto: ordina per numero di clienti e confronta le attività.</p><div style="overflow-x:auto"><table style="width:100%;min-width:480px"><thead><tr><th style="text-align:left">${B('name', 'Allenatore')}</th><th style="text-align:left">${B('gym', 'Attività')}</th><th>${B('clients', 'Clienti')}</th><th>Attivi 30 gg</th><th></th></tr></thead><tbody>
        ${rows.map(r => `<tr><td style="text-align:left"><b>${esc(r.co.full_name)}</b>${r.co.active ? '' : ' <span class="chip warn">disattivato</span>'}</td><td style="text-align:left" class="small">${esc(gname(r.co.gym_id))}</td><td><b>${r.n}</b></td><td>${r.a30}</td><td><button class="sm" data-act="dCoach" data-gym="${r.co.gym_id}" data-id="${r.co.id}">Vedi clienti</button></td></tr>`).join('') || '<tr><td colspan="5" class="mute small">Nessun allenatore.</td></tr>'}</tbody></table></div></div>`;
    }
    views.gyms = function () {
      X.ensureAdmin(); X.ensureClients();
      return `<h1>Dashboard</h1>${ui.admErr ? `<div class="msg danger small">${esc(ui.admErr)}</div>` : ''}${quick()}
        ${!ui.admLoaded ? '<p class="mute">Caricamento…</p>' : dashKpi()}
        ${billSummary()}
        <div class="card"><div class="row wrap"><button class="sm primary" data-act="gymNew">+ Nuova palestra</button><button class="sm" data-act="gymReload">Aggiorna</button><button class="sm" data-act="xlsxAll">Excel di tutti</button><button class="sm" data-act="csvAll">CSV di tutti</button></div>
        <p class="mute small" style="margin-bottom:0">Crei la palestra insieme al suo allenatore principale. Poi è lui a creare allenatori e clienti.</p></div>
        ${dashGyms()}${dashCoaches()}${nutriCard()}`;
    };
    /* ---- piani, limiti e sezioni dell'app (per palestra e per singolo cliente) ---- */
    const PL = () => ui.planCat || { features: [], plans: [] };
    const ensurePlans = () => { if (ui.planCat || ui.planBusy || !(A.enabled && A.me)) return; ui.planBusy = true; A.plans().then(v => { ui.planCat = v; ui.planBusy = false; c.render(); }).catch(() => { ui.planBusy = false; }); };
    const gymById = gid => A.me.role === 'admin' ? (ui.gyms || []).find(x => x.id === gid) : A.gym;
    const planOfG = g => g && g.plan ? PL().plans.find(p => p.id === g.plan) || null : null;
    const gymEff = (g, k) => { const pl = planOfG(g); let v = pl ? pl.features.includes(k) : true; const o = (g && g.features) || {}; if (o[k] !== undefined) v = !!o[k]; return v; };
    const userEff = (g, a, k) => { const o = (a && a.features) || {}; return o[k] !== undefined ? !!o[k] : gymEff(g, k); };
    const PER = { month: 'Mensile', semester: 'Semestrale', year: 'Annuale' }, PM = { month: 1, semester: 6, year: 12 };
    const addMonths = (iso, n) => { const d = new Date((iso || new Date().toISOString().slice(0, 10)) + 'T12:00:00'); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };
    const planPrice = (pl, per) => pl ? ({ month: pl.m, semester: pl.s, year: pl.y })[per] : null;
    function featRows(g, canOutside) {
      return PL().features.map(f => { const on = gymEff(g, f.k), pl = planOfG(g), out = pl && !pl.features.includes(f.k);
        return `<div class="row" style="gap:8px;border-top:1px solid var(--line);padding:6px 0"><div class="grow small">${esc(f.l)}${out ? ' <span class="chip">fuori piano</span>' : ''}</div><button class="sm ${on ? 'primary' : ''}" data-act="gymFeat" data-g="${esc(g.id)}" data-k="${f.k}" data-on="${on ? 0 : 1}"${!on && out && !canOutside ? ' disabled' : ''}>${on ? 'Attiva' : 'Spenta'}</button></div>`; }).join('');
    }
    function planCard(g) {
      ensurePlans(); const cat = PL(); if (!cat.plans.length) return '<div class="gd-card" style="margin-top:12px"><h3>Piano e sezioni</h3><p class="mute small">Caricamento…</p></div>';
      const d = ui.planDraft && ui.planDraft.gid === g.id ? ui.planDraft : (ui.planDraft = { gid: g.id, plan: g.plan || '', period: g.plan_period || 'year', until: g.plan_until || '' });
      const cl = (ui.accts || []).filter(x => x.gym_id === g.id && x.role === 'client' && x.active).length, pl = cat.plans.find(p => p.id === d.plan), saved = planOfG(g);
      const chip = (v, l, cur, act, attr) => `<button class="sm ${cur === v ? 'primary' : ''}" data-act="${act}" ${attr}="${esc(v)}">${l}</button>`;
      const pr = planPrice(pl, d.period);
      return `<div class="gd-card" style="margin-top:12px"><h3>Piano e sezioni</h3>
        <p class="small mute" style="margin:0 0 6px">${saved ? `Piano attuale: <b>${esc(saved.name)}</b> · ${esc(PER[g.plan_period] || '')}${g.plan_until ? ' · fino al ' + dIt(g.plan_until) : ''} · atleti attivi <b>${cl}</b> su ${saved.max_clients}` : `Nessun piano: tutte le sezioni sono libere e senza limiti (atleti attivi ${cl}).`}</p>
        <div class="row wrap" style="gap:6px">${chip('', 'Nessun piano', d.plan, 'planPick', 'data-p')}${cat.plans.map(p => chip(p.id, esc(p.name), d.plan, 'planPick', 'data-p')).join('')}</div>
        ${pl ? `<div class="small" style="margin:8px 0 4px">Fino a <b>${pl.max_clients}</b> atleti attivi · include: ${esc(pl.features.map(k => (cat.features.find(f => f.k === k) || {}).l || k).join(', '))}</div>
        <div class="row wrap" style="gap:6px">${['month', 'semester', 'year'].map(k => chip(k, PER[k] + ' · € ' + planPrice(pl, k), d.period, 'planPeriod', 'data-pe')).join('')}</div>
        <label for="pl_until">Scadenza</label><input id="pl_until" type="date" value="${esc(d.until || '')}">
        <p class="mute small" style="margin:6px 0 0">Equivale a € ${(pr / PM[d.period]).toFixed(2).replace('.', ',')} al mese.</p>` : ''}
        <div class="row wrap" style="gap:8px;margin-top:10px"><button class="primary" data-act="planSave" data-id="${esc(g.id)}">Salva piano</button>${pl ? `<button class="sm" data-act="planRenew" data-id="${esc(g.id)}">Rinnova di ${PER[d.period].toLowerCase()}</button><button class="sm" data-act="planBill" data-id="${esc(g.id)}">Imposta l'importo nel Pagamento</button>` : ''}</div>
        <h3 style="margin:14px 0 4px">Sezioni per tutti i clienti</h3>${featRows(g, true)}
        <p class="mute small" style="margin:8px 0 0">Spegnendo una sezione tutti i clienti della palestra smettono di vederla entro pochi minuti; le scelte fatte sul singolo cliente su quella sezione vengono azzerate. I dati restano salvati. Il limite di atleti blocca la creazione di nuovi clienti oltre il massimo.</p></div>`;
    }
    function teamFeatCard() {
      const g = A.gym; if (!g) return ''; ensurePlans(); if (!PL().features.length) return '';
      const pl = planOfG(g);
      return `<div class="gd-card" style="margin-bottom:12px"><h3>Sezioni dei clienti</h3><p class="small mute" style="margin:0 0 6px">${pl ? `Piano <b>${esc(pl.name)}</b>${g.plan_until ? ' · fino al ' + dIt(g.plan_until) : ''}. ` : ''}Attiva o spegni una sezione per tutti i tuoi clienti con un tocco. Per un solo cliente apri la sua scheda.</p>${featRows(g, false)}</div>`;
    }
    function userFeatBlock(a) {
      if (!a || a.role !== 'client') return ''; ensurePlans(); const cat = PL(); if (!cat.features.length) return '';
      const g = gymById(a.gym_id), own = a.features || {}, hasOwn = Object.keys(own).length > 0;
      return `<label>Sezioni visibili a questo cliente</label>${cat.features.map(f => { const on = userEff(g, a, f.k), custom = own[f.k] !== undefined;
        return `<div class="row" style="gap:8px;border-top:1px solid var(--line);padding:5px 0"><div class="grow small">${esc(f.l)}${custom ? ' <span class="chip">solo per lui</span>' : ''}</div><button class="sm ${on ? 'primary' : ''}" data-act="userFeat" data-u="${esc(a.id)}" data-k="${f.k}" data-on="${on ? 0 : 1}">${on ? 'Attiva' : 'Spenta'}</button></div>`; }).join('')}${hasOwn ? `<button class="sm" style="margin-top:6px" data-act="userFeatReset" data-u="${esc(a.id)}">Torna alle impostazioni della palestra</button>` : ''}`;
    }
    const featDone = async () => { try { await A.refreshGym(); } catch (e) { } try { await loadClients(); } catch (e) { } await reload(); };
    acts.gymFeat = async t => { try { await A.setFeatures('gym', t.dataset.g, { [t.dataset.k]: t.dataset.on === '1' }); toast('Sezione aggiornata'); await featDone(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.userFeat = async t => { try { await A.setFeatures('user', t.dataset.u, { [t.dataset.k]: t.dataset.on === '1' }); toast('Sezione aggiornata'); await featDone(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.userFeatReset = async t => { try { await A.clearFeatures('user', t.dataset.u, PL().features.map(f => f.k)); toast('Ora segue la palestra'); await featDone(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.planPick = t => { const d = ui.planDraft; if (!d) return; d.plan = t.dataset.p; if (d.plan && !d.until) d.until = addMonths(null, PM[d.period]); c.render(); };
    acts.planPeriod = t => { const d = ui.planDraft; if (!d) return; d.period = t.dataset.pe; d.until = addMonths(null, PM[d.period]); c.render(); };
    acts.planSave = async t => { const d = ui.planDraft; if (!d) return; const u = document.getElementById('pl_until'); if (u) d.until = u.value; try { await A.setGymPlan(t.dataset.id, d.plan || null, d.period, d.until || null); toast('Piano salvato'); ui.planDraft = null; await reload(); } catch (e) { toast('Non salvato: ' + e.message); } };
    acts.planRenew = async t => { const d = ui.planDraft, g = (ui.gyms || []).find(x => x.id === t.dataset.id); if (!d || !g) return; const base = g.plan_until && g.plan_until > new Date().toISOString().slice(0, 10) ? g.plan_until : null; d.until = addMonths(base, PM[d.period]); try { await A.setGymPlan(g.id, d.plan, d.period, d.until); toast('Rinnovato fino al ' + dIt(d.until)); ui.planDraft = null; await reload(); } catch (e) { toast('Non salvato: ' + e.message); } };
    acts.planBill = async t => { const d = ui.planDraft, pl = d && PL().plans.find(p => p.id === d.plan); if (!pl) return; const price = Math.round(planPrice(pl, d.period) / PM[d.period] * 100) / 100; try { await A.billingSet('gym', t.dataset.id, { mode: 'paid', price, trial_until: null, note: 'Piano ' + pl.name + ' ' + (PER[d.period] || '').toLowerCase() }); bl().loaded = false; toast('Importo mensile impostato: € ' + price); c.render(); } catch (e) { toast('Non salvato: ' + e.message); } };
    views.gym = function () {
      X.ensureAdmin(); X.ensureClients(); const g = (ui.gyms || []).find(x => x.id === ui.sub.id); if (!g) return `<div class="row"><button class="ghost" data-act="gymBack">← Palestre</button></div><p class="mute">Caricamento…</p>`;
      const k = gymStats(g), ord = { head: 0, coach: 1, nutri: 1, client: 2 };
      return `<div class="row"><button class="ghost" data-act="gymBack">← Palestre</button></div><h1>${esc(g.name)}</h1>
        <div class="card"><div class="row wrap"><button class="sm" data-act="bkGym" data-id="${g.id}" data-nm="${esc(g.name)}">Backup</button><button class="sm" data-act="gymActive" data-id="${g.id}" data-on="${g.active ? 0 : 1}">${g.active ? 'Disattiva palestra' : 'Riattiva palestra'}</button><button class="sm primary" data-act="lensOpen" data-id="${g.id}">Vedi come l'allenatore</button><button class="sm primary" data-act="xlsxGym" data-id="${g.id}">Excel della palestra</button><button class="sm" data-act="csvGym" data-id="${g.id}">CSV</button></div>
        <p class="mute small" style="margin-bottom:0">Disattivando la palestra nessuno dei suoi account può più entrare. I dati restano e li riattivi quando vuoi.</p></div>
        <div class="card"><h3>Nome della palestra</h3><div class="row wrap" style="gap:8px"><input id="gymNm" value="${esc(g.name)}" maxlength="80" aria-label="Nome della palestra" style="flex:1;min-width:180px"><button class="sm primary" data-act="gymRename" data-id="${esc(g.id)}">Salva nome</button></div><p class="mute small" style="margin:8px 0 0">Il nuovo nome compare subito per tutti gli account della palestra (all'apertura dell'app), nelle liste, nelle recensioni e nelle prossime esportazioni. Le copie di sicurezza già salvate restano com'erano.</p></div>
        <div class="card"><h2>Pagamento</h2>${billPanel('gym', g.id)}</div>
        <div class="card"><h2>Account (${k.list.length})</h2>${k.list.slice().sort((a, b) => ord[a.role] - ord[b.role] || a.full_name.localeCompare(b.full_name)).map(acctRow).join('') || '<p class="mute small">Nessun account.</p>'}</div>`;
    };
    views.newGym = function () {
      return `<div class="row"><button class="ghost" data-act="gymBack">← Palestre</button></div><h1>Nuova palestra</h1>
        <form class="card" id="newGymForm" autocomplete="off"><label for="ng_g">Nome della palestra</label><input id="ng_g" name="gym" required>
        <h3>Allenatore principale</h3><label for="ng_n">Nome</label><input id="ng_n" name="name" required><label for="ng_s">Cognome</label><input id="ng_s" name="surname" required>
        <label for="ng_p">Password iniziale (min. 8 caratteri)</label><input id="ng_p" name="password" minlength="8" required autocomplete="off"><p class="mute small" style="margin:4px 0 0">Al primo accesso sceglierà la sua password.</p>
        <button class="primary" style="margin-top:12px;width:100%">Crea palestra e accesso</button></form>`;
    };
    views.nutri = function () {
      setTimeout(() => { const el = document.getElementById('nutriMount'); if (el && F.NutriApp) F.NutriApp.mount(el); }, 0);
      return `<h1>Nutrizione</h1><div id="nutriMount"><div class="card mute">Caricamento…</div></div>`;
    };
    views.agents = function () {
      const url = 'https://mhadhbimedwork-crypto.github.io/agentclip/';
      return `<h1>Agenti AgentClip</h1><div class="card"><p class="small" style="margin-top:0">Squadra di controllo automatica: collaudatore delle schede alimentari, revisore alimenti, sicurezza e rilascio. Lavorano ogni notte su GitHub, senza intelligenza artificiale e senza consumare token.</p><p class="small mute">La dashboard mostra solo conteggi e testi di controllo: gli agenti non leggono dati di clienti, palestre o account.</p><a class="btn primary" style="display:block;text-align:center;text-decoration:none;padding:12px" href="${esc(url)}" target="_blank" rel="noopener">Apri la dashboard AgentClip</a></div>`;
    };
    views.team = function () {
      X.ensureAdmin(); const adm = A.me.role === 'admin', coaches = (ui.accts || []).filter(a => (adm ? (a.role === 'coach' || a.role === 'head' || a.role === 'nutri') && inLens(a) : (a.role === 'coach' || a.role === 'nutri')));
      return `<h1>Team${A.gym ? ' · ' + esc(A.gym.name) : ''}</h1>${lensBar()}${ui.admErr ? `<div class="msg danger small">${esc(ui.admErr)}</div>` : ''}
        <div class="card"><div class="row wrap"><button class="sm primary" data-act="coachNew">+ Nuovo allenatore</button><button class="sm primary" data-act="nutriNew">+ Nuovo nutrizionista</button></div><p class="mute small" style="margin-bottom:0">Gli allenatori possono creare clienti e gestire i loro dati. Con "vede tutti i clienti" vedono quelli di tutta la palestra. Per rendere nutrizionista un allenatore già esistente spunta "anche nutrizionista" sulla sua riga.</p></div>
        <div class="card"><h2>Allenatori e nutrizionisti (${coaches.length})</h2>${!ui.admLoaded ? '<p class="mute small">Caricamento…</p>' : ''}${coaches.map(acctRow).join('') || (ui.admLoaded ? '<p class="mute small">Ancora nessun allenatore oltre a te.</p>' : '')}</div>`;
    };
    function acctExtra(p) {
      const a = p._acct; if (!a) return '';
      X.ensureAdmin(); const r = A.me.role; let h = '';
      if (r !== 'coach') { const cs = (ui.accts || []).filter(x => x.gym_id === a.gym_id && (x.role === 'coach' || x.role === 'head') && x.active); if (cs.length) h += `<label for="asg">Allenatore assegnato</label><select id="asg" data-asg="${esc(p._uid)}">${cs.map(x => `<option value="${x.id}" ${x.id === a.coach_id ? 'selected' : ''}>${esc(x.full_name)}</option>`).join('')}</select>`; }
      h += `<label for="mod">Servizi attivi</label><select id="mod" data-mod="${esc(p._uid)}">${[['both', 'Allenamento e dieta'], ['train', 'Solo allenamento'], ['diet', 'Solo dieta']].map(([v, l]) => `<option value="${v}" ${(a.modules || 'both') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
      h += userFeatBlock(a);
      if (r === 'admin') h += `<div class="msg small" style="margin:8px 0">Ripristino dati su richiesta della palestra: serve il blocco di sicurezza sbloccato (Profilo → Console).</div><label class="btn sm" style="margin:0 0 8px;display:inline-flex">Ripristina da file .json<input type="file" id="rstFile" data-id="${esc(p._uid)}" accept=".json" hidden></label>`;
      return h;
    }
    acts.gymRename = async t => {
      const el = document.getElementById('gymNm'), nm = ((el && el.value) || '').replace(/\s+/g, ' ').trim(), g = (ui.gyms || []).find(x => x.id === t.dataset.id);
      if (!nm) return toast('Scrivi il nome della palestra.');
      if (g && g.name === nm) return toast('Il nome è già questo.');
      if (!confirm(`Cambiare il nome della palestra${g ? ' «' + g.name + '»' : ''} in «${nm}»?\n\nIl nuovo nome compare per tutti gli account della palestra.`)) return;
      try {
        const r = await A.renameGym(t.dataset.id, nm); const n = (r && r.name) || nm;
        if (g) g.name = n; if (A.gym && A.gym.id === t.dataset.id) A.gym.name = n;
        (ui.accts || []).forEach(a => { if (a.gym_id === t.dataset.id && a.gym) a.gym.name = n; });
        ui.clLoaded = false; ui.admLoaded = false; ui.gymsLoaded = false; toast('Nome cambiato in «' + n + '».'); c.render();
      } catch (e) { toast('Nome non cambiato: ' + (e && e.message || e)); }
    };
    acts.gymNew = () => { ui.sub = { type: 'newGym' }; c.render(); window.scrollTo(0, 0); };
    acts.gymBack = () => { ui.sub = null; ui.tab = 'gyms'; c.render(); };
    acts.gymOpen = t => { ui.sub = { type: 'gym', id: t.dataset.id }; c.render(); window.scrollTo(0, 0); };
    acts.gymReload = reload;
    acts.garaCoachOff = t => { const p = find(t.dataset.id); if (!p || !p.gara) return; if (!confirm(`Rimuovere ${p.name} dall’elenco degli atleti di gara?\n\nL’atleta non viene toccato: la rimozione vale su questo dispositivo e torna visibile solo se l’atleta apre una nuova gara.`)) return; F.garaOffSet(p, t.dataset.id); c.render(); toast('Rimosso dall’elenco gara'); };
    acts.gymActive = async t => { const on = t.dataset.on === '1'; if (!on && !confirm('Disattivare la palestra? Nessuno dei suoi account potrà entrare finché non la riattivi.')) return; try { await A.setGymActive(t.dataset.id, on); await reload(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.nutriNew = () => { ui.sub = { type: 'newClient', role: 'nutri', back: A.me && A.me.role === 'admin' ? 'gyms' : 'team' }; c.render(); window.scrollTo(0, 0); };
    acts.coachNew = () => { ui.sub = { type: 'newClient', role: 'coach', back: A.me && A.me.role === 'admin' ? 'gyms' : 'team' }; c.render(); window.scrollTo(0, 0); };
    acts.acctReset = async t => { const pw = prompt('Password temporanea generata (puoi cambiarla). Dettala alla persona: al primo accesso ne sceglierà una sua.', genPw()); if (!pw) return; try { await A.resetPassword(t.dataset.id, pw); toast('Password reimpostata'); await reload(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.acctActive = async t => { const on = t.dataset.on === '1', a = (ui.accts || []).find(x => x.id === t.dataset.id) || {}; if (on && isAdm()) return reactDlg(t.dataset.id, a.full_name || ''); try { const r = await A.setActive(t.dataset.id, on); if (!on && r && r.backup) saveBk('FORGIA_backup_' + fileSlug(a.full_name || 'account') + '_' + today() + '.json', r.backup); await reload(); toast(on ? 'Riattivato' : 'Copia di sicurezza salvata e disattivato'); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.acctDelete = async t => { const a = (ui.accts || []).find(x => x.id === t.dataset.id); if (!confirm(`Eliminare l'account di ${a ? a.full_name : ''} e i dati collegati? Non si può annullare.`) || !confirm('Ultima conferma: eliminare davvero?')) return; try { await A.deleteUser(t.dataset.id); await reload(); toast('Account eliminato'); } catch (e) { toast('Non riuscito: ' + e.message); } };
    const gymProfiles = id => X.clients().filter(p => p._acct && p._acct.gym_id === id), gymName = id => ((ui.gyms || []).find(g => g.id === id) || {}).name || 'palestra';
    acts.xlsxGym = t => exportXlsx(gymProfiles(t.dataset.id), 'TLZ_' + F.safeName(gymName(t.dataset.id)));
    acts.csvGym = t => exportCsv(gymProfiles(t.dataset.id), 'TLZ_' + F.safeName(gymName(t.dataset.id)));

    /* ---------- verifica a due passaggi dell'amministratore ---------- */
    const mfaStore = { get() { try { return JSON.parse(localStorage.getItem('tlz.mfa.pending') || 'null'); } catch (e) { return null; } }, set(v) { try { localStorage.setItem('tlz.mfa.pending', JSON.stringify(v)); } catch (e) { } }, clear() { try { localStorage.removeItem('tlz.mfa.pending'); } catch (e) { } } };
    X.mfaDone = () => mfaStore.clear();
    const qrSvg = uri => { try { const q = qrcode(0, 'M'); q.addData(uri); q.make(); return q.createSvgTag({ cellSize: 6, margin: 4, scalable: true }); } catch (e) { return ''; } };
    async function startMfa() { try { const f = await A.mfaFactor(); if (f) ui.mfa = { id: f.id }; else { let p = mfaStore.get(); if (!p || !p.id || !p.secret) { const e = await A.mfaEnroll(); p = { id: e.id, secret: e.totp.secret, uri: e.totp.uri || ('otpauth://totp/TLZ:console?secret=' + e.totp.secret + '&issuer=TLZ') }; mfaStore.set(p); } ui.mfa = { id: p.id, enroll: true, secret: p.secret, uri: p.uri }; } } catch (e) { ui.mfa = { err: e.message }; } c.render(); }
    acts.mfaNew = () => { mfaStore.clear(); ui.mfa = null; c.render(); };
    views.mfa = function () {
      const m = ui.mfa; if (!m) { ui.mfa = { busy: true }; startMfa(); return '<p class="mute" style="padding:20px">Caricamento…</p>'; }
      if (m.busy) return '<p class="mute" style="padding:20px">Caricamento…</p>';
      if (m.err && !m.id) return `<div class="msg danger" style="margin:16px">${esc(m.err)}</div><button class="ghost" data-act="logout">Esci</button>`;
      return `<div class="card hero"><h1>Verifica a due passaggi</h1><p>${m.enroll ? 'Prima volta: scansiona il codice con Google Authenticator, Microsoft Authenticator o simili, poi scrivi il codice a 6 cifre.' : "Scrivi il codice a 6 cifre dell'app di verifica."}</p></div>
        <form class="card" id="mfaForm">${m.enroll ? `<div style="background:#fff;padding:8px;border-radius:8px;width:220px;max-width:100%" aria-label="Codice QR">${qrSvg(m.uri)}</div><p class="small mute">Non riesci a scansionare? Nell'app di verifica scegli «Inserisci chiave» e scrivi questa chiave (tipo: basato sul tempo):</p><p><code style="font-size:1.05em;word-break:break-all;user-select:all">${esc(m.secret)}</code></p>${m.uri ? `<p class="small"><a href="${esc(m.uri)}">Se sei dal telefono, tocca qui per aprire l'app di verifica</a></p>` : ''}` : ''}
        <label for="mf_c">Codice</label><input id="mf_c" name="code" inputmode="numeric" autocomplete="one-time-code" required>
        ${m.err ? `<div class="msg danger small" style="margin-top:8px">${esc(m.err)}</div>` : ''}<button class="primary" style="margin-top:12px;width:100%">Conferma</button><button type="button" class="ghost" style="margin-top:8px" data-act="logout">Esci</button>${m.enroll ? '<button type="button" class="ghost" style="margin-top:8px" data-act="mfaNew">Genera una nuova chiave</button>' : ''}</form>`;
    };

    /* ---------- blocco di sicurezza in scrittura (solo amministratore) ---------- */
    X.lockCard = function () {
      if (!(A.enabled && A.isAdmin())) return '';
      const l = ui.lock; if (!l && !ui.lockBusy) { ui.lockBusy = true; A.lockState().then(v => { ui.lock = v; ui.lockBusy = false; c.render(); }).catch(() => { ui.lock = { open: false }; ui.lockBusy = false; }); }
      const open = !!(l && l.open);
      return `<div class="card" style="${open ? 'border-color:var(--warn)' : ''}"><h2>Blocco in scrittura</h2><p class="small">${open ? '<span class="chip warn">sbloccato</span> puoi modificare i dati degli utenti.' : '<span class="chip ok">attivo</span> leggi tutto ma non puoi modificare i dati degli utenti.'}</p>
        <button class="sm ${open ? 'primary' : ''}" data-act="lockToggle">${open ? 'Blocca' : 'Sblocca'}</button>
        <p class="mute small" style="margin-bottom:0">Lo gestisci solo tu, con un click, quando vuoi. Ogni cambio è nel registro accessi.</p></div>`;
    };
    acts.lockToggle = async () => { const open = !(ui.lock && ui.lock.open); try { await A.setLock(open); ui.lock = await A.lockState(); c.render(); toast(open ? 'Sbloccato' : 'Bloccato'); } catch (e) { toast('Non riuscito: ' + e.message); } };

    /* ---------- area sviluppatore ---------- */
    views.dev = function () {
      if (!devMode()) return '<p class="mute">Area non disponibile.</p>';
      const dev = ui.dev = ui.dev || {}, st = S(), size = (() => { try { return Math.round(JSON.stringify(st).length / 1024); } catch (e) { return 0; } })();
      if (A.enabled && !dev.loaded && !dev.busy) { dev.busy = true; Promise.all([A.listAccounts().catch(() => []), A.audit(60).catch(() => []), A.config().catch(() => [])]).then(([a, l, k]) => { dev.accounts = a; dev.log = l; dev.cfg = k; dev.loaded = true; dev.busy = false; c.render(); }); }
      const rows = (dev.accounts || []);
      return `<div class="row"><button class="ghost" data-act="devBack">← Profilo</button></div><h1>Area sviluppatore</h1>
        <div class="card"><h2>Stato</h2><table class="sets" style="text-align:left"><tbody>
          <tr><td style="text-align:left">Versione</td><td>${esc(F.VERSION.version)} (build ${F.VERSION.build})</td></tr>
          <tr><td style="text-align:left">Modalità</td><td>${A.enabled ? 'con server' : 'solo dispositivo'}</td></tr>
          <tr><td style="text-align:left">Ruolo</td><td>${A.me ? esc(A.roles[A.me.role]) : 'locale'}</td></tr>
          <tr><td style="text-align:left">Profili/clienti</td><td>${A.enabled ? (ui.cl || []).length : st.profiles.length}</td></tr>
          <tr><td style="text-align:left">Dati locali</td><td>${size} KB</td></tr>
          <tr><td style="text-align:left">Ultimo backup</td><td>${st.settings.backup && st.settings.backup.lastAt ? esc(st.settings.backup.lastAt.slice(0, 10)) : '–'}</td></tr></tbody></table>
          <div class="row wrap" style="margin-top:10px"><button class="sm" data-act="devDiag">Copia diagnostica</button><button class="sm" data-act="devExportAll">Esporta tutto (Excel)</button><button class="sm" data-act="checkUpdate">Controlla aggiornamenti</button>${A.enabled ? '<button class="sm" data-act="devReload">Ricarica dal server</button>' : ''}</div>
          <p class="mute small">La diagnostica non contiene dati personali: solo versione, contatori e browser.</p></div>
        ${X.lockCard()}
        ${A.enabled ? `<div class="card"><h2>Account (${rows.length})</h2>${dev.busy ? '<p class="mute small">Caricamento…</p>' : ''}${rows.map(a => `<div class="row small" style="border-top:1px solid var(--line);padding:5px 0"><span class="grow"><b>${esc(a.full_name)}</b> <span class="mute">${esc(a.username)}</span></span><span class="chip">${esc(A.roles[a.role] || a.role)}</span>${a.active ? '' : ' <span class="chip warn">off</span>'}</div>`).join('')}</div>
        ${A.enabled ? X.mfaCard(dev) : ''}
        <div class="card"><h2>Registro accessi</h2>${(dev.log || []).map(l => `<div class="small" style="border-top:1px solid var(--line);padding:4px 0"><span class="mute">${esc(String(l.at).slice(0, 16).replace('T', ' '))}</span> ${esc(l.action)}${l.detail && l.detail.username ? ' · ' + esc(l.detail.username) : ''}</div>`).join('') || '<p class="mute small">Vuoto.</p>'}</div>
        <div class="card"><h2>Impostazioni remote</h2><p class="mute small" style="margin-top:0">Valori letti da tutti gli utenti (es. messaggio di manutenzione) senza pubblicare una nuova versione.</p>
          ${(dev.cfg || []).map(k => `<div class="small" style="padding:3px 0"><b>${esc(k.key)}</b>: ${esc(JSON.stringify(k.value))}</div>`).join('')}
          <div class="row" style="margin-top:6px"><input id="cfgK" placeholder="chiave" style="width:35%"><input id="cfgV" placeholder='valore JSON, es. "testo"' class="grow"><button class="sm" data-act="devCfg">Salva</button></div></div>
        <div class="card"><h2>✦ Assistente IA esercizi</h2><p class="mute small" style="margin-top:0">Corregge alias ed esercizi non riconosciuti. Usa Claude Haiku: consuma pochi token e risponde subito.</p>
          <textarea id="aiProblem" rows="3" placeholder='Es. "Affondo bulgaro singolo su panca" non viene riconosciuto nelle schede di tre coach' style="width:100%;box-sizing:border-box;margin-bottom:6px;resize:vertical"></textarea>
          <div class="row" style="gap:6px"><button class="sm primary" data-act="aiExercise" ${dev.aiBusy ? 'disabled' : ''}>${dev.aiBusy ? 'Analisi…' : 'Analizza con IA'}</button></div>
          ${dev.aiResult ? `<div class="msg" style="margin-top:8px;white-space:pre-wrap;font-size:.85em">${esc(dev.aiResult)}</div>` : ''}
          ${dev.aiErr ? `<div class="msg danger small" style="margin-top:8px">${esc(dev.aiErr)}</div>` : ''}</div>` : `<div class="card"><h2>Server</h2><p class="small">Nessun server collegato: l'app lavora solo sul dispositivo. Per attivarlo segui <code>server/supabase/README.md</code> e inserisci indirizzo e chiave pubblica in <code>gym-config.json</code>.</p></div>`}`;
    };
    acts.devBack = () => { ui.sub = null; ui.tab = 'me'; c.render(); };
    acts.devReload = () => { ui.dev = {}; c.render(); };
    acts.devDiag = async () => { const st = S(), txt = JSON.stringify({ app: F.VERSION, server: A.enabled, role: A.me && A.me.role, profiles: st.profiles.length, sessions: st.profiles.reduce((a, p) => a + (p.sessions || []).length, 0), ua: navigator.userAgent, at: new Date().toISOString() }, null, 1); try { await navigator.clipboard.writeText(txt); toast('Diagnostica copiata'); } catch (e) { toast('Copia non riuscita'); } };
    acts.devExportAll = () => exportXlsx(X.clients(), 'Tutti_i_dati');
    acts.devCfg = async () => { const k = $v('cfgK'), v = $v('cfgV'); if (!k) return; let val; try { val = JSON.parse(v); } catch (e) { val = v; } try { await A.setConfig(k, val); ui.dev = {}; c.render(); toast('Salvato'); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.aiExercise = async () => {
      const dev = ui.dev = ui.dev || {}, prob = $v('aiProblem').trim();
      if (!prob) { toast('Scrivi prima il problema da analizzare'); return; }
      dev.aiBusy = true; dev.aiResult = ''; dev.aiErr = ''; c.render();
      try {
        const r = await A.aiExercise(prob);
        dev.aiResult = r.suggestion || '(nessuna risposta)';
      } catch (e) { dev.aiErr = e.message; }
      dev.aiBusy = false; c.render();
    };
    const $v = id => (document.getElementById(id) || {}).value || '';

    /* ---------- menù profili in alto (account, profili collegati, creazione profili) ---------- */
    const roleName = r => (A.roles && A.roles[r]) || r;
    function ownSection() {
      const me = A.me; if (!me || !['admin', 'head', 'coach'].includes(me.role)) return '';
      const own = (ui.own || []).map(id => (ui.accts || []).find(a => a.id === id) || (ui.cl || []).map(p => ({ id: uidOf(p), full_name: p.name, role: 'client' })).find(a => a.id === id)).filter(Boolean);
      if (me.role === 'admin') return '';
      return `<h3 style="margin:12px 0 6px">Il mio profilo atleta</h3>${own.length ? own.map(a => `<button class="sm primary" style="width:100%;margin-bottom:6px" data-act="ownGo" data-id="${esc(a.id)}">Passa al mio profilo atleta · ${esc(a.full_name)}</button>`).join('') : (ui.own || []).length ? `<button class="sm primary" style="width:100%" data-act="ownGo" data-id="${esc(ui.own[0])}">Passa al mio profilo atleta</button>` : `<p class="mute small" style="margin:0 0 6px">Ti serve un profilo personale per allenarti: stesso nome e cognome, dati separati dai tuoi clienti. Entri e torni con un tocco, senza altra password.</p><button class="sm" style="width:100%" data-act="ownCreate" ${ui.ownBusy ? 'disabled' : ''}>${ui.ownBusy ? 'Creo…' : 'Crea il mio profilo atleta'}</button>`}${ui.ownErr ? `<div class="msg danger small" style="margin-top:6px">${esc(ui.ownErr)}</div>` : ''}`;
    }
    acts.ownGo = t => { acts.impGo(t); };
    acts.mfaRst = async t => { const nm = t.dataset.nm || ''; if (!confirm('Azzerare la verifica a due passaggi di ' + nm + '?\nAl prossimo accesso dovrà registrarla di nuovo (se è obbligatoria per il suo ruolo).')) return; try { const r = await A.mfaReset(t.dataset.id); toast('Verifica a due passaggi azzerata (' + (r.fattori || 0) + ')'); } catch (e) { toast('Non riuscito: ' + e.message); } };
    const MFA_ROLES = [['head', 'Responsabili palestra'], ['coach', 'Allenatori'], ['nutri', 'Nutrizionisti'], ['client', 'Clienti']];
    const mfaCfg = dev => { const k = (dev.cfg || []).find(x => x.key === 'mfa_roles'); return (k && k.value) || {}; };
    X.mfaCard = dev => { const m = mfaCfg(dev); return `<div class="card"><h2>Verifica a due passaggi (2FA)</h2><p class="mute small" style="margin-top:0">Decidi tu chi deve usarla. L'amministratore ce l'ha sempre. Chi è obbligato, al prossimo accesso registra l'app di verifica (Google/Microsoft Authenticator) e senza il codice non vede nessun dato.</p>${MFA_ROLES.map(([r, n]) => `<label class="row small" style="padding:6px 0;border-top:1px solid var(--line);cursor:pointer"><span class="grow">${n}</span><input type="checkbox" data-act="mfaRole" data-role="${r}" ${m[r] === true ? 'checked' : ''} style="width:22px;height:22px"></label>`).join('')}<p class="mute small">Se uno perde il telefono: «Azzera 2 passaggi» accanto al suo nome (in «Apri profilo»).</p></div>`; };
    acts.mfaRole = async t => { const dev = ui.dev = ui.dev || {}, m = Object.assign({ head: false, coach: false, nutri: false, client: false }, mfaCfg(dev)); const on = !!t.checked, r = t.dataset.role; if (on && !confirm('Rendere obbligatoria la verifica a due passaggi per questo ruolo?\nAl prossimo accesso tutti dovranno registrarla.')) { t.checked = false; return; } m[r] = on; try { await A.setConfig('mfa_roles', m); dev.cfg = (dev.cfg || []).filter(x => x.key !== 'mfa_roles').concat([{ key: 'mfa_roles', value: m }]); toast('Salvato'); } catch (e) { t.checked = !on; toast('Non riuscito: ' + e.message); } };
    acts.ownCreate = async () => {
      if (ui.ownBusy) return; ui.ownBusy = true; ui.ownErr = ''; c.render();
      try { const r = await A.createOwn(); ui.own = (ui.own || []).concat(r.id); ui.cl = null; ui.clLoaded = false; ui.accts = null; ui.admLoaded = false; ui.ownBusy = false; toast('Profilo atleta creato'); await A.impersonate(r.id, A.me.full_name); ui.menu = false; await c.onSignIn(); }
      catch (e) { ui.ownBusy = false; ui.ownErr = e.message; c.render(); }
    };
    /* Il profilo atleta personale di allenatori e responsabili: ben visibile nella lista clienti, non solo nel menù. */
    { const _vc = views.clients;
      views.clients = function () {
        const me = A.me, show = me && ['head', 'coach'].includes(me.role) && !(ui.sub);
        if (show && !ui.ownLoaded) { ui.ownLoaded = true; A.listOwn().then(l => { ui.own = l; c.render(); }).catch(() => { ui.own = ui.own || []; }); }
        return (show ? `<div class="card">${ownSection()}</div>` : '') + (me && ['admin', 'head', 'coach'].includes(me.role) && !ui.sub ? '<div class="row" style="margin-bottom:8px"><button class="sm" data-act="tbOpen">Tabella iscritti (stile foglio di calcolo)</button></div>' : '') + _vc.apply(this, arguments);
      }; }
    X.menuBtn = () => A.me ? `<button class="sm acctbtn" data-act="menuToggle" aria-label="Profili e account" aria-expanded="${ui.menu ? 'true' : 'false'}" title="${esc(A.me.full_name)}">${esc(A.me.full_name.trim().charAt(0).toUpperCase())}</button>` : '';
    X.menu = function () {
      const me = A.me, r = me.role, links = A.links();
      const gymAdm = !!(window.FORMA_GYM && !window.FORMA_GYM.mode && A.imp && A.imp());
      if (gymAdm) return `<section class="card acctmenu" aria-label="Profilo"><div class="row" style="justify-content:space-between;align-items:center"><div><b>${esc(me.full_name)}</b><div class="mute small">${esc(roleName(r))}${A.gym ? ' · ' + esc(A.gym.name) : ''}</div></div><button class="ghost sm" data-act="menuToggle" aria-label="Chiudi">✕</button></div><div class="row wrap" style="gap:6px;margin-top:12px"><button class="sm" data-act="logout">Esci</button></div></section>`;
      if (A.imp && A.imp()) return `<section class="card acctmenu" aria-label="Profili"><div class="row" style="justify-content:space-between;align-items:center"><div><b>${esc(me.full_name)}</b><div class="mute small">${esc(roleName(r))}${A.gym ? ' · ' + esc(A.gym.name) : ''}</div></div><button class="ghost sm" data-act="menuToggle" aria-label="Chiudi">✕</button></div><button class="sm primary" style="margin-top:10px" data-act="impBack">Torna ${esc((A.imp().from && roleName(A.imp().from.role).toLowerCase()) || 'indietro')}</button></section>`;
      const mk = [];
      if (r === 'admin') { mk.push(['gymNew', '+ Nuova palestra con allenatore principale']); mk.push(['coachNew', '+ Nuovo allenatore']); mk.push(['nutriNew', '+ Nuovo nutrizionista']); mk.push(['clientNew', '+ Nuovo cliente / atleta']); }
      if (r === 'head') { mk.push(['coachNew', '+ Nuovo allenatore']); mk.push(['nutriNew', '+ Nuovo nutrizionista']); mk.push(['clientNew', '+ Nuovo cliente']); }
      if (r === 'coach') mk.push(['clientNew', '+ Nuovo cliente']);
      return `<section class="card acctmenu" aria-label="Profili">
        <div class="row" style="justify-content:space-between;align-items:center"><div><b>${esc(me.full_name)}</b><div class="mute small">${esc(roleName(r))}${A.gym ? ' · ' + esc(A.gym.name) : ''}</div></div><button class="ghost sm" data-act="menuToggle" aria-label="Chiudi">✕</button></div>
        ${links.length ? `<h3 style="margin:12px 0 6px">Passa a</h3>${links.map(l => `<div class="row" style="gap:6px;margin-bottom:6px"><button class="sm grow" data-act="acctSwitch" data-id="${esc(l.id)}">${esc(l.name)} · ${esc(roleName(l.role))}</button><button class="ghost sm" data-act="acctUnlink" data-id="${esc(l.id)}" aria-label="Scollega">✕</button></div>`).join('')}` : ''}
        ${ui.linkOpen ? `<form id="linkForm" autocomplete="off" style="margin-top:8px"><p class="mute small">Inserisci nome, cognome e password dell'altro tuo profilo (per esempio il profilo da atleta). Resta collegato a questo dispositivo.</p>
          <label for="lk_n">Nome</label><input id="lk_n" name="name" required><label for="lk_s">Cognome</label><input id="lk_s" name="surname" required><label for="lk_p">Password</label><input id="lk_p" name="password" type="password" required autocomplete="current-password">
          ${ui.linkErr ? `<div class="msg danger small" style="margin-top:6px">${esc(ui.linkErr)}</div>` : ''}<div class="row" style="gap:6px;margin-top:8px"><button class="primary sm">Collega</button><button type="button" class="ghost sm" data-act="linkClose">Annulla</button></div></form>`
          : '<button class="sm" style="margin-top:6px" data-act="linkOpen">+ Aggiungi un altro mio profilo</button>'}
        ${ownSection()}
        ${mk.length ? `<h3 style="margin:12px 0 6px">Crea profili</h3><div class="row wrap" style="gap:6px">${mk.map(([a, l]) => `<button class="sm" data-act="menuDo" data-do="${a}">${l}</button>`).join('')}</div>` : ''}
        <div class="row wrap" style="gap:6px;margin-top:12px"><button class="sm" data-act="pwChange">Cambia password</button><button class="sm" data-act="logout">Esci</button></div></section>`;
    };
    acts.menuToggle = () => { ui.menu = !ui.menu; ui.linkOpen = false; ui.linkErr = ''; if (ui.menu && A.enabled && A.me && ['head', 'coach'].includes(A.me.role) && !ui.ownLoaded) { ui.ownLoaded = true; A.listOwn().then(l => { ui.own = l; c.render(); }).catch(() => { }); } c.render(); };
    acts.menuDo = t => { ui.menu = false; const f = acts[t.dataset.do]; if (f) f(t); else c.render(); };
    acts.linkOpen = () => { ui.linkOpen = true; ui.linkErr = ''; c.render(); };
    acts.linkClose = () => { ui.linkOpen = false; ui.linkErr = ''; c.render(); };
    acts.acctUnlink = t => { A.unlink(t.dataset.id); c.render(); };
    acts.acctSwitch = async t => {
      try {
        const r = await A.switchTo(t.dataset.id);
        if (r.needLogin) { const parts = String(r.needLogin.name || '').trim().split(/\s+/); ui.lgN = parts[0] || ''; ui.lgS = parts.slice(1).join(' '); A.leave(); ui.menu = false; c.onSignOut(); return; }
        ui.menu = false; await c.onSignIn();
      } catch (e) { toast(e.message); }
    };

    /* ---------- profilo: interruttori della modalità locale ---------- */
    X.advancedCard = function () {
      const st = S();
      if (A.enabled && A.imp && A.imp() && window.FORMA_GYM && !window.FORMA_GYM.mode) return `<div class="card"><h2>Account</h2><p class="small">Profilo di <b>${esc(A.me.full_name)}</b>.</p><button class="sm" data-act="logout">Esci</button></div>`;
      if (A.enabled && A.imp && A.imp()) return `<div class="card"><h2>Account</h2><p class="small">Stai usando il profilo di <b>${esc(A.me.full_name)}</b>${A.imp().from ? ' come ' + esc(roleName(A.imp().from.role).toLowerCase()) : ''}.</p><button class="sm primary" data-act="impBack">Torna ${esc((A.imp().from && roleName(A.imp().from.role).toLowerCase()) || 'indietro')}</button></div>`;
      if (A.enabled) return `<div class="card"><h2>Account</h2><p class="small">Connesso come <b>${esc(A.me.full_name)}</b> (${esc(A.roles[A.me.role])}).</p>
        <div class="row wrap"><button class="sm" data-act="pwChange">Cambia password</button>${devMode() ? '<button class="sm" data-act="devOpen">Area sviluppatore</button>' : ''}<button class="sm" data-act="logout">Esci</button></div></div>`;
      if (window.FORMA_GYM) return '';   /* app palestra: il ruolo dell'account decide cosa si vede, niente interruttori manuali */
      return `<div class="card"><details ${ui.advOpen ? 'open' : ''}><summary style="cursor:pointer"><b>Strumenti avanzati</b></summary>
        <label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" data-adv="staffMode" style="width:auto" ${st.settings.staffMode ? 'checked' : ''}> <span class="small">Area allenatore: elenco dei profili di questo dispositivo con Excel/CSV di tutti</span></label>
        <label class="row" style="gap:8px"><input type="checkbox" data-adv="devMode" style="width:auto" ${st.settings.devMode ? 'checked' : ''}> <span class="small">Area sviluppatore: diagnostica e strumenti</span></label>
        ${devMode() ? '<button class="sm" style="margin-top:6px" data-act="devOpen">Apri area sviluppatore</button>' : ''}</details></div>`;
    };
    acts.devOpen = () => { ui.sub = { type: 'dev' }; c.render(); window.scrollTo(0, 0); };
    acts.pwChange = async () => { if (A.imp && A.imp()) return toast('Non disponibile durante l\'accesso rapido'); const a = prompt('Nuova password (almeno 8 caratteri):'); if (!a) return; try { await A.changePassword(a); toast('Password aggiornata'); } catch (e) { toast(e.message); } };
    X.onChange = function (t) {
      if (t.id === 'nc_g') { const n = document.getElementById('ncExisting'); if (n) n.innerHTML = existingPanel(t.value); return true; }
      if (t.dataset.nutri) { A.setNutri(t.dataset.nutri, t.checked).then(() => { toast(t.checked ? 'Segnato come nutrizionista' : 'Nutrizionista rimosso'); return reload(); }).catch(e => { toast('Non riuscito: ' + e.message); reload(); }); return true; }
      if (t.dataset.perm) { A.setPerms(t.dataset.perm, t.checked).then(() => toast('Permesso aggiornato')).catch(e => { toast('Non riuscito: ' + e.message); reload(); }); return true; }
      if (t.hasAttribute && t.hasAttribute('data-tbr')) { (ui.tb = ui.tb || { q: '', role: '', sort: 'name', dir: 1 }).role = t.value; c.render(); return true; }
      if (t.dataset.mod) { A.setModules(t.dataset.mod, t.value).then(async () => { toast('Servizi aggiornati'); await loadClients(); await reload(); }).catch(e => { toast('Non riuscito: ' + e.message); reload(); }); return true; }
      if (t.dataset.asg) { A.assignCoach(t.dataset.asg, t.value).then(async () => { toast('Cliente assegnato'); await loadClients(); await reload(); }).catch(e => toast('Non riuscito: ' + e.message)); return true; }
      if (t.id === 'rstOne' && t.files.length) { const fl = Array.from(t.files), uid = t.dataset.u; t.value = ''; acts.rstLoad(fl, uid); return true; }
      if (t.id === 'rstBk' && t.files.length) { const fl = Array.from(t.files); t.value = ''; acts.rstLoad(fl); return true; }
      if (t.id === 'rstFile' && t.files[0]) { const f = t.files[0], id = t.dataset.id; t.value = ''; f.text().then(async tx => { let d; try { d = JSON.parse(tx.replace(/^\ufeff/, '')); d = d.profile || d; } catch (e) { return toast('File non valido'); } const why = prompt('Motivo del ripristino (resta nel registro accessi):'); if (!why) return; try { await A.restoreData(id, d, why); toast('Dati ripristinati'); await loadClients(); c.render(); } catch (e) { toast('Non riuscito: ' + e.message); } }); return true; }
      if (t.id === 'imp_file' && t.files[0]) { const f = t.files[0]; t.value = ''; toast('Leggo il file…'); F.fileToPlanText(f).then(tx => { const r = F.parseScheda(tx); r.days = r.days.filter(d => d.exercises.length); if (!r.days.length || !r.days.some(d => d.exercises.length)) return toast('Non trovo esercizi nel file: controlla che ci siano colonne esercizio, serie e ripetizioni'); ui.sub.state = { parsed: r, raw: tx, title: f.name.replace(/\.[^.]+$/, '') }; c.render(); window.scrollTo(0, 0); }).catch(e => toast('Lettura non riuscita: ' + e.message)); return true; }
      if (t.dataset.adv) { ui.advOpen = true; S().settings[t.dataset.adv] = t.checked; c.save(); c.render(); return true; }
      if (t.id === 'impTab' && t.files[0]) { importFile(t.files[0], [P()], P().name); t.value = ''; return true; }
      if (t.id === 'impTabAll' && t.files[0]) { importFile(t.files[0], X.clients(), null); t.value = ''; return true; }
      return false;
    };
    X.onInput = function (t) { if (t.hasAttribute && t.hasAttribute('data-tq')) { (ui.tb = ui.tb || { q: '', role: '', sort: 'name', dir: 1 }).q = t.value; const pos = t.selectionStart; c.render(); const n = document.querySelector('[data-tq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return true; } if (t.hasAttribute && t.hasAttribute('data-dq')) { dsh().q = t.value; const pos = t.selectionStart; c.render(); const n = document.querySelector('[data-dq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return true; } if (t.id === 'cmpQ' || t.id === 'cmpEx') { ui[t.id] = t.value; const pos = t.selectionStart, id = t.id; c.render(); const n = document.getElementById(id); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return true; } if (t.id === 'clQ') { ui.clQ = t.value; const pos = t.selectionStart; c.render(); const n = document.getElementById('clQ'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return true; } return false; };
    /* ---------- Tabella iscritti: come un foglio di calcolo (ordina, filtra, esporta, copia in Google Sheets) ---------- */
    const TB_ROLE = { head: 'Responsabile palestra', coach: 'Allenatore', nutri: 'Nutrizionista', client: 'Atleta' };
    const TB_SRV = { both: 'Allenamento + dieta', train: 'Solo allenamento', diet: 'Solo dieta' };
    function tbData() {
      const T = ui.tb = ui.tb || { q: '', role: '', sort: 'name', dir: 1 }, adm = A.me && A.me.role === 'admin';
      const gname = id => ((ui.gyms || []).find(g => g.id === id) || {}).name || (A.gym && A.gym.id === id ? A.gym.name : '');
      const nmOf = id => ((ui.accts || []).find(a => a.id === id) || {}).full_name || '';
      const upd = new Map((ui.cl || []).map(p => [p._uid, p._updated]));
      const plain = v => String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      let rows = (ui.accts || []).filter(a => a.role !== 'admin').map(a => ({
        id: a.id, r: a.role, name: a.full_name || '', user: a.username || '',
        role: (TB_ROLE[a.role] || a.role) + (a.is_nutri && a.role !== 'nutri' ? ' + nutrizionista' : ''),
        gym: gname(a.gym_id), coach: a.role === 'client' ? nmOf(a.coach_id) : '',
        srv: a.role === 'client' ? (TB_SRV[a.modules] || TB_SRV.both) : '',
        act: a.active ? 'Attivo' : 'Disattivato', acc: a.must_change_password ? 'Primo accesso da fare' : 'Accesso effettuato',
        last: upd.get(a.id) || '', created: a.created_at || '', pay: adm && a.gym_id ? billStatus('gym', a.gym_id).t : ''
      }));
      const q = plain(T.q).trim();
      if (T.role) rows = rows.filter(r => r.r === T.role);
      if (q) rows = rows.filter(r => plain([r.name, r.user, r.gym, r.coach, r.role, r.srv, r.act].join(' ')).includes(q));
      rows.sort((a, b) => String(a[T.sort] || '').localeCompare(String(b[T.sort] || ''), 'it', { numeric: true }) * T.dir || a.name.localeCompare(b.name));
      const cols = [['name', 'Nome'], ['role', 'Ruolo']].concat(adm || new Set(rows.map(r => r.gym)).size > 1 ? [['gym', 'Palestra']] : [], [['coach', 'Allenatore'], ['srv', 'Servizi'], ['act', 'Stato'], ['acc', 'Accesso'], ['last', 'Ultimo salvataggio'], ['created', 'Iscritto il']], adm ? [['pay', 'Pagamento palestra']] : []);
      return { T, rows, cols };
    }
    const tbCell = (r, k) => (k === 'last' || k === 'created') ? dIt(r[k]) : r[k];
    const colL = n => { let t = ''; n++; while (n > 0) { const m = (n - 1) % 26; t = String.fromCharCode(65 + m) + t; n = Math.floor((n - 1) / 26); } return t; };
    function tbSel() { const T = ui.tb = ui.tb || { q: '', role: '', sort: 'name', dir: 1 }; if (!T.sel) T.sel = [1, 0]; return T.sel; }
    function tbPick(r, cI) {
      const { rows, cols } = tbData(); r = Math.max(0, Math.min(rows.length, r)); cI = Math.max(0, Math.min(cols.length - 1, cI)); ui.tb.sel = [r, cI];
      document.querySelectorAll('.gs-sel,.gs-hl').forEach(e => e.classList.remove('gs-sel', 'gs-hl'));
      const cell = document.querySelector(`.gsheet td[data-r="${r}"][data-c="${cI}"]`); if (cell) { cell.classList.add('gs-sel'); cell.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      document.querySelectorAll(`.gsheet [data-ch="${cI}"],.gsheet [data-rh="${r}"]`).forEach(e => e.classList.add('gs-hl'));
      const nm = document.getElementById('gsName'), fx = document.getElementById('gsFx');
      if (nm) nm.textContent = colL(cI) + (r + 1); if (fx) fx.textContent = r === 0 ? cols[cI][1] : tbCell(rows[r - 1], cols[cI][0]);
    }
    views.table = function () {
      X.ensureClients(); X.ensureAdmin(); ensureBill();
      const { T, rows, cols } = tbData(), sel = tbSel(), arr = k => T.sort === k ? (T.dir > 0 ? ' ▲' : ' ▼') : '';
      const cur = (sel[0] === 0 ? cols[sel[1]] && cols[sel[1]][1] : cols[sel[1]] && tbCell(rows[sel[0] - 1] || {}, cols[sel[1]][0])) || '';
      if (!T.kb) { T.kb = true; document.addEventListener('keydown', e => { if (ui.tab !== 'table' || !document.querySelector('.gsheet') || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return; const d = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Tab: [0, 1], Enter: [1, 0] }[e.key]; if (!d) return; e.preventDefault(); const s2 = tbSel(); tbPick(s2[0] + d[0], s2[1] + d[1]); }); }
      return `<div class="row"><button class="ghost" data-act="tbBack">← Clienti</button></div>
      <div class="gsheet">
        <div class="gs-top"><span class="gs-ico">▦</span><div><b class="gs-title">Iscritti THE LIFTING ZONE</b><div class="gs-menu">File &nbsp; Modifica &nbsp; Visualizza &nbsp; Dati</div></div></div>
        <div class="gs-tools"><input data-tq placeholder="🔍 Cerca" value="${esc(T.q)}"><select data-tbr aria-label="Filtra per ruolo"><option value="">Tutti i ruoli</option>${Object.entries(TB_ROLE).map(([v, l]) => `<option value="${v}" ${T.role === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <button data-act="tbCopy" title="Copia tutto e incolla in Google Sheets">⧉ Copia</button><button data-act="tbCsv" title="Scarica CSV per Excel e Google Sheets">⤓ CSV</button><a class="gsb" href="https://sheets.new" target="_blank" rel="noopener">Apri Sheets ↗</a></div>
        <div class="gs-fx"><span id="gsName" class="gs-name">${colL(sel[1])}${sel[0] + 1}</span><span class="gs-f">ƒx</span><span id="gsFx" class="gs-fv">${esc(cur)}</span></div>
        <div class="gs-grid"><table><thead><tr class="gs-letters"><th class="gs-corner"></th>${cols.map((_, i) => `<th data-ch="${i}" class="${sel[1] === i ? 'gs-hl' : ''}">${colL(i)}</th>`).join('')}</tr></thead>
        <tbody><tr><th class="gs-rh ${sel[0] === 0 ? 'gs-hl' : ''}" data-rh="0">1</th>${cols.map(([k, l], i) => `<td class="gs-head ${sel[0] === 0 && sel[1] === i ? 'gs-sel' : ''}" data-act="tbSort" data-k="${k}" data-r="0" data-c="${i}">${esc(l)}${arr(k)}</td>`).join('')}</tr>
        ${rows.map((r, ri) => `<tr><th class="gs-rh ${sel[0] === ri + 1 ? 'gs-hl' : ''}" data-rh="${ri + 1}">${ri + 2}</th>${cols.map(([k], i) => `<td data-act="tbCell" data-r="${ri + 1}" data-c="${i}" class="${sel[0] === ri + 1 && sel[1] === i ? 'gs-sel' : ''}${k === 'act' && r.act === 'Disattivato' ? ' gs-bad' : ''}${k === 'name' ? ' gs-b' : ''}">${esc(tbCell(r, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="gs-tabs"><span class="gs-tab">Iscritti</span><span class="gs-cnt">${rows.length} righe · tocca una cella · frecce per spostarti · tocca la riga 1 per ordinare</span></div>
      </div>`;
    };
    acts.tbCell = t => tbPick(+t.dataset.r, +t.dataset.c);
    acts.tbOpen = () => { ui.tab = 'table'; ui.sub = null; c.render(); };
    acts.tbBack = () => { ui.tab = 'clients'; c.render(); };
    acts.tbSort = t => { const T = (ui.tb = ui.tb || { q: '', role: '', sort: 'name', dir: 1 }); T.dir = T.sort === t.dataset.k ? -T.dir : 1; T.sort = t.dataset.k; c.render(); };
    const tbSheet = () => { const { rows, cols } = tbData(); return { name: 'Iscritti', cols: cols.map(x => x[1]), rows: rows.map(r => cols.map(([k]) => tbCell(r, k))) }; };
    acts.tbCsv = () => { F.download([{ path: 'TLZ_iscritti_' + new Date().toISOString().slice(0, 10) + '.csv', mime: 'text/csv', text: F.csvBuild(tbSheet()) }]); toast('CSV scaricato: si apre con Excel e Google Sheets'); };
    acts.tbCopy = () => { const sh = tbSheet(), tsv = [sh.cols].concat(sh.rows).map(r => r.map(v => String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(tsv) : Promise.reject()).then(() => toast('Copiato: aprilo in Google Sheets e incolla'), () => toast('Copia non riuscita: usa «Scarica CSV»')); };
    /* =====================================================================
       DASHBOARD AMMINISTRATORE v2 (build 133): Palestre / Clienti / Team / Profilo
       Schede con numeri, grafici (barre+linea, anello, barre), tabelle ridimensionabili
       ===================================================================== */
    const act30Ids = (ids) => (ui.cl || []).filter(p => p._acct && ids.has(p._uid) && p._updated && new Date(p._updated).getTime() > Date.now() - 30 * 864e5).length;
    const isAdm = () => !!(A.enabled && A.me && A.me.role === 'admin' && !(A.imp && A.imp()));
    const AD = () => (ui.ad = ui.ad || { cg: null, tg: null, cq: '', pq: '', pt: '', ps: '', pg: '', classic: false });
    const G_COL = { paid: '#2fd6a0', due: '#ff5b6e', trial: '#3b9dff', trialx: '#ffb020', free: '#a78bfa', off: '#64748b' };
    const G_LAB = { paid: 'Pagati', due: 'Da pagare', trial: 'In prova', trialx: 'Prova scaduta', free: 'Gratuiti', off: 'Non attivati' };
    const gAcc = () => ui.accts || [], gGym = () => ui.gyms || [];
    const gCl = a => a.role === 'client', gCo = a => a.role === 'coach' || a.role === 'head', gNu = a => a.role === 'nutri' || !!a.is_nutri;
    const gD = d => dIt(String(d || '').slice(0, 10));
    const gSeen = v => { if (!v) return '<span class="mute">mai</span>'; const t = new Date(v).getTime(); if (!t) return '–'; const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); const d = new Date(t), hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); const rel = m < 2 ? 'adesso' : m < 60 ? m + ' min fa' : m < 1440 ? Math.floor(m / 60) + ' h fa' : Math.floor(m / 1440) + ' g fa'; return `<span title="${d.toLocaleDateString((window.LOC || 'it-IT'))} ${hh}">${rel}</span>`; };
    const gMax = l => (l || []).reduce((x, a) => (a.last_seen && (!x || a.last_seen > x)) ? a.last_seen : x, null);
    const gEur = n => '€ ' + (Math.round(n * 100) / 100).toLocaleString((window.LOC || 'it-IT'));
    const gSrv = m => ({ both: 'Allenamento + dieta', train: 'Solo allenamento', diet: 'Solo dieta' }[m || 'both'] || 'Allenamento + dieta');
    const gRole = a => a.role === 'head' ? 'Responsabile' : a.role === 'coach' ? 'Allenatore' : a.role === 'nutri' ? 'Nutrizionista' : a.role === 'admin' ? 'Amministratore' : 'Cliente';
    const IC = {
      gym: 'M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z',
      user: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
      users: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
      food: 'M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z',
      euro: 'M15 18.5c-2.51 0-4.68-1.42-5.76-3.5H15l1-2H8.58c-.05-.33-.08-.66-.08-1s.03-.67.08-1H15l1-2H9.24C10.32 6.92 12.5 5.5 15 5.5c1.61 0 3.09.59 4.23 1.57L21 5.3C19.41 3.87 17.3 3 15 3c-3.92 0-7.24 2.51-8.48 6H3l-1 2h4.06c-.04.33-.06.66-.06 1s.02.67.06 1H3l-1 2h4.52c1.24 3.49 4.56 6 8.48 6 2.31 0 4.41-.87 6-2.3l-1.78-1.77c-1.13.98-2.6 1.57-4.22 1.57z',
      warn: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
      trend: 'M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z',
      off: 'M13 3h-2v10h2V3zm4.83 2.17l-1.42 1.42C17.99 7.86 19 9.81 19 12c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-2.19 1.01-4.14 2.58-5.42L6.17 5.17C4.23 6.82 3 9.26 3 12c0 4.97 4.03 9 9 9s9-4.03 9-9c0-2.74-1.23-5.18-3.17-6.83z'
    };
    const gSvg = k => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="${IC[k] || ''}"/></svg>`;
    const gKpi = (ic, n, label, col, sub) => `<div class="gd-k"><span class="gd-ic" style="color:${col};background:${col}22">${gSvg(ic)}</span><div><b>${n}</b><span>${esc(label)}</span>${sub ? `<em>${esc(sub)}</em>` : ''}</div></div>`;
    /* anello con legenda */
    function gDonut(parts, big, small) {
      const tot = parts.reduce((s, p) => s + p.v, 0); let off = 0;
      const segs = tot ? parts.filter(p => p.v > 0).map(p => { const len = p.v / tot * 100, s = `<circle r="15.9155" cx="21" cy="21" fill="none" stroke="${p.col}" stroke-width="4.2" stroke-dasharray="${len.toFixed(2)} ${(100 - len).toFixed(2)}" stroke-dashoffset="${(25 - off).toFixed(2)}"></circle>`; off += len; return s; }).join('') : '';
      return `<div class="gd-donut"><svg viewBox="0 0 42 42" role="img"><circle r="15.9155" cx="21" cy="21" fill="none" stroke="#1d2e4d" stroke-width="4.2"></circle>${segs}<text x="21" y="22.2" text-anchor="middle" class="gd-n">${esc(big)}</text><text x="21" y="26.6" text-anchor="middle" class="gd-s">${esc(small)}</text></svg>
        <ul class="gd-leg">${parts.map(p => `<li><i style="background:${p.col}"></i><span>${esc(p.l)}</span><b>${p.v}</b></li>`).join('')}</ul></div>`;
    }
    const gBars = (rows, col) => { const mx = Math.max(1, ...rows.map(r => r.v)); return `<div class="gd-bars">${rows.map(r => `<div class="gd-br"><span class="gd-bl" title="${esc(r.l)}">${esc(r.l)}</span><span class="gd-bt"><i style="width:${r.v ? Math.max(4, Math.round(r.v / mx * 100)) : 0}%;background:${r.col || col || 'linear-gradient(90deg,#3b9dff,#2fd6a0)'}"></i></span><b>${r.v}</b></div>`).join('') || '<p class="mute small">Nessun dato.</p>'}</div>`; };
    /* barre + linea cumulativa (ultimi 8 mesi di iscrizioni) */
    function gCombo(list) {
      const mo = [], d = new Date(); d.setDate(1); for (let i = 7; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); mo.push(x.toISOString().slice(0, 7)); }
      const MS = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
      const before = list.filter(a => String(a.created_at || '').slice(0, 7) < mo[0]).length;
      let cum = before; const pts = mo.map(m => { const v = list.filter(a => String(a.created_at || '').slice(0, 7) === m).length; cum += v; return { m, v, cum }; });
      const W = 560, H = 210, pl = 30, pb = 26, pt = 14, n = pts.length, ph = H - pt - pb, mx = Math.max(1, ...pts.map(p => p.v)), cm = Math.max(1, ...pts.map(p => p.cum)), bw = (W - pl - 8) / n;
      const grid = [0, .25, .5, .75, 1].map(f => { const y = H - pb - f * ph; return `<line x1="${pl}" x2="${W - 6}" y1="${y}" y2="${y}" stroke="#1d2e4d" stroke-width="1"/><text x="${pl - 5}" y="${y + 3}" text-anchor="end" class="gd-ax">${Math.round(f * cm)}</text>`; }).join('');
      const bars = pts.map((p, i) => { const h = p.v / mx * ph * .8, x = pl + i * bw + bw * .2; return `<rect x="${x.toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${(bw * .6).toFixed(1)}" height="${Math.max(h, p.v ? 2 : 0).toFixed(1)}" rx="2" fill="url(#gdB)"><title>${MS[+p.m.slice(5) - 1]}: ${p.v} nuove iscrizioni</title></rect><text x="${(x + bw * .3).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="gd-ax">${MS[+p.m.slice(5) - 1]}</text>`; }).join('');
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${(pl + i * bw + bw / 2).toFixed(1)} ${(H - pb - p.cum / cm * ph).toFixed(1)}`).join(' ');
      const dots = pts.map((p, i) => `<circle cx="${(pl + i * bw + bw / 2).toFixed(1)}" cy="${(H - pb - p.cum / cm * ph).toFixed(1)}" r="3" fill="#0e1a30" stroke="#ffb020" stroke-width="2"><title>Totale ${p.cum}</title></circle>`).join('');
      return `<svg class="gd-combo" viewBox="0 0 ${W} ${H}" role="img" aria-label="Nuove iscrizioni per mese e totale"><defs><linearGradient id="gdB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3b9dff"/><stop offset="1" stop-color="#2fd6a0"/></linearGradient></defs>${grid}${bars}<path d="${line}" fill="none" stroke="#ffb020" stroke-width="2.2"/>${dots}</svg>
        <div class="gd-lg"><span><i style="background:linear-gradient(#3b9dff,#2fd6a0)"></i>Nuove iscrizioni</span><span><i style="background:#ffb020"></i>Totale iscritti</span></div>`;
    }
    /* tabella ridimensionabile: trascina il bordo delle colonne, oppure l'angolo in basso a destra del riquadro */
    function gTable(id, cols, rows) {
      const W = (ui.cw = ui.cw || {}), w = (W[id] = W[id] || {}), tw = cols.reduce((s, x, i) => s + (w[i] || x[2]), 0);
      return `<div class="rz-wrap" data-rz="${id}"><table class="rz" style="width:${tw}px"><colgroup>${cols.map((x, i) => `<col style="width:${w[i] || x[2]}px">`).join('')}</colgroup><thead><tr>${cols.map((x, i) => `<th>${esc(x[1])}<span class="rz-h" data-ci="${i}" title="Trascina per allargare"></span></th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${cols.length}" class="mute small">Nessun dato.</td></tr>`}</tbody></table></div>`;
    }
    if (!ui.rzOn) {
      ui.rzOn = true;
      document.addEventListener('pointerdown', e => {
        const h = e.target.closest && e.target.closest('.rz-h'); if (!h) return; e.preventDefault(); e.stopPropagation();
        const wrap = h.closest('[data-rz]'), id = wrap.dataset.rz, i = +h.dataset.ci, col = wrap.querySelectorAll('col')[i], tb = wrap.querySelector('table'), x0 = e.clientX, w0 = col.getBoundingClientRect().width, t0 = tb.getBoundingClientRect().width;
        const mv = ev => { const w = Math.max(56, w0 + ev.clientX - x0); col.style.width = w + 'px'; tb.style.width = (t0 - w0 + w) + 'px'; };
        const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); ((ui.cw = ui.cw || {})[id] = ui.cw[id] || {})[i] = Math.round(col.getBoundingClientRect().width); };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
      }, true);
    }
    const stChip = st => `<span class="gd-chip" style="--c:${G_COL[st.k] || '#64748b'}">${esc(st.t)}</span>`;
    const subTxt = (t, id) => { const r = bl().rows[t + ':' + id]; if (!r || r.mode === 'off') return 'Non attivato'; if (r.mode === 'free') return 'Gratuito'; if (r.mode === 'trial') return 'Prova' + (r.trial_until ? ' fino al ' + dIt(r.trial_until) : ''); return 'A pagamento' + (r.price != null ? ' · ' + gEur(+r.price) + '/mese' : ''); };
    function gStat(g, i) {
      const l = gAcc().filter(a => a.gym_id === g.id), cl = l.filter(gCl);
      return { n: i + 1, g, l, cl, co: l.filter(gCo), nu: l.filter(gNu), head: l.filter(a => a.role === 'head'), st: billStatus('gym', g.id), act30: act30Of(a => a.gym_id === g.id), last: cl.map(a => a.created_at || '').sort().pop() };
    }
    const gAll = () => gGym().slice().sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || ''))).map(gStat);
    const gHead = (t, sub) => `<div class="gd-hd"><h1>${esc(t)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;
    const gLoading = () => (!ui.admLoaded ? '<p class="mute">Caricamento…</p>' : '');
    const gTile = (s, act, sel, extra) => `<div class="gd-tile${sel ? ' on' : ''}" data-act="${act}" data-id="${esc(s.g.id)}" role="button" tabindex="0"><span class="gd-num">${s.n}</span><div class="gd-tb"><b>${esc(s.g.name)}</b>${s.g.active ? '' : ' <span class="gd-chip" style="--c:#ff5b6e">disattivata</span>'}<div class="gd-ts">${extra}</div></div></div>`;

    /* ---------------- PALESTRE ---------------- */
    const _vGyms = views.gyms;
    views.gyms = function () {
      if (!isAdm()) return _vGyms.apply(this, arguments);
      X.ensureAdmin(); X.ensureClients(); ensureBill();
      const G = gAll(), a = gAcc(), cl = a.filter(gCl), subs = G.map(s => ['gym', s.g.id]).concat(nutriList().map(x => ['nutri', x.id])), cnt = { paid: 0, due: 0, trial: 0, trialx: 0, free: 0, off: 0 };
      let inc = 0, due = 0; subs.forEach(([t, id]) => { const st = billStatus(t, id); cnt[st.k]++; const r = bl().rows[t + ':' + id]; if (r && r.mode === 'paid') { const p = +r.price || 0; if (paidOf(t, id, monthNow())) inc += p; else due += p; } });
      const ok = cnt.paid + cnt.free + cnt.trial, pct = subs.length ? Math.round(ok / subs.length * 100) : 0;
      const rows = subs.map(([t, id], i) => { const g = t === 'gym' ? G.find(s => s.g.id === id) : null, nm = t === 'gym' ? g.g.name : (a.find(x => x.id === id) || {}).full_name || '', r = bl().rows[t + ':' + id] || {}, lp = bl().pays.filter(p => p.subject_type === t && p.subject_id === id).map(p => p.paid_at).sort().pop(), st = billStatus(t, id);
        return `<tr${t === 'gym' ? ` data-act="gymOpen" data-id="${esc(id)}" class="gd-rowlink"` : ''}><td>${i + 1}</td><td>${t === 'gym' ? 'Palestra' : 'Nutrizionista'}</td><td><b>${esc(nm)}</b></td><td>${esc(subTxt(t, id))}</td><td>${r.mode === 'paid' && r.price != null ? gEur(+r.price) : '–'}</td><td>${stChip(st)}</td><td>${lp ? gD(lp) : '–'}</td><td>${t === 'gym' ? g.cl.length : '–'}</td></tr>`; }).join('');
      return `<div class="gd">${gHead('Palestre', 'Abbonamenti, pagamenti e attività di tutte le palestre')}${ui.admErr ? `<div class="msg danger small">${esc(ui.admErr)}</div>` : ''}${gLoading()}
        <div class="row wrap" style="gap:8px;margin-bottom:12px"><button class="sm primary" data-act="gymNew">+ Nuova palestra</button><button class="sm" data-act="gymReload">Aggiorna</button><button class="sm" data-act="xlsxAll">Excel di tutti</button><button class="sm" data-act="csvAll">CSV di tutti</button></div>
        <div class="gd-kpis">${gKpi('gym', G.filter(s => s.g.active).length + '/' + G.length, 'Palestre attive', '#3b9dff')}${gKpi('user', a.filter(gCo).length, 'Allenatori', '#2fd6a0')}${gKpi('food', nutriList().length, 'Nutrizionisti', '#a78bfa')}${gKpi('users', cl.length, 'Clienti', '#ffb020', cl.filter(x => !x.coach_id).length ? cl.filter(x => !x.coach_id).length + ' senza allenatore' : '')}${gKpi('euro', gEur(inc), 'Incassato ' + mLabel(monthNow()), '#2fd6a0')}${gKpi('warn', gEur(due), 'Da incassare', '#ff5b6e', cnt.due + cnt.trialx ? (cnt.due + cnt.trialx) + ' da sollecitare' : '')}</div>
        <div class="gd-row"><div class="gd-card"><h3>Nuove iscrizioni · ultimi 8 mesi</h3>${gCombo(cl)}</div>
          <div class="gd-card"><h3>Pagamenti ${esc(mLabel(monthNow()))}</h3>${gDonut(Object.keys(G_LAB).map(k => ({ l: G_LAB[k], v: cnt[k], col: G_COL[k] })), pct + '%', 'in regola')}</div></div>
        <div class="gd-row r2"><div class="gd-card"><h3>Clienti per palestra</h3>${gBars(G.map(s => ({ l: s.n + '. ' + s.g.name, v: s.cl.length })))}</div>
          <div class="gd-card"><h3>Attivi negli ultimi 30 giorni</h3>${gBars(G.map(s => ({ l: s.n + '. ' + s.g.name, v: s.act30, col: 'linear-gradient(90deg,#2fd6a0,#a7f3d0)' })))}</div></div>
        <h2 class="gd-h2">Le tue palestre</h2><div class="gd-tiles">${G.map(s => gTile(s, 'gymOpen', false, `${stChip(s.st)}<br>${s.cl.length} client${s.cl.length === 1 ? 'e' : 'i'} · ${s.co.length} allenator${s.co.length === 1 ? 'e' : 'i'} · ${s.nu.length} nutrizionist${s.nu.length === 1 ? 'a' : 'i'}<br><span class="mute">${esc(subTxt('gym', s.g.id))}</span>`)).join('') || '<p class="mute">Nessuna palestra.</p>'}</div>
        <h2 class="gd-h2">Abbonamenti e pagamenti</h2><div class="gd-card" style="padding:0">${gTable('abb', [['n', '#', 44], ['t', 'Tipo', 110], ['nm', 'Nome', 200], ['ab', 'Abbonamento', 200], ['im', 'Importo', 100], ['st', 'Stato', 230], ['lp', 'Ultimo pagamento', 140], ['cl', 'Clienti', 80]], rows)}</div>
        <p class="mute small">Trascina il bordo di una colonna per allargarla; l'angolo in basso a destra del riquadro ridimensiona tutta la tabella. Tocca una palestra per aprirla e gestire il pagamento.</p>
        ${nutriCard()}</div>`;
    };
    /* dettaglio palestra */
    views.gym = function () {
      X.ensureAdmin(); X.ensureClients(); ensureBill();
      const G = gAll(), s = G.find(x => x.g.id === (ui.sub || {}).id); if (!s) return `<div class="row"><button class="ghost" data-act="gymBack">← Palestre</button></div><p class="mute">Caricamento…</p>`;
      const g = s.g, tm = s.l.filter(x => !gCl(x) || false).filter(x => x.role !== 'client'), ord = { head: 0, coach: 1, nutri: 2 };
      const rows = s.cl.slice().sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || ''))).map((a, i) => cRow(a, i + 1, s)).join('');
      return `<div class="gd"><div class="row"><button class="ghost" data-act="gymBack">← Palestre</button></div>
        <div class="gd-hd"><h1><span class="gd-num big">${s.n}</span> ${esc(g.name)}</h1><p>${stChip(s.st)} <span class="mute">${esc(subTxt('gym', g.id))}</span></p></div>
        <div class="row wrap" style="gap:8px;margin-bottom:12px"><button class="sm" data-act="bkGym" data-id="${esc(g.id)}" data-nm="${esc(g.name)}">Backup</button><button class="sm ${g.active ? '' : 'primary'}" data-act="admToggle" data-k="gym" data-id="${esc(g.id)}" data-on="${g.active ? 0 : 1}" data-nm="${esc(g.name)}">${g.active ? 'Disattiva palestra' : 'Riattiva palestra'}</button><button class="sm primary" data-act="lensOpen" data-id="${esc(g.id)}">Vedi come l'allenatore</button><button class="sm" data-act="xlsxGym" data-id="${esc(g.id)}">Excel</button><button class="sm" data-act="csvGym" data-id="${esc(g.id)}">CSV</button><button class="sm" data-act="clGym" data-id="${esc(g.id)}">Tutti i clienti →</button></div>
        <div class="gd-kpis">${gKpi('users', s.cl.length, 'Clienti', '#ffb020')}${gKpi('user', s.co.length, 'Allenatori', '#2fd6a0')}${gKpi('food', s.nu.length, 'Nutrizionisti', '#a78bfa')}${gKpi('trend', s.act30, 'Attivi 30 gg', '#3b9dff')}</div>
        <div class="gd-card" style="margin-top:12px"><h3>Nome della palestra</h3><div class="row wrap" style="gap:8px"><input id="gymNm" value="${esc(g.name)}" maxlength="80" aria-label="Nome della palestra" style="flex:1;min-width:180px"><button class="sm primary" data-act="gymRename" data-id="${esc(g.id)}">Salva nome</button></div><p class="mute small" style="margin:8px 0 0">Il nuovo nome compare subito per tutti gli account della palestra (all'apertura dell'app), nelle liste, nelle recensioni e nelle prossime esportazioni. Le copie di sicurezza già salvate restano com'erano.</p></div>
        <div class="gd-card" style="margin-top:12px"><h3>Pagamento della palestra</h3>${billPanel('gym', g.id)}<p class="mute small" style="margin:8px 0 0">Disattivando la palestra nessuno dei suoi account può entrare. I dati restano.</p></div>
        ${planCard(g)}
        <h2 class="gd-h2">Team (${tm.length})</h2><div class="gd-card">${tm.slice().sort((a, b) => (ord[a.role] ?? 9) - (ord[b.role] ?? 9) || a.full_name.localeCompare(b.full_name)).map(acctRow).join('') || '<p class="mute small">Nessun account del team.</p>'}</div>
        <h2 class="gd-h2">Clienti in ordine di iscrizione (${s.cl.length})</h2><div class="gd-card" style="padding:0">${gTable('gcl', CL_COLS, rows)}</div></div>`;
    };
    const CL_COLS = [['n', '#', 44], ['nm', 'Cliente', 190], ['us', 'Username', 150], ['co', 'Allenatore', 160], ['cr', 'Iscritto il', 110], ['sv', 'Servizi', 160], ['pg', 'Pagamento (palestra)', 210], ['ul', 'Ultimo accesso', 120], ['sa', 'Stato', 110], ['az', 'Azioni', 200]];
    const CL_COLS_S = CL_COLS.filter(x => x[0] !== 'pg');
    function cRow(a, n, s) {
      const co = gAcc().find(x => x.id === a.coach_id);
      return `<tr><td>${n}</td><td><b>${esc(a.full_name)}</b></td><td class="mute">${esc(a.username)}</td><td>${esc(co ? co.full_name : '–')}</td><td>${gD(a.created_at) || '–'}</td><td>${esc(gSrv(a.modules))}</td>${isAdm() ? `<td>${s ? stChip(s.st) : '–'}</td>` : ''}<td>${gSeen(a.last_seen)}</td><td>${a.active ? '<span class="gd-chip" style="--c:#2fd6a0">attivo</span>' : '<span class="gd-chip" style="--c:#ff5b6e">disattivato</span>'}</td><td><button class="sm" data-act="admCl" data-id="${esc(a.id)}">Apri</button> ${isAdm() && a.active ? `<button class="sm" data-act="impGo" data-id="${esc(a.id)}">Apri profilo</button><button class="sm" data-act="mfaRst" data-id="${esc(a.id)}" data-nm="${esc(a.full_name)}">Azzera 2 passaggi</button> ` : ''}<button class="sm" data-act="bkNow" data-id="${esc(a.id)}" data-nm="${esc(a.full_name)}">Backup</button> <button class="sm" data-act="admToggle" data-k="acc" data-id="${esc(a.id)}" data-on="${a.active ? 0 : 1}" data-nm="${esc(a.full_name)}">${a.active ? 'Disattiva' : 'Riattiva'}</button></td></tr>`;
    }
    acts.bkNow = async t => { const nm = t.dataset.nm || ''; try { toast('Preparo la copia di sicurezza…'); const b = await A.backupNow(t.dataset.id); saveBk('FORGIA_backup_' + fileSlug(nm) + '_' + today() + '.json', b); toast('Copia di ' + nm + ' salvata: la trovi tra i download'); } catch (e) { toast('Backup non riuscito: ' + e.message); } };
    acts.bkGym = async t => { const nm = t.dataset.nm || ''; try { toast('Preparo la copia di tutta la palestra…'); const b = await A.backupGym(t.dataset.id); saveBk('FORGIA_backup_palestra_' + fileSlug(nm) + '_' + today() + '.json', b); toast('Copia della palestra salvata: la trovi tra i download'); } catch (e) { toast('Backup non riuscito: ' + e.message); } };
    acts.admCl = t => { acts.clientOpen(t); if (ui.sub) ui.sub.back = 'clients'; };
    acts.clGym = t => { AD().cg = t.dataset.id; ui.sub = null; ui.tab = 'clients'; c.render(); window.scrollTo(0, 0); };
    acts.admToggle = async t => {
      const on = t.dataset.on === '1', k = t.dataset.k, nm = t.dataset.nm || '';
      if (on && k === 'acc' && isAdm()) return reactDlg(t.dataset.id, nm);
      if (!on && !confirm(k === 'gym' ? `Disattivare la palestra ${nm}?\n\nPrima salvo in automatico la copia di sicurezza di tutta la palestra e di ogni account (sul server e in un file sul tuo PC). Poi nessuno potrà più entrare finché non la riattivi. Nessun dato viene cancellato.` : `Disattivare ${nm}?\n\nPrima salvo in automatico la copia di sicurezza del profilo e dei dati (sul server e in un file sul tuo PC). Poi non potrà più entrare finché non lo riattivi. Nessun dato viene cancellato.`)) return;
      try { const r = k === 'gym' ? await A.setGymActive(t.dataset.id, on) : await A.setActive(t.dataset.id, on); if (!on && r && r.backup) saveBk('FORGIA_backup_' + fileSlug(nm) + '_' + today() + '.json', r.backup); ui.clLoaded = false; ui.clBusy = false; await reload(); toast(on ? 'Riattivato' : 'Copia di sicurezza salvata e disattivato'); } catch (e) { toast('Non riuscito: ' + e.message); }
    };

    /* ---------------- CLIENTI ---------------- */
    const _vCli = views.clients;
    views.clients = function () {
      const role = A.enabled && A.me && !ui.sub ? A.me.role : null;
      if (role !== 'admin' && role !== 'head' && role !== 'coach') return _vCli.apply(this, arguments);
      const D = AD(); if (D.classic) return `<div class="row"><button class="ghost" data-act="adClassic" data-v="0">← Dashboard clienti</button></div>` + _vCli.apply(this, arguments);
      if (role !== 'admin') return clScoped();
      X.ensureAdmin(); X.ensureClients(); ensureBill();
      const G = gAll(), a = gAcc(), cl = a.filter(gCl), own = ui.own || [], mine = cl.filter(x => own.includes(x.id) || !x.gym_id);
      if (D.cg === 'mine') return clDrill('Miei clienti', 'Clienti creati o segnati da te come amministratore', mine, null, 0, '#a78bfa');
      if (D.cg) { const s = G.find(x => x.g.id === D.cg); if (s) return clDrill(s.g.name, null, s.cl, s, s.n, '#3b9dff'); D.cg = null; }
      const d30 = Date.now() - 30 * 864e5, nuovi = cl.filter(x => x.created_at && new Date(x.created_at).getTime() > d30).length, off = cl.filter(x => x.active === false).length, att = act30Of(() => true), noCo = cl.filter(x => !x.coach_id).length;
      const inatt = Math.max(0, cl.length - off - att);
      return `<div class="gd">${gHead('Clienti', 'Prima il quadro d\'insieme, poi apri la palestra che ti interessa')}${ui.clErr ? `<div class="msg danger small">${esc(ui.clErr)}</div>` : ''}${gLoading()}
        <div class="row wrap" style="gap:8px;margin-bottom:12px"><button class="sm primary" data-act="clientNew">+ Nuovo cliente</button><button class="sm" data-act="clientsReload">Aggiorna</button><button class="sm" data-act="tbOpen">Tabella iscritti</button><button class="sm" data-act="xlsxAll">Excel</button><button class="sm" data-act="csvAll">CSV</button><button class="sm" data-act="adClassic" data-v="1">Elenco classico e strumenti</button></div>
        <div class="gd-kpis">${gKpi('users', cl.length, 'Clienti totali', '#3b9dff')}${gKpi('trend', att, 'Attivi 30 gg', '#2fd6a0')}${gKpi('user', nuovi, 'Nuovi 30 gg', '#ffb020')}${gKpi('off', off, 'Disattivati', '#ff5b6e')}${gKpi('warn', noCo, 'Senza allenatore', '#ffb020')}${gKpi('gym', mine.length, 'Miei clienti', '#a78bfa')}</div>
        <div class="gd-row"><div class="gd-card"><h3>Nuove iscrizioni · ultimi 8 mesi</h3>${gCombo(cl)}</div>
          <div class="gd-card"><h3>Stato dei clienti</h3>${gDonut([{ l: 'Attivi 30 gg', v: att, col: '#2fd6a0' }, { l: 'Inattivi', v: inatt, col: '#ffb020' }, { l: 'Disattivati', v: off, col: '#ff5b6e' }], String(cl.length), 'clienti')}</div></div>
        <h2 class="gd-h2">Palestre</h2><div class="gd-tiles">${G.map(s => gTile(s, 'clGym', false, `<b class="gd-big">${s.cl.length}</b> client${s.cl.length === 1 ? 'e' : 'i'} · ${s.act30} attiv${s.act30 === 1 ? 'o' : 'i'}<br>${stChip(s.st)}${s.last ? `<br><span class="mute">ultima iscrizione ${gD(s.last)}</span>` : ''}`)).join('')}
          <div class="gd-tile mine" data-act="clMine" role="button" tabindex="0"><span class="gd-num" style="background:#a78bfa">★</span><div class="gd-tb"><b>Miei clienti</b><div class="gd-ts"><b class="gd-big">${mine.length}</b> client${mine.length === 1 ? 'e' : 'i'}<br><span class="mute">creati o segnati da me, separati dalle palestre</span></div></div></div></div></div>`;
    };

    /* Dashboard clienti per responsabile di palestra e allenatore: stessa grafica, solo i loro dati */
    function clScoped() {
      const me = A.me, D = AD(), head = me.role === 'head'; X.ensureAdmin(); X.ensureClients();
      const a = gAcc(), own = ui.own || [], all = a.filter(x => gCl(x) && !own.includes(x.id)), coaches = a.filter(gCo), gname = (A.gym && A.gym.name) || ((gGym()[0] || {}).name) || '';
      if (D.cg && D.cg !== 'none' && !coaches.some(x => x.id === D.cg)) D.cg = null;
      const sel = D.cg ? coaches.find(x => x.id === D.cg) : null, list0 = D.cg ? (D.cg === 'none' ? all.filter(x => !x.coach_id) : all.filter(x => x.coach_id === D.cg)) : all, q = plainS(D.cq);
      const d30 = Date.now() - 30 * 864e5, nuovi = list0.filter(x => x.created_at && new Date(x.created_at).getTime() > d30).length, off = list0.filter(x => x.active === false).length, ids = new Set(list0.map(x => x.id)), att = act30Ids(ids);
      const inatt = Math.max(0, list0.length - off - att);
      const rows = list0.slice().sort((x, y) => String(x.created_at || '').localeCompare(String(y.created_at || ''))).filter(x => !q || plainS(x.full_name + ' ' + x.username).includes(q)).map((x, i) => cRow(x, i + 1, null)).join('');
      const tiles = head ? `<h2 class="gd-h2">Allenatori</h2><div class="gd-tiles">${coaches.map((co, i) => { const n = all.filter(x => x.coach_id === co.id).length; return `<div class="gd-tile${D.cg === co.id ? ' on' : ''}" data-act="clCoachS" data-id="${esc(co.id)}" role="button" tabindex="0"><span class="gd-num">${i + 1}</span><div class="gd-tb"><b>${esc(co.full_name)}</b>${co.active ? '' : ' <span class="gd-chip" style="--c:#ff5b6e">disattivato</span>'}<div class="gd-ts"><b class="gd-big">${n}</b> client${n === 1 ? 'e' : 'i'}<br><span class="mute">${esc(gRole(co))}</span></div></div></div>`; }).join('')}${all.some(x => !x.coach_id) ? `<div class="gd-tile${D.cg === 'none' ? ' on' : ''}" data-act="clCoachS" data-id="none" role="button" tabindex="0"><span class="gd-num" style="background:#64748b">–</span><div class="gd-tb"><b>Senza allenatore</b><div class="gd-ts"><b class="gd-big">${all.filter(x => !x.coach_id).length}</b> clienti</div></div></div>` : ''}</div>` : '';
      return `<div class="gd">${myAthlete()}${gHead('Clienti', (head ? gname + (sel ? ' · ' + sel.full_name : D.cg === 'none' ? ' · senza allenatore' : '') : 'I tuoi clienti'))}${ui.clErr ? `<div class="msg danger small">${esc(ui.clErr)}</div>` : ''}${gLoading()}
        <div class="row wrap" style="gap:8px;margin-bottom:12px"><button class="sm primary" data-act="clientNew">+ Nuovo cliente</button><button class="sm" data-act="clientsReload">Aggiorna</button><button class="sm" data-act="tbOpen">Tabella iscritti</button><button class="sm" data-act="xlsxAll">Excel</button><button class="sm" data-act="csvAll">CSV</button><button class="sm" data-act="adClassic" data-v="1">Elenco classico e strumenti</button>${D.cg ? '<button class="sm" data-act="clCoachS" data-id="">← Tutti i clienti</button>' : ''}</div>
        <div class="gd-kpis">${gKpi('users', list0.length, 'Clienti', '#3b9dff')}${gKpi('trend', att, 'Attivi 30 gg', '#2fd6a0')}${gKpi('user', nuovi, 'Nuovi 30 gg', '#ffb020')}${gKpi('off', off, 'Disattivati', '#ff5b6e')}${head ? gKpi('gym', coaches.length, 'Allenatori', '#a78bfa') : ''}</div>
        <div class="gd-row"><div class="gd-card"><h3>Nuove iscrizioni · ultimi 8 mesi</h3>${gCombo(list0)}</div><div class="gd-card"><h3>Stato dei clienti</h3>${gDonut([{ l: 'Attivi 30 gg', v: att, col: '#2fd6a0' }, { l: 'Inattivi', v: inatt, col: '#ffb020' }, { l: 'Disattivati', v: off, col: '#ff5b6e' }], String(list0.length), 'clienti')}</div></div>
        ${tiles}<h2 class="gd-h2">Clienti in ordine di iscrizione (${list0.length})</h2><div class="row" style="margin-bottom:8px"><input data-adq="cq" placeholder="Cerca cliente…" value="${esc(D.cq)}" style="max-width:280px"></div>
        <div class="gd-card" style="padding:0">${gTable('scl', CL_COLS_S, rows)}</div></div>`;
    }
    acts.clCoachS = t => { AD().cg = t.dataset.id || null; c.render(); };
    acts.clMine = () => { AD().cg = 'mine'; c.render(); window.scrollTo(0, 0); };
    acts.adClassic = t => { AD().classic = t.dataset.v === '1'; c.render(); window.scrollTo(0, 0); };
    acts.adBack = () => { AD().cg = null; AD().cq = ''; c.render(); window.scrollTo(0, 0); };
    function clDrill(title, sub, list, s, n, col) {
      const D = AD(), q = plainS(D.cq), rows = list.slice().sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || ''))).filter(a => !q || plainS(a.full_name + ' ' + a.username).includes(q)).map((a, i) => cRow(a, i + 1, s)).join('');
      const att = list.filter(x => x.active !== false).length;
      return `<div class="gd"><div class="row"><button class="ghost" data-act="adBack">← Tutte le palestre</button></div>
        <div class="gd-hd"><h1><span class="gd-num big" style="background:${col}">${n || '★'}</span> ${esc(title)}</h1><p>${s ? stChip(s.st) + ' <span class="mute">' + esc(subTxt('gym', s.g.id)) + '</span>' : esc(sub || '')}</p></div>
        <div class="gd-kpis">${gKpi('users', list.length, 'Clienti', '#3b9dff')}${gKpi('trend', att, 'Attivi (account)', '#2fd6a0')}${gKpi('off', list.length - att, 'Disattivati', '#ff5b6e')}${s ? gKpi('user', s.co.length, 'Allenatori', '#ffb020') : ''}</div>
        <div class="row wrap" style="gap:8px;margin:12px 0"><input data-adq="cq" placeholder="Cerca cliente…" value="${esc(D.cq)}" style="max-width:280px">${s ? `<button class="sm" data-act="gymOpen" data-id="${esc(s.g.id)}">Dettagli palestra e pagamento</button><button class="sm" data-act="xlsxGym" data-id="${esc(s.g.id)}">Excel</button>` : ''}<button class="sm primary" data-act="clientNew">+ Nuovo cliente</button></div>
        <div class="gd-card" style="padding:0">${gTable('cdr', CL_COLS, rows)}</div><p class="mute small">Clienti in ordine di iscrizione. Il pagamento è quello della palestra: i clienti non pagano singolarmente l'app.</p></div>`;
    }

    /* ---------------- TEAM ---------------- */
    const _vTeam = views.team;
    views.team = function () {
      if (A.enabled && A.me && A.me.role === 'head' && !ui.sub) {
        X.ensureAdmin(); X.ensureClients(); const g = A.gym || gGym()[0]; if (!g) return `<div class="gd">${gHead('Team', '')}${gLoading()}</div>`;
        const s = gStat(g, 0), a = gAcc();
        return `<div class="gd">${gHead('Team', g.name)}${ui.admErr ? `<div class="msg danger small">${esc(ui.admErr)}</div>` : ''}${gLoading()}
          <div class="row wrap" style="gap:8px;margin-bottom:12px"><button class="sm primary" data-act="coachNew">+ Nuovo allenatore</button><button class="sm primary" data-act="nutriNew">+ Nuovo nutrizionista</button><button class="sm" data-act="gymReload">Aggiorna</button></div>
          <div class="gd-kpis">${gKpi('user', a.filter(x => x.role === 'coach').length, 'Allenatori', '#2fd6a0')}${gKpi('food', nutriList().length, 'Nutrizionisti', '#a78bfa')}${gKpi('users', s.cl.length, 'Clienti', '#ffb020')}${gKpi('trend', s.act30, 'Attivi 30 gg', '#3b9dff')}</div>${teamFeatCard()}${teamPanel(s)}</div>`;
      }
      if (!isAdm() || ui.sub) return _vTeam.apply(this, arguments);
      X.ensureAdmin(); ensureBill();
      const D = AD(), G = gAll(), a = gAcc(), tm = a.filter(x => x.role !== 'client' && x.role !== 'admin' || gNu(x));
      const sel = D.tg && G.find(s => s.g.id === D.tg);
      return `<div class="gd">${gHead('Team', 'Allenatori, responsabili e nutrizionisti, palestra per palestra')}${ui.admErr ? `<div class="msg danger small">${esc(ui.admErr)}</div>` : ''}${gLoading()}
        <div class="row wrap" style="gap:8px;margin-bottom:12px"><button class="sm primary" data-act="coachNew">+ Nuovo allenatore</button><button class="sm primary" data-act="nutriNew">+ Nuovo nutrizionista</button><button class="sm" data-act="gymReload">Aggiorna</button></div>
        <div class="gd-kpis">${gKpi('gym', G.length, 'Palestre', '#3b9dff')}${gKpi('user', a.filter(x => x.role === 'head').length, 'Responsabili', '#ffb020')}${gKpi('user', a.filter(x => x.role === 'coach').length, 'Allenatori', '#2fd6a0')}${gKpi('food', nutriList().length, 'Nutrizionisti', '#a78bfa')}</div>
        <h2 class="gd-h2">Palestre</h2><div class="gd-tiles">${G.map(s => gTile(s, 'tmGym', sel && sel.g.id === s.g.id, `<b class="gd-big">${s.co.length + s.nu.filter(x => !gCo(x)).length}</b> nel team<br>${s.head.length} resp. · ${s.co.filter(x => x.role === 'coach').length} allenatori · ${s.nu.length} nutrizionisti`)).join('')}</div>
        ${sel ? teamPanel(sel) : '<p class="mute small">Tocca una palestra per vedere solo il suo team.</p>'}</div>`;
    };
    acts.tmGym = t => { const D = AD(); D.tg = D.tg === t.dataset.id ? null : t.dataset.id; c.render(); };
    function teamPanel(s) {
      const mem = s.l.filter(x => x.role === 'head' || x.role === 'coach' || x.role === 'nutri' || gNu(x)).sort((a, b) => ({ head: 0, coach: 1, nutri: 2 }[a.role] ?? 3) - ({ head: 0, coach: 1, nutri: 2 }[b.role] ?? 3) || a.full_name.localeCompare(b.full_name));
      const rows = mem.map((x, i) => `<tr><td>${i + 1}</td><td><b>${esc(x.full_name)}</b></td><td>${gRole(x)}${gNu(x) && x.role !== 'nutri' ? ' + Nutrizionista' : ''}</td><td class="mute">${esc(x.username)}</td><td>${s.cl.filter(c2 => c2.coach_id === x.id).length}</td><td>${gD(x.created_at) || '–'}</td><td>${gSeen(x.last_seen)}</td><td>${x.active ? '<span class="gd-chip" style="--c:#2fd6a0">attivo</span>' : '<span class="gd-chip" style="--c:#ff5b6e">disattivato</span>'}</td><td><button class="sm" data-act="admToggle" data-k="acc" data-id="${esc(x.id)}" data-on="${x.active ? 0 : 1}" data-nm="${esc(x.full_name)}">${x.active ? 'Disattiva' : 'Riattiva'}</button> <button class="sm" data-act="acctReset" data-id="${esc(x.id)}">Password</button></td></tr>`).join('');
      return `<h2 class="gd-h2">${isAdm() ? `<span class="gd-num">${s.n}</span> ` : ''}Team di ${esc(s.g.name)}</h2><div class="gd-card" style="padding:0">${gTable('tm', [['n', '#', 44], ['nm', 'Nome', 190], ['rl', 'Ruolo', 170], ['us', 'Username', 150], ['cl', 'Clienti', 80], ['cr', 'Dal', 110], ['ul', 'Ultimo accesso', 120], ['sa', 'Stato', 110], ['az', 'Azioni', 200]], rows)}</div>
        <details class="card" style="margin-top:10px"><summary><b>Gestione avanzata</b> <span class="mute small">permessi, nutrizionista, elimina</span></summary>${mem.map(acctRow).join('')}</details>`;
    }

    /* ---------------- PROFILO: pannello di controllo + profilo atleta personale ---------------- */
    function myAthlete() {
      const me = A.me; if (!me || !['admin', 'head', 'coach'].includes(me.role) || (A.imp && A.imp())) return '';
      if (!ui.ownLoaded) { ui.ownLoaded = true; A.listOwn().then(l => { ui.own = l; c.render(); }).catch(() => { ui.own = ui.own || []; }); }
      X.ensureAdmin(); const own = ui.own || [], acc = gAcc(), mineIn = gid => acc.find(x => own.includes(x.id) && x.gym_id === gid);
      const btn = a => `<button class="primary" style="width:100%;margin:6px 0" data-act="ownGo" data-id="${esc(a.id)}">Passa al mio profilo atleta${a.gym_id && me.role === 'admin' ? ' · ' + esc((gGym().find(g => g.id === a.gym_id) || {}).name || '') : ''}</button>`;
      let body;
      if (me.role === 'admin') body = gAll().map(s => { const a = mineIn(s.g.id); return `<div class="row" style="gap:8px;align-items:center;border-top:1px solid var(--line);padding:8px 0"><span class="gd-num">${s.n}</span><b class="grow">${esc(s.g.name)}</b>${a ? `<button class="sm primary" data-act="ownGo" data-id="${esc(a.id)}">Passa al mio profilo</button>` : `<button class="sm" data-act="ownCreateG" data-id="${esc(s.g.id)}">Crea il mio profilo</button>`}</div>`; }).join('') || '<p class="mute small">Nessuna palestra.</p>';
      else { const a = acc.find(x => own.includes(x.id)) || (own[0] ? { id: own[0] } : null); body = a ? btn(a) : `<button class="primary" style="width:100%" data-act="ownCreate" ${ui.ownBusy ? 'disabled' : ''}>${ui.ownBusy ? 'Creo il profilo…' : 'Crea il mio profilo atleta'}</button>`; }
      return `<div class="card gd-me"><h2 style="margin-top:0">Il mio profilo atleta</h2><p class="small mute" style="margin-top:0">È privato: ci registri i tuoi allenamenti e la tua dieta come un atleta qualsiasi, con la stessa password. Per tornare al tuo ruolo usa «Torna…» nel menu in alto (la tua iniziale).</p>${body}${ui.ownErr ? `<div class="msg danger small">${esc(ui.ownErr)}</div>` : ''}</div>`;
    }
    acts.ownCreateG = async t => { try { const r = await A.createOwn(t.dataset.id); ui.own = (ui.own || []).concat(r.id); ui.accts = null; ui.admLoaded = false; ui.cl = null; ui.clLoaded = false; toast('Profilo atleta creato'); await A.impersonate(r.id, A.me.full_name); ui.menu = false; await c.onSignIn(); } catch (e) { toast('Non riuscito: ' + e.message); } };
    function ctlPanel() {
      X.ensureAdmin(); X.ensureClients(); ensureBill();
      const D = AD(), G = gAll(), gm = id => G.find(s => s.g.id === id), q = plainS(D.pq), meId = A.me.id;
      let L = [];
      G.forEach(s => L.push({ k: 'gym', id: s.g.id, tipo: 'Palestra', nm: s.g.name, us: '', gym: s.g.name, gid: s.g.id, co: '', cr: s.g.created_at, ls: gMax(s.l), sv: '', st: s.st, act: s.g.active, ord: 0 }));
      gAcc().filter(a => a.id !== meId).forEach(a => { const s = gm(a.gym_id), co = gAcc().find(x => x.id === a.coach_id); L.push({ k: 'acc', id: a.id, tipo: a.role === 'client' ? 'Cliente' : gNu(a) && a.role !== 'nutri' ? gRole(a) + ' + Nutr.' : gRole(a), nm: a.full_name, us: a.username, gym: s ? s.g.name : '–', gid: a.gym_id, co: co ? co.full_name : '', cr: a.created_at, ls: a.last_seen, sv: a.role === 'client' ? gSrv(a.modules) : '', st: s ? s.st : null, act: a.active, ord: a.role === 'head' ? 1 : a.role === 'coach' ? 2 : a.role === 'nutri' ? 3 : 4 }); });
      L = L.filter(r => (!D.pt || r.tipo.toLowerCase().indexOf(D.pt) === 0) && (!D.pg || r.gid === D.pg) && (!D.ps || (D.ps === 'on' ? r.act : !r.act)) && (!q || plainS(r.nm + ' ' + r.us + ' ' + r.gym).includes(q)));
      L.sort((a, b) => plainS(a.gym).localeCompare(plainS(b.gym)) || a.ord - b.ord || String(a.cr || '').localeCompare(String(b.cr || '')));
      const rows = L.map((r, i) => `<tr${r.act ? '' : ' class="gd-off"'}><td>${i + 1}</td><td>${esc(r.tipo)}</td><td><b>${esc(r.nm)}</b></td><td class="mute">${esc(r.us)}</td><td>${esc(r.gym)}</td><td>${esc(r.co || '–')}</td><td>${gD(r.cr) || '–'}</td><td>${esc(r.sv || '–')}</td><td>${r.st && r.k === 'gym' ? stChip(r.st) : '–'}</td><td>${gSeen(r.ls)}</td><td>${r.act ? '<span class="gd-chip" style="--c:#2fd6a0">attivo</span>' : '<span class="gd-chip" style="--c:#ff5b6e">disattivato</span>'}</td><td><button class="sm ${r.act ? '' : 'primary'}" data-act="admToggle" data-k="${r.k}" data-id="${esc(r.id)}" data-on="${r.act ? 0 : 1}" data-nm="${esc(r.nm)}">${r.act ? 'Disattiva' : 'Attiva'}</button>${r.k === 'acc' ? ` <button class="sm" data-act="admMove" data-id="${esc(r.id)}" data-nm="${esc(r.nm)}" title="Cambia palestra o porta fuori palestra">Palestra…</button>` : ''}</td></tr>`).join('');
      const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`;
      return `<div class="gd"><div class="gd-hd"><h1>Controllo amministratore</h1><p>Attiva o disattiva qualsiasi palestra, allenatore, nutrizionista o cliente</p></div>
        <div class="gd-card" style="padding:12px"><div class="row wrap" style="gap:8px;margin-bottom:10px"><input data-adq="pq" placeholder="Cerca nome, username, palestra…" value="${esc(D.pq)}" style="max-width:260px">
          <select data-adf="pt" aria-label="Tipo">${opt('', 'Tutti i tipi', D.pt)}${opt('palestra', 'Palestre', D.pt)}${opt('responsabile', 'Responsabili', D.pt)}${opt('allenatore', 'Allenatori', D.pt)}${opt('nutrizionista', 'Nutrizionisti', D.pt)}${opt('cliente', 'Clienti', D.pt)}</select>
          <select data-adf="pg" aria-label="Palestra">${opt('', 'Tutte le palestre', D.pg)}${G.map(s => opt(s.g.id, s.n + '. ' + s.g.name, D.pg)).join('')}</select>
          <select data-adf="ps" aria-label="Stato">${opt('', 'Tutti gli stati', D.ps)}${opt('on', 'Solo attivi', D.ps)}${opt('off', 'Solo disattivati', D.ps)}</select></div>
          <div style="margin:0 -12px -12px">${gTable('ctl', [['n', '#', 44], ['t', 'Tipo', 130], ['nm', 'Nome', 190], ['us', 'Username', 150], ['g', 'Palestra', 170], ['co', 'Allenatore', 150], ['cr', 'Iscritto il', 110], ['sv', 'Servizi', 160], ['pg', 'Pagamento', 220], ['ul', 'Ultimo accesso', 120], ['sa', 'Stato', 110], ['az', 'Azione', 210]], rows)}</div></div>
        <p class="mute small">${L.length} righe. La disattivazione chiede conferma e non cancella nessun dato. Trascina i bordi delle colonne per allargarle.</p></div>`;
    }
    X.profileTop = function () { if (isAdm()) return myAthlete() + reqPanel() + ctlPanel() + quick(); return myAthlete(); };
    { const _oi = X.onInput; X.onInput = function (t) { if (t.hasAttribute && t.hasAttribute('data-adq')) { const k = t.dataset.adq; AD()[k] = t.value; const pos = t.selectionStart; c.render(); const n = document.querySelector('[data-adq="' + k + '"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } return true; } return _oi.apply(this, arguments); };
      const _oc = X.onChange; X.onChange = function (t) { if (t.hasAttribute && t.hasAttribute('data-adf')) { AD()[t.dataset.adf] = t.value; c.render(); return true; } return _oc.apply(this, arguments); }; }

    /* ---------------- ACCOUNT DISATTIVATO · RICHIESTE SCRITTE · BACKUP · RIATTIVAZIONE ---------------- */
    const today = () => new Date().toISOString().slice(0, 10);
    const fileSlug = n => String(n || 'account').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'account';
    const saveBk = (name, obj) => { try { F.download([{ path: name, mime: 'application/json', text: JSON.stringify(obj, null, 1) }]); } catch (e) { toast('Copia non scaricata: ' + e.message); } };
    const blockedNow = () => { try { return !!localStorage.getItem('forgia.blocked'); } catch (e) { return false; } };
    const RQ_K = { reactivate: 'Riattivare il mio account con i miei dati', independent: 'Continuare a usare l’app fuori dalla palestra', other: 'Altro' };
    const RQ_R = { client: 'Utente', coach: 'Allenatore', nutri: 'Nutrizionista' };
    function reqView() {
      const R = ui.rq || (ui.rq = { kind: blockedNow() ? 'reactivate' : 'independent', role: 'client' }), nm = ((ui.lgN || '') + ' ' + (ui.lgS || '')).trim();
      const o = (m, v) => Object.keys(m).map(k => `<option value="${k}" ${v === k ? 'selected' : ''}>${esc(m[k])}</option>`).join('');
      return `<div class="card hero"><h1>Scrivi allo sviluppatore</h1><p>La richiesta arriva all’amministratore dell’app, che ti risponde al contatto che lasci. I tuoi dati restano conservati.</p></div>
        ${ui.rqDone ? `<div class="card"><h2>Richiesta inviata</h2><p class="small">Grazie. Ti rispondiamo al contatto che hai indicato. Nel frattempo i tuoi dati sono al sicuro.</p><button class="primary" data-act="reqClose">Torna all’accesso</button></div>`
        : `<form class="card" id="reqForm" autocomplete="on"><label for="rq_k">Cosa vuoi chiedere</label><select id="rq_k" name="kind">${o(RQ_K, R.kind)}</select>
          <label for="rq_r">Come vuoi usare l’app</label><select id="rq_r" name="role_wanted">${o(RQ_R, R.role)}</select>
          <label for="rq_n">Nome e cognome</label><input id="rq_n" name="full_name" required minlength="2" maxlength="80" value="${esc(R.full_name != null ? R.full_name : nm)}">
          <label for="rq_u">Username (se lo ricordi)</label><input id="rq_u" name="username" maxlength="80" placeholder="nome.cognome" value="${esc(R.username || '')}">
          <label for="rq_g">Palestra di cui fai o facevi parte (se c’è)</label><input id="rq_g" name="gym_name" maxlength="80" value="${esc(R.gym_name || '')}">
          <label for="rq_c">Email o telefono per risponderti</label><input id="rq_c" name="contact" required minlength="5" maxlength="120" value="${esc(R.contact || '')}">
          <label for="rq_m">Messaggio</label><textarea id="rq_m" name="message" rows="4" maxlength="1000" placeholder="Es. la mia palestra ha chiuso, voglio continuare da solo con i miei dati">${esc(R.message || '')}</textarea>
          <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
          ${ui.rqErr ? `<div class="msg danger small" style="margin-top:8px">${esc(ui.rqErr)}</div>` : ''}
          <button class="primary" style="margin-top:12px;width:100%" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Invio…' : 'Invia la richiesta'}</button>
          <button type="button" class="ghost" style="margin-top:8px;width:100%" data-act="reqClose">Indietro</button></form>`}`;
    }
    function helpBlock() {
      const bl = blockedNow();
      return `${bl ? `<div class="card" style="border-color:var(--warn)"><h2 style="margin-top:0">Account disattivato</h2><p class="small">Il tuo account è stato disattivato, ma i tuoi dati non sono andati persi: restano salvati sul server e su questo dispositivo. Per riattivarlo scrivi una richiesta indicando la palestra di cui fai parte, oppure chiedi di continuare fuori dalla palestra.</p><div class="row wrap" style="gap:8px"><button class="sm primary" data-act="reqOpen">Scrivi la richiesta</button><button class="sm" data-act="devBackup">Scarica la copia dei miei dati</button></div></div>` : ''}
        <div class="card"><b class="small">Non riesci a entrare o non hai più una palestra?</b><p class="small mute" style="margin:6px 0 8px">Scrivi allo sviluppatore per riattivare il tuo account con i tuoi dati, oppure per usare l’app fuori dalla palestra come utente, allenatore o nutrizionista.</p><button class="sm" data-act="reqOpen">Scrivi una richiesta</button></div>`;
    }
    { const _vl = views.login; views.login = function () {
        if (ui.reqOpen) return reqView();
        const h = _vl.apply(this, arguments); if (ui.setupOpen) return h;
        try { if (blockedNow() && !localStorage.getItem('forgia.blockedBk')) { localStorage.setItem('forgia.blockedBk', '1'); setTimeout(() => { try { acts.devBackup(); } catch (e) { } }, 500); } } catch (e) { }
        return h + helpBlock();
      }; }
    acts.reqOpen = () => { ui.reqOpen = true; ui.rqDone = false; ui.rqErr = ''; c.render(); window.scrollTo(0, 0); };
    acts.reqClose = () => { ui.reqOpen = false; ui.rqDone = false; ui.rqErr = ''; c.render(); };
    acts.devBackup = () => { const b = A.deviceBackup(); saveBk('FORGIA_backup_dispositivo_' + today() + '.json', b); toast('Copia dei dati del dispositivo salvata'); };
    { const _os = X.onSubmit; X.onSubmit = async function (form) {
        if (form.id === 'reqForm') {
          const fd = Object.fromEntries(new FormData(form).entries()); ui.rq = { kind: fd.kind, role: fd.role_wanted, full_name: fd.full_name, username: fd.username, gym_name: fd.gym_name, contact: fd.contact, message: fd.message }; ui.rqErr = ''; ui.busy = true; c.render();
          try { await A.requestAccess(fd); ui.rqDone = true; ui.rq = null; } catch (e) { ui.rqErr = e.message; }
          ui.busy = false; c.render(); return true;
        }
        return _os.apply(this, arguments);
      }; }
    /* l'errore di accesso di un account disattivato apre la schermata dedicata */
    { const _si = A.signIn; A.signIn = async function () { try { const r = await _si.apply(this, arguments); try { localStorage.removeItem('forgia.blocked'); localStorage.removeItem('forgia.blockedBk'); } catch (e2) { } return r; } catch (e) { if (/disattivato|non attivo/i.test(e.message || '')) { A.noteBlocked(); e.message = 'Account disattivato: i tuoi dati sono al sicuro. Scrivi una richiesta per riattivarlo.'; } throw e; } }; }
    /* riattivazione (solo amministratore): stessa palestra, altra palestra, oppure fuori palestra */
    function reactDlg(id, nm, moveOnly) {
      X.ensureAdmin(); const gs = (ui.gyms || []).filter(g => g.active), a = (ui.accts || []).find(x => x.id === id) || {};
      const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.62);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
      ov.innerHTML = `<div class="card" style="max-width:440px;width:100%;margin:0"><h2 style="margin-top:0">${moveOnly ? 'Palestra di' : 'Riattiva'} ${esc(nm)}</h2><p class="small mute">${a.active === false ? 'Torna a entrare con i suoi dati.' : ''} Se cambia palestra o va fuori palestra, salvo prima una copia di sicurezza. Un allenatore principale fuori palestra diventa allenatore.</p>
        <label for="rd_g">Dove</label><select id="rd_g">${a.gym_id ? '<option value="">Stessa palestra di prima</option>' : ''}${gs.filter(g => g.id !== a.gym_id).map(g => `<option value="${esc(g.id)}">Passa a: ${esc(g.name)}</option>`).join('')}<option value="indep">Fuori palestra (uso autonomo)</option></select>
        <div class="row wrap" style="gap:8px;margin-top:12px"><button class="primary" id="rd_ok">${moveOnly ? 'Conferma' : 'Riattiva'}</button><button class="ghost" id="rd_no">Annulla</button></div></div>`;
      document.body.appendChild(ov);
      ov.querySelector('#rd_no').onclick = () => ov.remove();
      ov.querySelector('#rd_ok').onclick = async () => {
        const v = ov.querySelector('#rd_g').value, o = v === 'indep' ? { independent: true } : v ? { gym_id: v } : {};
        if (moveOnly && !v) { ov.remove(); return; }
        try { await A.reactivate(id, o); ov.remove(); ui.clLoaded = false; ui.clBusy = false; await reload(); toast(v === 'indep' ? 'Ora usa l’app fuori palestra' : 'Fatto'); } catch (e) { toast('Non riuscito: ' + e.message); }
      };
    }
    acts.admMove = t => reactDlg(t.dataset.id, t.dataset.nm || '', true);
    /* richieste ricevute + copie di sicurezza */
    function loadReq(force) {
      if (ui.rqBusy || (ui.rqLoaded && !force)) return; ui.rqBusy = true;
      Promise.all([A.listRequests().catch(() => []), A.listBackups().catch(() => [])]).then(([r, b]) => { ui.rqList = r || []; ui.bkList = b || []; ui.rqLoaded = true; ui.rqBusy = false; c.render(); }).catch(() => { ui.rqBusy = false; });
    }
    function reqPanel() {
      loadReq(); const R = ui.rqList || [], B = ui.bkList || [], nuove = R.filter(x => x.status === 'new').length;
      const rows = R.map((x, i) => `<tr${x.status === 'new' ? '' : ' class="gd-off"'}><td>${i + 1}</td><td>${gD(x.created_at)}</td><td>${esc(RQ_K[x.kind] || x.kind)}</td><td><b>${esc(x.full_name)}</b><div class="mute small">${esc(x.username || '')}</div></td><td>${esc(RQ_R[x.role_wanted] || '–')}</td><td>${esc(x.gym_name || '–')}</td><td>${esc(x.contact)}</td><td style="white-space:normal">${esc(x.message || '')}</td><td>${x.status === 'new' ? '<span class="gd-chip" style="--c:#ffb020">da gestire</span>' : x.status === 'done' ? '<span class="gd-chip" style="--c:#2fd6a0">fatta</span>' : '<span class="gd-chip" style="--c:#ff5b6e">rifiutata</span>'}</td><td>${x.status === 'new' ? `<button class="sm primary" data-act="rqSet" data-id="${x.id}" data-s="done">Fatta</button> <button class="sm" data-act="rqSet" data-id="${x.id}" data-s="rejected">Rifiuta</button>` : `<button class="sm" data-act="rqSet" data-id="${x.id}" data-s="new">Riapri</button>`}</td></tr>`).join('');
      const brows = B.map((x, i) => `<tr><td>${i + 1}</td><td>${gD(x.taken_at)}</td><td>${x.subject === 'gym' ? 'Palestra' : 'Account'}</td><td><b>${esc(x.label || '')}</b></td><td>${esc(x.reason || '')}</td><td><button class="sm" data-act="bkDl" data-id="${x.id}" data-nm="${esc(x.label || '')}">Scarica</button></td></tr>`).join('');
      return `<div class="gd"><div class="gd-hd"><h1>Richieste e copie di sicurezza</h1><p>${nuove ? `<b>${nuove}</b> richiest${nuove === 1 ? 'a' : 'e'} da gestire` : 'Nessuna richiesta da gestire'} · ${B.length} cop${B.length === 1 ? 'ia salvata' : 'ie salvate'} sul server</p></div>
        <div class="gd-card" style="padding:0">${gTable('rq', [['n', '#', 44], ['d', 'Data', 100], ['k', 'Richiesta', 220], ['nm', 'Chi', 180], ['r', 'Ruolo', 110], ['g', 'Palestra', 150], ['c', 'Contatto', 170], ['m', 'Messaggio', 280], ['s', 'Stato', 110], ['az', 'Azione', 170]], rows)}</div>
        <p class="mute small">Per riattivare: cerca la persona qui sotto in «Controllo amministratore», tocca Attiva e scegli la palestra oppure «Fuori palestra». Chi non ha più un account lo trovi tra i disattivati; se non esiste, crealo in una palestra e poi con «Palestra…» portalo fuori.</p>
        <details class="card" style="margin-top:10px"><summary><b>Copie di sicurezza sul server (${B.length})</b> <span class="mute small">si fanno da sole a ogni disattivazione</span></summary><div class="gd-card" style="padding:0;margin-top:8px">${gTable('bk', [['n', '#', 44], ['d', 'Data', 100], ['t', 'Tipo', 90], ['nm', 'Nome', 200], ['m', 'Motivo', 220], ['az', 'File', 110]], brows)}</div></details></div>`;
    }
    acts.rqSet = async t => { try { await A.setRequest(t.dataset.id, t.dataset.s); loadReq(true); } catch (e) { toast('Non riuscito: ' + e.message); } };
    acts.bkDl = async t => { try { const sn = await A.getBackup(t.dataset.id); if (!sn) throw new Error('copia non trovata'); saveBk('FORGIA_backup_' + fileSlug(t.dataset.nm) + '_' + today() + '.json', sn); } catch (e) { toast('Non riuscito: ' + e.message); } };
    Object.assign(X.views, { newClient: views.newClient });
    return X;
  };
})(window.FORMA);
