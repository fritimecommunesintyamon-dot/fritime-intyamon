/**
 * FRI-TIME INTYAMON — Envoi d'emails via Brevo
 * La clé API est sécurisée côté serveur (Vercel function)
 */

const SENDER = {email: 'fritimecommunesintyamon@gmail.com', name: 'Fri-Time Intyamon'};
const EMAIL_API = '/api/send-email';

const FriBrevo = {

  async sendEmail(to, subject, htmlContent) {
    const res = await fetch(EMAIL_API, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        sender: SENDER,
        to: Array.isArray(to) ? to : [{email: to}],
        subject: subject,
        htmlContent: htmlContent
      })
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error('Envoi échoué: ' + res.status + ' ' + err);
    }
    return await res.json();
  },

  async sendCampagne(campaign, destinataires) {
    const results = [];
    for (const dest of destinataires) {
      try {
        const inscriptionUrl = campaign._inscriptionLink || 'https://fritime-intyamon-1t2w.vercel.app/fritime_inscription_publique.html';
        const messageEcole = campaign._messageEcole || '';
        const html = `
          <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#1a1a1a">
            <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:10px 10px 0 0;text-align:center">
              <div style="font-size:18px;font-weight:600">Fri-Time Intyamon</div>
              <div style="opacity:.6;font-size:12px;margin-top:4px">Activités pour enfants</div>
            </div>
            <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 10px 10px;line-height:1.75;font-size:14px">
              <div style="background:#f0f7ff;border:1px solid #b8d4f0;border-radius:8px;padding:16px 20px;margin:0 0 24px">
                <p style="margin:0 0 6px;font-weight:600;font-size:13px;color:#1a4a7a">📢 À l'attention de l'administration scolaire</p>
                <p style="margin:0 0 8px;font-size:13px;color:#1a4a7a">Madame, Monsieur,</p>
                <p style="margin:0 0 8px;font-size:13px;color:#1a4a7a">Le comité Fri-Time Intyamon vous adresse ses cordiales salutations et vous remercie chaleureusement pour votre précieuse collaboration.</p>
                <p style="margin:0 0 8px;font-size:13px;color:#1a4a7a">Nous nous permettons de vous solliciter afin de bien vouloir transmettre le message ci-dessous aux familles de vos élèves, par le biais de votre canal de communication habituel (Klapp ou autre).</p>
                <p style="margin:0;font-size:13px;color:#1a4a7a">En vous remerciant par avance de votre aide, nous vous adressons nos meilleures salutations.<br><em>Le comité Fri-Time Intyamon</em></p>
                ${messageEcole ? '<hr style="border:none;border-top:1px solid #b8d4f0;margin:12px 0"/><p style="margin:0;font-size:13px;color:#1a4a7a;white-space:pre-line">'+messageEcole+'</p>' : ''}
              </div>
              <p style="margin:0 0 16px"><strong>Chers Parents,</strong></p>
              <p style="margin:0 0 20px">Par ce communiqué, le comité de Fri-Time Intyamon a le plaisir de vous faire parvenir le calendrier d'activité Fri-Time pour les prochains mois.</p>

              <p style="margin:0 0 8px;font-weight:600;font-size:15px">Qu'est-ce que Fri-Time ?</p>
              <p style="margin:0 0 6px">C'est un projet associatif cantonal, organisé par des bénévoles souhaitant participer au développement et à l'épanouissement de notre jeune population.</p>
              <p style="margin:0 0 6px">Son but est de proposer aux enfants des activités dans la grande majorité gratuites, variées, encadrées et accessibles à tous (exemples : sorties nature, ateliers créatifs, sports, découvertes culturelles).</p>
              <p style="margin:0 0 20px">Ce projet est né du plaisir de créer ensemble des moments qui comptent et d'offrir à tous les enfants des possibilités d'activités extra-scolaires.</p>

              <p style="margin:0 0 8px;font-weight:600;font-size:15px">Comment s'inscrire ?</p>
              <p style="margin:0 0 12px">Les inscriptions se font en ligne via notre formulaire officiel Fri-Time Intyamon, en cliquant ci-dessous.</p>
              <div style="text-align:center;margin:16px 0">
                <a href="${inscriptionUrl}" style="background:#1a1a1a;color:#fff;padding:11px 24px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block">→ Accéder au formulaire d'inscription</a>
              </div>
              <p style="margin:8px 0 6px;font-size:12px;color:#888;text-align:center">Ou copiez ce lien : <a href="${inscriptionUrl}" style="color:#555">${inscriptionUrl}</a></p>

              <div style="background:#FFF8E1;border-left:3px solid #EF9F27;padding:12px 16px;border-radius:0 6px 6px 0;margin:16px 0">
                <p style="margin:0 0 8px;font-size:13px;color:#633806"><strong>CONFIRMATION D'INSCRIPTION :</strong> la confirmation que vous recevrez par email ne garantit pas à votre enfant de pouvoir participer aux activités choisies.</p>
                <p style="margin:0;font-size:13px;color:#633806">Un système de sélection automatique a été mis en place pour donner une chance égale à tous les enfants. La priorité est donnée aux enfants n'ayant pas encore participé.</p>
              </div>
              <div style="background:#EAF3DE;border-left:3px solid #639922;padding:12px 16px;border-radius:0 6px 6px 0;margin:0 0 20px">
                <p style="margin:0;font-size:13px;color:#27500A"><strong>CONFIRMATION DE PARTICIPATION :</strong> si votre enfant est sélectionné, vous recevrez automatiquement une confirmation par email avec toutes les informations.</p>
              </div>

              <p style="margin:0 0 8px;font-weight:600;font-size:15px">Règlement de participation</p>
              <p style="margin:0 0 20px;font-size:13px;color:#444">La participation implique de respecter quelques règles ; un communiqué se trouve en haut du formulaire d'inscription. Vous devez confirmer en avoir pris connaissance pour que votre enfant puisse participer.</p>

              <p style="margin:0 0 8px;font-weight:600;font-size:15px">Envie de vous impliquer ?</p>
              <p style="margin:0 0 8px;font-size:13px;color:#444">Fri-Time fonctionne grâce à ses bénévoles ! Si vous souhaitez proposer une activité ou être surveillant lors d'une sortie, contactez-nous :</p>
              <ul style="margin:0 0 20px;padding-left:18px;font-size:13px;color:#444;line-height:1.9">
                <li>Par email : <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#1a1a1a">fritimecommunesintyamon@gmail.com</a></li>
                <li>Par téléphone : 079 793 76 42</li>
              </ul>

              <p style="margin:0 0 8px;font-weight:600;font-size:15px">Informations importantes</p>
              <ul style="margin:0 0 20px;padding-left:18px;font-size:13px;color:#444;line-height:1.9">
                <li>En cas d'empêchement, merci de nous prévenir le plus tôt possible afin de libérer la place pour un autre enfant qui désirerait participer. Si l'absence n'est pas signalée en temps et en heure, nous nous réservons le droit de bannir l'enfant pour les futures inscriptions.</li>
                <li>Certaines activités peuvent être soumises à une participation financière modeste ; le coût est toujours indiqué dans le formulaire d'inscription.</li>
                <li>Les photos peuvent être utilisées pour la communication de l'association, sauf indication contraire par écrit.</li>
              </ul>

              <p style="margin:0 0 8px">Nous sommes impatients de partager de belles aventures avec vos enfants.</p>
              <p style="margin:0 0 20px">Merci pour votre confiance et votre soutien pour ce projet qui nous tient à cœur !</p>
              <p style="margin:0 0 24px">Cordialement,<br><strong>Le comité Fri-Time Intyamon</strong></p>

              <div style="border-top:1px solid #eee;padding-top:14px;font-size:12px;color:#aaa;text-align:center">
                Fri-Time Intyamon<br>
                <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#aaa">fritimecommunesintyamon@gmail.com</a> · 079 793 76 42
              </div>
            </div>
          </div>`;
        const r = await FriBrevo.sendEmail(dest.email, 'Fri-Time Intyamon — ' + campaign.titre, html);
        results.push({success: true, email: dest.email, id: r.messageId});
      } catch(e) {
        results.push({success: false, email: dest.email, error: e.message});
      }
    }
    return results;
  },

  async sendSondage(sondage, sondageId, baseUrl) {
    const participants = sondage.participants || [];
    const results = [];
    const lien = (baseUrl || window.location.origin) + '/fritime_sondage_parent.html?id=' + sondageId;
    
    for (const p of participants) {
      if (!p.email) continue;
      try {
        const html = `
          <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px">
            <div style="background:#1a1a1a;color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center">
              <h2 style="margin:0">Fri-Time Intyamon</h2>
            </div>
            <div style="background:#fff;padding:24px;border:1px solid #eee;border-top:none;border-radius:0 0 8px 8px">
              <p>Bonjour ${p.nom},</p>
              <p>Merci d'avoir participé à l'activité <strong>${sondage.activite}</strong>.</p>
              <p>Nous aimerions connaître votre avis pour améliorer nos activités futures.</p>
              <div style="text-align:center;margin:24px 0">
                <a href="${lien}" style="background:#1a1a1a;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
                  ⭐ Donner mon avis
                </a>
              </div>
              <p style="font-size:13px;color:#888;margin-top:24px;border-top:1px solid #eee;padding-top:16px">
                Fri-Time Intyamon — Commune d'Intyamon
              </p>
            </div>
          </div>`;
        const r = await FriBrevo.sendEmail(p.email, 'Votre avis compte — ' + sondage.activite + ' 🙂', html);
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
    var descr = activite.desc || activite.description || '';
    var prestataire = activite.prestContact || '';
    var responsableNom = activite.responsableNom || activite.responsable_nom || '';
    // Strip tel number from nom if included (e.g. "Karine Rebelo (0797937642)")
    responsableNom = responsableNom.replace(/\s*\(\d[\d\s]+\)$/, '').trim();
    var responsableTel = activite.responsableTel || '';
    // Charger les rappels depuis Supabase (avec fallback)
    var _SB_URL_BR='https://pixktldfpjtnimngvgqz.supabase.co';
    var _SB_KEY_BR='sb_publishable_ZV04eYw85SDFQi43SwZJTg_igofPU8X';
    var _SB_HDR_BR={'Content-Type':'application/json','apikey':_SB_KEY_BR,'Authorization':'Bearer '+_SB_KEY_BR};
    var rappels=[];
    var _RAPPELS_FALLBACK=[
      {icone:'🛡️',titre:'Assurance',texte:"En cas de dégât matériel ou autre, c'est l'assurance responsabilité civile privée du participant qui prend en charge les frais."},
      {icone:'⚖️',titre:'Responsabilité',texte:"L'organisateur et le comité Fri-Time déclinent toute responsabilité en cas d'accident, de dégâts matériels ou de vol."},
      {icone:'📋',titre:'Non-respect des règles',texte:"En cas de non-respect de la charte, des règles de sécurité ou des directives, le comité se réserve le droit de renvoi et de bannissement des futures activités."},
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
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0"><strong>Droit à l\'image :</strong> Vous avez autorisé la prise et l\'utilisation de photos/vidéos de votre enfant lors des activités Fri-Time. Merci !</td></tr>'
      : photoAccord === false
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0"><strong>Droit à l\'image :</strong> Vous avez refusé la prise et l\'utilisation de photos/vidéos de votre enfant. Nous en tiendrons compte.</td></tr>'
      : '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">📷</td><td style="padding:5px 0"><strong>Droit à l\'image :</strong> En participant, vous acceptez que des photos prises lors des activités puissent être utilisées à des fins de promotion. Opposition : <a href="mailto:fritimecommunesintyamon@gmail.com" style="color:#0c447c">fritimecommunesintyamon@gmail.com</a></td></tr>';
    var urgLigne = (urgNom || urgTel)
      ? '<tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:16px">🆘</td><td style="padding:5px 0"><strong>Contact d\'urgence déclaré :</strong> '+(urgNom||'—')+(urgTel?' — '+urgTel:'')+'</td></tr>'
      : '';

    var html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">

  <div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px">
    <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:.05em">Fri-Time Intyamon</div>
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
    </table>
    ${descr ? `<p style="font-size:13px;color:#555;font-style:italic;margin:0 0 16px">${descr}</p>` : ''}
    ${tMeteo ? `<div style="background:#e6f1fb;border-radius:6px;padding:10px 12px;font-size:13px;color:#0c447c;margin-bottom:16px">🌧️ Cette activité peut être annulée en cas de mauvais temps. Vous serez prévenus au plus tôt.</div>` : ''}

    <div style="background:#FFF8E1;border-left:4px solid #EF9F27;border-radius:0 8px 8px 0;padding:14px 16px;margin-bottom:24px">
      <div style="font-size:14px;font-weight:700;color:#633806;margin-bottom:6px">⏰ Merci d'être à l'heure</div>
      <div style="font-size:13px;color:#633806;line-height:1.6">Présentez-vous <strong>10 minutes avant le début</strong> (${heureDebut || 'heure indiquée ci-dessus'}) : les explications et l'accueil des enfants ne doivent pas prendre sur le temps de l'activité.<br>
      En cas d'empêchement, prévenez-nous <strong>au plus tôt</strong> par email.</div>
    </div>

    <div style="background:#1a1a1a;border-radius:8px;padding:16px;margin-bottom:16px;text-align:center">
      <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:6px">📌 À lire attentivement avant le jour de l'activité</div>
      <div style="font-size:13px;color:rgba(255,255,255,.75);line-height:1.6">Ce mail contient toutes les informations importantes pour le bon déroulement de la journée.<br>Merci de le lire en entier et de communiquer ces informations à votre enfant.</div>
    </div>

    <div style="background:#f5f5f3;border-radius:8px;padding:16px;margin-bottom:24px">
      <div style="font-size:13px;font-weight:700;color:#1a1a1a;margin-bottom:12px">⚠️ Rappels importants</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;color:#555">
        ${rappelsRows}
        <tr style="vertical-align:top"><td style="padding:5px 8px 5px 0;width:20px">🌦️</td><td style="padding:5px 0"><strong>Annulation :</strong> Fri-Time Intyamon se réserve le droit d'annuler une activité en cas de force majeure (conditions météo, santé, etc.).</td></tr>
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
    return await this.sendEmail(emailParent, subject, html);
  },


  async sendNotificationBannissement(enfant, parent, motif, estAbsenceInjustifiee) {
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
          confirmée entraîne l'exclusion des inscriptions pour le reste de la saison.
        </div>`
      : `<p style="font-size:14px;color:#333;margin:0 0 16px">
          Le comité Fri-Time a pris la décision de suspendre la participation de 
          <strong>${prenom}</strong> aux activités pour le reste de la saison en cours.
        </p>
        <div style="background:#faeeda;border-radius:8px;padding:14px 16px;font-size:13px;color:#633806;margin-bottom:16px">
          <strong>Motif :</strong> ${motif}
        </div>`;

    var html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">

  <div style="background:#1a1a1a;border-radius:12px 12px 0 0;padding:24px 28px">
    <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:.05em">Fri-Time Intyamon</div>
    <div style="font-size:13px;color:rgba(255,255,255,.5);margin-top:4px">Programme d'activités intercommunal</div>
  </div>

  <div style="background:#fff;padding:28px;border:1px solid #eee;border-top:none">
    <div style="font-size:22px;font-weight:700;color:#791f1f;margin-bottom:6px">🚫 Suspension de participation</div>
    <p style="font-size:14px;color:#555;margin:0 0 20px">Bonjour ${prenomParent} ${nomParent},</p>
    
    ${contenuMotif}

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

    return await this.sendEmail(emailParent, subject, html);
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
    <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:.05em">Fri-Time Intyamon</div>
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
    return await this.sendEmail(emailParent, subject, html);
  },


};

window.FriBrevo = FriBrevo;
console.log('Fri-Time Intyamon — Brevo connecté ✓');
