/**
 * FRI-TIME INTYAMON — Authentification
 * Gère la session, la protection des pages et les droits d'accès.
 * 
 * NIVEAUX D'ACCÈS :
 * - "president"   : accès total + validation des demandes
 * - "comite"      : accès à tous les modules
 * - "lecture"     : consultation uniquement (pas de modification)
 */

const FriAuth = {

  // Pages accessibles sans connexion
  PUBLIC_PAGES: [
    "fritime_login.html",
    "fritime_inscription_publique.html",
    "fritime_sondage_parent.html"
  ],

  // Droits par rôle
  ROLES_DROITS: {
    "Présidente":               "president",
    "Vice-présidente":          "president",
    "Président/e":              "president",
    "Vice-président/e":         "president",
    "Trésorière":               "comite",
    "Trésorier":                "comite",
    "Secrétaire":               "comite",
    "Responsable activités":    "comite",
    "Responsable communication":"comite",
    "Responsable inscriptions": "comite",
    "Contact prestataires":     "comite",
    "Membre":                   "comite",
  },

  // ─────────────────────────────────────────────
  // VÉRIFICATION AU CHARGEMENT DE CHAQUE PAGE
  // ─────────────────────────────────────────────
  check() {
    const currentPage = window.location.pathname.split("/").pop() || "fritime_dashboard.html";

    // Page publique → pas de vérification
    if (this.PUBLIC_PAGES.includes(currentPage)) return;

    const user = this.getUser();
    if (!user) {
      // Non connecté → redirection login
      const cp = window.location.pathname.split("/").pop();
      if(cp !== "fritime_login.html") window.location.href = "fritime_login.html";
      return;
    }

    // Session expirée (8 heures)
    const elapsed = Date.now() - (user.loginTime || 0);
    if (elapsed > 8 * 60 * 60 * 1000) {
      this.logout();
      return;
    }

    // Rafraîchir le temps de session
    user.loginTime = Date.now();
    this.saveUser(user);

    // Afficher les infos utilisateur dans la nav
    this.updateNavUI(user);

    // Compte enregistré en base : vérifier qu'il est toujours actif (accès retiré = déconnexion)
    if (user.source === "db") this.verifierCompteActif(user);
  },

  // Hash du mot de passe (SHA-256 salé avec l'email). Jamais de mot de passe en clair en base.
  async hashPwd(email, pwd) {
    const data = new TextEncoder().encode("fritime:" + String(email).trim().toLowerCase() + ":" + pwd);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  },

  // Vérifie en base que le compte de la session est toujours actif.
  // En cas de panne réseau on ne déconnecte pas (seule une réponse « compte absent ou désactivé » déconnecte).
  async verifierCompteActif(user) {
    try {
      let n = 0;
      while (typeof FriDB === "undefined" && n < 30) { await new Promise(r => setTimeout(r, 100)); n++; }
      if (typeof FriDB === "undefined") return;
      const r = await FriDB.query("comptes", "GET", null, "?email=eq." + encodeURIComponent(user.email) + "&select=actif");
      if (Array.isArray(r) && (!r.length || r[0].actif !== true)) {
        alert("Votre accès à l'application a été retiré. Vous allez être déconnecté.");
        this.logout();
      }
    } catch (e) { console.warn("Vérification du compte impossible :", e); }
  },

  // Connexion avec un compte enregistré en base (actif + mot de passe correct)
  async loginDB(email, pwd) {
    if (typeof FriDB === "undefined") return null;
    const h = await this.hashPwd(email, pwd);
    const r = await FriDB.query("comptes", "GET", null, "?email=eq." + encodeURIComponent(email.trim().toLowerCase()) + "&actif=eq.true&select=prenom,nom,email,role,pwd_hash");
    if (!Array.isArray(r) || !r.length || r[0].pwd_hash !== h) return null;
    const c = r[0];
    const user = {
      nom: ((c.prenom || "") + " " + (c.nom || "")).trim(),
      email: c.email,
      role: c.role,
      droits: this.ROLES_DROITS[c.role] || "comite",
      source: "db",
      loginTime: Date.now(),
    };
    this.saveUser(user);
    return user;
  },

  // ─────────────────────────────────────────────
  // CONNEXION
  // ─────────────────────────────────────────────
  login(email, pwd) {
    // Comptes enregistrés (dans la version finale → vérification côté serveur)
    const comptes = JSON.parse(localStorage.getItem("ft_comptes") || "[]");
    const defaults = [
      {email:"karine_rebelo@hotmail.fr", pwd:"Fritim2026!", nom:"Karine Rebelo", role:"Présidente"},
    ];
    const tous = [...defaults, ...comptes];
    const compte = tous.find(c => c.email === email && c.pwd === pwd);

    if (!compte) return null;

    const user = {
      nom: compte.nom,
      email: compte.email,
      role: compte.role,
      droits: this.ROLES_DROITS[compte.role] || "comite",
      loginTime: Date.now(),
    };
    this.saveUser(user);
    return user;
  },

  // ─────────────────────────────────────────────
  // INSCRIPTION D'UN NOUVEAU COMPTE
  // ─────────────────────────────────────────────
  register(prenom, nom, email, pwd, role) {
    const comptes = JSON.parse(localStorage.getItem("ft_comptes") || "[]");
    // Vérifier si email déjà utilisé
    if (comptes.find(c => c.email === email)) return false;
    comptes.push({prenom, nom, email, pwd, role, actif: false});
    localStorage.setItem("ft_comptes", JSON.stringify(comptes));
    return true;
  },

  // ─────────────────────────────────────────────
  // DÉCONNEXION
  // ─────────────────────────────────────────────
  logout() {
    sessionStorage.removeItem("ft_user");
    window.location.href = "fritime_login.html";
  },

  // ─────────────────────────────────────────────
  // GESTION SESSION
  // ─────────────────────────────────────────────
  getUser() {
    try {
      return JSON.parse(sessionStorage.getItem("ft_user"));
    } catch { return null; }
  },

  saveUser(user) {
    sessionStorage.setItem("ft_user", JSON.stringify(user));
  },

  // Vérifier si l'utilisateur est président
  isPresident() {
    const u = this.getUser();
    return u && u.droits === "president";
  },

  // Vérifier si l'utilisateur a accès à une action
  canEdit() {
    const u = this.getUser();
    return u && ["president","comite"].includes(u.droits);
  },

  // ─────────────────────────────────────────────
  // DROITS PAR RÔLE (qui peut modifier / supprimer quoi)
  // ─────────────────────────────────────────────
  // Le président et la vice-présidence peuvent tout faire.
  // Les autres rôles modifient uniquement leur domaine. Tout le monde peut consulter.
  DOMAINES: [
    { mot: "trésor",          tables: ["entrees_budget", "depenses_budget"] },
    { mot: "secrétaire",      tables: ["documents", "contacts", "taches", "incidents", "sondages", "idees"] },
    { mot: "responsable activit", tables: ["activites", "campagnes", "taches", "idees", "prestataires"], cles: ["checklist_template"] },
    { mot: "communication",   tables: ["documents", "contacts", "sondages", "campagnes", "idees"] },
    { mot: "responsable inscriptions", tables: ["enfants", "inscriptions", "sondages", "campagnes"], cles: ["confirmation_rappels"] },
    { mot: "prestataires",    tables: ["prestataires", "idees"] },
  ],

  // Page → tables qu'elle gère. « souple » = la page garde des actions ouvertes à tous (présences, incident, statut d'une tâche, idée, vote)
  PAGES: {
    "fritime_activites_planning.html":   { tables: ["activites", "campagnes"], souple: true },
    "fritime_enfants_inscriptions.html": { tables: ["enfants", "inscriptions"], souple: true },
    "fritime_taches.html":               { tables: ["taches"], souple: true },
    "fritime_comite.html":               { tables: ["membres", "comptes"], souple: false },
    "fritime_sondages.html":             { tables: ["sondages"], souple: false },
    "fritime_budget.html":               { tables: ["entrees_budget", "depenses_budget"], souple: false },
    "fritime_contacts.html":             { tables: ["contacts"], souple: false },
    "fritime_prestataires.html":         { tables: ["prestataires"], souple: false },
    "fritime_idees.html":                { tables: ["idees", "prestataires"], souple: true },
    "fritime_documents.html":            { tables: ["documents"], souple: false },
    "fritime_incidents.html":            { tables: ["incidents"], souple: true },
  },

  _domaine(user) {
    const r = String((user && user.role) || "").toLowerCase();
    const tables = new Set(), cles = new Set();
    this.DOMAINES.forEach(d => { if (r.indexOf(d.mot) >= 0) { d.tables.forEach(t => tables.add(t)); (d.cles || []).forEach(c => cles.add(c)); } });
    return { tables, cles };
  },

  // Peut-on écrire (créer / modifier / supprimer) dans cette table ?
  peutEcrire(table, method, body, filters) {
    const u = this.getUser();
    if (!u) return table === "comptes" && method === "POST"; // demande d'accès depuis la page de connexion
    if (u.droits === "president") return true;
    const d = this._domaine(u);
    if (table === "parametres") {
      const cle = (body && body.cle) || (String(filters || "").match(/cle=eq\.([a-z_]+)/) || [])[1] || "";
      return d.cles.has(cle);
    }
    if (d.tables.has(table)) return true;
    // Actions ouvertes à tous les membres
    const cles = body && typeof body === "object" ? Object.keys(body) : [];
    const seulement = (liste) => cles.length > 0 && cles.every(k => liste.includes(k));
    if (table === "incidents" && method === "POST") return true;                                  // déclarer un incident
    if (table === "taches" && method === "PATCH" && seulement(["statut", "notes", "updated_at"])) return true; // marquer une tâche terminée
    if (table === "inscriptions" && method === "PATCH" && seulement(["presence", "statut"]) && body.presence !== undefined &&
        (body.statut === undefined || ["present", "absent", "confirme"].includes(body.statut))) return true;  // présences
    if (table === "idees" && method === "POST") return true;                                      // proposer une idée
    if (table === "idees" && method === "PATCH" && seulement(["votes"])) return true;            // voter
    return false;
  },

  // Appelé par FriDB avant chaque écriture. Bloque et prévient si le rôle n'a pas le droit.
  verifierEcriture(table, method, body, filters) {
    if (this.peutEcrire(table, method, body, filters)) return;
    const u = this.getUser();
    const msg = "⛔ Ton rôle (" + ((u && u.role) || "non connecté") + ") ne permet pas de modifier ou supprimer ici. " +
      "Demande au président, à la vice-présidente ou à la personne responsable. Rien n'a été enregistré.";
    const now = Date.now();
    if (!this._lastRefus || now - this._lastRefus > 1500) { this._lastRefus = now; try { alert(msg); } catch (e) {} }
    throw new Error("Droit refusé : " + table + " " + method);
  },

  // Masque les boutons de modification sur les pages où le rôle n'a aucun droit
  appliquerDroits(user) {
    const page = window.location.pathname.split("/").pop();
    const cfg = this.PAGES[page];
    if (!cfg || !user || user.droits === "president") return;
    const d = this._domaine(user);
    if (cfg.tables.some(t => d.tables.has(t))) return;       // il a des droits sur cette page
    const st = document.createElement("style");
    st.textContent =
      ".ft-ro .btn-danger,.ft-ro [onclick*='delete'],.ft-ro [onclick*='Delete'],.ft-ro [onclick*='supprim'],.ft-ro [onclick*='Supprim'],.ft-ro [onclick*='edit'],.ft-ro [onclick*='Edit'],.ft-ro [onclick*='ban'],.ft-ro [onclick*='Ban'],.ft-ro [onclick*='retirer'],.ft-ro [onclick*='Retirer'],.ft-ro [onclick*='ouvrirSelection'],.ft-ro [onclick*='openAddInscription'],.ft-ro #btn-nouvel-enfant,.ft-ro [onclick*='regles'],.ft-ro [onclick*='conditions']{display:none!important}" +
      (cfg.souple ? "" : ".ft-ro .btn-primary,.ft-ro [onclick*='openCreate'],.ft-ro [onclick*='openAdd'],.ft-ro [onclick*='openNew'],.ft-ro [onclick*='openSend']{display:none!important}");
    document.head.appendChild(st);
    document.body.classList.add("ft-ro");
    const bar = document.createElement("div");
    bar.style.cssText = "background:#fff8e1;border-bottom:1px solid #f0d78a;color:#664d03;padding:8px 16px;font-size:13px;text-align:center;font-family:inherit";
    bar.innerHTML = "👁 <strong>Consultation :</strong> avec ton rôle (" + user.role + ") tu peux voir cette page" +
      (cfg.souple ? ", mais seules certaines actions te sont ouvertes (présences, incident, tes tâches, idées)." : ", mais pas la modifier.");
    document.body.insertBefore(bar, document.body.firstChild);
  },

  // ─────────────────────────────────────────────
  // MISE À JOUR DE L'INTERFACE NAV
  // ─────────────────────────────────────────────
  updateNavUI(user) {
    // Initiales avatar
    const initials = (user.nom || "?").split(" ").map(p => p[0] || "").join("").substring(0,2).toUpperCase();
    const avatarEl = document.getElementById("ft-avatar-initials");
    const nameEl = document.getElementById("ft-user-name");
    const menuName = document.getElementById("ft-menu-name");
    const menuRole = document.getElementById("ft-menu-role");

    if (avatarEl) avatarEl.textContent = initials;
    if (nameEl) { nameEl.textContent = user.nom; nameEl.style.display = "block"; }
    if (menuName) menuName.textContent = user.nom;
    if (menuRole) menuRole.textContent = user.role;

    // Droits par rôle : masque les boutons de modification hors du domaine du rôle
    this.appliquerDroits(user);

    // Afficher le badge "Président" si applicable
    if (this.isPresident() && menuRole) {
      menuRole.innerHTML = user.role + ' <span style="font-size:10px;background:#1a1a1a;color:#fff;padding:1px 5px;border-radius:10px;margin-left:4px">Admin</span>';
    }
  }
};

// Rendre disponible globalement
window.FTAuth = FriAuth;

// Vérification automatique à chaque chargement de page
document.addEventListener("DOMContentLoaded", () => FriAuth.check());
