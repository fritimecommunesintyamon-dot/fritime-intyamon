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
(function(){
  if(window.self!==window.top)return;
  var I=[
    ['Tableau de bord','🏠','fritime_dashboard.html','','Vue d\'ensemble : chiffres clés, prochaines activités et alertes.','accueil dashboard synthese chiffres alertes prochaines'],
    ['Créer ou modifier une activité','🎯','fritime_activites_planning.html','activites','Liste des activités avec toutes leurs infos. Bouton pour en créer une, clic sur une carte pour la modifier.','activite creer nouvelle ajouter modifier fiche titre date lieu places age description photo'],
    ['Informations manquantes d\'une activité','⚠️','fritime_activites_planning.html','activites','Les cartes jaunes listent ce qu\'il reste à compléter avant de pouvoir publier une activité.','manquant obligatoire incomplet publier alerte champs'],
    ['Statut d\'une activité (brouillon, publié, complet, réalisé, annulé)','🔁','fritime_activites_planning.html','activites','Ouvre une activité pour changer son statut. La publication exige tous les champs obligatoires.','statut publier publie brouillon complet realise annule annulation'],
    ['Annulation météo ou nouvelle date','🌧️','fritime_activites_planning.html','activites','Annuler une activité (mauvais temps) et proposer une nouvelle date aux familles. Réservé à la présidence ou via une demande.','meteo pluie annuler annulation nouvelle date report'],
    ['Frais d\'une activité','💰','fritime_activites_planning.html','activites','Dans le formulaire d\'activité : un frais par ligne, avec qui le prend en charge (comité, prestataire, autres).','frais cout materiel logistique prestataire prise en charge participation'],
    ['Responsable d\'une activité et téléphone','👤','fritime_activites_planning.html','activites','Dans la fiche d\'une activité : responsable du jour et son numéro, modifiable.','responsable telephone tel numero contact jour'],
    ['Planning et fiches','📋','fritime_activites_planning.html','planning','Planning des activités en cours et archives, fiches à imprimer ou partager.','planning fiche imprimer archives en cours'],
    ['Calendrier d\'inscriptions','📅','fritime_activites_planning.html','campagnes','Choisir les activités proposées aux familles, fixer la date limite et envoyer le lien d\'inscription.','calendrier campagne envoyer ecole inscription lien formulaire famille envoi'],
    ['Enfants inscrits','👦','fritime_enfants_inscriptions.html','liste','Liste de tous les enfants avec fiches parents, allergies et contacts d\'urgence.','enfant enfants fiche parent allergie urgence photo droit image banni'],
    ['Simulation de sélection','🎲','fritime_enfants_inscriptions.html','selection','Tirer au sort les enfants pour une activité en donnant priorité à ceux qui n\'ont pas encore participé.','selection tirage sort simulation priorite choisir enfants'],
    ['Inscrits et liste d\'attente','⏳','fritime_enfants_inscriptions.html','attente','Voir les inscrits d\'une activité, la liste d\'attente et envoyer les confirmations de participation.','inscrits attente confirmation participation email envoyer'],
    ['Tâches à faire','✅','fritime_taches.html','taches','Les tâches des membres du comité, avec échéances et personnes responsables.','tache taches faire echeance responsable todo'],
    ['Missions de chaque rôle','📋','fritime_taches.html','modeles','Modèles de tâches attribués à chaque rôle du comité.','mission role modele taches comite'],
    ['Membres du comité','👥','fritime_comite.html','','Liste des membres, leurs rôles et responsabilités.','comite membre role responsabilite president vice'],
    ['Accès à l\'application (retirer / donner)','🔑','fritime_comite.html','','Gérer qui peut se connecter. Visible pour la présidence et la vice-présidence.','acces compte droits connexion retirer supprimer mot de passe'],
    ['Sondages','⭐','fritime_sondages.html','','Créer un sondage, l\'envoyer aux familles et lire les réponses.','sondage questionnaire satisfaction reponses enquete avis'],
    ['Contacts','📇','fritime_contacts.html','','Annuaire du comité, des écoles et autres contacts.','contact annuaire telephone email ecole'],
    ['Prestataires','🤝','fritime_contacts.html?f=prestataire','','Fiches des prestataires : tarifs, notes, statut (actif, à contacter, inactif) et évaluations.','prestataire intervenant fournisseur tarif evaluation statut particulier association'],
    ['Budget : vue d\'ensemble','📊','fritime_budget.html','global','Totaux des entrées et des dépenses, solde et report.','budget solde total report'],
    ['Budget : par activité','🎯','fritime_budget.html','activites','Dépenses regroupées par activité, dont les frais du comité repris automatiquement.','budget activite frais depenses par activite'],
    ['Budget : entrées (argent reçu)','⬇️','fritime_budget.html','entrees','Subventions, dons et autres sommes reçues.','entree recette subvention don argent recu'],
    ['Budget : dépenses (argent payé)','⬆️','fritime_budget.html','depenses','Saisir et suivre les dépenses prévues, réelles et réalisées.','depense paiement facture argent paye'],
    ['Idées d\'activités','💡','fritime_idees.html','idees','Proposer des idées, voter et les filtrer.','idee idees proposition vote voter'],
    ['Catégories des activités','🏷️','fritime_idees.html','','Catégories et sous-catégories utilisées dans les activités.','categorie sous categorie theme'],
    ['Prestataires suggérés','🤝','fritime_idees.html','prest','Prestataires proposés par les membres, à contacter plus tard.','suggere suggestion prestataire idee'],
    ['Documents','📁','fritime_documents.html','','Documents du comité rangés par catégorie, avec archives toujours accessibles.','document fichier classeur archive archives'],
    ['Règlement','📜','fritime_documents.html','','Règlement Fri-Time : consultation, impression et envoi.','reglement regles charte imprimer'],
    ['Incidents','⚠️','fritime_incidents.html','','Déclarer et suivre un accident ou un incident survenu pendant une activité.','incident accident rapport blessure probleme'],
    ['Urgences','🚨','fritime_urgences.html','','Numéros et marche à suivre en cas d\'urgence.','urgence secours ambulance 144 117 118 police pompier'],
    ['Demandes à valider','🔄','fritime_modifications.html','demandes','Demandes des membres pour une action réservée à la présidence, à approuver ou refuser.','demande demandes valider approuver refuser autorisation modification'],
    ['Demandes déjà traitées','🔄','fritime_modifications.html','notifications','Historique des demandes acceptées ou refusées.','demande historique traitees decision'],
    ['Télécharger une sauvegarde','💾','','','Télécharge les activités et inscriptions en fichiers CSV, utile hors connexion.','sauvegarde backup csv export telecharger hors ligne']
  ];
  function norm(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  var box,inp,list,btn;
  function url(e){
    if(!e[2])return '';
    var u=e[2];
    if(e[3])u+=(u.indexOf('?')>-1?'&':'?')+'ft_tab='+e[3];
    return u;
  }
  function aller(e){
    if(!e[2]){close();if(window.FTSauvegarde)window.FTSauvegarde();return;}
    location.href=url(e);
  }
  function chercher(){
    var q=norm(inp.value).trim(),mots=q.split(/\s+/).filter(Boolean),res=[];
    I.forEach(function(e){
      var hay=norm(e[0]+' '+e[5]+' '+e[4]),sc=0;
      if(!mots.length){res.push([1,e]);return;}
      var tous=mots.every(function(m){return hay.indexOf(m)>-1;});
      if(!tous)return;
      mots.forEach(function(m){sc+=norm(e[0]).indexOf(m)>-1?3:norm(e[5]).indexOf(m)>-1?2:1;});
      res.push([sc,e]);
    });
    res.sort(function(a,b){return b[0]-a[0];});
    list.innerHTML=res.length?res.map(function(r,i){var e=r[1];
      return '<div class="ft-sr" data-i="'+I.indexOf(e)+'" style="padding:10px 14px;border-bottom:1px solid #f0f0f0;cursor:pointer;display:flex;gap:10px"><span style="font-size:20px">'+e[1]+'</span><span><strong style="font-size:14px;color:#1a1a1a">'+esc(e[0])+'</strong><br><span style="font-size:12px;color:#666">'+esc(e[4])+'</span></span></div>';}).join('')
      :'<div style="padding:18px;color:#888;font-size:13px">Aucun résultat. Essaie un autre mot (ex. « budget », « inscription », « responsable »).</div>';
    Array.prototype.forEach.call(list.querySelectorAll('.ft-sr'),function(d){
      d.onmouseenter=function(){d.style.background='#f5f5f3';};d.onmouseleave=function(){d.style.background='';};
      d.onclick=function(){aller(I[+d.getAttribute('data-i')]);};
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
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
  document.addEventListener('DOMContentLoaded',function(){
    var logo=document.querySelector('.ft-topbar .ft-logo');
    if(logo&&!document.getElementById('ft-search-btn')){
      btn=document.createElement('button');btn.id='ft-search-btn';btn.type='button';btn.title='Rechercher une fonction';btn.setAttribute('aria-label','Rechercher une fonction');
      btn.innerHTML='🔍';btn.style.cssText='background:rgba(255,255,255,.12);border:none;color:#fff;border-radius:8px;padding:6px 10px;font-size:15px;cursor:pointer;margin-left:6px';
      btn.onclick=open;logo.parentNode.insertBefore(btn,logo.nextSibling);
    }
    // Arrivée depuis la recherche : ouvrir directement le bon onglet
    var m=location.search.match(/[?&]ft_tab=([\w-]+)/);
    if(m){
      var t=m[1],n=0;
      var essai=setInterval(function(){
        var b=document.querySelector('[onclick*="\''+t+'\'"]');
        n++;
        if(b&&!/^(DIV|A)$/.test(b.tagName)||b){try{b.click();}catch(e){}clearInterval(essai);}
        else if(n>20)clearInterval(essai);
      },300);
    }
  });
})();
