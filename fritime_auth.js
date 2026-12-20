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
    "fritime_sondage_parent.html",
    "fritime_sondage_prestataire.html"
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

  // Vrai si la date de fin d'accès programmée est atteinte (le jour choisi, l'accès est retiré)
  accesExpire(c) {
    if (!c || !c.date_fin_acces) return false;
    const today = new Date().toLocaleDateString('sv-SE');
    return String(c.date_fin_acces).slice(0, 10) <= today;
  },

  // Vérifie en base que le compte de la session est toujours actif.
  // En cas de panne réseau on ne déconnecte pas (seule une réponse « compte absent ou désactivé » déconnecte).
  async verifierCompteActif(user) {
    try {
      let n = 0;
      while (typeof FriDB === "undefined" && n < 30) { await new Promise(r => setTimeout(r, 100)); n++; }
      if (typeof FriDB === "undefined") return;
      const r = await FriDB.query("comptes", "GET", null, "?email=eq." + encodeURIComponent(user.email) + "&select=actif,date_fin_acces");
      if (Array.isArray(r) && r.length && r[0].actif === true && this.accesExpire(r[0])) {
        try { await FriDB.query("comptes", "PATCH", { actif: false, statut: "retire" }, "?email=eq." + encodeURIComponent(user.email)); } catch (e2) {}
        alert("Votre accès à l'application a pris fin. Vous allez être déconnecté.");
        this.logout();
        return;
      }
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
    // 1) Connexion sécurisée par le serveur (jeton signé). Si le serveur n'est pas encore configuré : ancienne méthode.
    try {
      const rs = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim().toLowerCase(), pwdHash: h }) });
      if (rs.status === 401 || rs.status === 429) return null;
      if (rs.ok) {
        const j = await rs.json();
        if (j && j.token && j.user) {
          sessionStorage.setItem("ft_token", j.token);
          const user = { nom: j.user.nom, email: j.user.email, role: j.user.role, droits: j.user.droits, source: "db", loginTime: Date.now() };
          this.saveUser(user);
          return user;
        }
      }
    } catch (e) { /* serveur injoignable : ancienne méthode */ }
    const r = await FriDB.query("comptes", "GET", null, "?email=eq." + encodeURIComponent(email.trim().toLowerCase()) + "&actif=eq.true&select=prenom,nom,email,role,pwd_hash,date_fin_acces");
    if (!Array.isArray(r) || !r.length || r[0].pwd_hash !== h) return null;
    if (this.accesExpire(r[0])) return null;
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
    sessionStorage.removeItem("ft_token");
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
  // DROITS : tout le monde modifie tout, sauf :
  //  - supprimer une activité            → président/e et vice-président/e
  //  - gérer le module Inscriptions      → président/e et vice-président/e
  //    (enfants, inscriptions, sélection, règlement, rappels). Les présences restent ouvertes à tous.
  //  - gérer les accès (comptes)         → président/e et vice-président/e
  // ─────────────────────────────────────────────
  TABLES_INSCRIPTIONS: ["enfants", "inscriptions"],
  CLES_INSCRIPTIONS: ["regles_inscription", "conditions_participation", "confirmation_rappels"],

  peutEcrire(table, method, body, filters) {
    const u = this.getUser();
    if (!u) return table === "comptes" && method === "POST"; // demande d'accès depuis la page de connexion
    if (u.droits === "president") return true;
    if (table === "comptes") return false;
    if (table === "demandes" && method !== "POST") return false; // tout le monde peut demander, seule la présidence décide
    if (table === "activites" && method === "DELETE") return false;
    if (this.TABLES_INSCRIPTIONS.includes(table)) {
      // seule exception : cocher les présences le jour J
      return table === "inscriptions" && method === "PATCH" && !!body && (body.presence !== undefined || body.paye !== undefined);
    }
    if (table === "parametres") {
      const cle = (body && body.cle) || (String(filters || "").match(/cle=eq\.([a-z_]+)/) || [])[1] || "";
      return !this.CLES_INSCRIPTIONS.includes(cle);
    }
    return true;
  },

    // Actions sensibles : réservées à la présidence, les autres passent par une demande
  exigerPresidence(action, opts) {
    const u = this.getUser();
    if (u && u.droits === "president") return true;
    opts = opts || {};
    try {
      if (typeof FriDB !== "undefined" && u && confirm("⛔ " + action + " est réservé(e) à la présidence et à la vice-présidence.\n\nVeux-tu leur envoyer une demande ? Elle apparaîtra dans le module 🔄 Demandes, et rien ne sera modifié en attendant leur décision.")) {
        const motif = (prompt("Pourquoi cette demande ? (explique en une phrase)") || "").trim();
        if (!motif) { alert("Demande annulée : il faut expliquer pourquoi."); return false; }
        const ligne = {
          type: opts.type || "modif-activite", activite: opts.activite || null,
          element: opts.element || action, demandeur: u.nom || "", justification: motif,
          urgente: false, statut: "en-attente", date_creation: new Date().toISOString().slice(0, 10)
        };
        FriDB.query("demandes", "POST", ligne)
          .then(function () { alert("✅ Demande envoyée. La présidence la verra dans le module Demandes."); })
          .catch(function (e) { alert("La demande n'a pas pu être envoyée : " + (e && e.message ? e.message : e)); });
      } else if (!u || typeof FriDB === "undefined") {
        alert("⛔ " + action + " est réservé(e) à la présidence et à la vice-présidence.");
      }
    } catch (e) {}
    return false;
  },

  // Appelé par FriDB avant chaque écriture. Bloque et prévient si le rôle n'a pas le droit.
  verifierEcriture(table, method, body, filters) {
    if (this.peutEcrire(table, method, body, filters)) return;
    const msg = "⛔ Cette action est réservée au président et à la vice-présidente " +
      "(supprimer une activité, gérer les inscriptions ou les accès). Rien n'a été enregistré.\n\nSi tu penses que ce changement est nécessaire, fais une demande dans le module 🔄 Demandes.";
    const now = Date.now();
    if (!this._lastRefus || now - this._lastRefus > 1500) { this._lastRefus = now; try { alert(msg); } catch (e) {} }
    throw new Error("Droit refusé : " + table + " " + method);
  },

  // Masque les boutons réservés à la présidence
  appliquerDroits(user) {
    if (!user || user.droits === "president") return;
    const page = window.location.pathname.split("/").pop();
    const st = document.createElement("style");
    let css = ".ft-ro [onclick*='deleteActivite']{display:none!important}";
    if (page === "fritime_enfants_inscriptions.html") {
      // On masque uniquement les BOUTONS de modification : les lignes, fiches et listes restent visibles
      const noms = ["ouvrirSelection","openAdd","openEnfCreate","openEnfEdit","openEnfBan","delete","supprim","Supprimer","Descendre","reglesAjouter","reglesMonter","reglesSauvegarder",
        "conditionsAjouter","conditionsMonter","conditionsSauvegarder","confirmRappels","Ban","debannir","setPhotoAccord","confirmerSelection","runEnfSelection","changeStatut","reglementEnvoyer"];
      css += ".ft-ro #header-actions,.ft-ro #btn-nouvel-enfant," + noms.map(n => ".ft-ro button[onclick*='" + n + "']").join(",") + "{display:none!important}";
      this._bandeau("👁 <strong>Module réservé à la présidence :</strong> tu peux consulter les inscriptions et cocher les présences, mais pas les modifier.");
    }
    st.textContent = css;
    document.head.appendChild(st);
    document.body.classList.add("ft-ro");
  },

  _bandeau(html) {
    const bar = document.createElement("div");
    bar.style.cssText = "background:#fff8e1;border-bottom:1px solid #f0d78a;color:#664d03;padding:8px 16px;font-size:13px;text-align:center;font-family:inherit";
    bar.innerHTML = html;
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
