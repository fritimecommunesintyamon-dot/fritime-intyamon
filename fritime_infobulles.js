/* Fri-Time : infobulles. Au survol (ou appui long sur téléphone), chaque bouton, onglet ou module explique à quoi il sert.
   On n'écrase jamais un titre déjà défini à la main : seuls les éléments sans infobulle sont complétés. */
(function(){
  var D={
    /* Menu des modules */
    'tableau de bord':"Page d'accueil : vue d'ensemble des activités, des inscriptions et des tâches",
    'activités':"Crée et gère les activités : dates, lieux, prestataires, places, statut et suivi",
    'inscriptions':"Gère les inscriptions des enfants aux activités, la sélection et les listes d'attente",
    'enfants':"Fiches des enfants, participations, suspensions et bannissements",
    'comité':"Membres du comité, rôles, accès à l'application et remplaçants",
    'tâches':"Tâches à faire, avec responsable et date limite, et missions de chaque rôle",
    'budget':"Entrées d'argent, dépenses et budget de chaque activité",
    'documents':"Documents du comité classés par catégorie",
    'sondages':"Sondages de satisfaction envoyés aux familles et aux prestataires, et leurs résultats",
    'incidents':"Rapports d'incident survenus pendant les activités et leur suivi",
    'urgences':"Numéros d'urgence à appeler rapidement et rapport d'incident",
    'demandes':"Demandes de modification à traiter par le comité (approuver ou refuser)",
    'exemples de mails':"Aperçu de tous les mails envoyés par l'application, avec la possibilité de modifier leurs textes",
    'catégories idées':"Catégories des activités et banque d'idées d'activités",
    'catégories & idées':"Catégories des activités et banque d'idées d'activités",
    'contacts et prestataires':"Annuaire des contacts (comité, communes, école) et fiches des prestataires",
    'aide':"Explique le fonctionnement de la page où tu te trouves",
    'fritime intyamon':"Retour à la page d'accueil de l'application",
    '☰':"Affiche ou masque le menu des modules",
    /* Boutons génériques */
    'annuler':"Ferme sans rien enregistrer",
    'enregistrer':"Enregistre les modifications",
    'supprimer':"Supprime cet élément (une confirmation peut être demandée)",
    'fermer':"Ferme cette fenêtre",
    'modifier':"Modifie cet élément",
    'ok':"Valide et ferme le message",
    'créer':"Crée l'élément avec les informations saisies",
    'confirmer':"Confirme l'action",
    'ajouter':"Ajoute l'élément saisi à la liste",
    'retirer':"Retire cet élément de la liste",
    'copier':"Copie dans le presse-papiers",
    'copier le lien':"Copie le lien dans le presse-papiers pour le coller dans un mail ou un message",
    'imprimer':"Ouvre la version imprimable",
    'exporter':"Télécharge les données dans un fichier",
    'retour':"Revient à l'écran précédent",
    'voir tout':"Affiche la liste complète",
    'sauvegarder':"Sauvegarde les modifications",
    'se connecter':"Ouvre ta session avec ton identifiant et ton mot de passe",
    /* Activités */
    'nouvelle activité':"Crée une nouvelle activité",
    'nouveau':"Crée un nouvel élément et l'ajoute à la liste",
    'responsable':"Choisit le responsable de l'activité",
    'checklist':"Liste des points à vérifier avant et pendant l'activité",
    'proposer une nouvelle date':"Propose une nouvelle date aux familles inscrites à une activité reportée ou annulée",
    'annulé météo':"Annule l'activité pour cause de mauvais temps et prévient les familles",
    'modifier l\'activité':"Modifie les informations de l'activité",
    'modifier la liste':"Modifie les éléments de cette liste",
    'enregistrer la liste':"Enregistre la liste modifiée",
    'remettre la liste d\'origine':"Remet la liste telle qu'elle était à l'origine",
    'remettre le modèle d\'origine':"Remet le modèle tel qu'il était à l'origine",
    'tout décocher':"Décoche tous les éléments de la liste",
    'ajouter un élément':"Ajoute un élément à la liste",
    'ajouter une étape':"Ajoute une étape au déroulement",
    'ajouter une section':"Ajoute une section",
    'ajouter un frais':"Ajoute un frais à la charge du comité ou d'un tiers",
    'imprimer la check list':"Ouvre la version imprimable de la check-list",
    'imprimer la feuille':"Ouvre la feuille imprimable",
    'marquer comme prêt':"Indique que l'activité est prête pour le jour J",
    'brouillon':"Activité en préparation, pas encore visible pour les familles",
    'publié':"Activité publiée : les familles peuvent s'inscrire",
    'prête jour j':"Activité prête pour le jour J",
    'réalisé':"L'activité a eu lieu",
    'annulé':"L'activité est annulée",
    'republier cette activité nouvelle date':"Recrée l'activité avec une nouvelle date",
    'compléter maintenant':"Ouvre la fiche pour renseigner les informations manquantes",
    'déroulement':"Étapes prévues pendant l'activité",
    'présences':"Feuille des enfants présents, avec leurs contacts d'urgence",
    'voir les détails':"Affiche tous les détails de l'activité",
    'ouvrir la feuille de présences':"Ouvre la liste des enfants à pointer à l'arrivée",
    'ouvrir le formulaire':"Ouvre le formulaire d'inscription public de cette activité",
    'calendrier d\'inscriptions':"Regroupe plusieurs activités dans un calendrier envoyé aux familles et à l'école",
    'nouveau calendrier':"Crée un calendrier regroupant plusieurs activités",
    'confirmer l\'envoi':"Envoie le mail aux destinataires indiqués",
    'confirmer et envoyer les mails':"Confirme l'action et envoie les mails aux familles concernées",
    'confirmer l\'annulation':"Annule l'activité et prévient les familles",
    'envoyer l\'invitation':"Envoie l'invitation par mail",
    'archives':"Affiche les activités archivées",
    'à venir':"Affiche les activités à venir",
    'archiver':"Range l'élément dans les archives",
    'désarchiver':"Sort l'élément des archives",
    'tous présents':"Marque tous les enfants comme présents",
    'présent':"Marque l'enfant comme présent",
    'absent':"Marque l'enfant comme absent",
    /* Inscriptions et enfants */
    'inscrire un enfant':"Inscrit un enfant à l'activité",
    'nouvel enfant':"Crée la fiche d'un nouvel enfant",
    'lancer la sélection':"Lance la sélection automatique selon les critères d'équité",
    'confirmer la sélection':"Valide la sélection : les enfants choisis passent en inscrits",
    'envoyer les confirmations':"Envoie aux familles le mail de confirmation ou de liste d'attente",
    'sélectionner':"Place l'enfant parmi les inscrits",
    'attente':"Place l'enfant en liste d'attente",
    'inscrits':"Enfants retenus pour l'activité",
    'liste d\'attente':"Enfants en attente d'une place",
    'en attente':"Enfants en attente d'une décision",
    'liste':"Enfants en liste d'attente",
    'participation':"Ajoute une participation à cet enfant",
    'valider la participation':"Valide la participation de l'enfant à l'activité",
    'autoriser':"Accepte la demande",
    'refuser':"Refuse la demande",
    'réactiver':"Réactive cet élément",
    'suspendre':"Suspend l'enfant : il ne peut plus s'inscrire pendant la période choisie",
    'confirmer la suspension':"Confirme la suspension et prévient la famille",
    'bannir':"Exclut l'enfant des activités",
    'confirmer le bannissement':"Confirme l'exclusion de l'enfant",
    'bannis':"Enfants exclus des activités",
    'suspendus':"Enfants suspendus",
    'actifs':"Affiche seulement les éléments actifs",
    'inactifs':"Affiche seulement les éléments inactifs",
    'liste des enfants':"Tous les enfants avec leurs informations",
    'sélection par activité':"Voir et gérer la sélection des enfants activité par activité",
    'tous les enfants':"Liste de tous les enfants connus",
    'recalculer':"Recalcule les nombres de participations",
    'inscriptions et sélection':"Gère les inscriptions et lance la sélection",
    'règles et rappels':"Règles de sélection et rappels envoyés aux familles",
    'vue d\'ensemble et impression':"Vue globale des inscriptions, imprimable",
    'ajouter une règle':"Ajoute une règle ou un rappel",
    'ajouter un autre contact d\'urgence':"Ajoute un contact d'urgence supplémentaire",
    'continuer':"Passe à l'étape suivante",
    /* Comité et accès */
    'nouveau membre':"Ajoute un membre au comité",
    'inviter à rejoindre l\'app':"Envoie une invitation pour créer un accès à l'application",
    'remplaçants':"Affiche les remplaçants",
    'whatsapp':"Ouvre WhatsApp pour envoyer le message",
    'envoyer par email':"Envoie par e-mail",
    'tâche rôle':"Ajoute une tâche ou un rôle à ce membre",
    'valider':"Valide la demande",
    'approuver':"Accepte la demande de modification",
    'programmer le retrait':"Programme le retrait de l'accès à une date choisie",
    'retirer l\'accès':"Supprime l'accès de cette personne à l'application",
    'rétablir':"Rétablit l'accès ou l'élément",
    'supprimer définitivement':"Supprime pour toujours, sans retour possible",
    'créer un accès':"Demande la création d'un accès à l'application",
    'mot de passe oublié':"Envoie un lien pour choisir un nouveau mot de passe",
    'envoyer ma demande d\'accès':"Envoie ta demande au comité",
    'envoyer le lien':"Envoie le lien de réinitialisation par mail",
    'retour à la connexion':"Revient à l'écran de connexion",
    /* Tâches */
    'nouvelle tâche':"Crée une nouvelle tâche",
    'nouveau rôle':"Crée un nouveau rôle avec ses missions",
    'créer la tâche':"Enregistre la nouvelle tâche",
    'ajouter le rôle':"Enregistre le nouveau rôle",
    'les tâches à faire':"Liste des tâches avec responsable et date limite",
    'missions de chaque rôle':"Missions attendues pour chaque rôle du comité",
    'actives':"Tâches en cours",
    'assignées':"Tâches qui ont un responsable",
    'non assignées':"Tâches sans responsable",
    'terminées':"Tâches terminées",
    'en cours':"Éléments en cours",
    'mes tâches':"N'affiche que les tâches qui te sont attribuées",
    /* Budget */
    'vue d\'ensemble':"Résumé du budget",
    'par activité':"Budget détaillé de chaque activité",
    'entrées argent reçu':"Argent reçu : subventions, participations, dons",
    'dépenses argent payé':"Argent dépensé par le comité",
    'ajouter une entrée':"Enregistre une somme reçue",
    'ajouter une dépense':"Enregistre une somme dépensée",
    'ajouter une dépense d\'activité':"Enregistre une dépense liée à une activité",
    /* Documents */
    'ajouter un document':"Ajoute un document à la liste",
    'gérer les catégories':"Crée, renomme ou supprime les catégories de documents",
    'ouvrir le document':"Ouvre le document dans un nouvel onglet",
    /* Idées et catégories */
    'nouvelle idée':"Propose une nouvelle idée d'activité",
    'idées d\'activités':"Banque d'idées d'activités proposées par le comité",
    'prestataires suggérés':"Prestataires proposés par le comité, à contacter",
    'suggérer un prestataire':"Propose un prestataire pour une activité",
    'intégrer dans les prestataires':"Ajoute ce prestataire suggéré au module Prestataires",
    'voter':"Ajoute ton vote pour cette idée",
    'télécharger un modèle excel':"Télécharge un fichier modèle à remplir pour importer plusieurs idées",
    'importer':"Importe les lignes du fichier choisi",
    'aperçu':"Montre ce qui sera importé avant de l'enregistrer",
    'banque d\'idées':"Idées d'activités proposées par le comité",
    'catégories':"Catégories d'activités",
    'nouvelle catégorie':"Crée une nouvelle catégorie",
    'en discussion':"Idées en cours de discussion",
    'approuvées':"Idées approuvées par le comité",
    'transformées':"Idées déjà transformées en activité",
    'déjà utilisées':"Idées déjà utilisées pour une activité",
    'avec des votes':"Idées qui ont reçu des votes",
    /* Prestataires et contacts */
    'nouveau prestataire':"Crée la fiche d'un nouveau prestataire",
    'nouveau contact':"Ajoute un contact à l'annuaire",
    'à contacter':"Prestataires pas encore contactés",
    'gratuits':"Prestataires qui interviennent gratuitement",
    'évaluation':"Ajoute une évaluation de ce prestataire",
    'enregistrer l\'évaluation':"Enregistre l'évaluation",
    'voir la page':"Ouvre la page d'informations du prestataire",
    'tous':"Affiche tous les éléments",
    'communes':"Contacts des communes",
    'école':"Contacts de l'école",
    'autres':"Autres contacts",
    'prestataires':"Fiches des prestataires",
    /* Sondages */
    'envoyer le sondage':"Envoie le sondage par mail",
    'voir résultats':"Affiche les réponses reçues",
    'sondages des familles':"Réponses des familles aux sondages",
    'sondages des prestataires':"Réponses des prestataires aux sondages",
    'formulaire des familles':"Questions posées aux familles dans le sondage",
    'formulaire des prestataires':"Questions posées aux prestataires dans le sondage",
    'ajouter une question':"Ajoute une question au sondage",
    'rétablir le formulaire d\'origine':"Remet les questions telles qu'elles étaient à l'origine",
    /* Incidents, urgences */
    'nouveau rapport':"Crée un rapport d'incident",
    'ouverts':"Rapports ouverts",
    'en traitement':"Rapports en cours de traitement",
    'clôturés':"Rapports terminés",
    'critiques':"Rapports de gravité critique",
    'créer un rapport d\'incident':"Ouvre le formulaire de rapport d'incident",
    'ajouter un numéro':"Ajoute un numéro d'urgence à la liste",
    'appeler le 144':"Appelle l'ambulance (144)",
    'appeler le 117':"Appelle la police (117)",
    /* Demandes */
    'nouvelle demande':"Crée une demande de modification",
    'à traiter':"Demandes à accepter ou refuser",
    'déjà traitées':"Demandes déjà acceptées ou refusées",
    'soumettre la demande':"Envoie la demande au comité",
    'confirmer le refus':"Confirme le refus de la demande",
    /* Tableau de bord */
    'gérer les inscriptions':"Va au module Inscriptions",
    'formulaire public':"Ouvre le formulaire d'inscription des familles",
    'rapport d\'incident':"Crée un rapport d'incident",
    'voir le budget':"Va au module Budget",
    'voir le détail des tâches':"Va au module Tâches",
    'toutes les activités en cours':"Affiche toutes les activités en cours",
    'ajouter une période':"Ajoute une période",
    'détail':"Affiche le détail",
    'gérer':"Ouvre le module pour tout gérer",
    'envoyer mon avis':"Envoie tes réponses au comité",
    'envoyer mon retour':"Envoie tes réponses au comité",
    'appeler le 144':"Appelle l'ambulance (144)",
    'appeler le 117':"Appelle la police (117)",
    'contacts':"Annuaire des contacts : comité, prestataires, communes, école",
    'retour à l\'application':"Revient à l'application",
    'enregistrer pour les vrais envois':"Enregistre tes modifications : elles seront utilisées pour les prochains envois de ce mail",
    'idées':"Idées d'activités proposées par le comité",
    'assignée':"Tâche qui a un responsable",
    'non assignée':"Tâche sans responsable",
    'terminée':"Marque la tâche comme terminée",
    '112urgences':"Numéro d'urgence général",
    '144ambulance':"Numéro de l'ambulance",
    '117police':"Numéro de la police",
    '118pompiers':"Numéro des pompiers",
    '1414rega':"Numéro de la Rega (secours aérien)",
    '145toxicocentre':"Numéro du Centre suisse d'information toxicologique"
  };
  var SYM={'☰':"Affiche ou masque le menu des modules",'✕':"Ferme",'×':"Ferme",'✖':"Ferme",'✎':"Modifie",'↑':"Monte d'un cran",'▲':"Monte d'un cran",'↓':"Descend d'un cran",'▼':"Descend d'un cran",'🗑':"Supprime",'👁':"Affiche ou masque le mot de passe"};
  function norm(s){
    s=String(s||'').toLowerCase().replace(/&amp;/g,'&').replace(/\\/g,'');
    s=s.replace(/[^a-zà-ÿ0-9&'\u2019 ]+/g,' ').replace(/\u2019/g,"'").replace(/\s+\d{1,2}\s*$/,'').replace(/\s+/g,' ').trim();
    return s;
  }
  var SEL='button,a[href],[onclick],[role="tab"],[role="button"],summary,input[type="button"],input[type="submit"],.tab,.filter-btn,.filter-tab,.tab-btn,.module-tab,.ft-onglet,.cat-item,.btn,.ft-menu-btn';
  var TABS='tab,filter-btn,filter-tab,tab-btn,module-tab,ft-onglet,cat-item,mod-tab,sub-tab,pill,chip,seg';
  function propre(t){return String(t||'').replace(/&amp;/g,'&').replace(/^[^A-Za-zÀ-ÿ0-9]+/,'').replace(/\s+\d{1,3}\s*$/,'').replace(/\s+/g,' ').trim();}
  // Explication de secours quand le libellé n'est pas dans le dictionnaire : on la déduit du mot d'action du libellé et de la fonction appelée
  function devine(el,label){
    var lab=propre(label),l=lab.toLowerCase();
    var h=((el.getAttribute('onclick')||'')+' '+(el.getAttribute('href')||'')).toLowerCase();
    var cl=' '+String(el.className||'').toLowerCase().replace(/\s+/g,' ')+' ';
    var est=function(re){return re.test(l)||re.test(h);};
    if(!lab&&!h)return '';
    if(/^tel:/.test(el.getAttribute('href')||''))return 'Appelle ce numéro';
    if(/^mailto:/.test(el.getAttribute('href')||''))return 'Écrit un e-mail à cette adresse';
    if(/^(supprimer|effacer|retirer)|delete|supprim|remove/.test(l)||(!l&&/delete|supprim|remove/.test(h)))return 'Supprime cet élément (une confirmation peut être demandée)';
    if(/^(modifier|éditer|editer|changer)|\bedit|modif/.test(l)||(!l&&/edit|modif/.test(h)))return 'Modifie cet élément';
    if(/^(imprimer|print)|print|imprim/.test(l)||(!l&&/print|imprim/.test(h)))return 'Ouvre la version imprimable';
    if(/^(exporter|télécharger|telecharger|export)|export|download|telecharg/.test(l))return 'Télécharge les données dans un fichier';
    if(/^(envoyer|relancer)|^(send)|\benvoy|sendmail|send/.test(l)||(!l&&/send|envoi|mail/.test(h)))return /^envoyer/i.test(lab)?lab.replace(/^envoyer/i,'Envoie'):(lab?'Envoie : '+lab:'Envoie le message');
    if(/^(enregistrer|sauvegarder|valider|confirmer|appliquer)|save|valid|confirm/.test(l)||(!l&&/save|valid|confirm/.test(h)))return 'Valide et enregistre';
    if(/^(annuler|fermer|retour|quitter|close|cancel)|close|cancel|fermer/.test(l)||(!l&&/close|cancel|fermer/.test(h)))return 'Ferme ou revient en arrière sans enregistrer';
    if(/^(\+|ajouter|nouveau|nouvelle|créer|creer|inscrire|add|new)/i.test(String(label||'').trim())||/^(ajouter|nouveau|nouvelle|créer|creer|inscrire)/.test(l)||(!l&&/add|create|new|ajout|nouve/.test(h)))return lab?'Ajoute ou crée : '+lab.replace(/^(ajouter|nouveau|nouvelle|créer|inscrire)\s*/i,''):'Ajoute ou crée un élément';
    if(/^(voir|afficher|ouvrir|consulter|détail|detail|gérer|gerer|aperçu|apercu)/.test(l))return 'Ouvre : '+lab.replace(/^(voir|afficher|ouvrir|consulter)\s*/i,'');
    if(/^(copier|copy)|copy|clipboard/.test(l+h))return 'Copie dans le presse-papiers';
    if(/archiv/.test(l))return 'Range ou sort cet élément des archives';
    var tab=(' '+TABS.split(',').join(' ')+' ').split(' ').some(function(c){return c&&cl.indexOf(' '+c+' ')>=0;})||el.getAttribute('role')==='tab';
    if(tab&&lab)return 'Affiche la section « '+lab+' »';
    if(el.tagName==='A'&&lab&&el.getAttribute('href')&&el.getAttribute('href').charAt(0)!=='#'&&!/^javascript/i.test(el.getAttribute('href')))return 'Ouvre la page « '+lab+' »';
    if(/show|toggle|filter|set(tab|filter|view)|switch|goto|ouvr|open|view|render/.test(h)&&lab)return 'Affiche : '+lab;
    return '';
  }
  function pose(el){
    if(!el||el.nodeType!==1||el.hasAttribute('title')||el.hasAttribute('data-nt'))return;
    if(el.tagName==='INPUT'&&el.type!=='button'&&el.type!=='submit')return;
    var t=(el.getAttribute('aria-label')||el.value&&el.tagName==='INPUT'&&el.value||el.textContent||'');
    var raw=t.replace(/\s+/g,'');
    if(SYM.hasOwnProperty(raw)){el.setAttribute('title',SYM[raw]);return;}
    var k=norm(t);
    if(k&&t.length<=70&&D.hasOwnProperty(k)){el.setAttribute('title',D[k]);return;}
    // Cartes et grandes zones cliquables (texte long) : on n'invente rien
    if(t.trim().length>45||el.children.length>6)return;
    var g=devine(el,t.trim());
    if(g)el.setAttribute('title',g);
  }
  function scan(r){
    if(!r||!r.querySelectorAll)return;
    if(r.matches&&r.matches(SEL))pose(r);
    var l=r.querySelectorAll(SEL);
    for(var i=0;i<l.length;i++)pose(l[i]);
  }
  function go(){
    scan(document);
    if(window.MutationObserver){
      var t=null,pend=[];
      new MutationObserver(function(ms){
        ms.forEach(function(m){for(var i=0;i<m.addedNodes.length;i++)if(m.addedNodes[i].nodeType===1)pend.push(m.addedNodes[i]);});
        if(t)return;
        t=setTimeout(function(){t=null;var p=pend;pend=[];p.forEach(scan);},150);
      }).observe(document.body,{childList:true,subtree:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
