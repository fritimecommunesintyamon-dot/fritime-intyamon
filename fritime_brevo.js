/**
 * FRI-TIME INTYAMON — Envoi d'emails via Brevo
 * La clé API est sécurisée côté serveur (Vercel function)
 */

const SENDER = {email: 'fritimecommunesintyamon@gmail.com', name: 'Fri-Time Intyamon'};
const EMAIL_API = '/api/send-email';

function habillerEntete(html, subject, titreImpose) {
  // En-tête des mails : fond vert clair du logo, et le titre remplacé par le sujet du mail (le logo disait déjà « Fri-Time Intyamon »)
  try {
    html = String(html || '');
    var titre = String(subject || '').replace(/^\[TEST\]\s*/i, '').replace(/^Fri-Time Intyamon\s*[—:\-–]\s*/i, '').replace(/\s*[:\-–—]\s*Fri-Time Intyamon\s*$/i, '').trim();
    if (titreImpose) titre = String(titreImpose);
    if (!titre) return html;
    var esc = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    var i = html.indexOf('background:#1a1a1a');
    if (i < 0) return html;
    var fin = html.indexOf('background:#fff', i);
    if (fin < 0) return html;
    var tete = html.slice(i, fin);
    if (tete.indexOf('logo-fritime-small.png') < 0 || tete.indexOf('Fri-Time Intyamon') < 0) return html;   // pas un en-tête de marque : on ne touche à rien
    tete = tete
      .replace('background:#1a1a1a', 'background:#a8c89a;text-align:center')
      .replace(/padding:\d+px( \d+px)?/, 'padding:16px 20px')   // même hauteur de bande pour tous les mails
      .replace(/color:#fff/g, 'color:#1e4708')
      .replace(/color:rgba\(255,255,255,\.5\)/g, 'color:#3d6b2a')
      .replace(/color:#aaa/g, 'color:#3d6b2a')
      .replace(/opacity:\.6/g, 'opacity:.85')
      .replace('logo-fritime-small.png', 'logo-fritime-bar.png')
      .replace('width="40" height="40"', 'width="110" height="110"')
      .replace('margin-right:10px', 'margin-right:16px')
      .replace(/font-size:(17|18|20)px/, 'font-size:22px')
      .replace(/<div style="[^"]*">(Activités pour enfants|Programme d'activités intercommunal)<\/div>/, '')
      .replace(/(<img [^>]*logo-fritime-bar[^>]*>)Fri-Time Intyamon</, function (m, img) {
        // titre coupé volontairement en lignes : on réduit la taille pour que chaque ligne tienne sans passer à la ligne
        var taillePolice = 28;
        if (titre.indexOf('\n') >= 0) { var maxLen = Math.max.apply(null, titre.split('\n').map(function (l) { return l.length; })); taillePolice = Math.max(15, Math.min(28, Math.floor(432 / (maxLen * 0.55)))); }
        return '<div style="line-height:0;font-size:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%"><tr>'
          + '<td width="110" height="130" style="width:110px;height:130px;text-align:left;vertical-align:middle">' + img.replace('vertical-align:middle', 'display:block') + '</td>'
          + '<td style="text-align:center;vertical-align:middle;padding:0 0 0 8px;font-size:' + taillePolice + 'px;font-weight:700;line-height:1.15;letter-spacing:0;color:#1e4708">' + esc(titre).replace(/\n/g, '<br>') + '</td>'
          + '</tr></table></div><';
      });
    // encadrés noirs du corps du mail (boutons, blocs d'information) : vert foncé de la marque, toujours bien visible
    var corps = html.slice(fin).replace(/background:#1a1a1a/g, 'background:#275a0a');
    return html.slice(0, i) + tete + corps;
  } catch (e) { return html; }
}


const FriBrevo = {

  // ── Textes modifiables des mails ──────────────────────────────────────────────
  // Chaque phrase d'un mail est écrite avec T('clé', 'texte par défaut avec {variables} et **gras**', {variables}).
  // Les modifications faites dans « Exemples de mails » sont enregistrées (parametres, clé mails_textes) et utilisées pour tous les envois.
  textes: {},
  _texteCharge: 0,
  _reg: null,           // rempli par la page « Exemples de mails » pour lister les phrases d'un mail
  async chargerTextes(force) {
    if (!force && Date.now() - this._texteCharge < 60000) return this.textes;
    try {
      var r = null;
      if (typeof FriDB !== 'undefined' && FriDB.query) r = await FriDB.query('parametres', 'GET', null, '?cle=eq.mails_textes&select=valeur&limit=1');
      else {
        var rr = await fetch('https://pixktldfpjtnimngvgqz.supabase.co/rest/v1/parametres?cle=eq.mails_textes&select=valeur&limit=1', {headers: {apikey: 'sb_publishable_ZV04eYw85SDFQi43SwZJTg_igofPU8X', Authorization: 'Bearer sb_publishable_ZV04eYw85SDFQi43SwZJTg_igofPU8X'}});
        if (rr.ok) r = await rr.json();
      }
      this.textes = (r && r.length && r[0].valeur) ? (JSON.parse(r[0].valeur) || {}) : {};
    } catch (e) { /* on garde les textes d'origine */ }
    this._texteCharge = Date.now();
    return this.textes;
  },
  _valeur(cle, defaut) {
    var t = this.textes && this.textes[cle];
    return (typeof t === 'string' && t.trim() !== '') ? t : defaut;
  },
  _subst(txt, vars, echapper) {
    var esc = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    return String(txt).split(/(\{[A-Za-z_]+\})/).map(function(part) {
      var m = /^\{([A-Za-z_]+)\}$/.exec(part);
      if (m && vars && Object.prototype.hasOwnProperty.call(vars, m[1])) return echapper ? esc(vars[m[1]]) : String(vars[m[1]] == null ? '' : vars[m[1]]);
      return echapper ? esc(part) : part;
    }).join('');
  },
  // Texte HTML : **gras** et retours à la ligne autorisés, tout le reste est protégé
  T(cle, defaut, vars) {
    var out = this._subst(this._valeur(cle, defaut), vars, true).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\r?\n/g, '<br>');
    if (this._reg) this._reg.push({cle: cle, defaut: defaut, vars: Object.keys(vars || {}), type: 'html', out: out});
    return out;
  },
  // Texte brut (objet du mail, titre de la bande verte)
  S(cle, defaut, vars) {
    var out = this._subst(this._valeur(cle, defaut), vars, false);
    if (this._reg) this._reg.push({cle: cle, defaut: defaut, vars: Object.keys(vars || {}), type: 'plain', out: out});
    return out;
  },

  async sendEmail(to, subject, htmlContent, attachments, titre) {
    htmlContent = habillerEntete(htmlContent, subject, titre);
    const res = await fetch(EMAIL_API, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        sender: SENDER,
        to: (Array.isArray(to) ? to : [to]).map(function(x){ return typeof x === 'string' ? {email: x} : x; }),
        subject: subject,
        htmlContent: htmlContent,
        ...(attachments && attachments.length ? {attachment: attachments} : {})
      })
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error('Envoi échoué: ' + res.status + ' ' + err);
    }
    return await res.json();
  },

  messageEcole: function(camp, lien) {
  camp = camp || {};
  var S = this.S.bind(this);
  var dl = camp.deadline ? String(camp.deadline).slice(0,10).split('-').reverse().join('.') : '';
  var v = {titre: camp.titre || "Calendrier d'activités Fri-Time Intyamon", theme: camp.theme || '', date_limite: dl, lien: lien};
  var msgKlapp =
    S('ecole.parents_salut', "Chers parents,\nLes inscriptions aux activités Fri-Time sont ouvertes !", v)+'\n\n'+
    S('ecole.parents_quoi_titre', "**Qu'est-ce que Fri-Time ?**", v)+'\n'+
    S('ecole.parents_quoi_1', "C'est un projet cantonal, arrivé dans la vallée de l'Intyamon en 2026, qui propose **des activités extra-scolaires GRATUITES**\\* aux enfants scolarisés de cycle primaire et secondaire.", v)+'\n'+
    S('ecole.parents_quoi_2', "Notre objectif : offrir à chaque enfant de l'Intyamon la possibilité de découvrir de nouvelles activités, sur un pied d'égalité. Les activités sont proposées dans la mesure du possible de manière gratuite, afin que chaque enfant puisse y participer dans les mêmes conditions.", v)+'\n\n'+
    S('ecole.parents_ponctuel', "**Ces activités sont toujours proposées de manière ponctuelle :** chaque activité n'a lieu qu'une seule fois et les places sont limitées. L'inscription est obligatoire pour y participer. Et leur accès est contrôlé. Chaque année, 12 activités minimum sont proposées.", v)+'\n\n'+
    (dl ? S('ecole.parents_date_limite', "**Date limite d'inscription : {date_limite}**\nLes inscriptions reçues après cette date ne seront plus prises en compte.", v)+'\n\n' : '')+
    S('ecole.parents_lien_titre', "**Pour inscrire votre enfant, rendez-vous ici :**", v)+'\n'+
    lien+'\n\n'+
    '⚠️ Important\n'+
    '* '+S('ecole.imp_1', "La confirmation d'inscription reçue par email ne garantit pas la participation de votre enfant.", v)+'\n'+
    '* '+S('ecole.imp_2', "Une sélection automatique donne une chance égale à tous les enfants, avec priorité à ceux qui n'ont pas encore participé à une activité.", v)+'\n'+
    '* '+S('ecole.imp_3', "Si votre enfant est sélectionné, vous recevrez une confirmation de participation par email avec toutes les informations.", v)+'\n'+
    '* '+S('ecole.imp_4', "Le règlement de participation se trouve en haut du formulaire d'inscription : vous devez confirmer en avoir pris connaissance.", v)+'\n'+
    '* '+S('ecole.imp_5', "En cas d'empêchement, merci de prévenir le responsable d'activité au plus vite (les infos seront dans le mail de confirmation), afin que nous puissions proposer la place à un autre enfant.", v)+'\n'+
    '* '+S('ecole.imp_6', "Certaines activités peuvent demander une participation financière modeste. Si tel est le cas, l'information sera toujours indiquée dans le formulaire d'inscription.", v)+'\n'+
    '* '+S('ecole.imp_7', "Les photos peuvent être utilisées pour la communication effectuée par le comité d'organisation, vous pouvez vous y opposer dans le formulaire d'inscription.", v)+'\n\n'+
    S('ecole.parents_fin', "Nous vous souhaitons beaucoup de plaisir à la découverte de ce nouveau calendrier d'activité !", v)+'\n\n'+
    S('ecole.parents_signature', "Le comité Fri-Time Intyamon", v);
  return S('ecole.intro', "Bonjour,\n\nNous avons le plaisir de vous transmettre le lien vers notre formulaire d'inscription aux activités Fri-Time Intyamon.\nNous vous serions reconnaissants de bien vouloir diffuser le message ci-dessous aux familles du cercle scolaire de l'Intyamon, via le canal de communication le plus adapté.", v)
    +(dl ? ' '+S('ecole.date_limite', "La date limite d'inscription est fixée au {date_limite} pour toutes les activités du calendrier.", v) : ' '+S('ecole.date_limite_absente', "La date limite d'inscription est indiquée dans le formulaire.", v))+'\n\n'+
    S('ecole.remerciements', "En vous remerciant chaleureusement pour votre collaboration et votre aide,\nLe comité Fri-Time Intyamon", v)+'\n\n'+
    '**Titre du communiqué :**\n'+v.titre+(v.theme?'\n\n**Thème :**\n'+v.theme:'')+'\n\n'+
    '----------------------------------------\n\n'+
    msgKlapp+
    '\n\n----------------------------------------';
  },

  async sendCampagne(campaign, destinataires) {
    await this.chargerTextes();
    const T = this.T.bind(this), S = this.S.bind(this);
    const results = [];
    for (const dest of destinataires) {
      try {
        const inscriptionUrl = campaign._inscriptionLink || 'https://fritime-intyamon-1t2w.vercel.app/fritime_inscription_publique.html';
        const messageEcole = campaign._messageEcole || '';
        const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const br = t => t.replace(/\r?\n/g,'<br>');
        const gras = h => h.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\\\*/g,'*');
        const titres = h => h.replace(/(^|<br>)(Qu&#39;est-ce que Fri-Time ?\?|Qu'est-ce que Fri-Time ?\?|Important ?:)(?=<br>|$)/g,'$1<strong style="font-size:15px;color:#1a1a1a">$2</strong>');
        const segs = messageEcole.split(/\n?-{10,}\n?/).map(x=>x.trim()).filter(Boolean);
        const partEcole = esc(segs.length>1 ? segs[0] : "Madame, Monsieur,\n\nNous vous remercions de bien vouloir transmettre le message ci-dessous aux familles de vos élèves.\n\nLe comité Fri-Time Intyamon");
        const partParents = (segs.length>1 ? segs.slice(1).join('\n\n') : segs[0]||'').split(/(https?:\/\/[^\s<]+)/).map((x,n)=> n%2 ? '<a href="'+esc(x)+'" style="color:#1a4a7a">'+esc(x)+'</a>' : esc(x)).join('');
        const partParentsHtml = partParents.split(/(?:\r?\n){2,}/).map(par => {
          if (/^(⚠️\s*)?Important\s*:?\s*(\r?\n|$)/.test(par)) {
            const lignes = par.split(/\r?\n/).slice(1).map(l => l.replace(/^[-*]\s*/, '')).filter(Boolean);
            return '<div style="background:#FFF8E1;border-left:4px solid #EF9F27;border-radius:0 6px 6px 0;padding:12px 16px;margin:14px 0"><div style="font-weight:700;font-size:15px;color:#633806;margin-bottom:6px">⚠️ Important</div><ul style="margin:0;padding-left:18px;font-size:13px;color:#633806;line-height:1.7">' + lignes.map(l => '<li style="margin:0 0 4px">' + gras(l) + '</li>').join('') + '</ul></div>';
          }
          return gras(titres(br(par))) + '<br><br>';
        }).join('');
        const html = `
          <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#1a1a1a">
            <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:10px 10px 0 0;text-align:center">
              <div style="font-size:18px;font-weight:600"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div>
              <div style="opacity:.6;font-size:12px;margin-top:4px">Activités pour enfants</div>
            </div>
            <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 10px 10px;line-height:1.75;font-size:14px">
              <div style="background:#f0f7ff;border:1px solid #b8d4f0;border-radius:8px;padding:16px 20px;margin:0 0 24px">
                <p style="margin:0 0 6px;font-weight:600;font-size:13px;color:#1a4a7a">${T('ecole.bandeau_ecole', "📢 À l'attention de l'administration scolaire", {})}</p>
                <div style="margin:0;font-size:13px;line-height:1.6;color:#1a4a7a">${gras(br(partEcole))}</div>
              </div>
              <p style="margin:0 0 8px;font-weight:600;font-size:13px;color:#555">${T('ecole.bandeau_familles', 'Message à transmettre aux familles :', {})}</p>
              <div style="border:1px solid #ddd;border-radius:8px;padding:16px 20px;margin:0 0 24px;font-size:14px;color:#1a1a1a;line-height:1.6">${partParentsHtml}</div>
              <div style="border-top:1px solid #eee;padding-top:14px;font-size:12px;color:#aaa;text-align:center">
                ${T('ecole.pied', 'Fri-Time Intyamon', {})}<br>
                <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#aaa">fritimecommunesintyamon@gmail.com</a>
              </div>
            </div>
          </div>`;
        const r = await FriBrevo.sendEmail(dest.email, (campaign._test?'[TEST] ':'') + S('ecole.sujet', 'Fri-Time Intyamon — {titre}', {titre: campaign.titre}), html, undefined, S('ecole.titre', "Calendrier d'activités Fri-Time", {}));
        results.push({success: true, email: dest.email, id: r.messageId});
      } catch(e) {
        results.push({success: false, email: dest.email, error: e.message});
      }
    }
    return results;
  },

  // Sondage envoyé au prestataire qui a animé une activité : { activite, dateActivite, prestataire, email }
  async sendSondagePrestataire(sondage, sondageId, baseUrl) {
    await this.chargerTextes();
    const lien = (baseUrl || window.location.origin) + '/fritime_sondage_prestataire.html?id=' + sondageId;
    const esc = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    const d = String(sondage.dateActivite || '').slice(0,10).split('-');
    const dateTxt = d.length === 3 ? ' du ' + d[2] + '.' + d[1] + '.' + d[0] : '';
    const T = this.T.bind(this), S = this.S.bind(this);
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
        <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center">
          <h2 style="margin:0"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</h2>
        </div>
        <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
          <p>${sondage.prestataire ? T('sondage_prest.salut', 'Bonjour {prestataire},', {prestataire: sondage.prestataire}) : 'Bonjour,'}</p>
          <p>${T('sondage_prest.intro', "Merci d'avoir animé l'activité **{activite}**{date} pour Fri-Time Intyamon.", {activite: sondage.activite, date: dateTxt})}</p>
          <p>${T('sondage_prest.demande', "Pour améliorer l'organisation de nos prochaines activités, nous aimerions avoir votre retour. Cela ne prend que quelques minutes.", {})}</p>
          <div style="text-align:center;margin:24px 0">
            <a href="${lien}" style="background:#1a1a1a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">${T('sondage_prest.bouton', 'Donner mon retour', {})}</a>
          </div>
          <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #eee;padding-top:16px">
            ${T('sondage_prest.pied', "Fri-Time Intyamon, Commune d'Intyamon", {})}
          </p>
        </div>
      </div>`;
    const r = await FriBrevo.sendEmail(sondage.email, S('sondage_prest.sujet', 'Votre retour sur {activite} : Fri-Time Intyamon', {activite: sondage.activite}), html, undefined, S('sondage_prest.titre', "Votre retour sur l'activité que vous avez animé", {}));
    return [{success: true, nom: sondage.prestataire, id: r.messageId}];
  },

  async sendSondage(sondage, sondageId, baseUrl) {
    await this.chargerTextes();
    const T = this.T.bind(this), S = this.S.bind(this);
    const participants = sondage.participants || [];
    const results = [];
    const lien = (baseUrl || window.location.origin) + '/fritime_sondage_parent.html?id=' + sondageId;
    
    for (const p of participants) {
      if (!p.email) continue;
      try {
        const lienP = lien + '&e=' + encodeURIComponent(String(p.email).trim().toLowerCase()) + '&n=' + encodeURIComponent(String(p.nom||'').split(' ')[0]);
        const html = `
          <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
            <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center">
              <h2 style="margin:0"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</h2>
            </div>
            <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
              <p>${T('sondage.salut', 'Bonjour,', {})}</p>
              <p>${T('sondage.intro', "Merci d'avoir participé à l'activité **{activite}** avec {enfant}.", {activite: sondage.activite, enfant: String(p.nom||'').split(' ')[0]})}</p>
              <p>${T('sondage.demande', 'Nous aimerions connaître votre avis pour améliorer nos activités futures.', {})}</p>
              <div style="text-align:center;margin:24px 0">
                <a href="${lienP}" style="background:#1a1a1a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
                  ${T('sondage.bouton', '⭐ Donner mon avis', {})}
                </a>
              </div>
              <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #eee;padding-top:16px">
                ${T('sondage.pied', "Fri-Time Intyamon — Commune d'Intyamon", {})}
              </p>
            </div>
          </div>`;
        const r = await FriBrevo.sendEmail(p.email, S('sondage.sujet', 'Votre avis compte : {activite} 🙂', {activite: sondage.activite}), html, undefined, S('sondage.titre', 'Votre avis compte', {}));
        results.push({success: true, nom: p.nom, id: r.messageId});
      } catch(e) {
        results.push({success: false, nom: p.nom, error: e.message});
      }
    }
    return results;
  },
  async sendConfirmationParticipation(enfant, parent, activite) {
    await this.chargerTextes();
    var T = this.T.bind(this), S = this.S.bind(this);
    var prenom = enfant.prenom || '';
    var prenomParent = parent.prenom || parent.prenom_parent || '';
    var nomParent = parent.nom || parent.nom_parent || '';
    var emailParent = parent.email || '';
    if (!emailParent) throw new Error('Email parent manquant');

    var date = activite.date ? activite.date.split('-').reverse().join('.') : '—';
    var heureDebut = activite.heureDebut || activite.heure_debut || '';
    var heureFin = activite.heureFin || activite.heure_fin || '';
    var horaire = heureDebut && heureFin ? heureDebut + ' – ' + heureFin : heureDebut || '—';
    var lieu = activite.lieu || '—';
    var tenue = activite.tenue || S('confirmation.tenue_defaut', 'Aucune tenue particulière requise', {});
    var materiel = activite.materiel || 'Rien à apporter';
    // Tarif = participation demandée aux familles (et non le coût supporté par le comité)
    var partic = Number(activite.coutType != null ? activite.coutType : activite.cout_type);
    var cout = partic > 0 ? partic + ' CHF par enfant' : 'Gratuit';
    var tMeteo = !!(activite.tMeteo || activite.t_meteo);
    var payMode = activite.paiementMode || activite.paiement_mode || '';
    var payInfo = activite.paiementInfo || activite.paiement_info || '';
    var payLim = activite.paiementLimite || activite.paiement_limite || '';
    var payPar = activite.paiementPar || activite.paiement_par || '';
    var payTxt = '';
    if (partic > 0) {
      var pp = [];
      if (payMode) pp.push(payMode);
      if (payPar) pp.push(payPar === 'Prestataire' ? S('confirmation.pay_prestataire', 'à payer au prestataire', {}) : S('confirmation.pay_comite', 'à payer au comité Fri-Time', {}));
      if (payInfo) pp.push(payInfo);
      if (payLim) pp.push(S('confirmation.pay_jusqu', "jusqu'au {date}", {date: String(payLim).slice(0,10).split('-').reverse().join('.')}));
      payTxt = pp.join(' · ');
      if (/twint/i.test(payMode || '')) payTxt += (payTxt ? '. ' : '') + S('confirmation.twint', "Indiquez en commentaire du paiement TWINT : le prénom et le nom de l'enfant, ainsi que le nom de l'activité (« {activite} »), pour que nous puissions retrouver votre paiement.", {activite: activite.nom});
    }
    var descr = activite.desc || activite.description || '';
    var prestataire = activite.prestContact || '';
    var responsableNom = activite.responsableNom || activite.responsable_nom || '';
    // Strip tel number from nom if included (e.g. "Karine Rebelo (0797937642)")
    responsableNom = responsableNom.replace(/\s*\(\d[\d\s]+\)$/, '').trim();
    var responsableTel = activite.responsableTel || '';
    // Heure d'arrivée = début - 10 minutes
    var heureArrivee = '';
    var mh = /^(\d{1,2})[:h](\d{2})/.exec(heureDebut);
    if (mh) { var tot = parseInt(mh[1],10)*60 + parseInt(mh[2],10) - 10; if (tot < 0) tot = 0; heureArrivee = ('0'+Math.floor(tot/60)).slice(-2) + ':' + ('0'+(tot%60)).slice(-2); }
    // Charger les rappels depuis Supabase (avec fallback)
    var _SB_URL_BR='https://pixktldfpjtnimngvgqz.supabase.co';
    var _SB_KEY_BR='sb_publishable_ZV04eYw85SDFQi43SwZJTg_igofPU8X';
    var _SB_HDR_BR={'Content-Type':'application/json','apikey':_SB_KEY_BR,'Authorization':'Bearer '+_SB_KEY_BR};
    var rappels=[];
    var _RAPPELS_FALLBACK=[
      {icone:'🛡️',titre:'Assurance',texte:"En cas de dégât matériel ou autre, c'est l'assurance responsabilité civile privée du participant qui prend en charge les frais."},
      {icone:'⚖️',titre:'Responsabilité',texte:"L'organisateur et le comité Fri-Time déclinent toute responsabilité en cas d'accident, de dégâts matériels ou de vol."},
      {icone:'📋',titre:'Non-respect des règles',texte:"En cas de non-respect de la charte, des règles de sécurité ou des directives, le comité se réserve le droit de renvoi et de suspension des futures activités."},
      {icone:'📝',titre:"Rapport d'incident",texte:"En cas d'accident ou d'incident, un rapport officiel sera établi et les parents informés dans les meilleurs délais."},
      {icone:'🚑',titre:'Urgences',texte:"Nos bénévoles connaissent les premiers gestes de secours. En cas d'urgence extrême, les services compétents sont contactés immédiatement (144 · 117 · 118 · 1414) et vous aussi au même moment. Il est impératif d'être joignable pendant toute la durée de l'activité."},
      {icone:'🏥',titre:'Informations médicales',texte:"Pour la sécurité de votre enfant, signalez toute allergie, traitement médical ou condition particulière (asthme, épilepsie, diabète…). Ces informations sont confidentielles."},
    ];
    try{
      var rr=await fetch(_SB_URL_BR+'/rest/v1/parametres?cle=eq.confirmation_rappels&select=valeur',{headers:_SB_HDR_BR});
      if(rr.ok){var rd=await rr.json();if(rd&&rd.length&&rd[0].valeur)rappels=JSON.parse(rd[0].valeur);}
    }catch(e){}
    if(!rappels.length) rappels=_RAPPELS_FALLBACK;
    var rappelsRows=rappels.map(function(r){
      return '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:20px">'+r.icone+'</td><td style="padding:5px 0"><strong>'+r.titre+' :</strong> '+r.texte+'</td></tr>';
    }).join('');
    // Contact d'urgence et photo accord
    var urgNom = enfant.urg_nom || '';
    var urgTel = enfant.urg_tel || '';
    var photoAccord = enfant.photo_accord; // true / false / null
    var photoLigne = photoAccord === true
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0">'+T('confirmation.image_oui', "**Droit à l'image :** Vous avez autorisé la prise et l'utilisation de photos/vidéos de votre enfant pour la communication effectuée par le comité d'organisation. Vous pouvez changer d'avis à tout moment en nous écrivant.", {})+'</td></tr>'
      : photoAccord === false
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0">'+T('confirmation.image_non', "**Droit à l'image :** Vous vous êtes opposé à la prise et à l'utilisation de photos/vidéos de votre enfant. Nous en tiendrons compte.", {})+'</td></tr>'
      : '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0">'+T('confirmation.image_inconnu', "**Droit à l'image :** Aucun choix n'a été enregistré. Les photos peuvent être utilisées pour la communication effectuée par le comité d'organisation ; vous pouvez vous y opposer en nous écrivant à", {})+' <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a></td></tr>';
    var urgAutres = [];
    try { urgAutres = typeof enfant.urg_autres === 'string' ? JSON.parse(enfant.urg_autres || '[]') : (enfant.urg_autres || []); } catch (e) { urgAutres = []; }
    var urgExtra = (Array.isArray(urgAutres) ? urgAutres : []).filter(function(c){ return c && (c.nom || c.tel); })
      .map(function(c){ return (c.nom || '—') + (c.tel ? ' — ' + c.tel : ''); }).join('<br>');
    var urgLigne = (urgNom || urgTel)
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">🆘</td><td style="padding:5px 0"><strong>'+(urgExtra?T('confirmation.urgence_plusieurs','Contacts d\'urgence déclarés :',{}):T('confirmation.urgence_un','Contact d\'urgence déclaré :',{}))+'</strong> '+(urgNom||'—')+(urgTel?' — '+urgTel:'')+(urgExtra?'<br>'+urgExtra:'')+'</td></tr>'
      : '';

    var html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">

  <div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px">
    <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:.05em"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div>
    <div style="font-size:13px;color:rgba(255,255,255,.5);margin-top:4px">Programme d'activités intercommunal</div>
  </div>

  <div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none">
    <div style="font-size:22px;font-weight:700;color:#275a0a;margin-bottom:6px">${T('confirmation.titre_bloc', '✓ Participation confirmée', {})}</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">${T('confirmation.salut', 'Bonjour {parent},', {parent: (prenomParent + ' ' + nomParent).trim()})}</p>
    <p style="font-size:14px;color:#333;margin:0 0 20px">
      ${T('confirmation.intro', "Nous avons le plaisir de confirmer la participation de **{enfant}** à l'activité suivante :", {enfant: prenom})}
    </p>

    <div style="background:#f5f5f3;border-radius:10px;padding:20px;margin-bottom:24px">
      <div style="font-size:18px;font-weight:700;color:#1a1a1a;margin-bottom:14px">${activite.nom}</div>
      <table style="width:100%;font-size:13px;color:#555;border-collapse:collapse">
        <tr><td style="padding:5px 0;width:30px">📅</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_date', 'Date', {})}</strong></td><td style="padding:5px 0">${date}</td></tr>
        <tr><td style="padding:5px 0">🕐</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_horaire', 'Horaire', {})}</strong></td><td style="padding:5px 0">${horaire}</td></tr>
        <tr><td style="padding:5px 0">📍</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_lieu', 'Lieu', {})}</strong></td><td style="padding:5px 0">${lieu}</td></tr>
        ${prestataire ? `<tr><td style="padding:5px 0">🤝</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_anime', 'Animé par', {})}</strong></td><td style="padding:5px 0">${prestataire}</td></tr>` : ''}
        ${responsableNom ? `<tr><td style="padding:5px 0">👤</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_responsable', 'Responsable du jour', {})}</strong></td><td style="padding:5px 0;color:#791f1f;font-weight:600">${responsableNom}${responsableTel ? ' — <a href="tel:' + responsableTel + '" style="color:#791f1f">' + responsableTel + '</a>' : ''}</td></tr>` : ''}
      </table>
    </div>

    <div style="font-size:13px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.05em;margin-bottom:10px">${T('confirmation.infos_pratiques', 'Informations pratiques', {})}</div>
    <table style="width:100%;font-size:13px;color:#555;border-collapse:collapse;margin-bottom:24px">
      <tr><td style="padding:5px 0;width:30px">👕</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_tenue', 'Tenue', {})}</strong></td><td style="padding:5px 0">${tenue}</td></tr>
      <tr><td style="padding:5px 0">🎒</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_materiel', 'Matériel', {})}</strong></td><td style="padding:5px 0">${materiel}</td></tr>
      <tr><td style="padding:5px 0">💰</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_participation', 'Participation', {})}</strong></td><td style="padding:5px 0">${cout}</td></tr>
      ${payTxt ? `<tr><td style="padding:5px 0">💳</td><td style="padding:5px 0"><strong>${T('confirmation.lbl_paiement', 'Paiement', {})}</strong></td><td style="padding:5px 0">${payTxt}</td></tr>` : ''}
    </table>
    ${descr ? `<p style="font-size:13px;color:#555;font-style:italic;margin:0 0 16px">${descr}</p>` : ''}
    ${tMeteo ? `<div style="background:#e6f1fb;border-radius:6px;padding:10px 12px;font-size:13px;color:#0c447c;margin-bottom:16px">${T('confirmation.meteo', '🌧️ Cette activité peut être annulée en cas de mauvais temps. Vous serez prévenus au plus tôt.', {})}</div>` : ''}

    <div style="background:#FFF8E1;border-left:4px solid #EF9F27;border-radius:0 8px 8px 0;padding:14px 16px;margin-bottom:24px">
      <div style="font-size:14px;font-weight:700;color:#633806;margin-bottom:6px">${T('confirmation.heure_titre', "⏰ Merci d'être à l'heure", {})}</div>
      <div style="font-size:13px;color:#633806;line-height:1.6">${heureArrivee ? T('confirmation.heure_avec', "Présentez-vous à **{arrivee}**, soit **10 minutes avant le début** de l'activité ({debut}).", {arrivee: heureArrivee, debut: heureDebut}) : T('confirmation.heure_sans', "Présentez-vous **10 minutes avant le début** de l'activité.", {})} ${T('confirmation.heure_suite', "Les explications et l'accueil des enfants ne doivent pas prendre sur le temps de l'activité.", {})}<br>
      ${T('confirmation.empechement', "En cas d'empêchement, prévenez-nous **au plus tôt** par email", {})} (<a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#633806">fritimecommunesintyamon@gmail.com</a>)${responsableNom ? ' ' + T('confirmation.empechement_resp', 'ou contactez directement le responsable du jour,', {}) + ' ' + responsableNom + (responsableTel ? ' (<a href="tel:' + responsableTel + '" style="color:#633806">' + responsableTel + '</a>)' : '') : ''}.</div></div>
    </div>

    <div style="background:#1a1a1a;border-radius:8px;padding:16px;margin-bottom:16px;text-align:center">
      <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:6px">${T('confirmation.lire_titre', "📌 À lire attentivement ce qui suit avant le jour de l'activité", {})}</div>
      <div style="font-size:13px;color:rgba(255,255,255,.75);line-height:1.6">${T('confirmation.lire_texte', "Ce mail contient toutes les informations importantes pour le bon déroulement de la journée.\nMerci de le lire en entier et de communiquer ces informations à votre enfant.", {})}</div>
    </div>

    <div style="background:#f5f5f3;border-radius:8px;padding:16px;margin-bottom:24px">
      <div style="font-size:13px;font-weight:700;color:#1a1a1a;margin-bottom:12px">${T('confirmation.rappels_titre', '⚠️ Rappels importants', {})}</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;color:#555">
        ${rappelsRows}
        <tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:20px">🌦️</td><td style="padding:5px 0">${T('confirmation.annulation', "**Annulation :** Fri-Time Intyamon se réserve le droit d'annuler une activité en cas de force majeure (conditions météo, santé, etc.). En cas d'annulation, nous essaierons dans la mesure du possible de proposer une nouvelle date pour l'activité en question.", {})}</td></tr>
        <tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:20px">🪪</td><td style="padding:5px 0">${T('confirmation.identite', "**Pièce d'identité :** une pièce d'identité peut être demandée avant le début de l'activité. Pensez à la prendre avec vous.", {})}</td></tr>
        ${photoLigne}
        ${urgLigne}
      </table>
    </div>

    <p style="font-size:13px;color:#888;margin:0">
      ${T('confirmation.questions', 'Des questions ? Contactez-nous à', {})} 
      <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a>
    </p>
  </div>

  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">${T('commun.pied', "© Fri-Time Intyamon · Programme intercommunal de l'Intyamon", {})}</div>
  </div>

</div>
</body>
</html>`;

    var subject = S('confirmation.sujet', 'Confirmation de participation — {activite}', {activite: activite.nom});
    var payante = Number(activite.coutType != null ? activite.coutType : activite.cout_type) > 0;
    return await this.sendEmail(emailParent, subject, html, undefined, payante ? S('confirmation.titre_payant', 'Confirmation de participation\n(à une activité payante)', {activite: activite.nom}) : S('confirmation.titre', "Confirmation de participation à l'activité : {activite}", {activite: activite.nom}));
  },


  async sendListeAttente(enfant, parent, activite) {
    await this.chargerTextes();
    var T = this.T.bind(this), S = this.S.bind(this);
    var emailParent = parent.email || '';
    if (!emailParent) throw new Error('Email parent manquant');
    var prenom = enfant.prenom || 'votre enfant';
    var prenomParent = parent.prenom || '';
    var esc = function(t){ return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    var date = activite.date ? activite.date.split('-').reverse().join('.') : '';
    var html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
  <div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px;text-align:center">
    <div style="font-size:20px;font-weight:700;color:#fff"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div>
    <div style="font-size:13px;color:#aaa;margin-top:4px">Activités pour enfants</div>
  </div>
  <div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none;line-height:1.7;font-size:14px;color:#333">
    <p style="margin:0 0 14px">${prenomParent ? T('liste_attente.salut', 'Bonjour {parent},', {parent: prenomParent}) : 'Bonjour,'}</p>
    <p style="margin:0 0 14px">${T('liste_attente.intro', "Merci pour votre inscription à l'activité **{activite}**{date}.", {activite: activite.nom, date: date ? ' du ' + date : ''})}</p>
    <div style="background:#FFF8E1;border-left:4px solid #EF9F27;border-radius:0 8px 8px 0;padding:14px 16px;margin:0 0 16px">
      <div style="font-size:14px;font-weight:700;color:#633806;margin-bottom:6px">${T('liste_attente.encadre_titre', "⏳ {enfant} est sur liste d'attente", {enfant: prenom})}</div>
      <div style="font-size:13px;color:#633806;line-height:1.6">${T('liste_attente.encadre_texte', "Les places étant limitées, la sélection automatique n'a pas pu retenir {enfant} pour cette activité. Si une place se libère, nous vous contacterons par email.", {enfant: prenom})}</div>
    </div>
    <p style="margin:0 0 14px">${T('liste_attente.rien_a_faire', "Vous n'avez rien à faire de plus pour l'instant. Pensez à ne pas organiser d'autre programme au même moment tant que vous n'avez pas de réponse de notre part.", {})}</p>
    <p style="margin:0 0 14px">${T('liste_attente.rappel', "Pour rappel, la sélection donne la priorité aux enfants qui n'ont pas encore participé à une activité Fri-Time.", {})}</p>
    <p style="margin:0 0 6px">${T('liste_attente.signature', 'Merci pour votre compréhension,\n**Le comité Fri-Time Intyamon**', {})}</p>
    <p style="font-size:13px;color:#888;margin:20px 0 0;border-top:1px solid #eee;padding-top:12px">${T('commun.questions', 'Des questions ?', {})} <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a></p>
  </div>
  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">${T('commun.pied', "© Fri-Time Intyamon · Programme intercommunal de l'Intyamon", {})}</div>
  </div>
</div>
</body>
</html>`;
    var payanteLA = Number(activite.coutType != null ? activite.coutType : activite.cout_type) > 0;
    return await this.sendEmail(emailParent, S('liste_attente.sujet', "Liste d'attente — {activite}", {activite: activite.nom}), html, undefined,
      payanteLA ? S('liste_attente.titre_payant', "Mise sur une liste d'attente\n(à une activité payante)", {activite: activite.nom}) : S('liste_attente.titre', "Mise en liste d'attente pour l'activité : {activite}", {activite: activite.nom}));
  },

  async sendFinSuspension(enfant, parent) {
    await this.chargerTextes();
    var T = this.T.bind(this), S = this.S.bind(this);
    var prenom = enfant.prenom || '';
    var emailParent = parent.email || '';
    if (!emailParent) throw new Error('Email parent manquant');
    var html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
  <div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px">
    <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:.05em"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div>
    <div style="font-size:13px;color:rgba(255,255,255,.5);margin-top:4px">Programme d'activités intercommunal</div>
  </div>
  <div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none">
    <div style="font-size:22px;font-weight:700;color:#27500a;margin-bottom:6px">${T('fin_suspension.titre_bloc', '✅ Fin de la suspension', {})}</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">${T('fin_suspension.salut', 'Bonjour {parent},', {parent: ((parent.prenom || '') + ' ' + (parent.nom || '')).trim()})}</p>
    <p style="font-size:14px;color:#333;margin:0 0 16px">
      ${T('fin_suspension.texte', "Nous vous informons que la suspension de **{enfant}** est levée.\nIl ou elle peut de nouveau s'inscrire aux activités Fri-Time Intyamon.", {enfant: prenom})}
    </p>
    <p style="font-size:13px;color:#888;margin:0">
      ${T('fin_suspension.signature', 'Cordialement,\nLe comité Fri-Time Intyamon', {})}
    </p>
  </div>
  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">${T('commun.pied', "© Fri-Time Intyamon · Programme intercommunal de l'Intyamon", {})}</div>
  </div>
</div>
</body>
</html>`;
    return await this.sendEmail(emailParent, S('fin_suspension.sujet', 'Fin de la suspension — {enfant}', {enfant: prenom}), html, undefined, S('fin_suspension.titre', 'Période de suspension annulée', {}));
  },

  async sendNotificationBannissement(enfant, parent, motif, estAbsenceInjustifiee, activitesAnnulees) {
    await this.chargerTextes();
    var T = this.T.bind(this), S = this.S.bind(this);
    var prenom = enfant.prenom || '';
    var prenomParent = parent.prenom || '';
    var nomParent = parent.nom || '';
    var emailParent = parent.email || '';
    if (!emailParent) throw new Error('Email parent manquant');

    var contenuMotif = estAbsenceInjustifiee
      ? `<p style="font-size:14px;color:#333;margin:0 0 16px">
          ${T('suspension.absence_texte', "Suite à une **absence non justifiée** à une activité pour laquelle **{enfant}** avait été sélectionné(e) et confirmé(e), le comité Fri-Time a pris la décision de suspendre sa participation aux activités pour le reste de la saison en cours.", {enfant: prenom})}
        </p>
        <div style="background:#faeeda;border-radius:8px;padding:14px 16px;font-size:13px;color:#633806;margin-bottom:16px">
          ${T('suspension.absence_reglement', "⚠️ Conformément au règlement Fri-Time, toute absence non justifiée à une activité confirmée entraîne la suspension des inscriptions pour le reste de la saison.", {})}
        </div>`
      : `<p style="font-size:14px;color:#333;margin:0 0 16px">
          ${T('suspension.autre_texte', "Le comité Fri-Time a pris la décision de suspendre la participation de **{enfant}** aux activités pour le reste de la saison en cours.", {enfant: prenom})}
        </p>
        <div style="background:#faeeda;border-radius:8px;padding:14px 16px;font-size:13px;color:#633806;margin-bottom:16px">
          ${T('suspension.motif', '**Motif :** {motif}', {motif: motif})}
        </div>`;

    var annulHtml = (activitesAnnulees && activitesAnnulees.length)
      ? `<div style="background:#fdf0f0;border:1px solid #f4c0c0;border-radius:8px;padding:14px 16px;font-size:13px;color:#791f1f;margin-bottom:16px">
          ${T('suspension.annulees', "**Inscriptions annulées**\nLes autres inscriptions de {enfant} ont été annulées avec effet immédiat :", {enfant: prenom})}
          <ul style="margin:8px 0 0;padding-left:18px">${activitesAnnulees.map(function(n){return '<li>' + n + '</li>';}).join('')}</ul>
        </div>`
      : '';

    var html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">

  <div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px">
    <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:.05em"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div>
    <div style="font-size:13px;color:rgba(255,255,255,.5);margin-top:4px">Programme d'activités intercommunal</div>
  </div>

  <div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none">
    <div style="font-size:22px;font-weight:700;color:#791f1f;margin-bottom:6px">${T('suspension.titre_bloc', '🚫 Suspension de participation', {})}</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">${T('suspension.salut', 'Bonjour {parent},', {parent: (prenomParent + ' ' + nomParent).trim()})}</p>
    
    ${contenuMotif}
    ${annulHtml}

    <div style="background:#f5f5f3;border-radius:8px;padding:14px 16px;font-size:13px;color:#555;margin-bottom:24px">
      ${T('suspension.contestation', "Si vous pensez qu'il s'agit d'une erreur ou si vous souhaitez contester cette décision, contactez-nous dans les meilleurs délais à", {})} 
      <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a>
    </div>

    <p style="font-size:13px;color:#888;margin:0">
      ${T('suspension.signature', 'Cordialement,\nLe comité Fri-Time Intyamon', {})}
    </p>
  </div>

  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">${T('commun.pied', "© Fri-Time Intyamon · Programme intercommunal de l'Intyamon", {})}</div>
  </div>

</div>
</body>
</html>`;

    var subject = estAbsenceInjustifiee
      ? S('suspension.sujet_absence', 'Suspension de participation — Absence non justifiée — {enfant}', {enfant: prenom})
      : S('suspension.sujet', 'Suspension de participation — {enfant}', {enfant: prenom});

    return await this.sendEmail(emailParent, subject, html, undefined, estAbsenceInjustifiee ? S('suspension.titre_absence', 'Suspension de participation pour absence non justifiée', {}) : S('suspension.titre', 'Suspension de participation', {}));
  },



  // Cadre standard des mails Fri-Time (même en-tête, corps blanc et pied de page que les autres mails)
  cadre: function(corps) {
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
      + '<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif"><div style="max-width:600px;margin:0 auto;padding:24px 16px">'
      + '<div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px;text-align:center"><div style="font-size:20px;font-weight:700;color:#fff"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div><div style="font-size:13px;color:#aaa;margin-top:4px">Activités pour enfants</div></div>'
      + '<div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none;line-height:1.7;font-size:14px;color:#333">' + corps
      + '<p style="font-size:13px;color:#888;margin:20px 0 0;border-top:1px solid #eee;padding-top:12px">' + this.T('commun.questions', 'Des questions ?', {}) + ' <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a></p></div>'
      + '<div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center"><div style="font-size:12px;color:#aaa">' + this.T('commun.pied', "© Fri-Time Intyamon · Programme intercommunal de l'Intyamon", {}) + '</div></div></div></body></html>';
  },

  // ── Mails dont le texte était auparavant écrit dans les pages (déplacé ici pour pouvoir les prévisualiser dans « Exemples de mails ») ──
  async sendAnnulationActivite(enf, a, cause) {
    await this.chargerTextes();
    const T = this.T.bind(this), S = this.S.bind(this);
    const dateStr = a.date ? String(a.date).split('-').reverse().join('.') : '';
    const v = {parent: ((enf.pp||'') + (enf.pn ? ' ' + enf.pn : '')).trim(), activite: a.nom, date: dateStr, raison: cause || ''};
    const html = this.cadre('<p style="margin:0 0 14px">' + T('annulation.salut', 'Bonjour {parent},', v) + '</p>'
      + '<p>' + T('annulation.intro', "Nous vous contactons au sujet de l'activité **{activite}** prévue le {date}. Nous sommes dans le regret de vous informer qu'elle est **annulée**.", v) + '</p>'
      + '<p>' + T('annulation.raison_titre', "**Raison de l'annulation :**", v) + '<br>' + T('annulation.raison', '{raison}', v) + '</p>'
      + '<p>' + T('annulation.excuses', "Nous nous excusons sincèrement pour ce contretemps. Dans la mesure du possible, nous ferons tout notre possible pour proposer une nouvelle date pour cette activité et vous en informerons dès que celle-ci sera confirmée.", v) + '</p>'
      + '<p>' + T('annulation.merci', 'Merci de votre compréhension et de votre soutien envers Fri-Time Intyamon.', v) + '</p>'
      + '<p>' + T('annulation.signature', "Cordialement,\n**L'équipe Fri-Time Intyamon**", v) + '</p>');
    return await this.sendEmail(enf.pe, S('annulation.sujet', 'Activité annulée : {activite}', v), html, undefined, S('annulation.titre', 'Activité annulée', v));
  },

  async sendMeteoActivite(enf, a) {
    await this.chargerTextes();
    const T = this.T.bind(this), S = this.S.bind(this);
    const dateStr = a.date ? String(a.date).split('-').reverse().join('.') : '';
    const v = {parent: ((enf.pp||'') + (enf.pn ? ' ' + enf.pn : '')).trim(), activite: a.nom, date: dateStr};
    const html = this.cadre('<p style="margin:0 0 14px">' + T('meteo.salut', 'Bonjour {parent},', v) + '</p>'
      + '<p>' + T('meteo.intro', "Nous vous contactons au sujet de l'activité **{activite}** prévue le {date}. En raison des **conditions météorologiques défavorables**, nous sommes dans le regret de vous informer qu'elle est **annulée**.", v) + '</p>'
      + '<p>' + T('meteo.excuses', "Nous nous excusons sincèrement pour ce contretemps. La météo est malheureusement une contrainte sur laquelle nous n'avons aucun contrôle. Dans la mesure du possible, nous ferons tout notre possible pour proposer une nouvelle date pour cette activité et vous en informerons dès que celle-ci sera confirmée.", v) + '</p>'
      + '<p>' + T('meteo.merci', 'Merci de votre compréhension et de votre soutien envers Fri-Time Intyamon.', v) + '</p>'
      + '<p>' + T('meteo.signature', "Cordialement,\n**L'équipe Fri-Time Intyamon**", v) + '</p>');
    return await this.sendEmail(enf.pe, S('meteo.sujet', 'Activité annulée – mauvais temps : {activite}', v), html, undefined, S('meteo.titre', 'Activité annulée\npour cause de mauvais temps', v));
  },

  async sendNouvelleDate(enf, a, insc, o) {
    // o : {newDateStr, oldDateStr, horaire, message, origin}
    await this.chargerTextes();
    const T = this.T.bind(this), S = this.S.bind(this);
    const e = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    const origin = o.origin || window.location.origin;
    const repOui = origin + '/fritime_reponse_date.html?act=' + a.id + '&insc=' + insc.id + '&rep=oui';
    const repNon = origin + '/fritime_reponse_date.html?act=' + a.id + '&insc=' + insc.id + '&rep=non';
    const v = {parent: ((enf.pp||'') + (enf.pn ? ' ' + enf.pn : '')).trim(), activite: a.nom, ancienne_date: o.oldDateStr || '', nouvelle_date: o.newDateStr, horaire: o.horaire || '', lieu: a.lieu || '', lien_oui: repOui, lien_non: repNon};
    const html = this.cadre('<p style="margin:0 0 14px">' + T('nouvelle_date.salut', 'Bonjour {parent},', v) + '</p>'
      + '<p>' + T('nouvelle_date.intro', "Suite à l'annulation de l'activité **{activite}** du {ancienne_date}, nous avons le plaisir de vous proposer une **nouvelle date**.", v) + '</p>'
      + '<p>' + T('nouvelle_date.date', '**Nouvelle date :** le {nouvelle_date} {horaire}', v) + '</p>'
      + (a.lieu ? '<p>' + T('nouvelle_date.lieu', '**Lieu :** {lieu}', v) + '</p>' : '')
      + (o.message ? '<p>' + e(o.message).replace(/\n/g,'<br>') + '</p>' : '')
      + '<p>' + T('nouvelle_date.question', 'Merci de nous indiquer si vous pouvez participer à cette nouvelle date :', v) + '</p>'
      + '<table style="margin:1.25rem 0"><tr>'
      + '<td style="padding-right:12px"><a href="' + repOui + '" style="display:inline-block;background:#22c55e;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:15px">' + T('nouvelle_date.bouton_oui', '✅ Oui, je participe', v) + '</a></td>'
      + '<td><a href="' + repNon + '" style="display:inline-block;background:#ef4444;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:15px">' + T('nouvelle_date.bouton_non', '❌ Je ne peux pas', v) + '</a></td>'
      + '</tr></table>'
      + '<p style="font-size:13px;color:#888">' + T('nouvelle_date.secours', 'Si les boutons ne fonctionnent pas, copiez ce lien dans votre navigateur :\nOui : {lien_oui}\nNon : {lien_non}', v) + '</p>'
      + '<p>' + T('nouvelle_date.merci', "Nous vous remercions de votre fidélité et espérons vous voir nombreux à cette nouvelle date.", v) + '</p>'
      + '<p>' + T('nouvelle_date.signature', "Cordialement,\n**L'équipe Fri-Time Intyamon**", v) + '</p>');
    return await this.sendEmail(enf.pe, S('nouvelle_date.sujet', 'Nouvelle date – {activite} : {nouvelle_date}', v), html, undefined, S('nouvelle_date.titre', 'Nouvelle proposition de date\npour une activité\nprécédemment reportée', v));
  },

  async sendAccesActive(compte) {
    await this.chargerTextes();
    const T = this.T.bind(this), S = this.S.bind(this);
    const v = {prenom: compte.prenom || ''};
    return await this.sendEmail(compte.email, S('acces.sujet', 'Fri-Time Intyamon : ton accès est activé', v), this.cadre(
      '<p style="margin:0 0 14px">' + T('acces.salut', 'Bonjour {prenom},', v) + '</p>' +
      '<p style="margin:0 0 14px">' + T('acces.intro', "Ton accès à l'application Fri-Time Intyamon est activé. Tu peux te connecter avec l'email et le mot de passe que tu as choisis :", v) + '</p>' +
      '<p style="text-align:center;margin:22px 0"><a href="https://fritime-intyamon-1t2w.vercel.app/fritime_login.html" style="background:#275a0a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block">' + T('acces.bouton', 'Ouvrir la page de connexion', v) + '</a></p>'), undefined, S('acces.titre', "Ton accès à l'App du comité est Activé", v));
  },

  async sendDemandeAcces(prenom, nom, email) {
    await this.chargerTextes();
    const T = this.T.bind(this), S = this.S.bind(this);
    const v = {prenom: prenom || '', nom: nom || '', email: email || ''};
    return await this.sendEmail('fritimecommunesintyamon@gmail.com', S('demande_acces.sujet', "Fri-Time : nouvelle demande d'accès", v), this.cadre(
      '<p style="margin:0 0 14px">' + T('demande_acces.intro', "**{prenom} {nom}** ({email}) demande un accès à l'application Fri-Time Intyamon.", v) + '</p>' +
      '<p style="margin:0 0 14px">' + T('demande_acces.action', "Pour valider ou refuser : ouvre le module **Comité** de l'application, section « Demandes d'accès en attente de validation ».", v) + '</p>'), undefined, S('demande_acces.titre', "Nouvelle demande d'accès à l'App du comité", v));
  },

  async sendChangementResponsable(enfant, parent, activite, messageCompl) {
    await this.chargerTextes();
    var T = this.T.bind(this), S = this.S.bind(this);
    var prenom = enfant.prenom || '';
    var prenomParent = parent.prenom || '';
    var nomParent = parent.nom || '';
    var emailParent = parent.email || '';
    if (!emailParent) throw new Error('Email parent manquant');

    var date = activite.date ? activite.date.split('-').reverse().join('.') : '—';
    var responsableNom = (activite.responsableNom || '').replace(/\s*\([\d\s]+\)$/, '').trim();
    var responsableTel = activite.responsableTel || '';

    var html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">

  <div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px">
    <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:.05em"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div>
    <div style="font-size:13px;color:rgba(255,255,255,.5);margin-top:4px">Programme d'activités intercommunal</div>
  </div>

  <div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none">
    <div style="font-size:22px;font-weight:700;color:#0c447c;margin-bottom:6px">${T('responsable.titre_bloc', 'ℹ️ Changement de responsable', {})}</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">${T('responsable.salut', 'Bonjour {parent},', {parent: (prenomParent + ' ' + nomParent).trim()})}</p>
    <p style="font-size:14px;color:#333;margin:0 0 16px">
      ${T('responsable.intro', "Nous vous informons d'un changement de responsable du jour pour l'activité **{activite}** du **{date}** à laquelle participe **{enfant}**.", {activite: activite.nom, date: date, enfant: prenom})}
    </p>
    
    <div style="background:#f5f5f3;border-radius:10px;padding:16px;margin-bottom:20px">
      <div style="font-size:13px;color:#888;margin-bottom:6px">${T('responsable.libelle', 'Nouveau responsable du jour', {})}</div>
      <div style="font-size:16px;font-weight:700;color:#791f1f">${responsableNom}</div>
      ${responsableTel ? '<div style="font-size:14px;color:#555;margin-top:4px">📞 <a href="tel:' + responsableTel + '" style="color:#0c447c">' + responsableTel + '</a></div>' : ''}
    </div>

    ${messageCompl ? '<div style="background:#e6f1fb;border-radius:8px;padding:14px;font-size:13px;color:#0c447c;margin-bottom:20px">' + messageCompl + '</div>' : ''}

    <p style="font-size:13px;color:#888;margin:0">
      ${T('responsable.questions', 'Des questions ? Contactez-nous à', {})} 
      <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a>
    </p>
  </div>

  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">${T('commun.pied', "© Fri-Time Intyamon · Programme intercommunal de l'Intyamon", {})}</div>
  </div>

</div>
</body>
</html>`;

    var subject = S('responsable.sujet', 'Changement de responsable — {activite} — {date}', {activite: activite.nom, date: date});
    return await this.sendEmail(emailParent, subject, html, undefined, S('responsable.titre', "Changement de responsable pour l'activité : {activite} du {date}", {activite: activite.nom, date: date}));
  },


};

window.FriBrevo = FriBrevo;
console.log('Fri-Time Intyamon — Brevo connecté ✓');
