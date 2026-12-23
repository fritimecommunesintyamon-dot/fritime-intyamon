/**
 * Rappel envoyé aux parents des enfants confirmés, 7 jours avant l'activité.
 * Appelé chaque matin par le cron des sondages (on reste à 2 crons Vercel).
 * Un parent qui a plusieurs enfants confirmés à la même activité reçoit un seul mail.
 * Mémorisation des envois dans parametres.rappels_j7_envoyes pour ne jamais envoyer deux fois.
 */
const CLE = 'rappels_j7_envoyes';
const STATUTS_ACTIVITE = ['publie', 'complet'];   // annulée, météo, brouillon, idée : pas de rappel
const STATUT_INSCRIT = 'confirme';                // pas liste d'attente, absent ou suspendu

function esc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function fd(d) { return String(d || '').slice(0, 10).split('-').reverse().join('.'); }
function hh(h) { return h ? String(h).slice(0, 5).replace(':', 'h') : ''; }

// Textes modifiables depuis « Exemples de mails » (parametres.mails_textes), mêmes règles que FriBrevo.T / FriBrevo.S
function fabriqueTextes(textes) {
  const val = (cle, defaut) => { const t = textes && textes[cle]; return (typeof t === 'string' && t.trim() !== '') ? t : defaut; };
  const subst = (txt, vars, echapper) => String(txt).split(/(\{[A-Za-z_]+\})/).map(part => {
    const m = /^\{([A-Za-z_]+)\}$/.exec(part);
    if (m && vars && Object.prototype.hasOwnProperty.call(vars, m[1])) return echapper ? esc(vars[m[1]]) : String(vars[m[1]] == null ? '' : vars[m[1]]);
    return echapper ? esc(part) : part;
  }).join('');
  return {
    T: (cle, defaut, vars) => subst(val(cle, defaut), vars, true).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\r?\n/g, '<br>'),
    S: (cle, defaut, vars) => subst(val(cle, defaut), vars, false)
  };
}

function mailHtml(a, prenomsEnfants, resp, T) {
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const x = new Date(String(a.date).slice(0, 10) + 'T12:00:00');
  const jour = isNaN(x) ? '' : JOURS[x.getDay()] + ' ';
  const hor = hh(a.heure_debut) && hh(a.heure_fin) ? hh(a.heure_debut) + ' à ' + hh(a.heure_fin) : hh(a.heure_debut);
  const ligne = (ic, t) => t ? `<tr><td style="padding:6px 10px 6px 0;vertical-align:top;font-size:18px">${ic}</td><td style="padding:6px 0;font-size:14px;color:#222">${t}</td></tr>` : '';
  const enfants = prenomsEnfants.length > 1 ? prenomsEnfants.slice(0, -1).join(', ') + ' et ' + prenomsEnfants.slice(-1) : prenomsEnfants[0];
  return `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
  <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center"><h2 style="margin:0"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</h2></div>
  <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
    <p style="margin:0 0 14px;font-size:14px;color:#333">${T('rappel.salut', 'Bonjour,', {})}</p>
    <p style="margin:0 0 16px;font-size:14px;color:#333;line-height:1.6">${prenomsEnfants.length > 1
      ? T('rappel.intro_plusieurs', "Un petit rappel : **{enfants}** sont inscrits à l'activité **{activite}**, qui a lieu dans une semaine.", { enfants, activite: a.nom })
      : T('rappel.intro_un', "Un petit rappel : **{enfants}** est inscrit(e) à l'activité **{activite}**, qui a lieu dans une semaine.", { enfants, activite: a.nom })}</p>
    <table role="presentation" style="border-collapse:collapse;margin:0 0 16px">
      ${ligne('📅', esc(jour + fd(a.date)))}
      ${ligne('🕐', esc(hor))}
      ${ligne('📍', esc(a.lieu))}
      ${ligne('👤', resp ? esc(resp) : '')}
      ${ligne('👕', esc(a.tenue))}
      ${ligne('🎒', esc(a.materiel))}
    </table>
    <p style="margin:0 0 16px;font-size:14px;color:#333;line-height:1.6">${T('rappel.empechement', "En cas d'empêchement, merci de nous prévenir **au plus tôt** par email ({email}), afin que nous puissions proposer la place à un autre enfant.", { email: 'fritimecommunesintyamon@gmail.com' })}</p>
    <p style="margin:0;font-size:13px;color:#888">${T('rappel.signature', 'Cordialement,\nLe comité Fri-Time Intyamon', {})}</p>
  </div></div>`;
}

async function rappelsActivites({ sb, sendEmail, jour7, simuler }) {
  const rapport = { jour: jour7, activites: [] };
  let textes = {};
  try {
    const r = await sb('GET', 'parametres', '?cle=eq.mails_textes&select=valeur&limit=1');
    if (r[0] && r[0].valeur) textes = typeof r[0].valeur === 'string' ? JSON.parse(r[0].valeur) : r[0].valeur;
  } catch (e) { textes = {}; }
  const { T, S } = fabriqueTextes(textes);
  const acts = await sb('GET', 'activites', `?select=id,nom,date,heure_debut,heure_fin,lieu,tenue,materiel,statut,responsable_nom,responsable_tel&date=eq.${jour7}`);
  const aTraiter = acts.filter(a => STATUTS_ACTIVITE.includes(a.statut));
  if (!aTraiter.length) return rapport;
  let envoyes = {}, ligneParam = null;
  try {
    ligneParam = (await sb('GET', 'parametres', `?cle=eq.${CLE}&select=id,valeur&limit=1`))[0] || null;
    if (ligneParam && ligneParam.valeur) envoyes = typeof ligneParam.valeur === 'string' ? JSON.parse(ligneParam.valeur) : ligneParam.valeur;
  } catch (e) { envoyes = {}; }
  for (const a of aTraiter) {
    const l = { activite: a.nom, date: a.date, envoyes: 0, raison: '' };
    rapport.activites.push(l);
    const insc = await sb('GET', 'inscriptions', `?select=enfant_id,statut&activite_id=eq.${a.id}`);
    const ids = insc.filter(i => i.statut === STATUT_INSCRIT).map(i => i.enfant_id);
    if (!ids.length) { l.raison = 'aucun enfant confirmé'; continue; }
    const enfants = await sb('GET', 'enfants', `?select=id,prenom,pe&id=in.(${ids.join(',')})`);
    const parMail = {};
    for (const e of enfants) {
      const mail = String(e.pe || '').trim().toLowerCase();
      if (!mail) continue;
      (parMail[mail] = parMail[mail] || []).push(e.prenom || 'votre enfant');
    }
    const deja = new Set(envoyes[a.id] || []);
    const cibles = Object.keys(parMail).filter(m => !deja.has(m));
    if (!Object.keys(parMail).length) { l.raison = 'aucune adresse email de parent'; continue; }
    if (!cibles.length) { l.raison = 'rappel déjà envoyé'; continue; }
    l.destinataires = cibles.length;
    if (simuler) { l.raison = 'simulation : aucun mail envoyé'; continue; }
    const resp = [a.responsable_nom, a.responsable_tel].filter(Boolean).join(' · ');
    for (const m of cibles) {
      try {
        await sendEmail(m, S('rappel.sujet', 'Rappel : {activite} dans une semaine', { activite: a.nom }), mailHtml(a, parMail[m], resp, T), S('rappel.titre', "Rappel d'inscription à l'activité\n{activite}", { activite: a.nom }));
        deja.add(m); l.envoyes++;
        envoyes[a.id] = Array.from(deja);
        // on mémorise après chaque envoi : un plantage ne provoquera pas de doublon
        const val = JSON.stringify(envoyes);
        if (ligneParam) await sb('PATCH', 'parametres', `?cle=eq.${CLE}`, { valeur: val });
        else { ligneParam = (await sb('POST', 'parametres', '', { cle: CLE, valeur: val }))[0] || { id: 1 }; }
      } catch (e) { (l.erreurs = l.erreurs || []).push(e.message); }
    }
  }
  return rapport;
}

module.exports = { rappelsActivites };
