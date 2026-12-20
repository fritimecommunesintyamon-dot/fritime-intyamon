/**
 * FRI-TIME INTYAMON : contrôle anti-doublons à l'inscription
 * Appelé par le formulaire public avant la création des inscriptions.
 * Repère trois situations et prévient la présidence par mail (les inscriptions sont acceptées) :
 *  1. enfant déjà connu avec un autre e-mail ou téléphone
 *  2. même téléphone avec un autre e-mail
 *  3. même e-mail avec un autre parent (nom différent)
 * Les fratries (même e-mail, même parent) ne déclenchent rien.
 */
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const SENDER = { email: 'fritimecommunesintyamon@gmail.com', name: 'Fri-Time Intyamon' };

const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const mail = s => String(s || '').toLowerCase().trim();
const tel9 = s => { const d = String(s || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function sb(table, filter) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}${filter || ''}`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
  });
  if (!r.ok) throw new Error(`Supabase ${table} ${r.status}`);
  return r.json();
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const email = mail(b.email), t9 = tel9(b.tel);
    const ppn = norm((b.pp || '') + ' ' + (b.pn || ''));
    const kids = Array.isArray(b.enfants) ? b.enfants.slice(0, 10) : [];
    if (!email || !kids.length || !SUPABASE_URL || !SUPABASE_KEY) return res.status(200).json({ flags: [] });

    const rows = await sb('enfants', '?select=id,prenom,nom,ddn,pp,pn,pe,pt&limit=5000');
    const flags = [];

    // 1. enfant déjà connu avec un autre contact
    kids.forEach(k => {
      const m = rows.find(e => norm(e.prenom) === norm(k.prenom) && norm(e.nom) === norm(k.nom) && (!k.ddn || !e.ddn || e.ddn === k.ddn));
      if (!m) return;
      const autreMail = m.pe && mail(m.pe) !== email;
      const autreTel = m.pt && t9 && tel9(m.pt) && tel9(m.pt) !== t9;
      if (autreMail || autreTel) flags.push(`${k.prenom} ${k.nom} est déjà enregistré(e) avec un autre contact (${[m.pe, m.pt].filter(Boolean).join(', ')})`);
    });

    // 2. même téléphone, autre e-mail
    if (t9) {
      const vus = new Set();
      rows.filter(e => tel9(e.pt) === t9 && e.pe && mail(e.pe) !== email).forEach(e => {
        const k = mail(e.pe); if (vus.has(k)) return; vus.add(k);
        flags.push(`Même téléphone que ${((e.pp || '') + ' ' + (e.pn || '')).trim() || 'une autre famille'} mais avec un autre e-mail (${e.pe})`);
      });
    }

    // 3. même e-mail, autre parent
    if (ppn.trim()) {
      const vus = new Set();
      rows.filter(e => mail(e.pe) === email && norm((e.pp || '') + ' ' + (e.pn || '')) && norm((e.pp || '') + ' ' + (e.pn || '')) !== ppn).forEach(e => {
        const k = norm((e.pp || '') + ' ' + (e.pn || '')); if (vus.has(k)) return; vus.add(k);
        flags.push(`Cet e-mail est déjà utilisé par ${((e.pp || '') + ' ' + (e.pn || '')).trim()} (ici : ${b.pp || ''} ${b.pn || ''})`);
      });
    }

    if (flags.length && BREVO_API_KEY) {
      const membres = await sb('membres', '?statut=eq.actif');
      const dest = membres.filter(m => { const r = String(m.role || '').toLowerCase(); return m.email && (r.includes('président') || r.includes('presidente') || r.includes('president')); })
        .map(m => ({ email: m.email, name: `${m.prenom || ''} ${m.nom || ''}`.trim() }));
      if (dest.length) {
        const html = `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
<div style="background:#a32d2d;color:#fff;padding:18px;border-radius:10px 10px 0 0;font-size:18px;font-weight:700">⚠️ Inscription à vérifier</div>
<div style="background:#fff;border:1px solid #eee;border-top:none;padding:20px;border-radius:0 0 10px 10px;line-height:1.6;font-size:14px">
<p>Une inscription a été reçue (réf. ${esc(b.ref)}) et acceptée, mais elle présente des points à vérifier avant la sélection :</p>
<ul>${flags.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
<p><strong>Inscription :</strong> ${esc(b.pp)} ${esc(b.pn)} · ${esc(b.email)} · ${esc(b.tel)}<br><strong>Enfant(s) :</strong> ${kids.map(k => esc(k.prenom + ' ' + k.nom)).join(', ')}</p>
<p style="font-size:12px;color:#888">Ces cas peuvent être normaux (parents séparés, numéro partagé, changement d'adresse). Dans la liste des inscriptions, la mention « ⚠️ À vérifier » apparaît sur les lignes concernées.</p></div></div>`;
        await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'api-key': BREVO_API_KEY },
          body: JSON.stringify({ sender: SENDER, to: dest, subject: '⚠️ Inscription Fri-Time à vérifier (' + (b.ref || '') + ')', htmlContent: html })
        });
      }
    }
    return res.status(200).json({ flags });
  } catch (e) {
    return res.status(200).json({ flags: [], erreur: String(e.message || e) });
  }
};
