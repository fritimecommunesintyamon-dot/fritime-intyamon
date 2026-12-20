/**
 * FRI-TIME INTYAMON : connexion vérifiée côté serveur.
 * Reçoit { email, pwdHash }, compare avec la base (le hash n'est plus jamais envoyé au navigateur)
 * et renvoie un jeton signé de 12 h, plus les infos de l'utilisateur.
 * 503 = serveur pas encore configuré : le navigateur utilise alors l'ancienne méthode.
 */
const { configure, signer, sb, ROLES_DROITS } = require('./_lib');
const crypto = require('crypto');

const essais = new Map(); // limitation simple par e-mail (par instance serveur)
const pause = (ms) => new Promise(r => setTimeout(r, ms));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ configure: configure() });
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode refusée' });
  if (!configure()) return res.status(503).json({ erreur: 'Serveur non configuré' });
  try {
    const { email, pwdHash } = req.body || {};
    const mail = String(email || '').trim().toLowerCase();
    if (!mail || !/^[a-f0-9]{64}$/.test(String(pwdHash || ''))) return res.status(400).json({ erreur: 'Requête invalide' });

    const e = essais.get(mail) || { n: 0, t: 0 };
    if (e.n >= 8 && Date.now() - e.t < 10 * 60 * 1000) return res.status(429).json({ erreur: 'Trop d\'essais, réessaie dans quelques minutes.' });

    const r = await sb('comptes', 'GET', '?email=eq.' + encodeURIComponent(mail) + '&actif=eq.true&select=prenom,nom,email,role,pwd_hash,date_fin_acces');
    const rows = r.status === 200 ? JSON.parse(r.text || '[]') : [];
    const c = rows[0];
    let ok = false;
    if (c && c.pwd_hash) {
      const a = Buffer.from(c.pwd_hash), b = Buffer.from(pwdHash);
      ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    }
    if (ok && c.date_fin_acces && String(c.date_fin_acces).slice(0, 10) <= new Date().toISOString().slice(0, 10)) ok = false;
    if (!ok) {
      essais.set(mail, { n: (Date.now() - e.t < 10 * 60 * 1000 ? e.n : 0) + 1, t: Date.now() });
      await pause(600);
      return res.status(401).json({ erreur: 'Identifiants incorrects' });
    }
    essais.delete(mail);
    const droits = ROLES_DROITS[c.role] || 'comite';
    const nom = ((c.prenom || '') + ' ' + (c.nom || '')).trim();
    const token = signer({ email: c.email, role: c.role, droits });
    return res.status(200).json({ token, user: { nom, email: c.email, role: c.role, droits } });
  } catch (err) {
    return res.status(500).json({ erreur: 'Erreur serveur' });
  }
};
