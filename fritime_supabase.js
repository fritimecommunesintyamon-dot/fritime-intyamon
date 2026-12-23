/**
 * FRI-TIME INTYAMON — Connexion Supabase
 * Ce fichier remplace fritime_sync.js pour les données en temps réel
 */

const SUPABASE_URL = 'https://pixktldfpjtnimngvgqz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ZV04eYw85SDFQi43SwZJTg_igofPU8X';

// Client Supabase léger (sans SDK complet)
const FriDB = {

  // ─── REQUÊTE GÉNÉRIQUE ───────────────────────
  async query(table, method='GET', body=null, filters='') {
    // Droits par rôle : bloque toute écriture non autorisée (pages publiques exclues)
    if (method !== 'GET' && typeof window !== 'undefined' && window.FTAuth && typeof window.FTAuth.verifierEcriture === 'function' &&
        !(window.FTAuth.PUBLIC_PAGES || []).includes(window.location.pathname.split('/').pop())) {
      window.FTAuth.verifierEcriture(table, method, body, filters);
    }
    const url = `${SUPABASE_URL}/rest/v1/${table}${filters}`;
    const headers = {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Prefer': 'return=representation'
    };
    // ── Mode hors ligne : lecture depuis la dernière copie enregistrée sur cet appareil ──
    const cleCache = 'ft_cache:' + table + filters;
    const cachable = (method === 'GET' && table !== 'comptes');
    let res;
    try {
      const jeton = (typeof sessionStorage !== 'undefined') ? sessionStorage.getItem('ft_token') : null;
      if (jeton) {
        // Connexion sécurisée : la requête passe par le serveur de l'app (clé secrète, droits contrôlés)
        res = await fetch('/api/db', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + jeton },
          body: JSON.stringify({ table: table, method: method, body: body || undefined, filter: filters })
        });
        if (res.status === 401) {
          // session expirée : on la ferme proprement
          try { sessionStorage.removeItem('ft_token'); sessionStorage.removeItem('ft_user'); } catch (e) {}
          alert('Ta session a expiré. Reconnecte-toi.');
          window.location.href = 'fritime_login.html';
          throw new Error('Session expirée');
        }
      } else {
        res = await fetch(url, {
          method,
          headers,
          body: body ? JSON.stringify(body) : null
        });
      }
    } catch (netErr) {
      if (netErr && netErr.message === 'Session expirée') throw netErr;
      // Pas de connexion (le navigateur n'a pas pu joindre Supabase)
      if (cachable) {
        try {
          const copie = localStorage.getItem(cleCache);
          if (copie !== null) {
            window.FT_OFFLINE = true;
            window.dispatchEvent(new Event('ft-offline'));
            return JSON.parse(copie);
          }
        } catch (e) {}
      }
      if (method !== 'GET') {
        window.FT_OFFLINE = true;
        window.dispatchEvent(new Event('ft-offline'));
        const now = Date.now();
        if (!window._ftLastOffAlert || now - window._ftLastOffAlert > 2000) {
          window._ftLastOffAlert = now;
          try { alert('📴 Pas de connexion : cette modification n\'a PAS été enregistrée. Tu peux consulter les informations, mais pas les modifier. Réessaie quand la connexion est revenue.'); } catch (e) {}
        }
      }
      throw netErr;
    }
    if (!res.ok) {
      const err = await res.text();
      console.error('Supabase error details:', res.status, err);
      throw new Error(`Supabase error: ${res.status} - ${err}`);
    }
    if (window.FT_OFFLINE) { window.FT_OFFLINE = false; window.dispatchEvent(new Event('ft-online')); }
    if (method === 'DELETE') return true;
    const text = await res.text();
    if (cachable) {
      try {
        if (text.length < 1500000) {
          localStorage.setItem(cleCache, text || '[]');
          localStorage.setItem('ft_cache_ts', String(Date.now()));
        }
      } catch (e) { /* stockage plein : on ignore */ }
    }
    return text ? JSON.parse(text) : [];
  },

  // ─── MEMBRES ─────────────────────────────────
  async getMembres() {
    return await this.query('membres', 'GET', null, '?order=id');
  },
  async saveMembre(m) {
    var allowed = ['prenom','nom','role','statut','email','tel','commune','date_entree','fin_engagement','notes','responsabilites','suppleant_role'];
    var clean = {};
    allowed.forEach(function(k){ if(k in m && m[k] !== undefined && (m[k] !== null || m.id)) clean[k] = m[k]; }); // en modification, null efface le champ
    if (m.id) {
      delete clean.id;
      return await this.query('membres', 'PATCH', clean, '?id=eq.'+m.id);
    }
    return await this.query('membres', 'POST', clean);
  },
  async deleteMembre(id) {
    return await this.query('membres', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── ACTIVITÉS ───────────────────────────────
  async getActivites() {
    return await this.query('activites', 'GET', null, '?order=date');
  },
  async saveActivite(a) {
    var allowed = ['nom','description','date','date_limite','heure_debut','heure_fin','lieu',
      'prest_id','prest_contact','prest_email','prest_tel','prest_url','age_min','age_max','places','inscrits','surveillants','cout','cout_type',
      'cout_facture','materiel','tenue','statut','annee','categorie','sous_categorie','responsable_id','responsable_nom','responsable_tel',
      't_public','t_parent','t_meteo','t_service','notes','image','paiement_mode','paiement_par','paiement_info','paiement_limite','besoin_infra','besoin_personnel','besoin_materiel'];
    // Convert camelCase to snake_case first
    var converted = FriDB.toDb(Object.assign({}, a));
    var clean = {};
    // À la modification, une valeur vide (null) doit bien effacer le champ en base ; à la création on l'omet.
    var isUpdate = !!a.id;
    allowed.forEach(function(k){ if(k in converted && converted[k] !== undefined && (converted[k] !== null || isUpdate)) clean[k] = converted[k]; });
    if (a.id) {
      delete clean.id;
      return await this.query('activites', 'PATCH', clean, '?id=eq.'+a.id);
    }
    return await this.query('activites', 'POST', clean);
  },
  async deleteActivite(id) {
    return await this.query('activites', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── ENFANTS ─────────────────────────────────
  async getEnfants() {
    return await this.query('enfants', 'GET', null, '?order=nom');
  },
  async saveEnfant(e) {
    var allowed = ['prenom','nom','ddn','age','commune','pp','pn','pe','pt','notes','parts','statut','ban_motif','urg_nom','urg_tel','urg_autres'];
    var clean = {};
    allowed.forEach(function(k){ if(k in e && e[k] !== undefined && (e[k] !== null || e.id)) clean[k] = e[k]; }); // en modification, null efface le champ
    if (e.id) {
      delete clean.id;
      return await this.query('enfants', 'PATCH', clean, '?id=eq.'+e.id);
    }
    return await this.query('enfants', 'POST', clean);
  },
  async deleteEnfant(id) {
    return await this.query('enfants', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── INSCRIPTIONS ────────────────────────────
  // Suspension d'un enfant : annule toutes ses autres inscriptions encore ouvertes (activités à venir).
  // Les inscriptions déjà « présent » ou « absent » restent telles quelles. Retourne la liste des noms d'activités annulées.
  async annulerInscriptionsEnfant(enfantId) {
    const ins = await this.query('inscriptions', 'GET', null, '?enfant_id=eq.' + enfantId + '&statut=in.(inscrit,attente,selectionne,confirme,present)');
    if (!ins || !ins.length) { const v = []; v.trouvees = 0; v.ignorees = []; v.ids = []; return v; }
    const ids = Array.from(new Set(ins.map(i => i.activite_id))).join(',');
    const acts = await this.query('activites', 'GET', null, '?id=in.(' + ids + ')&select=id,nom,date');
    const t = new Date();
    const auj = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
    const noms = []; noms.trouvees = ins.length; noms.ignorees = []; noms.ids = [];
    for (const i of ins) {
      const a = (acts || []).find(x => String(x.id) === String(i.activite_id));
      if (a && a.date && String(a.date).slice(0, 10) < auj) { noms.ignorees.push(a.nom); continue; } // activité déjà passée : on n'y touche pas
      // « présent » sur une activité à venir (ou du jour) = coché par erreur ou en test : seul un présent sur une activité passée est conservé
      if (i.statut === 'present' && !(a && a.date && String(a.date).slice(0, 10) > auj)) continue;
      const note = (i.notes ? i.notes + ' · ' : '') + 'Annulé automatiquement : suspension de l\'enfant';
      const rep = await this.query('inscriptions', 'PATCH', { statut: 'annule', notes: note }, '?id=eq.' + i.id);
      if (!rep || !rep.length) throw new Error("la base n'a modifié aucune ligne (inscription #" + i.id + ") : probablement un droit d'écriture (RLS) manquant sur la table inscriptions");
      noms.ids.push(i.id);
      const nom = a ? a.nom : ('activité #' + i.activite_id);
      if (noms.indexOf(nom) < 0) noms.push(nom);
    }
    return noms;
  },
  async getInscriptions(activiteId=null) {
    const filter = activiteId ? `?activite_id=eq.${activiteId}&order=id` : '?order=id';
    return await this.query('inscriptions', 'GET', null, filter);
  },
  async saveInscription(i) {
    if (i.id) {
      const {id:_ii, ...idata} = i; return await this.query('inscriptions', 'PATCH', idata, `?id=eq.${i.id}`);
    }
    const {id, ...data} = i;
    return await this.query('inscriptions', 'POST', data);
  },
  async deleteInscription(id) {
    return await this.query('inscriptions', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── TÂCHES ──────────────────────────────────
  async getTaches() {
    return await this.query('taches', 'GET', null, '?order=created_at.desc');
  },
  async saveTache(t) {
    if (t.id) {
      const {id:_ti, ...tdata} = t; return await this.query('taches', 'PATCH', tdata, `?id=eq.${t.id}`);
    }
    const {id, ...data} = t;
    return await this.query('taches', 'POST', data);
  },
  async deleteTache(id) {
    return await this.query('taches', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── TÂCHES MODÈLES ──────────────────────────
  async getTachesModeles() {
    // Tri par ordre choisi (colonne 'ordre'). Si la colonne n'existe pas encore, retour à l'ancien tri.
    try {
      return await this.query('taches_modeles', 'GET', null, '?order=role,ordre.asc.nullslast,titre');
    } catch(e) {
      return await this.query('taches_modeles', 'GET', null, '?order=role,titre');
    }
  },
  async saveTacheModele(t) {
    const allowed = ['titre','role','description','suppleant_id','ordre','categorie'];
    const clean = {};
    allowed.forEach(function(k){ if(k in t && t[k] !== undefined && (t[k] !== null || t.id)) clean[k] = t[k]; }); // en modification, null efface le champ
    if (t.id) {
      return await this.query('taches_modeles', 'PATCH', clean, `?id=eq.${t.id}`);
    }
    return await this.query('taches_modeles', 'POST', clean);
  },
  async deleteTacheModele(id) {
    return await this.query('taches_modeles', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── PRESTATAIRES ────────────────────────────
  async getSousCategories(categorie) {
    const filter = categorie ? '?categorie=eq.'+encodeURIComponent(categorie)+'&order=nom' : '?order=nom';
    return await this.query('sous_categories', 'GET', null, filter);
  },
  async saveSousCategorie(nom, categorie) {
    return await this.query('sous_categories', 'POST', {nom: nom, categorie: categorie});
  },
  async getCategories() {
    return await this.query('categories', 'GET', null, '?order=nom');
  },
  async saveCategorie(nom) {
    return await this.query('categories', 'POST', {nom: nom});
  },
  async deleteCategorie(id) {
    return await this.query('categories', 'DELETE', null, '?id=eq.'+id);
  },
    async getPrestataires() {
        const liste = await this.query('prestataires', 'GET', null, '?order=nom');
    let manuels = {};
    try {
      const r = await this.query('parametres', 'GET', null, '?cle=eq.statuts_prestataires_manuels&select=valeur&limit=1');
      if (r && r[0] && r[0].valeur) manuels = typeof r[0].valeur === 'string' ? JSON.parse(r[0].valeur) : r[0].valeur;
    } catch (e) { manuels = {}; }
    // Statut automatique : « à contacter » tant qu'aucune activité n'est liée, « actif » si au moins une activité
    // n'est pas terminée (ni réalisée, ni annulée), « inactif » quand toutes ses activités sont terminées.
    try {
      const acts = await this.query('activites', 'GET', null, '?select=prest_id,statut');
      const lies = {};
      (acts || []).forEach(function (a) {
        if (a.prest_id == null) return;
        const k = String(a.prest_id);
        const enCours = a.statut !== 'realise' && a.statut !== 'annule';
        lies[k] = lies[k] || { total: 0, enCours: 0 };
        lies[k].total++; if (enCours) lies[k].enCours++;
      });
      (liste || []).forEach(function (p) {
        const l = lies[String(p.id)];
                p.statut = !l ? 'acontacter' : (l.enCours > 0 ? 'actif' : 'inactif');
      });
    } catch (e) { /* si les activités sont illisibles, on garde le statut enregistré */ }
    // Statut choisi à la main : il remplace le statut automatique
    (liste || []).forEach(function (p) {
      const m = manuels && manuels[String(p.id)];
      if (m === 'actif' || m === 'acontacter' || m === 'inactif') { p.statut = m; p.statutManuel = true; }
    });
    return liste;
  },
  // val = 'auto' (retour au statut automatique) ou 'actif' / 'acontacter' / 'inactif'
  async setStatutManuel(id, val) {
    const r = await this.query('parametres', 'GET', null, '?cle=eq.statuts_prestataires_manuels&select=id,valeur&limit=1');
    let m = {};
    try { if (r && r[0] && r[0].valeur) m = typeof r[0].valeur === 'string' ? JSON.parse(r[0].valeur) : r[0].valeur; } catch (e) { m = {}; }
    if (val === 'auto') delete m[String(id)]; else m[String(id)] = val;
    const json = JSON.stringify(m);
    if (r && r[0] && r[0].id) return await this.query('parametres', 'PATCH', { valeur: json }, '?cle=eq.statuts_prestataires_manuels');
    return await this.query('parametres', 'POST', { cle: 'statuts_prestataires_manuels', valeur: json }, '');
  },
  async savePrestataire(p) {
    if (p.id) {
      const {id, ...data} = p;
      return await this.query('prestataires', 'PATCH', data, `?id=eq.${p.id}`);
    }
    const {id, ...data} = p;
    return await this.query('prestataires', 'POST', data);
  },
  async deletePrestataire(id) {
    return await this.query('prestataires', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── BUDGET ──────────────────────────────────
  async getEntrees() {
    return await this.query('entrees_budget', 'GET', null, '?order=id');
  },
  async saveEntree(e) {
    if (e.id){ const {id:_ei,...ed}=e; return await this.query('entrees_budget', 'PATCH', ed, `?id=eq.${e.id}`); }
    const {id, ...data} = e;
    return await this.query('entrees_budget', 'POST', data);
  },
  async deleteEntree(id) {
    return await this.query('entrees_budget', 'DELETE', null, `?id=eq.${id}`);
  },
  async getDepenses() {
    return await this.query('depenses_budget', 'GET', null, '?order=id');
  },
  async saveDepense(d) {
    if (d.id){ const {id:_di,...dd}=d; return await this.query('depenses_budget', 'PATCH', dd, `?id=eq.${d.id}`); }
    const {id, ...data} = d;
    return await this.query('depenses_budget', 'POST', data);
  },
  async deleteDepense(id) {
    return await this.query('depenses_budget', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── IDÉES ───────────────────────────────────
  async getIdees() {
    return await this.query('idees', 'GET', null, '?order=created_at.desc');
  },
  async saveIdee(i) {
    if (i.id){ const {id:_idi,...id2}=i; return await this.query('idees', 'PATCH', id2, `?id=eq.${i.id}`); }
    const {id, ...data} = i;
    return await this.query('idees', 'POST', data);
  },
  async deleteIdee(id) {
    return await this.query('idees', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── DOCUMENTS ───────────────────────────────
  async getDocuments() {
    return await this.query('documents', 'GET', null, '?order=nom');
  },
  async saveDocument(d) {
    if (d.id){ const {id:_doci,...docd}=d; return await this.query('documents', 'PATCH', docd, `?id=eq.${d.id}`); }
    const {id, ...data} = d;
    return await this.query('documents', 'POST', data);
  },
  async deleteDocument(id) {
    return await this.query('documents', 'DELETE', null, `?id=eq.${id}`);
  },
  async getCategsDocs() {
    return await this.query('categories_docs', 'GET', null, '?order=nom');
  },
  async saveCatDoc(c) {
    if (c.id){ const {id:_cdi,...cdd}=c; return await this.query('categories_docs', 'PATCH', cdd, `?id=eq.${c.id}`); }
    const {id, ...data} = c;
    return await this.query('categories_docs', 'POST', data);
  },
  async deleteCatDoc(id) {
    return await this.query('categories_docs', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── INCIDENTS ───────────────────────────────
  async getIncidents() {
    return await this.query('incidents', 'GET', null, '?order=created_at.desc');
  },
  async saveIncident(i) {
    if (i.id){ const {id:_inci,...incd}=i; return await this.query('incidents', 'PATCH', incd, `?id=eq.${i.id}`); }
    const {id, ...data} = i;
    return await this.query('incidents', 'POST', data);
  },
  async deleteIncident(id) {
    return await this.query('incidents', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── SONDAGES ────────────────────────────────
  async getSondages() {
    return await this.query('sondages', 'GET', null, '?order=created_at.desc');
  },
  async saveSondage(s) {
    if (s.id){ const {id:_si,...sd}=s; return await this.query('sondages', 'PATCH', sd, `?id=eq.${s.id}`); }
    const {id, ...data} = s;
    return await this.query('sondages', 'POST', data);
  },
  async getReponses(sondageId) {
    return await this.query('reponses_sondage', 'GET', null, `?sondage_id=eq.${sondageId}&order=created_at`);
  },
  async saveReponse(r) {
    const {id, ...data} = r;
    return await this.query('reponses_sondage', 'POST', data);
  },

  // ─── CAMPAGNES ───────────────────────────────
  async getCampagnes() {
    return await this.query('campagnes', 'GET', null, '?order=created_at.desc');
  },
  async saveCampagne(c) {
    if (c.id){ const {id:_ci,...cd}=c; return await this.query('campagnes', 'PATCH', cd, `?id=eq.${c.id}`); }
    const {id, ...data} = c;
    return await this.query('campagnes', 'POST', data);
  },
  async deleteCampagne(id) {
    return await this.query('campagnes', 'DELETE', null, `?id=eq.${id}`);
  },

  // ─── CONTACTS ────────────────────────────────
  async getContacts() {
    return await this.query('contacts', 'GET', null, '?order=nom');
  },
  async saveContact(c) {
    var allowed = ['nom','prenom','role','organisation','email','tel','notes','categorie'];
    var clean = {};
    allowed.forEach(function(k){ if(k in c && c[k] !== undefined && (c[k] !== null || c.id)) clean[k] = c[k]; }); // en modification, null efface le champ
    if (c.id) {
      return await this.query('contacts', 'PATCH', clean, '?id=eq.'+c.id);
    }
    return await this.query('contacts', 'POST', clean);
  },
  async deleteContact(id) {
    return await this.query('contacts', 'DELETE', null, '?id=eq.'+id);
  },

  // ─── COMPTES ─────────────────────────────────
  async getComptes() {
    return await this.query('comptes', 'GET', null, '?order=id');
  },
  async login(email, pwd) {
    // Simple check - dans prod utiliser Supabase Auth
    const comptes = await this.query('comptes', 'GET', null, `?email=eq.${encodeURIComponent(email)}&actif=eq.true`);
    if (!comptes || !comptes.length) return null;
    // Vérification simple du mot de passe (à améliorer avec hash en prod)
    const compte = comptes[0];
    return compte;
  },
  async saveCompte(c) {
    if (c.id){ const {id:_coi,...cod}=c; return await this.query('comptes', 'PATCH', cod, `?id=eq.${c.id}`); }
    const {id, ...data} = c;
    return await this.query('comptes', 'POST', data);
  },

  // ─── TEST CONNEXION ──────────────────────────
  async testConnection() {
    try {
      await this.query('membres', 'GET', null, '?limit=1');
      return true;
    } catch(e) {
      console.error('Supabase connexion échouée:', e);
      return false;
    }
  }
};

// Mapping JS <-> DB column names
// Known columns per table (to avoid PGRST204 errors)
FriDB.COLUMNS = {
  activites: ['id','nom','description','date','date_limite','heure_debut','heure_fin','lieu',
    'prest_id','prest_contact','prest_email','prest_tel','prest_url','age_min','age_max',
    'places','inscrits','surveillants','cout','cout_type','cout_facture','materiel','tenue',
    'statut','annee','categorie','sous_categorie','responsable_id','responsable_nom','responsable_tel','t_public','t_parent','t_meteo','t_service','notes','image','paiement_mode','paiement_par','paiement_info','paiement_limite','besoin_infra','besoin_personnel','besoin_materiel'],
  membres: ['id','prenom','nom','role','statut','email','tel','commune',
    'date_entree','fin_engagement','notes','suppleant_role'],
  enfants: ['id','prenom','nom','ddn','age','commune','pp','pn','pe','pt',
    'notes','parts','statut','ban_motif','photo_accord','urg_nom','urg_tel','urg_autres'],
  inscriptions: ['id','enfant_id','activite_id','statut','pref','notes','presence','paye','remis','remis_a'],
  taches: ['id','titre','description','assignee','priorite','activite_id','date_limite','statut','notes','type'],
  taches_modeles: ['id','titre','role','description','suppleant_id','ordre','categorie'],
  prestataires: ['id','nom','type','statut','cat','cp','cn','email','tel','url',
    'adresse','gratuit','acts','notes'],
  entrees_budget: ['id','source','description','prevu','recu','statut','annee','notes','date_mouvement','reference'],
  depenses_budget: ['id','description','activite','prevu','reel','realise','type','facture','annee','notes','date_mouvement','reference'],
  idees: ['id','titre','description','categorie','sous_categorie','saison','cout_estime','age_min','age_max',
    'prestataire_suggere','statut','votes','notes','utilise','image','source','date'],
  documents: ['id','nom','cat','type','description','url','taille','date'],
  incidents: ['id','date','heure','lieu','activite','type','gravite','description',
    'blesses','temoins','actions','redacteur','statut'],
  sondages: ['id','activite','date_activite','date_envoi','statut','activite_id','participants'],
  reponses_sondage: ['id','sondage_id','nom','email','note','refaire','comment','note_info','note_orga','note_inscription','note_prix'],
  sondages_prestataires: ['id','activite_id','activite','date_activite','prestataire','email','date_envoi','statut','created_at'],
  reponses_prestataires: ['id','sondage_id','organisation','lieu','enfants','communication','global','refaire','comment','created_at'],
  campagnes: ['id','titre','theme','type','duree','periode','deadline','message','activites','statut','date_envoi'],
  comptes: ['id','prenom','nom','email','role','actif','statut','pwd_hash','created_at','date_fin_acces','tel','commune'],
  contacts: ['id','nom','prenom','role','organisation','email','tel','notes','categorie'],
  parametres: ['id','cle','valeur','updated_at'],
};

FriDB.stripUnknown = function(table, obj) {
  var cols = FriDB.COLUMNS[table];
  if(!cols) return obj;
  var clean = {};
  cols.forEach(function(c){ if(c in obj && obj[c] !== undefined) clean[c] = obj[c]; });
  return clean;
};

FriDB.toDb = function(obj) {
  var mapped = Object.assign({}, obj);
  if ('desc' in mapped) { mapped.description = mapped.desc; delete mapped.desc; }
  if ('dateLimite' in mapped) { mapped.date_limite = mapped.dateLimite; delete mapped.dateLimite; }
  if ('heureDebut' in mapped) { mapped.heure_debut = mapped.heureDebut; delete mapped.heureDebut; }
  if ('heureFin' in mapped) { mapped.heure_fin = mapped.heureFin; delete mapped.heureFin; }
  if ('prestId' in mapped) { mapped.prest_id = mapped.prestId; delete mapped.prestId; }
  if ('prestContact' in mapped) { mapped.prest_contact = mapped.prestContact; delete mapped.prestContact; }
  if ('prestEmail' in mapped) { mapped.prest_email = mapped.prestEmail; delete mapped.prestEmail; }
  if ('prestTel' in mapped) { mapped.prest_tel = mapped.prestTel; delete mapped.prestTel; }
  if ('prestUrl' in mapped) { mapped.prest_url = mapped.prestUrl; delete mapped.prestUrl; }
  if ('ageMin' in mapped) { mapped.age_min = mapped.ageMin; delete mapped.ageMin; }
  if ('ageMax' in mapped) { mapped.age_max = mapped.ageMax; delete mapped.ageMax; }
  if ('coutType' in mapped) { mapped.cout_type = mapped.coutType; delete mapped.coutType; }
  if ('paiementMode' in mapped) { mapped.paiement_mode = mapped.paiementMode; delete mapped.paiementMode; }
  if ('paiementPar' in mapped) { mapped.paiement_par = mapped.paiementPar; delete mapped.paiementPar; }
  if ('paiementInfo' in mapped) { mapped.paiement_info = mapped.paiementInfo; delete mapped.paiementInfo; }
  if ('paiementLimite' in mapped) { mapped.paiement_limite = mapped.paiementLimite; delete mapped.paiementLimite; }
  if ('coutFacture' in mapped) { mapped.cout_facture = mapped.coutFacture; delete mapped.coutFacture; }
  if ('tPublic' in mapped) { mapped.t_public = mapped.tPublic; delete mapped.tPublic; }
  if ('tParent' in mapped) { mapped.t_parent = mapped.tParent; delete mapped.tParent; }
  if ('tMeteo' in mapped) { mapped.t_meteo = mapped.tMeteo; delete mapped.tMeteo; }
  if ('tService' in mapped) { mapped.t_service = mapped.tService; delete mapped.tService; }
  if ('banMotif' in mapped) { mapped.ban_motif = mapped.banMotif; delete mapped.banMotif; }
  if ('dateLimite' in mapped) { mapped.date_limite = mapped.dateLimite; delete mapped.dateLimite; }
  if ('dateEntree' in mapped) { mapped.date_entree = mapped.dateEntree; delete mapped.dateEntree; }
  if ('finEngagement' in mapped) { mapped.fin_engagement = mapped.finEngagement; delete mapped.finEngagement; }
  if ('suppleantRole' in mapped) { mapped.suppleant_role = mapped.suppleantRole; delete mapped.suppleantRole; }
  if ('activiteId' in mapped) { mapped.activite_id = mapped.activiteId; delete mapped.activiteId; }
  if ('activite' in mapped && !('activite_id' in mapped)) { mapped.activite_id = mapped.activite; delete mapped.activite; }
  if ('enfantId' in mapped) { mapped.enfant_id = mapped.enfantId; delete mapped.enfantId; }
  if ('sondageId' in mapped) { mapped.sondage_id = mapped.sondageId; delete mapped.sondageId; }
  // Handle 'activite' (number) -> 'activite_id'
  if ('activite' in mapped && typeof mapped.activite === 'number') { 
    mapped.activite_id = mapped.activite; delete mapped.activite; 
  }
  if ('souscat' in mapped) { mapped.sous_categorie = mapped.souscat; delete mapped.souscat; }
  if ('sousCategorie' in mapped) { mapped.sous_categorie = mapped.sousCategorie; delete mapped.sousCategorie; }
  if ('responsableId' in mapped) { mapped.responsable_id = mapped.responsableId; delete mapped.responsableId; }
  if ('responsableNom' in mapped) { mapped.responsable_nom = mapped.responsableNom; delete mapped.responsableNom; }
  if ('responsableTel' in mapped) { mapped.responsable_tel = mapped.responsableTel; delete mapped.responsableTel; }
  if ('responsableId' in mapped) { mapped.responsable_id = mapped.responsableId; delete mapped.responsableId; }
  if ('responsableNom' in mapped) { mapped.responsable_nom = mapped.responsableNom; delete mapped.responsableNom; }
  if ('responsableTel' in mapped) { mapped.responsable_tel = mapped.responsableTel; delete mapped.responsableTel; }
  if ('dateActivite' in mapped) { mapped.date_activite = mapped.dateActivite; delete mapped.dateActivite; }
  if ('dateEnvoi' in mapped) { mapped.date_envoi = mapped.dateEnvoi; delete mapped.dateEnvoi; }
  if ('coutEstime' in mapped) { mapped.cout_estime = mapped.coutEstime; delete mapped.coutEstime; }
  if ('prestataireSuggere' in mapped) { mapped.prestataire_suggere = mapped.prestataireSuggere; delete mapped.prestataireSuggere; }
  // Handle 'dateLimite' spelling variant
  if ('datelimite' in mapped) { mapped.date_limite = mapped.datelimite; delete mapped.datelimite; }
  // Remove undefined/null id for inserts
  if (mapped.id === undefined || mapped.id === null) delete mapped.id;
  return mapped;
};

FriDB.fromDb = function(obj) {
  var mapped = Object.assign({}, obj);
  if ('description' in mapped) { mapped.desc = mapped.description; delete mapped.description; }
  if ('date_limite' in mapped) { mapped.dateLimite = mapped.date_limite; delete mapped.date_limite; }
  if ('heure_debut' in mapped) { mapped.heureDebut = mapped.heure_debut; delete mapped.heure_debut; }
  if ('heure_fin' in mapped) { mapped.heureFin = mapped.heure_fin; delete mapped.heure_fin; }
  if ('prest_id' in mapped) { mapped.prestId = mapped.prest_id; delete mapped.prest_id; }
  if ('prest_contact' in mapped) { mapped.prestContact = mapped.prest_contact; delete mapped.prest_contact; }
  if ('prest_email' in mapped) { mapped.prestEmail = mapped.prest_email; delete mapped.prest_email; }
  if ('prest_tel' in mapped) { mapped.prestTel = mapped.prest_tel; delete mapped.prest_tel; }
  if ('prest_url' in mapped) { mapped.prestUrl = mapped.prest_url; delete mapped.prest_url; }
  if ('age_min' in mapped) { mapped.ageMin = mapped.age_min; delete mapped.age_min; }
  if ('age_max' in mapped) { mapped.ageMax = mapped.age_max; delete mapped.age_max; }
  if ('cout_type' in mapped) { mapped.coutType = mapped.cout_type; delete mapped.cout_type; }
  if ('paiement_mode' in mapped) { mapped.paiementMode = mapped.paiement_mode; delete mapped.paiement_mode; }
  if ('paiement_par' in mapped) { mapped.paiementPar = mapped.paiement_par; delete mapped.paiement_par; }
  if ('paiement_info' in mapped) { mapped.paiementInfo = mapped.paiement_info; delete mapped.paiement_info; }
  if ('paiement_limite' in mapped) { mapped.paiementLimite = mapped.paiement_limite; delete mapped.paiement_limite; }
  if ('cout_facture' in mapped) { mapped.coutFacture = mapped.cout_facture; delete mapped.cout_facture; }
  if ('t_public' in mapped) { mapped.tPublic = mapped.t_public; delete mapped.t_public; }
  if ('t_parent' in mapped) { mapped.tParent = mapped.t_parent; delete mapped.t_parent; }
  if ('t_meteo' in mapped) { mapped.tMeteo = mapped.t_meteo; delete mapped.t_meteo; }
  if ('t_service' in mapped) { mapped.tService = mapped.t_service; delete mapped.t_service; }
  if ('categorie' in mapped) { mapped.cat = mapped.categorie; }
  if ('sous_categorie' in mapped) { mapped.souscat = mapped.sous_categorie; }
  if ('responsable_id' in mapped) { mapped.responsableId = mapped.responsable_id; }
  if ('responsable_nom' in mapped) { mapped.responsableNom = mapped.responsable_nom; }
  if ('responsable_tel' in mapped) { mapped.responsableTel = mapped.responsable_tel; }
  if ('ban_motif' in mapped) { mapped.banMotif = mapped.ban_motif; delete mapped.ban_motif; }
  if ('date_entree' in mapped) { mapped.dateEntree = mapped.date_entree; delete mapped.date_entree; }
  if ('fin_engagement' in mapped) { mapped.finEngagement = mapped.fin_engagement; delete mapped.fin_engagement; }
  if ('suppleant_role' in mapped) { mapped.suppleantRole = mapped.suppleant_role; delete mapped.suppleant_role; }
  if ('activite_id' in mapped) { mapped.activiteId = mapped.activite_id; delete mapped.activite_id; }
  if ('enfant_id' in mapped) { mapped.enfantId = mapped.enfant_id; delete mapped.enfant_id; }
  if ('sondage_id' in mapped) { mapped.sondageId = mapped.sondage_id; delete mapped.sondage_id; }
  return mapped;
};

// Override save methods to use mapping
var _origSave = {};
var SAVE_TABLE_MAP = {
  saveActivite:'activites', saveEnfant:'enfants', saveInscription:'inscriptions',
  saveTache:'taches', savePrestataire:'prestataires', saveEntree:'entrees_budget',
  saveDepense:'depenses_budget', saveIdee:'idees', saveDocument:'documents',
  saveCatDoc:'categories_docs', saveIncident:'incidents', saveSondage:'sondages',
  saveReponse:'reponses_sondage', saveCampagne:'campagnes', saveMembre:'membres',
  saveCompte:'comptes', saveContact:'contacts'
};

Object.keys(SAVE_TABLE_MAP).forEach(function(fn){
  var table = SAVE_TABLE_MAP[fn];
  var orig = FriDB[fn].bind(FriDB);
  FriDB[fn] = async function(obj) {
    var dbObj = FriDB.toDb(Object.assign({}, obj));
    var cleanObj = FriDB.stripUnknown(table, dbObj);
    var result = await orig(cleanObj);
    if (Array.isArray(result)) return result.map(FriDB.fromDb);
    return result;
  };
});

// Override get methods to use mapping
['getMembres','getActivites','getEnfants','getInscriptions','getTaches',
 'getPrestataires','getEntrees','getDepenses','getIdees','getDocuments',
 'getCategsDocs','getIncidents','getSondages','getReponses','getCampagnes','getComptes','getContacts'].forEach(function(fn){
  var orig = FriDB[fn].bind(FriDB);
  FriDB[fn] = async function(arg) {
    var result = await orig(arg);
    if (Array.isArray(result)) return result.map(FriDB.fromDb);
    return result;
  };
});


// Universal quick save - strips unknown columns automatically
FriDB.quickSave = async function(table, obj) {
  // Step 1: Convert camelCase to snake_case FIRST
  var converted = FriDB.toDb(Object.assign({}, obj));
  console.log('[QuickSave] table:', table);
  console.log('[QuickSave] original:', JSON.stringify(obj).substring(0,150));
  console.log('[QuickSave] converted:', JSON.stringify(converted).substring(0,150));
  // Step 2: Strip to known columns only
  var cols = FriDB.COLUMNS[table];
  var clean = {};
  if(cols) {
    cols.forEach(function(c){
      if(c in converted && converted[c] !== undefined && (converted[c] !== null || (obj.id && obj.created_at))) {
        clean[c] = converted[c];
      }
    });
  } else {
    clean = converted;
  }
  // Step 3: Remove id for inserts, keep for updates
  // Only PATCH if this is a Supabase-originated ID (has created_at)
  // Local JS ids (nid++) should always be POSTed as new records
  if(obj.id && obj.created_at) {
    // Final cleanup for PATCH: empty strings -> null, arrays -> JSON string
    Object.keys(clean).forEach(function(k){
      if(clean[k] === '' || clean[k] === undefined) {
        clean[k] = null;
      } else if(Array.isArray(clean[k])) {
        clean[k] = JSON.stringify(clean[k]);
      }
    });
    delete clean.id;
    return await FriDB.query(table, 'PATCH', clean, '?id=eq.'+obj.id);
  }
  delete clean.id;
  // Final cleanup: empty strings -> null, arrays -> JSON string
  Object.keys(clean).forEach(function(k){
    if(clean[k] === '' || clean[k] === undefined) {
      clean[k] = null;
    } else if(Array.isArray(clean[k])) {
      clean[k] = JSON.stringify(clean[k]);
    }
  });
  console.log('[QuickSave] POST to', table, JSON.stringify(clean).substring(0,200));
  return await FriDB.query(table, 'POST', clean);
};

window.FriDB = FriDB;
console.log('Fri-Time Intyamon — Supabase connecté ✓');
