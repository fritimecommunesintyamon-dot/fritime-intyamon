const { habillerEntete } = require('./_habillage');
const { rappelsActivites } = require('./_rappel_activites');
/**
 * FRI-TIME INTYAMON : Cron : sondage de satisfaction envoyé automatiquement
 * Tourne chaque matin via Vercel Cron (voir vercel.json).
 * Pour chaque activité réalisée la veille (ou les 3 jours précédents, en rattrapage),
 * envoie le sondage aux familles des enfants qui y ont participé.
 * Sont exclues : les activités annulées (statut annule ou meteo), les brouillons,
 * et les enfants absents, suspendus ou en liste d'attente.
 * Un sondage n'est envoyé qu'une seule fois par activité.
 *
 * Test sans rien envoyer : /api/cron-sondages?simuler=1
 */
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://pixktldfpjtnimngvgqz.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_ZV04eYw85SDFQi43SwZJTg_igofPU8X';
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const CRON_SECRET = process.env.CRON_SECRET;
const SITE = process.env.SITE_URL || 'https://fritime-intyamon-1t2w.vercel.app';
const SENDER = { email: 'fritimecommunesintyamon@gmail.com', name: 'Fri-Time Intyamon' };
const STATUTS_REALISES = ['publie', 'complet', 'realise'];      // annule, meteo et brouillon sont exclus
const STATUTS_PARTICIPANT = ['confirme', 'present'];            // pas absent, banni ou attente

function esc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

async function sb(method, table, filter, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${filter || ''}`, {
    method,
    headers: {
      apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json', Prefer: 'return=representation'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const txt = await res.text();
  if (!res.ok) throw new Error(`Supabase ${method} ${table} ${res.status}: ${txt.slice(0, 200)}`);
  return txt ? JSON.parse(txt) : [];
}

async function sendEmail(to, subject, html, titre) {
  html = habillerEntete(html, subject, titre);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': BREVO_API_KEY },
    body: JSON.stringify({ sender: SENDER, to: [{ email: to }], subject, htmlContent: html })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
  return data;
}

function mailHtml(activite, prenomEnfant, lien) {
  return `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
  <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center"><h2 style="margin:0"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</h2></div>
  <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
    <p>Bonjour,</p>
    <p>Merci d'avoir participé à l'activité <strong>${esc(activite)}</strong>${prenomEnfant ? ' avec ' + esc(prenomEnfant) : ''}.</p>
    <p>Nous aimerions connaître votre avis pour améliorer nos activités futures. Cela ne prend qu'une minute.</p>
    <div style="text-align:center;margin:24px 0">
      <a href="${lien}" style="background:#1a1a1a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">⭐ Donner mon avis</a>
    </div>
    <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #eee;padding-top:16px">Fri-Time Intyamon, Commune d'Intyamon</p>
  </div></div>`;
}

function jourZurich(decalage) {
  const auj = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' }); // AAAA-MM-JJ
  const d = new Date(auj + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + decalage);
  return d.toISOString().slice(0, 10);
}

module.exports = async function handler(req, res) {
  if (CRON_SECRET && req.headers['authorization'] !== `Bearer ${CRON_SECRET}`) {
    return res.status(401).json({ error: 'Non autorisé' });
  }
  const simuler = String((req.query && req.query.simuler) || '') === '1';
  if (!simuler && !BREVO_API_KEY) return res.status(500).json({ error: 'BREVO_API_KEY manquant' });

  const hier = jourZurich(-1), debut = jourZurich(-3);
  const rapport = { simuler, du: debut, au: hier, activites: [] };
  try {
    const acts = await sb('GET', 'activites', `?select=id,nom,date,statut,prest_id,prest_email,prest_contact&date=gte.${debut}&date=lte.${hier}`);
    for (const a of acts.filter(x => STATUTS_REALISES.includes(x.statut))) {
      const ligne = { activite: a.nom, date: a.date, envoyes: 0, raison: '' };
      rapport.activites.push(ligne);
      // déjà envoyé ?
      const deja = await sb('GET', 'sondages', `?select=id&activite=eq.${encodeURIComponent(a.nom)}&date_activite=eq.${a.date}`);
      if (deja.length) { ligne.raison = 'sondage déjà envoyé'; continue; }
      // participants : enfants confirmés ou présents, un seul mail par adresse
      const insc = await sb('GET', 'inscriptions', `?select=enfant_id,statut&activite_id=eq.${a.id}`);
      const ids = insc.filter(i => STATUTS_PARTICIPANT.includes(i.statut)).map(i => i.enfant_id);
      if (!ids.length) { ligne.raison = 'aucun participant'; continue; }
      const enfants = await sb('GET', 'enfants', `?select=id,prenom,nom,pe&id=in.(${ids.join(',')})`);
      const parts = [], vus = new Set();
      for (const e of enfants) {
        const mail = String(e.pe || '').trim().toLowerCase();
        if (!mail || vus.has(mail)) continue;
        vus.add(mail);
        parts.push({ nom: `${e.prenom || ''} ${e.nom || ''}`.trim(), prenom: e.prenom || '', email: mail });
      }
      if (!parts.length) { ligne.raison = 'aucune adresse email de parent'; continue; }
      ligne.destinataires = parts.length;
      if (simuler) { ligne.raison = 'simulation : aucun mail envoyé'; continue; }

      // on enregistre d'abord le sondage (évite un double envoi), puis on envoie
      const base = { activite: a.nom, date_activite: a.date, date_envoi: jourZurich(0), statut: 'envoye' };
      let sond;
      try {
        sond = (await sb('POST', 'sondages', '', { ...base, activite_id: a.id, participants: JSON.stringify(parts.map(p => ({ nom: p.nom, email: p.email, repondu: false }))) }))[0];
      } catch (e) {
        sond = (await sb('POST', 'sondages', '', base))[0];   // colonnes activite_id / participants pas encore créées
      }
      for (const p of parts) {
        const lien = `${SITE}/fritime_sondage_parent.html?id=${sond.id}&e=${encodeURIComponent(p.email)}&n=${encodeURIComponent(p.prenom)}`;
        try {
          await sendEmail(p.email, `Votre avis compte : ${a.nom} 🙂`, mailHtml(a.nom, p.prenom, lien), 'Votre avis compte');
          ligne.envoyes++;
        } catch (e) { ligne.erreurs = (ligne.erreurs || []).concat(e.message); }
      }
    }
    // sondage envoyé aux prestataires qui ont animé ces activités (indépendant de celui des familles)
    rapport.prestataires = [];
    for (const a of acts.filter(x => STATUTS_REALISES.includes(x.statut))) {
      const l = { activite: a.nom, date: a.date, envoye: false, raison: '' };
      rapport.prestataires.push(l);
      try {
        const deja = await sb('GET', 'sondages_prestataires', `?select=id&activite_id=eq.${a.id}`);
        if (deja.length) { l.raison = 'sondage déjà envoyé'; continue; }
        let email = String(a.prest_email || '').trim().toLowerCase();
        let nom = a.prest_contact || '';
        if (a.prest_id) {
          const pr = (await sb('GET', 'prestataires', `?select=nom,cn,email&id=eq.${a.prest_id}`))[0];
          if (pr) { email = email || String(pr.email || '').trim().toLowerCase(); nom = nom || pr.cn || pr.nom || ''; }
        }
        if (!email) { l.raison = 'pas d\'email pour ce prestataire'; continue; }
        if (simuler) { l.raison = 'simulation : aucun mail envoyé'; l.destinataire = email; continue; }
        const sond = (await sb('POST', 'sondages_prestataires', '', {
          activite_id: a.id, activite: a.nom, date_activite: a.date, prestataire: nom, email,
          date_envoi: jourZurich(0), statut: 'envoye'
        }))[0];
        const lien = `${SITE}/fritime_sondage_prestataire.html?id=${sond.id}`;
        const html = `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
  <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center"><h2 style="margin:0"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</h2></div>
  <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
    <p>Bonjour${nom ? ' ' + esc(nom) : ''},</p>
    <p>Merci d'avoir animé l'activité <strong>${esc(a.nom)}</strong> du ${a.date.split('-').reverse().join('.')} pour Fri-Time Intyamon.</p>
    <p>Pour améliorer l'organisation de nos prochaines activités, nous aimerions avoir votre retour. Cela ne prend que quelques minutes.</p>
    <div style="text-align:center;margin:24px 0"><a href="${lien}" style="background:#1a1a1a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Donner mon retour</a></div>
    <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #eee;padding-top:16px">Fri-Time Intyamon, Commune d'Intyamon</p>
  </div></div>`;
        await sendEmail(email, `Votre retour sur ${a.nom} : Fri-Time Intyamon`, html, "Votre retour sur l'activité que vous avez animé");
        l.envoye = true;
      } catch (e) { l.erreur = e.message; }
    }
    // rappel aux familles 7 jours avant l'activité (une erreur ici ne bloque pas les sondages)
    try { rapport.rappels = await rappelsActivites({ sb, sendEmail, jour7: jourZurich(7), simuler }); }
    catch (e) { rapport.rappels = { erreur: e.message }; }
    return res.status(200).json(rapport);
  } catch (e) {
    console.error('cron-sondages:', e);
    return res.status(500).json({ error: e.message, rapport });
  }
};
