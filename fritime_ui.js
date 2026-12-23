/* Fri-Time : bouton ☰ du bandeau, identique dans tous les modules.
   Sur ordinateur : masque / affiche le menu de gauche (choix mémorisé). Sur téléphone : ouvre le tiroir habituel. */
(function(){
  var CLE='ft_menu_masque';
  try{ if(localStorage.getItem(CLE)==='1') document.documentElement.classList.add('ft-sb-hidden'); }catch(e){}
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.ft-menu-btn');
    if(!b||window.innerWidth<769) return;       // téléphone : on laisse le comportement d'origine
    e.stopPropagation(); e.preventDefault();
    var masque=document.documentElement.classList.toggle('ft-sb-hidden');
    try{ localStorage.setItem(CLE,masque?'1':'0'); }catch(err){}
  },true);
})();

/* ===== Hors ligne : service worker, bandeau d'information, sauvegarde à télécharger ===== */
(function(){
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});
  }
  function quand(){
    var t=0;try{t=parseInt(localStorage.getItem('ft_cache_ts')||'0',10);}catch(e){}
    if(!t)return 'une date inconnue';
    var d=new Date(t);
    return d.toLocaleDateString('fr-CH')+' à '+d.toLocaleTimeString('fr-CH',{hour:'2-digit',minute:'2-digit'});
  }
  function bandeau(on){
    var b=document.getElementById('ft-offline-bar');
    if(!on){if(b)b.remove();return;}
    if(!b){
      b=document.createElement('div');b.id='ft-offline-bar';
      b.style.cssText='position:fixed;top:52px;left:0;right:0;z-index:999;background:#fff3cd;border-bottom:1px solid #ffc107;color:#664d03;padding:7px 16px;font-size:13px;text-align:center';
      document.body.appendChild(b);
    }
    b.innerHTML='📴 <strong>Pas de connexion.</strong> Tu consultes la dernière copie enregistrée sur cet appareil (du '+quand()+'). Les modifications sont impossibles tant que la connexion est coupée.';
  }
  window.addEventListener('ft-offline',function(){bandeau(true);});
  window.addEventListener('ft-online',function(){bandeau(false);});
  window.addEventListener('offline',function(){bandeau(true);});
  window.addEventListener('online',function(){bandeau(false);});
  document.addEventListener('DOMContentLoaded',function(){if(navigator.onLine===false)bandeau(true);});

  /* Sauvegarde : 2 fichiers Excel (CSV) avec les activités et les inscriptions */
  function csv(lignes){
    return '\ufeff'+lignes.map(function(l){return l.map(function(c){c=(c==null?'':String(c)).replace(/\r?\n/g,' ');return '"'+c.replace(/"/g,'""')+'"';}).join(';');}).join('\r\n');
  }
  function telecharger(nom,contenu){
    var a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([contenu],{type:'text/csv;charset=utf-8'}));
    a.download=nom;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();},500);
  }
  window.FTSauvegarde=async function(){
    if(typeof FriDB==='undefined'){alert('Sauvegarde indisponible sur cette page.');return;}
    try{
      var r=await Promise.all([FriDB.getActivites(),FriDB.getEnfants(),FriDB.getInscriptions()]);
      var acts=r[0]||[],enfs=r[1]||[],insc=r[2]||[];
      var ja=new Date(),jour=ja.getFullYear()+'-'+('0'+(ja.getMonth()+1)).slice(-2)+'-'+('0'+ja.getDate()).slice(-2);
      var A=[['Activité','Date','Heure début','Heure fin','Lieu','Places','Statut','Date limite d\'inscription','Responsable','Tél. responsable']];
      acts.forEach(function(a){A.push([a.nom,a.date,a.heureDebut,a.heureFin,a.lieu,a.places,a.statut,a.dateLimite,a.responsable_nom,a.responsable_tel]);});
      var parId={};enfs.forEach(function(e){parId[e.id]=e;});
      var actId={};acts.forEach(function(a){actId[a.id]=a;});
      var I=[['Activité','Date activité','Enfant','Date de naissance','Statut inscription','Parent','Email parent','Tél. parent','Allergies / besoins particuliers','Contact d\'urgence','Tél. urgence','Photos autorisées']];
      insc.forEach(function(i){var e=parId[i.enfantId]||parId[i.enfant_id]||{};var a=actId[i.activiteId]||actId[i.activite_id]||{};
        I.push([a.nom,a.date,(e.prenom||'')+' '+(e.nom||''),e.ddn,i.statut,(e.pp||'')+' '+(e.pn||''),e.pe,e.pt,e.notes,e.urg_nom,e.urg_tel,e.photo_accord===true?'oui':e.photo_accord===false?'non':'']);});
      telecharger('Fri-Time activites '+jour+'.csv',csv(A));
      setTimeout(function(){telecharger('Fri-Time inscriptions '+jour+'.csv',csv(I));},600);
    }catch(e){alert('La sauvegarde a échoué : '+(e&&e.message?e.message:e)+'\nVérifie ta connexion et réessaie.');}
  };
  document.addEventListener('DOMContentLoaded',function(){
    var menu=document.getElementById('ft-avatar-menu');
    if(!menu||menu.querySelector('[data-ft-sauv]'))return;
    var it=document.createElement('div');it.className='ft-avatar-menu-item';it.setAttribute('data-ft-sauv','1');
    it.innerHTML='💾 Télécharger une sauvegarde';it.onclick=function(){window.FTSauvegarde();};
    var sep=menu.querySelector('.ft-avatar-divider');
    if(sep&&sep.nextSibling)menu.insertBefore(it,sep.nextSibling);else menu.appendChild(it);
  });
})();

// Actualisation automatique : recharge la page toute seule quand personne n'est en train d'y travailler
(function(){
  if(window.self!==window.top)return;                       // pas dans un cadre intégré
  var page=location.pathname.split('/').pop();
  if(/login|inscription_publique|dashboard/.test(page))return; // le tableau de bord a déjà son rafraîchissement
  var dirty=false,last=Date.now();
  ['input','change'].forEach(function(ev){document.addEventListener(ev,function(){dirty=true;},true);});
  ['click','keydown','scroll','touchstart'].forEach(function(ev){document.addEventListener(ev,function(){last=Date.now();},true);});
  function modalOuverte(){
    return !!document.querySelector('.overlay.open,.modal-overlay.open,.overlay.show,.overlay.active,[class*="overlay"].open:not(#ft-overlay)');
  }
  function occupe(){
    var el=document.activeElement;
    if(el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))return true;
    return dirty||modalOuverte()||document.hidden||window.FT_OFFLINE||(Date.now()-last<20000);
  }
  setInterval(function(){
    if(occupe())return;
    if(Date.now()-last<90000)return;   // au moins 90 s sans aucune action
    location.reload();
  },30000);
})();

// ── Recherche de fonctions (🔍 dans la barre du haut) ──
// Entrée : [titre, icône, page, onglets (liste), explication, mots-clés, sélecteur du bouton exact, astuce]
(function(){
  if(window.self!==window.top)return;
  var A='fritime_activites_planning.html',E='fritime_enfants_inscriptions.html',F='Ouvre d\'abord une activité (clic sur sa carte) : ';
  var I=[
    ['Tableau de bord','🏠','fritime_dashboard.html',[],'Vue d\'ensemble : chiffres clés, prochaines activités et alertes.','accueil dashboard synthese chiffres alertes prochaines','',''],
    ['Créer une activité','🎯',A,['activites'],'Le bouton « + Nouvelle activité » ouvre le formulaire avec titre, date, lieu, places, âges, frais, photo…','activite creer nouvelle ajouter titre date lieu places age description photo','[onclick="openCreate()"]',''],
    ['Modifier une activité','✏️',A,['activites'],'Ouvre la fiche d\'une activité puis « ✏️ Modifier » pour changer ses informations.','activite modifier changer corriger fiche editer','[onclick*="openCreate(true)"]',F+'le bouton ✏️ Modifier clignotera.'],
    ['Informations manquantes d\'une activité','⚠️',A,['activites'],'Les encadrés jaunes sur les cartes listent ce qu\'il reste à compléter avant de publier.','manquant obligatoire incomplet publier alerte champs','.card [style*="fff3cd"]','Les encadrés jaunes apparaissent sur les activités incomplètes.'],
    ['Changer le statut (publiée, prête jour J, réalisée, annulée)','🔁',A,['activites'],'Boutons en bas de la fiche d\'une activité. La publication exige tous les champs obligatoires.','statut publier publie brouillon complet realise annule annulation','[onclick*="changeStatut("]',F+'les boutons de statut clignoteront en bas de la fiche.'],
    ['Annulation météo','🌧️',A,['activites'],'Bouton « 🌧️ Annulé météo » en bas de la fiche d\'une activité. Réservé à la présidence, sinon une demande est envoyée.','meteo pluie annuler annulation mauvais temps','[onclick*="changeStatutMeteo"]',F+'le bouton 🌧️ Annulé météo clignotera en bas de la fiche.'],
    ['Proposer une nouvelle date','📅',A,['activites'],'Sur une activité annulée avec des inscrits : envoi aux familles d\'une nouvelle date.','nouvelle date report reporter invitation famille','[onclick*="openNouvelleDate"]','Disponible seulement sur une activité annulée qui a des inscrits : ouvre sa fiche.'],
    ['Frais d\'une activité','💰',A,['activites'],'Dans le formulaire d\'activité : un frais par ligne, avec qui le prend en charge (comité, prestataire, autres).','frais cout materiel logistique prestataire prise en charge','[onclick="addFrais()"]','Clique « + Nouvelle activité » ou ouvre une activité puis ✏️ Modifier : le bouton « + Ajouter un frais » clignotera.'],
    ['Responsable d\'une activité et son téléphone','👤',A,['activites'],'Bouton « Modifier » à côté du responsable dans la fiche d\'une activité.','responsable telephone tel numero contact jour','[onclick*="openModifResponsable"]',F+'le bouton Modifier du responsable clignotera.'],
    ['Checklist d\'une activité','📋',A,['activites'],'Liste de contrôle à compléter avant qu\'une activité soit complète.','checklist liste controle preparation verification','[onclick*="openChecklist"]',F+'le bouton Checklist clignotera.'],
    ['Créer un calendrier d\'inscriptions','📅',A,['campagnes'],'Choisir les activités proposées aux familles, la date limite et préparer l\'envoi.','calendrier campagne creer nouveau inscription','[onclick="campOpenCreate()"]',''],
    ['Envoyer un calendrier aux familles','📧',A,['campagnes'],'Bouton « Confirmer l\'envoi » : envoie le lien d\'inscription par email.','envoyer envoi calendrier ecole lien formulaire famille email','[onclick="campConfirmEnvoi()"]','Ouvre un calendrier prêt et choisis l\'envoi : le bouton Confirmer l\'envoi clignotera.'],
    ['Ajouter un enfant','👦',E,['enfants'],'Bouton « + Nouvel enfant » : fiche enfant avec parents, allergies et contact d\'urgence.','enfant nouvel ajouter fiche parent allergie urgence','#btn-nouvel-enfant',''],
    ['Fiches des enfants','📒',E,['enfants'],'Liste de tous les enfants avec leurs informations.','enfants liste fiche parent banni suspendu suspension suspendre','[onclick*="switchEnfTab(\'liste\'"]',''],
    ['Photos refusées (liste à imprimer)','📷',E,['enfants'],'Imprime la liste des enfants dont le droit à l\'image est refusé ou non renseigné.','photo photos droit image refus imprimer liste','[onclick="imprimerPhotosNonAutorisees()"]',''],
    ['Inscrire un enfant à une activité','📋',E,['inscriptions'],'Bouton « + Inscrire un enfant ».','inscrire inscription ajouter enfant activite','[onclick="openAddInscription()"]',''],
    ['Inscrits et liste d\'attente','⏳',E,['inscriptions','attente'],'Les inscrits d\'une activité, la liste d\'attente et les confirmations de participation.','inscrits attente confirmation participation email envoyer','[onclick*="switchInscTab(\'attente\'"]',''],
    ['Règles et rappels','📜',E,['regles'],'Onglet « Règles et rappels » du module Inscriptions : règles, consultation et impression.','reglement règlement regles charte imprimer rappels','#mtab-regles',''],
    ['Rappels du mail de confirmation de participation','📧',E,['regles'],'Les rappels importants ajoutés dans le mail envoyé aux parents dont l\'enfant est confirmé.','rappels confirmation participation mail email assurance responsabilite','[onclick="confirmRappelsAjouter()"]','Descends dans l\'onglet Règlement : la zone de rappels du mail est mise en évidence.'],
    ['Nouvelle tâche','✅','fritime_taches.html',['taches'],'Créer une tâche pour un membre du comité, avec échéance.','tache nouvelle creer echeance responsable','[onclick="openCreate()"]',''],
    ['Missions de chaque rôle','📋','fritime_taches.html',['modeles'],'Modèles de missions attribués à chaque rôle du comité.','mission role modele taches comite','[onclick="openCreateModele()"]',''],
    ['Créer un rôle','🧩','fritime_taches.html',['modeles'],'Bouton « + Nouveau rôle ».','role nouveau creer ajouter','[onclick="ouvrirRole()"]',''],
    ['Imprimer les missions','🖨️','fritime_taches.html',['modeles'],'Imprime les missions de chaque rôle.','imprimer missions roles','[onclick="imprimerModeles()"]',''],
    ['Ajouter un membre du comité','👥','fritime_comite.html',[],'Bouton « + Nouveau membre ».','comite membre ajouter nouveau role responsabilite','[onclick="openCreate()"]',''],
    ['Accès à l\'application (donner / retirer)','🔑','fritime_comite.html',[],'Liste des accès au compte, avec retrait. Visible pour la présidence et la vice-présidence.','acces compte droits connexion retirer mot de passe','#access-section','Cette section n\'est visible que pour la présidence et la vice-présidence.'],
    ['Supprimer définitivement un accès retiré','🗑️','fritime_comite.html',[],'Dans « Accès retirés » : supprime l\'entrée pour que le message ne s\'affiche plus.','supprimer acces retire definitivement message','[onclick*="supprimerCompteRetire"]','Visible pour la présidence, sous « Accès retirés », seulement s\'il y a un accès retiré.'],
    ['Sondage aux parents','⭐','fritime_sondages.html',[],'Bouton « + Sondage aux parents » et lecture des réponses.','sondage questionnaire satisfaction reponses enquete avis envoyer','[onclick="openSend()"]',''],
    ['Nouveau contact','📇','fritime_contacts.html',[],'Annuaire du comité, des écoles et autres contacts.','contact annuaire telephone email ecole nouveau','[onclick="openAddContact()"]',''],
    ['Prestataires','🤝','fritime_contacts.html?f=prestataire',[],'Onglet « Prestataires » : fiches avec tarifs, notes, statut et évaluations.','prestataire intervenant fournisseur tarif evaluation statut particulier association','',''],
    ['Budget : vue d\'ensemble','📊','fritime_budget.html',['global'],'Totaux des entrées et des dépenses, solde et report.','budget solde total report','[onclick*="switchTab(\'global\'"]',''],
    ['Budget : par activité','🎯','fritime_budget.html',['activites'],'Dépenses regroupées par activité, dont les frais du comité repris automatiquement.','budget activite frais depenses par activite','[onclick*="switchTab(\'activites\'"]',''],
    ['Ajouter une entrée d\'argent','⬇️','fritime_budget.html',['entrees'],'Subventions, dons et autres sommes reçues.','entree recette subvention don argent recu','[onclick="openEntree()"]',''],
    ['Ajouter une dépense','⬆️','fritime_budget.html',['depenses'],'Saisir une dépense prévue, réelle ou réalisée.','depense paiement facture argent paye ajouter','[onclick="openDepense()"]',''],
    ['Proposer une idée d\'activité','💡','fritime_idees.html',['idees'],'Bouton « + Nouvelle idée » ; les idées se votent.','idee idees proposition vote voter nouvelle','[onclick="openCreate()"]',''],
    ['Suggérer un prestataire','🤝','fritime_idees.html',['prest'],'Prestataires proposés par les membres, à contacter plus tard. Le formulaire propose de choisir une idée de la banque ou une nouvelle activité.','suggere suggestion prestataire idee','[onclick="openCreatePrest()"]',''],
    ['Catégories des activités','🏷️','fritime_idees.html',[],'Catégories et sous-catégories utilisées dans les activités.','categorie sous categorie theme','',''],
    ['Marche à suivre : lancer un calendrier','📖',A,['campagnes'],'Guide pas à pas : activités, calendrier, envoi à l\'école, sélection, confirmations.','marche suivre guide calendrier lancer étapes inscriptions aide tutoriel','#btn-marche','Clique sur ce bouton pour ouvrir le guide.'],
    ['Ajouter un document','📁','fritime_documents.html',[],'Documents du comité rangés par catégorie.','document fichier ajouter classeur','[onclick="openAddDoc()"]',''],
    ['Archives des documents','🗄️','fritime_documents.html',[],'Documents archivés, toujours accessibles.','archive archives document archiver ancien','[onclick="selectCat(\'archives\')"]',''],
    ['Exemples de mails','📧','fritime_exemples_mails.html',[],'Aperçu de chaque mail envoyé par l\'application (familles, école, prestataires, comité). Les textes se modifient depuis cette page.','mail mails exemple exemples aperçu apercu email confirmation liste attente école ecole suspension modèle texte sondage rappel annulation','',''],
    ['Archiver un document','🗄️','fritime_documents.html',[],'Bouton « Archiver » dans la fiche d\'un document.','archiver archive document ranger','#d-arch-btn','Ouvre d\'abord un document : le bouton Archiver clignotera.'],
    ['Déclarer un incident','⚠️','fritime_incidents.html',[],'Bouton « + Nouveau rapport » pour un accident ou incident.','incident accident rapport blessure probleme declarer','[onclick="openCreate()"]',''],
    ['Urgences','🚨','fritime_urgences.html',[],'Numéros d\'urgence ; bouton pour ajouter un numéro.','urgence secours ambulance 144 117 118 police pompier numero','#btn-add-contact',''],
    ['Faire une demande','🔄','fritime_modifications.html',['demandes'],'Bouton « + Nouvelle demande » pour une action réservée à la présidence.','demande nouvelle faire autorisation modification','[onclick="openCreate()"]',''],
    ['Demandes à valider','🔄','fritime_modifications.html',['demandes'],'Demandes des membres à approuver ou refuser (présidence et vice-présidence).','demande valider approuver refuser','[onclick*="switchTab(\'demandes\'"]',''],
    ['Demandes déjà traitées','🔄','fritime_modifications.html',['notifications'],'Historique des demandes acceptées ou refusées.','demande historique traitees decision','[onclick*="switchTab(\'notifications\'"]',''],
    ['Modifier les textes des mails','✏️','fritime_exemples_mails.html',[],'Dans « Exemples de mails », le panneau « ✏️ Modifier les textes de ce mail » change l\'objet, le titre et chaque phrase, avec aperçu. Ce qui est enregistré sert aux vrais envois ; ↺ rétablit le texte d\'origine.','mail mails texte textes modifier changer phrase phrases objet titre personnaliser rédiger rétablir origine envoi','#edwrap','Choisis d\'abord un mail dans la liste de gauche : le panneau s\'ouvre au-dessus de l\'aperçu.'],
    ['Rappel automatique aux familles 7 jours avant l\'activité','⏰','fritime_exemples_mails.html',[],'Chaque matin, les parents des enfants confirmés reçoivent un rappel une semaine avant l\'activité (une seule fois). Son texte est modifiable dans « Exemples de mails ».','rappel rappeler automatique semaine 7 jours avant activite parents mail confirmes','',''],
    ['Voir uniquement mes tâches','👤','fritime_taches.html',['taches'],'Bouton « 👤 Mes tâches » : n\'affiche que les tâches qui te sont attribuées.','mes taches seulement moi attribuees filtre personnel assignees','#btn-mes-taches',''],
    ['Feuille de présences et contacts d\'urgence','👥',A,['activites'],'Bouton « 👥 Présences » d\'une activité : liste des enfants à pointer, avec le numéro de chaque contact d\'urgence cliquable pour appeler.','presence presences pointer appel urgence contact telephone appeler enfants present absent liste','[onclick*="presOpen("]',F+'le bouton 👥 Présences clignotera.'],
    ['Envoyer le calendrier à Fri-Time ou en mail test','📧',A,['campagnes'],'Boutons d\'envoi d\'un calendrier : mail à Fri-Time avec le budget et la version imprimable, ou envoi test.','calendrier fritime coordination envoyer mail test budget imprimable','[onclick*="campOpenEnvoi("]','Ouvre un calendrier : les boutons d\'envoi clignoteront.'],
    ['Lien de la page d\'infos pour les prestataires','🔗','fritime_prestataires.html',[],'Copie le lien de la page publique avec les informations, la charte et le contrat, à coller dans un mail.','lien prestataire page infos informations charte contrat copier partager','[onclick="copierLienPrest()"]',''],
    ['Modifier les questions des sondages','⭐','fritime_sondages.html',[],'Bouton « ✏️ Modifier les formulaires » : adapte les questions posées aux familles et aux prestataires, avec retour au formulaire d\'origine.','sondage questions formulaire texte modifier ajouter question familles prestataires','[onclick="openTextes()"]',''],
    ['Aide au survol des boutons','💬','fritime_dashboard.html',[],'Passe la souris sur un bouton, un onglet ou un module (ou appuie longuement sur téléphone) : une courte explication apparaît.','aide infobulle survol bouton explication info bulle onglet module','',''],
    ['Télécharger une sauvegarde','💾','',[],'Télécharge les activités et inscriptions en fichiers CSV, utile hors connexion.','sauvegarde backup csv export telecharger hors ligne','','']
  ];
  function norm(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  var box,inp,list;
  function aller(i){
    var e=I[i];
    if(!e[2]){close();if(window.FTSauvegarde)window.FTSauvegarde();return;}
    var u=e[2]+(e[2].indexOf('?')>-1?'&':'?')+'ft_go='+i;
    var cur=location.pathname.split('/').pop()+location.search;
    if(e[2].split('?')[0]===location.pathname.split('/').pop()&&e[2].indexOf('?')<0){close();guider(i);return;}
    location.href=u;
  }
  function chercher(){
    var q=norm(inp.value).trim(),mots=q.split(/\s+/).filter(Boolean),res=[];
    I.forEach(function(e,i){
      var hay=norm(e[0]+' '+e[5]+' '+e[4]),sc=0;
      if(!mots.length){res.push([1,i]);return;}
      if(!mots.every(function(m){return hay.indexOf(m)>-1;}))return;
      mots.forEach(function(m){sc+=norm(e[0]).indexOf(m)>-1?3:norm(e[5]).indexOf(m)>-1?2:1;});
      res.push([sc,i]);
    });
    res.sort(function(a,b){return b[0]-a[0];});
    list.innerHTML=res.length?res.map(function(r){var e=I[r[1]];
      return '<div class="ft-sr" data-i="'+r[1]+'" style="padding:10px 14px;border-bottom:1px solid #f0f0f0;cursor:pointer;display:flex;gap:10px"><span style="font-size:20px">'+e[1]+'</span><span><strong style="font-size:14px;color:#1a1a1a">'+esc(e[0])+'</strong><br><span style="font-size:12px;color:#666">'+esc(e[4])+'</span></span></div>';}).join('')
      :'<div style="padding:18px;color:#888;font-size:13px">Aucun résultat. Essaie un autre mot (ex. « budget », « inscription », « responsable »).</div>';
    Array.prototype.forEach.call(list.querySelectorAll('.ft-sr'),function(d){
      d.onmouseenter=function(){d.style.background='#f5f5f3';};d.onmouseleave=function(){d.style.background='';};
      d.onclick=function(){aller(+d.getAttribute('data-i'));};
    });
  }
  function open(){
    if(!box){
      box=document.createElement('div');
      box.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:3000;display:none;align-items:flex-start;justify-content:center;padding:70px 12px 12px';
      box.innerHTML='<div style="background:#fff;border-radius:12px;width:100%;max-width:560px;max-height:80vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.3)">'+
        '<div style="padding:12px 14px;border-bottom:1px solid #eee"><input id="ft-search-input" type="search" autocomplete="off" placeholder="Que cherches-tu ? (ex. annuler, budget, enfants, responsable…)" style="width:100%;padding:10px 12px;border:1px solid #ccc;border-radius:8px;font-size:15px"></div>'+
        '<div id="ft-search-list" style="overflow-y:auto"></div></div>';
      document.body.appendChild(box);
      inp=box.querySelector('#ft-search-input');list=box.querySelector('#ft-search-list');
      box.addEventListener('click',function(e){if(e.target===box)close();});
      inp.addEventListener('input',chercher);
      inp.addEventListener('keydown',function(e){
        if(e.key==='Escape')close();
        if(e.key==='Enter'){var f=list.querySelector('.ft-sr');if(f)f.click();}
      });
    }
    box.style.display='flex';inp.value='';chercher();setTimeout(function(){inp.focus();},30);
  }
  function close(){if(box)box.style.display='none';}

  // ── Arrivée sur la page : onglet, bouton clignotant, bandeau d'aide ──
  function visible(el){return !!(el&&(el.offsetWidth||el.offsetHeight||el.getClientRects().length));}
  function trouver(sel){
    var l=document.querySelectorAll(sel);
    for(var i=0;i<l.length;i++)if(visible(l[i]))return l[i];
    return null;
  }
  function clignoter(el){
    if(!el||el.__ftFlash)return;el.__ftFlash=true;
    try{el.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){}
    var old={o:el.style.outline,of:el.style.outlineOffset,t:el.style.transition};
    var n=0;
    var iv=setInterval(function(){
      n++;
      if(n%2){el.style.outline='4px solid #EF9F27';el.style.outlineOffset='3px';}
      else{el.style.outline='4px solid transparent';}
      if(n>=14){clearInterval(iv);el.style.outline=old.o;el.style.outlineOffset=old.of;el.__ftFlash=false;}
    },450);
  }
  function guider(i){
    var e=I[i];if(!e)return;
    var tabs=e[3]||[],k=0;
    function cliquerOnglet(){
      if(k>=tabs.length){cible();return;}
      var b=document.querySelector('[onclick*="\''+tabs[k]+'\'"]');
      if(b){try{b.click();}catch(x){}k++;setTimeout(cliquerOnglet,350);}
      else if(cliquerOnglet.n++<20)setTimeout(cliquerOnglet,300);
      else cible();
    }
    cliquerOnglet.n=0;
    function cible(){
      var sel=e[6],tip=e[7];
      var bandeau=document.createElement('div');
      bandeau.style.cssText='position:fixed;top:60px;left:50%;transform:translateX(-50%);max-width:92vw;width:520px;background:#fff8e1;border:1px solid #e0a800;border-left:5px solid #EF9F27;border-radius:8px;padding:10px 14px;z-index:2900;box-shadow:0 6px 20px rgba(0,0,0,.2);font-size:13px;color:#633806;display:flex;gap:10px;align-items:flex-start';
      var msg=tip||(sel?'Voici l\'endroit : l\'élément clignote.':'Tu es au bon endroit.');
      bandeau.innerHTML='<span style="font-size:18px">🔍</span><span style="flex:1"><strong>'+esc(e[0])+'</strong><br>'+esc(msg)+'</span><button type="button" style="border:none;background:none;font-size:16px;cursor:pointer;color:#633806">✕</button>';
      bandeau.querySelector('button').onclick=function(){bandeau.remove();stop();};
      document.body.appendChild(bandeau);
      var obs=null,fin=setTimeout(stop,180000);
      function stop(){if(obs)obs.disconnect();clearTimeout(fin);}
      setTimeout(function(){if(bandeau.parentNode)bandeau.remove();},tip?90000:9000);
      if(!sel)return;
      var deja=trouver(sel);
      if(deja)clignoter(deja);
      var t=null;
      obs=new MutationObserver(function(){
        if(t)return;
        t=setTimeout(function(){t=null;var el=trouver(sel);if(el&&!el.__ftSeen){el.__ftSeen=true;clignoter(el);}},250);
      });
      obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
    }
    cliquerOnglet();
  }
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
  document.addEventListener('DOMContentLoaded',function(){
    var logo=document.querySelector('.ft-topbar .ft-logo');
    if(logo&&!document.getElementById('ft-search-btn')){
      var btn=document.createElement('button');btn.id='ft-search-btn';btn.type='button';btn.title='Rechercher une fonction';btn.setAttribute('aria-label','Rechercher une fonction');
      btn.innerHTML='🔍 <span class="ft-search-txt">Rechercher une fonction</span>';btn.style.cssText='background:#275a0a;border:2px solid #fff;color:#fff;border-radius:26px;padding:10px 20px;font-size:15px;font-weight:700;cursor:pointer;margin-left:18px;box-shadow:0 2px 8px rgba(0,0,0,.25);font-family:inherit;white-space:nowrap';
      var st=document.createElement('style');st.textContent='#ft-search-btn:hover{background:#1e4708}@media(max-width:820px){#ft-search-btn .ft-search-txt{display:none}#ft-search-btn{padding:10px 14px;margin-left:8px}}';document.head.appendChild(st);
      btn.onclick=open;logo.parentNode.insertBefore(btn,logo.nextSibling);
    }
    var m=location.search.match(/[?&]ft_go=(\d+)/);
    if(m)setTimeout(function(){guider(+m[1]);},700);
  });
})();

/* ===== Pastilles de notification dans le menu : ce qui attend une action ===== */
(function(){
  var STYLE='.ft-pastille{display:inline-block;margin-left:7px;min-width:18px;padding:1px 6px;border-radius:20px;background:#d93025;color:#fff;font-size:10px;font-weight:700;line-height:15px;text-align:center;vertical-align:middle}';
  var timer=null;
  function esc(x){return encodeURIComponent(x);}
  function mettre(page,n,titre){
    document.querySelectorAll('.ft-nav-item[data-page="'+page+'"], .ft-sb a[href$="fritime_'+page+'.html"], .ft-sidebar a[href$="fritime_'+page+'.html"]').forEach(function(el){
      var p=el.querySelector('.ft-pastille');
      if(!n){ if(p)p.remove(); return; }
      if(!p){ p=document.createElement('span'); p.className='ft-pastille'; el.appendChild(p); }
      p.textContent=n>99?'99+':String(n);
      p.title=titre||'';
    });
  }
  async function compter(table,filtre){
    var r=await FriDB.query(table,'GET',null,filtre);
    return Array.isArray(r)?r:[];
  }
  async function rafraichir(){
    try{
      if(typeof FriDB==='undefined'||typeof FriAuth==='undefined')return;
      var u=FriAuth.getUser&&FriAuth.getUser();
      if(!u)return;
      var chefs=u.droits==='president';
      // Tâches : mes tâches pas encore terminées
      try{
        var t=(await compter('taches','?assignee=eq.'+esc(u.nom)+'&statut=not.in.(terminee,archivee,done)&select=id,type')).filter(function(x){return x.type!=='modele';});
        mettre('taches',t.length,t.length+' tâche(s) à faire pour toi');
      }catch(e){}
      if(!chefs){
        mettre('comite',0);
        // Demandes : décisions rendues sur mes demandes que je n'ai pas encore consultées
        try{
          var mine=await compter('demandes','?demandeur=eq.'+esc(u.nom)+'&statut=neq.en-attente&select=id,statut');
          var vues=[]; try{vues=JSON.parse(localStorage.getItem('ft_dem_vues_'+String(u.email||'').toLowerCase())||'[]');}catch(e){}
          var nv=mine.filter(function(x){return vues.indexOf(x.id)<0;}).length;
          mettre('modifications',nv,nv+' réponse(s) à tes demandes');
        }catch(e){}
        return;
      }
      // Comité : demandes d'accès à valider + membres dont le rôle reste à définir
      try{
        var c=await compter('comptes','?select=id,actif,statut');
        var att=c.filter(function(x){return x.actif!==true&&x.statut!=='retire';}).length;
        var m=await compter('membres','?role=eq.'+esc('À définir')+'&select=id');
        var tot=att+m.length;
        var det=[]; if(att)det.push(att+' demande(s) d\'accès à valider'); if(m.length)det.push(m.length+' rôle(s) à définir');
        mettre('comite',tot,det.join(' · '));
      }catch(e){}
      // Demandes de modification à traiter
      try{
        var d=await compter('demandes','?statut=eq.en-attente&select=id');
        mettre('modifications',d.length,d.length+' demande(s) à traiter');
      }catch(e){}
    }catch(e){}
  }
  function demarrer(){
    if(!document.querySelector('.ft-nav-item[data-page], .ft-sb a'))return;
    var st=document.createElement('style');st.textContent=STYLE;document.head.appendChild(st);
    var essais=0;
    (function attendre(){
      if(typeof FriDB!=='undefined'&&typeof FriAuth!=='undefined'&&FriAuth.getUser&&FriAuth.getUser()){rafraichir();timer=setInterval(rafraichir,120000);}
      else if(essais++<40)setTimeout(attendre,250);
    })();
    document.addEventListener('visibilitychange',function(){if(!document.hidden)rafraichir();});
  }
  window.FTBadges={refresh:rafraichir};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);else demarrer();
})();

/* ===== Encadrés bleus d'explication : repliés par défaut, on clique pour lire ===== */
(function(){
  function plier(){
    var st=document.createElement('style');
    st.textContent='.ft-intro.ft-pliable{cursor:pointer;flex-wrap:wrap;align-items:center;margin-bottom:.75rem;padding:13px 18px;background:#e4efdd;border:2px solid #a8c89a;border-left:6px solid #275a0a;color:#1e4708;box-shadow:0 1px 4px rgba(0,0,0,.08)}'
      +'.ft-intro.ft-pliable:hover{background:#d8e8cd}'
      +'.ft-intro.ft-pliable>.ico{display:none}'
      +'.ft-intro.ft-pliable>div.ft-intro-inner{display:none}'
      +'.ft-intro .ft-intro-tete{display:flex;align-items:center;gap:10px;width:100%;font-size:15px;font-weight:700}'
      +'.ft-intro .ft-intro-tete small{font-weight:500;font-size:12px;opacity:.7}'
      +'.ft-intro .ft-intro-tete .ft-intro-fleche{margin-left:auto;font-size:12px;font-weight:700;white-space:nowrap;opacity:.8}'
      +'.ft-intro.ft-pliable .ft-intro-corps{display:none;width:100%;margin-top:10px;cursor:default}'
      +'.ft-intro.ft-pliable.ouvert .ft-intro-corps{display:block}';
    document.head.appendChild(st);
    var boites=document.querySelectorAll('.ft-intro');
    for(var i=0;i<boites.length;i++){
      (function(b){
        if(b.closest('details'))return;
        var inner=null;for(var k=0;k<b.children.length;k++){if(b.children[k].tagName==='DIV'){inner=b.children[k];break;}}
        if(!inner||!inner.firstElementChild||inner.firstElementChild.tagName!=='STRONG')return;
        if(!inner.textContent.trim())return;
        var corps=document.createElement('div');corps.className='ft-intro-corps';
        corps.appendChild(inner);                      // titre + liste d'origine, cachés tant qu'on ne clique pas
        var tete=document.createElement('div');tete.className='ft-intro-tete';
        tete.innerHTML='<span>ℹ️ Comment ça marche ?</span><small>(clique pour ouvrir ou fermer)</small><span class="ft-intro-fleche">▾</span>';
        b.appendChild(tete);b.appendChild(corps);
        b.classList.add('ft-pliable');
        b.setAttribute('role','button');b.setAttribute('tabindex','0');
        var fl=tete.querySelector('.ft-intro-fleche');
        function basculer(){var o=b.classList.toggle('ouvert');fl.textContent=o?'▴':'▾';}
        b.addEventListener('click',function(e){if(corps.contains(e.target)&&e.target.closest('a,button,input,select'))return;basculer();});
        b.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();basculer();}});
      })(boites[i]);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',plier);else plier();
})();
