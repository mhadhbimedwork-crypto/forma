// Edge Function "ai-exercise": Assistente IA per l'admin — corregge alias ed esercizi in exercises2.js
// Solo per l'amministratore autenticato con 2FA. Usa Claude Haiku (Anthropic).
// Segreto richiesto: ANTHROPIC_API_KEY (supabase secrets set ANTHROPIC_API_KEY=sk-ant-...)
// Deploy: supabase functions deploy ai-exercise
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const mkCors = (req: Request) => ({
  'Access-Control-Allow-Origin': ORIGINS.length ? (ORIGINS.includes(req.headers.get('Origin') ?? '') ? req.headers.get('Origin')! : ORIGINS[0]) : '*',
  'Vary': 'Origin',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
});
const aalOf = (jwt: string) => {
  try { return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal; } catch { return null; }
};

const SYSTEM_PROMPT = `Sei l'assistente tecnico di FORGIA GYM. Aiuti l'amministratore a correggere exercises2.js, il catalogo degli esercizi dell'app.

Il file ha due parti:
1. Chiamate add(id, name, pat, prim, sec, loads, lvl, unit, cue, aliases[]) — aggiungono nuovi esercizi
2. Oggetto "more" — aggiunge alias a esercizi già definiti in app.js (es. bench, squat_bb, lat_machine…)

Il tuo compito: analizza il problema descritto e proponi la correzione JavaScript minima (aggiungere alias o creare un nuovo esercizio).

REGOLE ASSOLUTE:
- Rispondi SEMPRE in italiano
- Proponi solo modifiche mirate e piccole: aggiungere/correggere alias
- Non modificare mai serie, ripetizioni, schede dei clienti o note degli allenatori
- Mostra il codice JavaScript esatto da copiare — breve e preciso
- Se non sei sicuro, spiega cosa probabilmente manca e chiedi conferma
- Massimo 4 frasi + blocco di codice`;

Deno.serve(async (req) => {
  const cors = mkCors(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

  // Autenticazione: solo admin con 2FA
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const { data: u } = await supabase.auth.getUser(jwt);
  if (!u?.user) return json({ error: 'non autenticato' }, 401);
  const { data: me } = await supabase.from('profiles').select('id, role, active').eq('id', u.user.id).single();
  if (!me?.active || me.role !== 'admin') return json({ error: 'solo l\'amministratore può usare l\'assistente IA' }, 403);
  if (aalOf(jwt) !== 'aal2') return json({ error: 'serve la verifica a due passaggi (2FA)' }, 403);

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'chiave API non configurata — imposta ANTHROPIC_API_KEY nei segreti Supabase' }, 503);

  const body = await req.json().catch(() => ({}));
  const problem = String(body.problem ?? '').trim();
  if (!problem) return json({ error: 'manca la descrizione del problema' }, 400);

  // Contesto esercizio opzionale (il client passa i dati dell'esercizio non riconosciuto)
  const exerciseSnippet = body.exerciseSnippet ? String(body.exerciseSnippet).slice(0, 1000) : null;
  const userMsg = exerciseSnippet
    ? `Problema: ${problem}\n\nDato esercizio correlato (dal catalogo):\n${exerciseSnippet}`
    : `Problema: ${problem}`;

  // Chiamata Claude Haiku
  const aiRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 600,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMsg }],
    }),
  });

  if (!aiRes.ok) {
    const e = await aiRes.json().catch(() => ({}));
    return json({ error: 'AI non disponibile: ' + (e.error?.message ?? aiRes.status) }, 502);
  }

  const data = await aiRes.json();
  const suggestion = (data.content?.[0]?.text ?? '').trim();

  // Audit log — solo contatori, nessun dato personale
  await supabase.from('audit_log').insert({
    actor: me.id,
    action: 'ai_exercise',
    target: null,
    detail: { in_tokens: data.usage?.input_tokens ?? 0, out_tokens: data.usage?.output_tokens ?? 0 },
  });

  return json({ suggestion });
});
