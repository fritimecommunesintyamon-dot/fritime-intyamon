/**
 * FRI-TIME INTYAMON : outils communs aux routes sécurisées (jeton de session signé).
 * Variables d'environnement Vercel nécessaires :
 *   SUPABASE_SERVICE_KEY : clé « secret » (service_role) de Supabase, JAMAIS dans une page publique
 *   SESSION_SECRET       : longue phrase aléatoire servant à signer les jetons de connexion
 */
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://pixktldfpjtnimngvgqz.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';
const SECRET = process.env.SESSION_SECRET || '';
const DUREE_JETON_MS = 12 * 3600 * 1000;

const configure = () => !!(SERVICE_KEY && SECRET && SECRET.length >= 16);

const b64u = (s) => Buffer.from(s).toString('base64url');
const hmac = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');

function signer(claims) {
  const p = b64u(JSON.stringify({ ...claims, exp: Date.now() + DUREE_JETON_MS }));
  return p + '.' + hmac(p);
}

function verifier(token) {
  if (!configure() || !token || typeof token !== 'string') return null;
  const [p, s] = token.split('.');
  if (!p || !s) return null;
  const attendu = hmac(p);
  const a = Buffer.from(s), b = Buffer.from(attendu);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const c = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
    return c && c.exp > Date.now() ? c : null;
  } catch (e) { return null; }
}

const jetonDe = (req) => {
  const h = String(req.headers['authorization'] || '');
  return h.startsWith('Bearer ') ? h.slice(7) : '';
};

// Appel REST à Supabase avec la clé secrète (jamais exposée au navigateur)
async function sb(table, method, filtre, body, prefer) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}${filtre || ''}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      Prefer: prefer || 'return=representation'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: r.status, text: await r.text() };
}

const ROLES_DROITS = {
  'Présidente': 'president', 'Vice-présidente': 'president', 'Président/e': 'president', 'Vice-président/e': 'president',
  'Trésorière': 'comite', 'Trésorier': 'comite', 'Secrétaire': 'comite', 'Responsable activités': 'comite',
  'Responsable communication': 'comite', 'Responsable inscriptions': 'comite', 'Contact prestataires': 'comite', 'Membre': 'comite'
};

module.exports = { configure, signer, verifier, jetonDe, sb, ROLES_DROITS };
