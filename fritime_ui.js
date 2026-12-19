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
