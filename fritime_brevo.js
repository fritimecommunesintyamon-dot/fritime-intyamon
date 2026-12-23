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
        if (titre.indexOf('\n') >= 0) { var maxLen = Math.max.apply(null, titre.split('\n').map(function (l) { return l.length; })); taillePolice = Math.max(15, Math.min(28, Math.floor(395 / (maxLen * 0.55)))); }
        return '<div style="line-height:0;font-size:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%"><tr>'
          + '<td width="110" height="130" style="width:110px;height:130px;text-align:left;vertical-align:middle">' + img.replace('vertical-align:middle', 'display:block') + '</td>'
          + '<td style="text-align:center;vertical-align:middle;padding:0 40px 0 12px;font-size:' + taillePolice + 'px;font-weight:700;line-height:1.15;letter-spacing:0;color:#1e4708">' + esc(titre).replace(/\n/g, '<br>') + '</td>'
          + '</tr></table></div><';
      });
    // encadrés noirs du corps du mail (boutons, blocs d'information) : vert foncé de la marque, toujours bien visible
    var corps = html.slice(fin).replace(/background:#1a1a1a/g, 'background:#275a0a');
    return html.slice(0, i) + tete + corps;
  } catch (e) { return html; }
}


const FriBrevo = {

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
  var msgKlapp=
    'Chers parents,\n'+
    'Les inscriptions aux activités Fri-Time sont ouvertes !\n\n'+
    '**Qu\'est-ce que Fri-Time ?**\n'+
    'C\'est un projet cantonal, arrivé dans la vallée de l\'Intyamon en 2026, qui propose **des activités extra-scolaires GRATUITES**\\* aux enfants scolarisés de cycle primaire et secondaire.\n'+
    'Notre objectif : offrir à chaque enfant de l\'Intyamon la possibilité de découvrir de nouvelles activités, sur un pied d\'égalité. Les activités sont proposées dans la mesure du possible de manière gratuite, afin que chaque enfant puisse y participer dans les mêmes conditions.\n\n'+
    '**Ces activités sont toujours proposées de manière ponctuelle :** chaque activité n\'a lieu qu\'une seule fois et les places sont limitées. L\'inscription est obligatoire pour y participer. Et leur accès est contrôlé. Chaque année, 12 activités minimum sont proposées.\n\n'+
    (camp.deadline?'**Date limite d\'inscription : '+String(camp.deadline).slice(0,10).split('-').reverse().join('.')+'**\nLes inscriptions reçues après cette date ne seront plus prises en compte.\n\n':'')+
    '**Pour inscrire votre enfant, rendez-vous ici :**\n'+
    lien+'\n\n'+
    '⚠️ Important\n'+
    '* La confirmation d\'inscription reçue par email ne garantit pas la participation de votre enfant.\n'+
    '* Une sélection automatique donne une chance égale à tous les enfants, avec priorité à ceux qui n\'ont pas encore participé à une activité.\n'+
    '* Si votre enfant est sélectionné, vous recevrez une confirmation de participation par email avec toutes les informations.\n'+
    '* Le règlement de participation se trouve en haut du formulaire d\'inscription : vous devez confirmer en avoir pris connaissance.\n'+
    '* En cas d\'empêchement, merci de prévenir le responsable d\'activité au plus vite (les infos seront dans le mail de confirmation), afin que nous puissions proposer la place à un autre enfant.\n'+
    '* Certaines activités peuvent demander une participation financière modeste. Si tel est le cas, l\'information sera toujours indiquée dans le formulaire d\'inscription.\n'+
    '* Les photos peuvent être utilisées pour la communication effectuée par le comité d\'organisation, vous pouvez vous y opposer dans le formulaire d\'inscription.\n\n'+
    'Nous vous souhaitons beaucoup de plaisir à la découverte de ce nouveau calendrier d\'activité !\n\n'+
    'Le comité Fri-Time Intyamon';
  return     'Bonjour,\n\n'+
    'Nous avons le plaisir de vous transmettre le lien vers notre formulaire d\'inscription aux activités Fri-Time Intyamon.\n'+
    'Nous vous serions reconnaissants de bien vouloir diffuser le message ci-dessous aux familles du cercle scolaire de l\'Intyamon, via le canal de communication le plus adapté.'+(camp.deadline?' La date limite d\'inscription est fixée au '+String(camp.deadline).slice(0,10).split('-').reverse().join('.')+' pour toutes les activités du calendrier.':' La date limite d\'inscription est indiquée dans le formulaire.')+'\n\n'+
    'En vous remerciant chaleureusement pour votre collaboration et votre aide,\n'+
    'Le comité Fri-Time Intyamon\n\n'+
    '**Titre du communiqué :**\n'+(camp.titre||'Calendrier d\'activités Fri-Time Intyamon')+(camp.theme?'\n\n**Thème :**\n'+camp.theme:'')+'\n\n'+
    '----------------------------------------\n\n'+
    msgKlapp+
    '\n\n----------------------------------------';
  },

  async sendCampagne(campaign, destinataires) {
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
                <p style="margin:0 0 6px;font-weight:600;font-size:13px;color:#1a4a7a">📢 À l'attention de l'administration scolaire</p>
                <div style="margin:0;font-size:13px;line-height:1.6;color:#1a4a7a">${gras(br(partEcole))}</div>
              </div>
              <p style="margin:0 0 8px;font-weight:600;font-size:13px;color:#555">Message à transmettre aux familles :</p>
              <div style="border:1px solid #ddd;border-radius:8px;padding:16px 20px;margin:0 0 24px;font-size:14px;color:#1a1a1a;line-height:1.6">${partParentsHtml}</div>
              <div style="border-top:1px solid #eee;padding-top:14px;font-size:12px;color:#aaa;text-align:center">
                Fri-Time Intyamon<br>
                <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#aaa">fritimecommunesintyamon@gmail.com</a>
              </div>
            </div>
          </div>`;
        const r = await FriBrevo.sendEmail(dest.email, (campaign._test?'[TEST] ':'') + 'Fri-Time Intyamon — ' + campaign.titre, html, undefined, "Calendrier d'activités Fri-Time");
        results.push({success: true, email: dest.email, id: r.messageId});
      } catch(e) {
        results.push({success: false, email: dest.email, error: e.message});
      }
    }
    return results;
  },

  // Sondage envoyé au prestataire qui a animé une activité : { activite, dateActivite, prestataire, email }
  async sendSondagePrestataire(sondage, sondageId, baseUrl) {
    const lien = (baseUrl || window.location.origin) + '/fritime_sondage_prestataire.html?id=' + sondageId;
    const esc = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    const d = String(sondage.dateActivite || '').slice(0,10).split('-');
    const dateTxt = d.length === 3 ? ' du ' + d[2] + '.' + d[1] + '.' + d[0] : '';
    const html = `
      <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
        <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center">
          <h2 style="margin:0"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</h2>
        </div>
        <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
          <p>Bonjour${sondage.prestataire ? ' ' + esc(sondage.prestataire) : ''},</p>
          <p>Merci d'avoir animé l'activité <strong>${esc(sondage.activite)}</strong>${dateTxt} pour Fri-Time Intyamon.</p>
          <p>Pour améliorer l'organisation de nos prochaines activités, nous aimerions avoir votre retour. Cela ne prend que quelques minutes.</p>
          <div style="text-align:center;margin:24px 0">
            <a href="${lien}" style="background:#1a1a1a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Donner mon retour</a>
          </div>
          <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #eee;padding-top:16px">
            Fri-Time Intyamon, Commune d'Intyamon
          </p>
        </div>
      </div>`;
    const r = await FriBrevo.sendEmail(sondage.email, 'Votre retour sur ' + sondage.activite + ' : Fri-Time Intyamon', html, undefined, "Votre retour sur l'activité que vous avez animé");
    return [{success: true, nom: sondage.prestataire, id: r.messageId}];
  },

  async sendSondage(sondage, sondageId, baseUrl) {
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
              <p>Bonjour,</p>
              <p>Merci d'avoir participé à l'activité <strong>${sondage.activite}</strong> avec ${String(p.nom||'').split(' ')[0]}.</p>
              <p>Nous aimerions connaître votre avis pour améliorer nos activités futures.</p>
              <div style="text-align:center;margin:24px 0">
                <a href="${lienP}" style="background:#1a1a1a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
                  ⭐ Donner mon avis
                </a>
              </div>
              <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #eee;padding-top:16px">
                Fri-Time Intyamon — Commune d'Intyamon
              </p>
            </div>
          </div>`;
        const r = await FriBrevo.sendEmail(p.email, 'Votre avis compte : ' + sondage.activite + ' 🙂', html, undefined, 'Votre avis compte');
        results.push({success: true, nom: p.nom, id: r.messageId});
      } catch(e) {
        results.push({success: false, nom: p.nom, error: e.message});
      }
    }
    return results;
  },
  async sendConfirmationParticipation(enfant, parent, activite) {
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
    var tenue = activite.tenue || 'Aucune tenue particulière requise';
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
      if (payPar) pp.push('à payer au ' + (payPar === 'Prestataire' ? 'prestataire' : 'comité Fri-Time'));
      if (payInfo) pp.push(payInfo);
      if (payLim) pp.push('jusqu\'au ' + String(payLim).slice(0,10).split('-').reverse().join('.'));
      payTxt = pp.join(' · ');
      if (/twint/i.test(payMode || '')) payTxt += (payTxt ? '. ' : '') + 'Indiquez en commentaire du paiement TWINT : le prénom et le nom de l\'enfant, ainsi que le nom de l\'activité (« ' + activite.nom + ' »), pour que nous puissions retrouver votre paiement.';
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
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0"><strong>Droit à l\'image :</strong> Vous avez autorisé la prise et l\'utilisation de photos/vidéos de votre enfant pour la communication effectuée par le comité d\'organisation. Vous pouvez changer d\'avis à tout moment en nous écrivant.</td></tr>'
      : photoAccord === false
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0"><strong>Droit à l\'image :</strong> Vous vous êtes opposé à la prise et à l\'utilisation de photos/vidéos de votre enfant. Nous en tiendrons compte.</td></tr>'
      : '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0"><strong>Droit à l\'image :</strong> Aucun choix n\'a été enregistré. Les photos peuvent être utilisées pour la communication effectuée par le comité d\'organisation ; vous pouvez vous y opposer en nous écrivant à <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a></td></tr>';
    var urgAutres = [];
    try { urgAutres = typeof enfant.urg_autres === 'string' ? JSON.parse(enfant.urg_autres || '[]') : (enfant.urg_autres || []); } catch (e) { urgAutres = []; }
    var urgExtra = (Array.isArray(urgAutres) ? urgAutres : []).filter(function(c){ return c && (c.nom || c.tel); })
      .map(function(c){ return (c.nom || '—') + (c.tel ? ' — ' + c.tel : ''); }).join('<br>');
    var urgLigne = (urgNom || urgTel)
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">🆘</td><td style="padding:5px 0"><strong>'+(urgExtra?'Contacts d\'urgence déclarés :':'Contact d\'urgence déclaré :')+'</strong> '+(urgNom||'—')+(urgTel?' — '+urgTel:'')+(urgExtra?'<br>'+urgExtra:'')+'</td></tr>'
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
    <div style="font-size:22px;font-weight:700;color:#275a0a;margin-bottom:6px">✓ Participation confirmée</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">Bonjour ${prenomParent} ${nomParent},</p>
    <p style="font-size:14px;color:#333;margin:0 0 20px">
      Nous avons le plaisir de confirmer la participation de <strong>${prenom}</strong> à l'activité suivante :
    </p>

    <div style="background:#f5f5f3;border-radius:10px;padding:20px;margin-bottom:24px">
      <div style="font-size:18px;font-weight:700;color:#1a1a1a;margin-bottom:14px">${activite.nom}</div>
      <table style="width:100%;font-size:13px;color:#555;border-collapse:collapse">
        <tr><td style="padding:5px 0;width:30px">📅</td><td style="padding:5px 0"><strong>Date</strong></td><td style="padding:5px 0">${date}</td></tr>
        <tr><td style="padding:5px 0">🕐</td><td style="padding:5px 0"><strong>Horaire</strong></td><td style="padding:5px 0">${horaire}</td></tr>
        <tr><td style="padding:5px 0">📍</td><td style="padding:5px 0"><strong>Lieu</strong></td><td style="padding:5px 0">${lieu}</td></tr>
        ${prestataire ? `<tr><td style="padding:5px 0">🤝</td><td style="padding:5px 0"><strong>Animé par</strong></td><td style="padding:5px 0">${prestataire}</td></tr>` : ''}
        ${responsableNom ? `<tr><td style="padding:5px 0">👤</td><td style="padding:5px 0"><strong>Responsable du jour</strong></td><td style="padding:5px 0;color:#791f1f;font-weight:600">${responsableNom}${responsableTel ? ' — <a href="tel:' + responsableTel + '" style="color:#791f1f">' + responsableTel + '</a>' : ''}</td></tr>` : ''}
      </table>
    </div>

    <div style="font-size:13px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.05em;margin-bottom:10px">Informations pratiques</div>
    <table style="width:100%;font-size:13px;color:#555;border-collapse:collapse;margin-bottom:24px">
      <tr><td style="padding:5px 0;width:30px">👕</td><td style="padding:5px 0"><strong>Tenue</strong></td><td style="padding:5px 0">${tenue}</td></tr>
      <tr><td style="padding:5px 0">🎒</td><td style="padding:5px 0"><strong>Matériel</strong></td><td style="padding:5px 0">${materiel}</td></tr>
      <tr><td style="padding:5px 0">💰</td><td style="padding:5px 0"><strong>Participation</strong></td><td style="padding:5px 0">${cout}</td></tr>
      ${payTxt ? `<tr><td style="padding:5px 0">💳</td><td style="padding:5px 0"><strong>Paiement</strong></td><td style="padding:5px 0">${payTxt}</td></tr>` : ''}
    </table>
    ${descr ? `<p style="font-size:13px;color:#555;font-style:italic;margin:0 0 16px">${descr}</p>` : ''}
    ${tMeteo ? `<div style="background:#e6f1fb;border-radius:6px;padding:10px 12px;font-size:13px;color:#0c447c;margin-bottom:16px">🌧️ Cette activité peut être annulée en cas de mauvais temps. Vous serez prévenus au plus tôt.</div>` : ''}

    <div style="background:#FFF8E1;border-left:4px solid #EF9F27;border-radius:0 8px 8px 0;padding:14px 16px;margin-bottom:24px">
      <div style="font-size:14px;font-weight:700;color:#633806;margin-bottom:6px">⏰ Merci d'être à l'heure</div>
      <div style="font-size:13px;color:#633806;line-height:1.6">${heureArrivee ? 'Présentez-vous à <strong>' + heureArrivee + '</strong>, soit <strong>10 minutes avant le début</strong> de l\'activité (' + heureDebut + ').' : 'Présentez-vous <strong>10 minutes avant le début</strong> de l\'activité.'} Les explications et l'accueil des enfants ne doivent pas prendre sur le temps de l'activité.<br>
      En cas d'empêchement, prévenez-nous <strong>au plus tôt</strong> par email (<a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#633806">fritimecommunesintyamon@gmail.com</a>)${responsableNom ? ' ou contactez directement le responsable du jour, ' + responsableNom + (responsableTel ? ' (<a href="tel:' + responsableTel + '" style="color:#633806">' + responsableTel + '</a>)' : '') : ''}.</div></div>
    </div>

    <div style="background:#1a1a1a;border-radius:8px;padding:16px;margin-bottom:16px;text-align:center">
      <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:6px">📌 À lire attentivement ce qui suit avant le jour de l'activité</div>
      <div style="font-size:13px;color:rgba(255,255,255,.75);line-height:1.6">Ce mail contient toutes les informations importantes pour le bon déroulement de la journée.<br>Merci de le lire en entier et de communiquer ces informations à votre enfant.</div>
    </div>

    <div style="background:#f5f5f3;border-radius:8px;padding:16px;margin-bottom:24px">
      <div style="font-size:13px;font-weight:700;color:#1a1a1a;margin-bottom:12px">⚠️ Rappels importants</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;color:#555">
        ${rappelsRows}
        <tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:20px">🌦️</td><td style="padding:5px 0"><strong>Annulation :</strong> Fri-Time Intyamon se réserve le droit d'annuler une activité en cas de force majeure (conditions météo, santé, etc.). En cas d'annulation, nous essaierons dans la mesure du possible de proposer une nouvelle date pour l'activité en question.</td></tr>
        ${photoLigne}
        ${urgLigne}
      </table>
    </div>

    <p style="font-size:13px;color:#888;margin:0">
      Des questions ? Contactez-nous à 
      <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a>
    </p>
  </div>

  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">© Fri-Time Intyamon · Programme intercommunal de l'Intyamon</div>
  </div>

</div>
</body>
</html>`;

    var subject = 'Confirmation de participation — ' + activite.nom;
    var payante = Number(activite.coutType != null ? activite.coutType : activite.cout_type) > 0;
    return await this.sendEmail(emailParent, subject, html, undefined, payante ? 'Confirmation de participation\n(à une activité payante)' : "Confirmation de participation à l'activité : " + activite.nom);
  },


  async sendListeAttente(enfant, parent, activite) {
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
    <p style="margin:0 0 14px">Bonjour${prenomParent ? ' ' + esc(prenomParent) : ''},</p>
    <p style="margin:0 0 14px">Merci pour votre inscription à l'activité <strong>${esc(activite.nom)}</strong>${date ? ' du ' + date : ''}.</p>
    <div style="background:#FFF8E1;border-left:4px solid #EF9F27;border-radius:0 8px 8px 0;padding:14px 16px;margin:0 0 16px">
      <div style="font-size:14px;font-weight:700;color:#633806;margin-bottom:6px">⏳ ${esc(prenom)} est sur liste d'attente</div>
      <div style="font-size:13px;color:#633806;line-height:1.6">Les places étant limitées, la sélection automatique n'a pas pu retenir ${esc(prenom)} pour cette activité. Si une place se libère, nous vous contacterons par email.</div>
    </div>
    <p style="margin:0 0 14px">Vous n'avez rien à faire de plus pour l'instant. Pensez à ne pas organiser d'autre programme au même moment tant que vous n'avez pas de réponse de notre part.</p>
    <p style="margin:0 0 14px">Pour rappel, la sélection donne la priorité aux enfants qui n'ont pas encore participé à une activité Fri-Time.</p>
    <p style="margin:0 0 6px">Merci pour votre compréhension,<br><strong>Le comité Fri-Time Intyamon</strong></p>
    <p style="font-size:13px;color:#888;margin:20px 0 0;border-top:1px solid #eee;padding-top:12px">Des questions ? <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a></p>
  </div>
  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">© Fri-Time Intyamon · Programme intercommunal de l'Intyamon</div>
  </div>
</div>
</body>
</html>`;
    return await this.sendEmail(emailParent, 'Liste d\'attente — ' + activite.nom, html, undefined,
      (Number(activite.coutType != null ? activite.coutType : activite.cout_type) > 0) ? "Mise sur une liste d'attente\n(à une activité payante)" : "Mise en liste d'attente pour l'activité : " + activite.nom);
  },

  async sendFinSuspension(enfant, parent) {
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
    <div style="font-size:22px;font-weight:700;color:#27500a;margin-bottom:6px">✅ Fin de la suspension</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">Bonjour ${parent.prenom || ''} ${parent.nom || ''},</p>
    <p style="font-size:14px;color:#333;margin:0 0 16px">
      Nous vous informons que la suspension de <strong>${prenom}</strong> est levée.
      Il ou elle peut de nouveau s'inscrire aux activités Fri-Time Intyamon.
    </p>
    <p style="font-size:13px;color:#888;margin:0">
      Cordialement,<br>
      Le comité Fri-Time Intyamon
    </p>
  </div>
  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">© Fri-Time Intyamon · Programme intercommunal de l'Intyamon</div>
  </div>
</div>
</body>
</html>`;
    return await this.sendEmail(emailParent, 'Fin de la suspension — ' + prenom, html, undefined, 'Période de suspension annulée');
  },

  async sendNotificationBannissement(enfant, parent, motif, estAbsenceInjustifiee, activitesAnnulees) {
    var prenom = enfant.prenom || '';
    var prenomParent = parent.prenom || '';
    var nomParent = parent.nom || '';
    var emailParent = parent.email || '';
    if (!emailParent) throw new Error('Email parent manquant');

    var contenuMotif = estAbsenceInjustifiee
      ? `<p style="font-size:14px;color:#333;margin:0 0 16px">
          Suite à une <strong>absence non justifiée</strong> à une activité pour laquelle 
          <strong>${prenom}</strong> avait été sélectionné(e) et confirmé(e), le comité 
          Fri-Time a pris la décision de suspendre sa participation aux activités 
          pour le reste de la saison en cours.
        </p>
        <div style="background:#faeeda;border-radius:8px;padding:14px 16px;font-size:13px;color:#633806;margin-bottom:16px">
          ⚠️ Conformément au règlement Fri-Time, toute absence non justifiée à une activité 
          confirmée entraîne la suspension des inscriptions pour le reste de la saison.
        </div>`
      : `<p style="font-size:14px;color:#333;margin:0 0 16px">
          Le comité Fri-Time a pris la décision de suspendre la participation de 
          <strong>${prenom}</strong> aux activités pour le reste de la saison en cours.
        </p>
        <div style="background:#faeeda;border-radius:8px;padding:14px 16px;font-size:13px;color:#633806;margin-bottom:16px">
          <strong>Motif :</strong> ${motif}
        </div>`;

    var annulHtml = (activitesAnnulees && activitesAnnulees.length)
      ? `<div style="background:#fdf0f0;border:1px solid #f4c0c0;border-radius:8px;padding:14px 16px;font-size:13px;color:#791f1f;margin-bottom:16px">
          <strong>Inscriptions annulées</strong><br>Les autres inscriptions de ${prenom} ont été annulées avec effet immédiat :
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
    <div style="font-size:22px;font-weight:700;color:#791f1f;margin-bottom:6px">🚫 Suspension de participation</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">Bonjour ${prenomParent} ${nomParent},</p>
    
    ${contenuMotif}
    ${annulHtml}

    <div style="background:#f5f5f3;border-radius:8px;padding:14px 16px;font-size:13px;color:#555;margin-bottom:24px">
      Si vous pensez qu'il s'agit d'une erreur ou si vous souhaitez contester cette décision, 
      contactez-nous dans les meilleurs délais à 
      <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a>
    </div>

    <p style="font-size:13px;color:#888;margin:0">
      Cordialement,<br>
      Le comité Fri-Time Intyamon
    </p>
  </div>

  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">© Fri-Time Intyamon · Programme intercommunal de l'Intyamon</div>
  </div>

</div>
</body>
</html>`;

    var subject = estAbsenceInjustifiee
      ? 'Suspension de participation — Absence non justifiée — ' + prenom
      : 'Suspension de participation — ' + prenom;

    return await this.sendEmail(emailParent, subject, html, undefined, estAbsenceInjustifiee ? 'Suspension de participation pour absence non justifiée' : 'Suspension de participation');
  },



  // Cadre standard des mails Fri-Time (même en-tête, corps blanc et pied de page que les autres mails)
  cadre: function(corps) {
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
      + '<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif"><div style="max-width:600px;margin:0 auto;padding:24px 16px">'
      + '<div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px;text-align:center"><div style="font-size:20px;font-weight:700;color:#fff"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div><div style="font-size:13px;color:#aaa;margin-top:4px">Activités pour enfants</div></div>'
      + '<div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none;line-height:1.7;font-size:14px;color:#333">' + corps
      + '<p style="font-size:13px;color:#888;margin:20px 0 0;border-top:1px solid #eee;padding-top:12px">Des questions ? <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a></p></div>'
      + '<div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center"><div style="font-size:12px;color:#aaa">© Fri-Time Intyamon · Programme intercommunal de l\'Intyamon</div></div></div></body></html>';
  },

  // ── Mails dont le texte était auparavant écrit dans les pages (déplacé ici pour pouvoir les prévisualiser dans « Exemples de mails ») ──
  async sendAnnulationActivite(enf, a, cause) {
    const e = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    const dateStr = a.date ? String(a.date).split('-').reverse().join('.') : '';
    const html = this.cadre('<p style="margin:0 0 14px">Bonjour ' + e(enf.pp||'') + (enf.pn ? ' ' + e(enf.pn) : '') + ',</p>'
      + '<p>Nous vous contactons au sujet de l\'activité <strong>' + e(a.nom) + '</strong>'
      + (dateStr ? ' prévue le ' + dateStr : '')
      + '. Nous sommes dans le regret de vous informer qu\'elle est <strong>annulée</strong>.</p>'
      + '<p><strong>Raison de l\'annulation :</strong><br>'
      + e(cause||'').replace(/\n/g,'<br>') + '</p>'
      + '<p>Nous nous excusons sincèrement pour ce contretemps. Dans la mesure du possible, nous ferons tout notre possible pour proposer une nouvelle date pour cette activité et vous en informerons dès que celle-ci sera confirmée.</p>'
      + '<p>Merci de votre compréhension et de votre soutien envers Fri-Time Intyamon.</p>'
      + '<p>Cordialement,<br><strong>L\'équipe Fri-Time Intyamon</strong></p>');
    return await this.sendEmail(enf.pe, 'Activité annulée : ' + a.nom, html, undefined, 'Activité annulée');
  },


  async sendMeteoActivite(enf, a) {
    const e = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    const dateStr = a.date ? String(a.date).split('-').reverse().join('.') : '';
    const html = this.cadre('<p style="margin:0 0 14px">Bonjour ' + e(enf.pp||'') + (enf.pn ? ' ' + e(enf.pn) : '') + ',</p>'
      + '<p>Nous vous contactons au sujet de l\'activité <strong>' + e(a.nom) + '</strong>'
      + (dateStr ? ' prévue le ' + dateStr : '')
      + '. En raison des <strong>conditions météorologiques défavorables</strong>, nous sommes dans le regret de vous informer qu\'elle est <strong>annulée</strong>.</p>'
      + '<p>Nous nous excusons sincèrement pour ce contretemps. La météo est malheureusement une contrainte sur laquelle nous n\'avons aucun contrôle. Dans la mesure du possible, nous ferons tout notre possible pour proposer une nouvelle date pour cette activité et vous en informerons dès que celle-ci sera confirmée.</p>'
      + '<p>Merci de votre compréhension et de votre soutien envers Fri-Time Intyamon.</p>'
      + '<p>Cordialement,<br><strong>L\'équipe Fri-Time Intyamon</strong></p>');
    return await this.sendEmail(enf.pe, 'Activité annulée – mauvais temps : ' + a.nom, html, undefined, 'Activité annulée\npour cause de mauvais temps');
  },

  async sendNouvelleDate(enf, a, insc, o) {
    // o : {newDateStr, oldDateStr, horaire, message, origin}
    const e = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    const origin = o.origin || window.location.origin;
    const repOui = origin + '/fritime_reponse_date.html?act=' + a.id + '&insc=' + insc.id + '&rep=oui';
    const repNon = origin + '/fritime_reponse_date.html?act=' + a.id + '&insc=' + insc.id + '&rep=non';
    const html = this.cadre('<p style="margin:0 0 14px">Bonjour ' + e(enf.pp||'') + (enf.pn ? ' ' + e(enf.pn) : '') + ',</p>'
      + '<p>Suite à l\'annulation de l\'activité <strong>' + e(a.nom) + '</strong>'
      + (o.oldDateStr ? ' du ' + o.oldDateStr : '')
      + ', nous avons le plaisir de vous proposer une <strong>nouvelle date</strong>.</p>'
      + '<p><strong>Nouvelle date :</strong> le ' + o.newDateStr + (o.horaire ? ' ' + o.horaire : '') + '</p>'
      + (a.lieu ? '<p><strong>Lieu :</strong> ' + e(a.lieu) + '</p>' : '')
      + (o.message ? '<p>' + e(o.message).replace(/\n/g,'<br>') + '</p>' : '')
      + '<p>Merci de nous indiquer si vous pouvez participer à cette nouvelle date :</p>'
      + '<table style="margin:1.25rem 0"><tr>'
      + '<td style="padding-right:12px"><a href="' + repOui + '" style="display:inline-block;background:#22c55e;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:15px">✅ Oui, je participe</a></td>'
      + '<td><a href="' + repNon + '" style="display:inline-block;background:#ef4444;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:15px">❌ Je ne peux pas</a></td>'
      + '</tr></table>'
      + '<p style="font-size:13px;color:#888">Si les boutons ne fonctionnent pas, copiez ce lien dans votre navigateur :<br>Oui : ' + repOui + '<br>Non : ' + repNon + '</p>'
      + '<p>Nous vous remercions de votre fidélité et espérons vous voir nombreux à cette nouvelle date.</p>'
      + '<p>Cordialement,<br><strong>L\'équipe Fri-Time Intyamon</strong></p>');
    return await this.sendEmail(enf.pe, 'Nouvelle date – ' + a.nom + ' : ' + o.newDateStr, html, undefined, 'Nouvelle proposition de date\npour une activité précédemment reportée');
  },

  async sendAccesActive(compte) {
    const e = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    return await this.sendEmail(compte.email, 'Fri-Time Intyamon : ton accès est activé', this.cadre(
      '<p style="margin:0 0 14px">Bonjour ' + e(compte.prenom) + ',</p>' +
      '<p style="margin:0 0 14px">Ton accès à l\'application Fri-Time Intyamon est activé. Tu peux te connecter avec l\'email et le mot de passe que tu as choisis :</p>' +
      '<p style="text-align:center;margin:22px 0"><a href="https://fritime-intyamon-1t2w.vercel.app/fritime_login.html" style="background:#275a0a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block">Ouvrir la page de connexion</a></p>'), undefined, "Ton accès à l'App du comité est Activé");
  },

  async sendDemandeAcces(prenom, nom, email) {
    const e = function(x){ return String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    return await this.sendEmail('fritimecommunesintyamon@gmail.com', "Fri-Time : nouvelle demande d'accès", this.cadre(
      '<p style="margin:0 0 14px"><strong>' + e(prenom) + ' ' + e(nom) + '</strong> (' + e(email) + ') demande un accès à l\'application Fri-Time Intyamon.</p>' +
      '<p style="margin:0 0 14px">Pour valider ou refuser : ouvre le module <strong>Comité</strong> de l\'application, section « Demandes d\'accès en attente de validation ».</p>'), undefined, "Nouvelle demande d'accès à l'App du comité");
  },

  async sendChangementResponsable(enfant, parent, activite, messageCompl) {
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
    <div style="font-size:22px;font-weight:700;color:#0c447c;margin-bottom:6px">ℹ️ Changement de responsable</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">Bonjour ${prenomParent} ${nomParent},</p>
    <p style="font-size:14px;color:#333;margin:0 0 16px">
      Nous vous informons d'un changement de responsable du jour pour l'activité 
      <strong>${activite.nom}</strong> du <strong>${date}</strong> à laquelle participe <strong>${prenom}</strong>.
    </p>
    
    <div style="background:#f5f5f3;border-radius:10px;padding:16px;margin-bottom:20px">
      <div style="font-size:13px;color:#888;margin-bottom:6px">Nouveau responsable du jour</div>
      <div style="font-size:16px;font-weight:700;color:#791f1f">${responsableNom}</div>
      ${responsableTel ? '<div style="font-size:14px;color:#555;margin-top:4px">📞 <a href="tel:' + responsableTel + '" style="color:#0c447c">' + responsableTel + '</a></div>' : ''}
    </div>

    ${messageCompl ? '<div style="background:#e6f1fb;border-radius:8px;padding:14px;font-size:13px;color:#0c447c;margin-bottom:20px">' + messageCompl + '</div>' : ''}

    <p style="font-size:13px;color:#888;margin:0">
      Des questions ? Contactez-nous à 
      <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a>
    </p>
  </div>

  <div style="background:#f5f5f3;border-radius:0 0 12px 12px;padding:16px 28px;text-align:center">
    <div style="font-size:12px;color:#aaa">© Fri-Time Intyamon · Programme intercommunal de l'Intyamon</div>
  </div>

</div>
</body>
</html>`;

    var subject = 'Changement de responsable — ' + activite.nom + ' — ' + date;
    return await this.sendEmail(emailParent, subject, html, undefined, "Changement de responsable pour l'activité : " + activite.nom + (activite.date ? ' du ' + String(activite.date).slice(0,10).split('-').reverse().join('.') : ''));
  },


};

window.FriBrevo = FriBrevo;
console.log('Fri-Time Intyamon — Brevo connecté ✓');
