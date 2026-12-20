/**
 * FRI-TIME INTYAMON : accès sécurisé à la base pour les pages de l'équipe.
 * Reçoit { table, method, body, filter, prefer } avec un jeton de connexion valide,
 * applique les droits (les mêmes que dans l'app) puis appelle Supabase avec la clé secrète.
 */
const { configure, verifier, jetonDe, sb } = require('./_lib');

const TABLES = new Set(['activites', 'membres', 'enfants', 'inscriptions', 'taches', 'taches_modeles', 'prestataires',
  'prestataires_suggeres', 'entrees_budget', 'depenses_budget', 'idees', 'documents', 'incidents', 'sondages',
  'reponses_sondage', 'sondages_prestataires', 'reponses_prestataires', 'campagnes', 'comptes', 'contacts',
  'parametres', 'sous_categories', 'categories', 'categories_docs', 'demandes']);
const METHODES = new Set(['GET', 'POST', 'PATCH', 'DELETE']);
const FILTRE_OK = /^(\?[A-Za-z0-9_.,=&%()*:\-+~!' ]*)?$/;
const TABLES_INSCRIPTIONS = ['enfants', 'inscriptions'];
const CLES_INSCRIPTIONS = ['regles_inscription', 'conditions_participation', 'confirmation_rappels'];

// Mêmes règles que FTAuth.peutEcrire dans l'application
function peutEcrire(u, table, method, body, filtre) {
  if (u.droits === 'president') return true;
  if (table === 'comptes') return false;
  if (table === 'demandes' && method !== 'POST') return false;
  if (table === 'activites' && method === 'DELETE') return false;
  if (TABLES_INSCRIPTIONS.includes(table)) {
    return table === 'inscriptions' && method === 'PATCH' && !!body && !Array.isArray(body) && (body.presence !== undefined || body.paye !== undefined);
  }
  if (table === 'parametres') {
    const cle = (body && body.cle) || ((String(filtre || '').match(/cle=eq\.([a-z_]+)/) || [])[1]) || '';
    return !CLES_INSCRIPTIONS.includes(cle);
  }
  return true;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ configure: configure() });
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode refusée' });
  if (!configure()) return res.status(503).json({ erreur: 'Serveur non configuré' });
  const u = verifier(jetonDe(req));
  if (!u) return res.status(401).json({ erreur: 'Session expirée, reconnecte-toi.' });
  try {
    const { table, method, body, filter, prefer } = req.body || {};
    const m = String(method || 'GET').toUpperCase();
    const f = filter || '';
    if (!TABLES.has(table) || !METHODES.has(m) || !FILTRE_OK.test(f)) return res.status(400).json({ erreur: 'Requête refusée' });
    if (m !== 'GET' && !peutEcrire(u, table, m, body, f)) return res.status(403).json({ erreur: 'Droit refusé' });
    if (table === 'comptes' && u.droits !== 'president') {
      // un membre ne peut voir que sa propre ligne
      const moi = 'email=eq.' + encodeURIComponent(u.email);
      if (m !== 'GET' || !decodeURIComponent(f).toLowerCase().includes(decodeURIComponent(moi).toLowerCase())) return res.status(403).json({ erreur: 'Droit refusé' });
    }
    const r = await sb(table, m, f, (m === 'POST' || m === 'PATCH') ? body : undefined,
      prefer === 'return=minimal' ? 'return=minimal' : 'return=representation');
    let texte = r.text;
    if (table === 'comptes' && texte) {
      // les empreintes de mots de passe ne quittent jamais le serveur
      try { const j = JSON.parse(texte); const nettoie = (o) => { if (o && typeof o === 'object') delete o.pwd_hash; return o; };
        texte = JSON.stringify(Array.isArray(j) ? j.map(nettoie) : nettoie(j)); } catch (e) {}
    }
    res.status(r.status);
    res.setHeader('Content-Type', 'application/json');
    return res.send(texte);
  } catch (err) {
    return res.status(500).json({ erreur: 'Erreur serveur' });
  }
};
