/* Moteur commun des formulaires de sondage (familles et prestataires).
   Utilisé par fritime_sondage_parent.html, fritime_sondage_prestataire.html et le module Sondages (éditeur + résultats).
   Les questions sont stockées dans la table parametres, clé « sondage_formulaires » ({parent:[...], prest:[...]}).
   Sans réglage enregistré, le formulaire d'origine est utilisé. */
(function(){
var SMILEYS=['😞','😕','😐','🙂','😄'];
var SMILEY_LABELS=['Décevant','Moyen','Correct','Bien','Excellent'];
var TYPES=[
  {k:'smileys',l:'😊 Échelle de contentement (smileys)'},
  {k:'etoiles',l:'⭐ Note de 1 à 5 étoiles'},
  {k:'choix',l:'🔘 Choix unique'},
  {k:'cases',l:'☑️ Cases à cocher (plusieurs réponses)'},
  {k:'liste',l:'▾ Liste déroulante'},
  {k:'ouinon',l:'👍 Oui / Non'},
  {k:'texte',l:'✏️ Réponse courte'},
  {k:'paragraphe',l:'📝 Réponse longue'},
  {k:'titre',l:'🔖 Titre de section (sans réponse)'}
];
var CLE_TYPE={note:'smileys',note_info:'smileys',note_orga:'smileys',note_inscription:'smileys',note_prix:'smileys',organisation:'smileys',lieu:'smileys',enfants:'smileys',communication:'smileys',global:'smileys',refaire:'choix',comment:'paragraphe'};
var REFAIRE_OPT={parent:['👍 Oui !','🤔 Peut-être','👎 Non'],prest:['👍 Oui','🤔 Peut-être','👎 Non']};
// une question d'origine range sa réponse dans sa colonne tant que son type (et ses réponses pour « refaire ») n'ont pas changé ; sinon dans les réponses supplémentaires
function colonneOk(q){
  if(!q.cle||!CLE_TYPE[q.cle])return false;
  if(CLE_TYPE[q.cle]==='smileys'){if(q.type!=='smileys'&&q.type!=='etoiles')return false;}else if(CLE_TYPE[q.cle]!==q.type)return false;
  if(q.cle==='refaire'){var o=q.options||[];return o.length===3&&(REFAIRE_OPT.parent.every(function(x,i){return o[i]===x;})||REFAIRE_OPT.prest.every(function(x,i){return o[i]===x;}));}
  return true;
}
function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

function defaut(groupe){
  if(groupe==='prest'){
    var s=function(id,t,cle){return {id:id,type:'smileys',texte:t,requis:true,cle:cle,options:[]};};
    return [
      s('r_organisation',"Organisation et préparation avec le comité",'organisation'),
      s('r_lieu',"Lieu et matériel mis à disposition",'lieu'),
      s('r_enfants',"Accueil et comportement des enfants",'enfants'),
      s('r_communication',"Communication avec le comité Fri-Time",'communication'),
      s('r_global',"Appréciation générale de l'expérience",'global'),
      {id:'r_refaire',type:'choix',texte:"Souhaiteriez-vous renouveler la collaboration ?",requis:true,cle:'refaire',options:['👍 Oui','🤔 Peut-être','👎 Non'],vals:['oui','peutetre','non']},
      {id:'r_comment',type:'paragraphe',texte:"Un commentaire ou une suggestion ?",requis:false,cle:'comment',options:[]}
    ];
  }
  var o=function(id,t,cle,extra){var q={id:id,type:'smileys',texte:t,requis:false,cle:cle,options:[]};for(var k in (extra||{}))q[k]=extra[k];return q;};
  return [
    {id:'p_titre1',type:'titre',texte:'Pour votre enfant',options:[]},
    {id:'p_note',type:'smileys',texte:"Comment s'est passée la journée pour votre enfant ?",requis:true,cle:'note',options:[]},
    {id:'p_refaire',type:'choix',texte:"Votre enfant aimerait-il refaire cette activité ?",requis:true,cle:'refaire',options:['👍 Oui !','🤔 Peut-être','👎 Non'],vals:['oui','peutetre','non']},
    {id:'p_titre2',type:'titre',texte:'Pour vous (facultatif)',options:[]},
    o('p_info',"Les informations reçues avant l'activité étaient-elles claires ?",'note_info'),
    o('p_orga',"Comment était l'organisation le jour J (accueil, arrivée, départ) ?",'note_orga'),
    o('p_insc',"L'inscription (formulaire, confirmation) était-elle simple ?",'note_inscription'),
    o('p_prix',"La participation financière demandée vous a-t-elle semblé correcte ?",'note_prix',{siPayante:true}),
    {id:'p_comment',type:'paragraphe',texte:"Un mot pour nous ?",requis:false,cle:'comment',options:[]}
  ];
}

// reprend les textes de l'ancien éditeur (clé sondage_textes) : un texte vide masquait une question facultative
function appliquerAnciensTextes(qs,groupe,t){
  if(!t||typeof t!=='object')return qs;
  var map=groupe==='prest'
    ?{organisation:'r_organisation',lieu:'r_lieu',enfants:'r_enfants',communication:'r_communication',global:'r_global'}
    :{q_enfant:'p_note',q_refaire:'p_refaire',q_info:'p_info',q_orga:'p_orga',q_insc:'p_insc',q_prix:'p_prix',q_comment:'p_comment'};
  var out=[];
  qs.forEach(function(q){
    var cle=null;for(var k in map){if(map[k]===q.id)cle=k;}
    if(cle&&t[cle]!=null){var v=String(t[cle]).trim();if(!v){if(!q.requis)return;}else q.texte=v;}
    out.push(q);
  });
  return out;
}

function nettoyer(qs){
  if(!Array.isArray(qs))return null;
  var ok=qs.filter(function(q){return q&&typeof q==='object'&&TYPES.some(function(t){return t.k===q.type;});}).map(function(q,i){
    return {id:String(q.id||('q_'+Date.now()+'_'+i)),type:q.type,texte:String(q.texte||''),requis:!!q.requis,cle:q.cle?String(q.cle):'',
      options:Array.isArray(q.options)?q.options.map(String):[],vals:Array.isArray(q.vals)?q.vals.map(String):null,siPayante:!!q.siPayante};
  });
  return ok;
}

async function charger(groupe,url,hdr){
  var d=defaut(groupe);
  try{
    var r=await fetch(url+'/rest/v1/parametres?cle=in.(sondage_formulaires,sondage_textes)&select=cle,valeur',{headers:hdr});
    var j=await r.json();
    if(!Array.isArray(j))return d;
    var forms=null,textes=null;
    j.forEach(function(x){
      var v=x.valeur;try{if(typeof v==='string')v=JSON.parse(v);}catch(e){v=null;}
      if(x.cle==='sondage_formulaires')forms=v;
      if(x.cle==='sondage_textes')textes=v;
    });
    if(forms&&Array.isArray(forms[groupe])){var n=nettoyer(forms[groupe]);if(n)return n;}
    if(textes)return appliquerAnciensTextes(d,groupe,textes[groupe]);
  }catch(e){console.warn('Formulaire sondage:',e);}
  return d;
}

var cssPose=false;
function poserCss(){
  if(cssPose)return;cssPose=true;
  var st=document.createElement('style');
  st.textContent='.sf-t{font-size:12px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.06em;margin:1.5rem 0 .75rem;text-align:center;border-top:1px solid #eee;padding-top:1rem}.sf-t:first-child{border-top:none;margin-top:0;padding-top:0}'+
  '.sf-q{margin-bottom:1.4rem;text-align:left}.sf-l{font-size:14px;font-weight:600;margin-bottom:8px;color:#222;text-align:center;line-height:1.4}.sf-l i{color:#a32d2d;font-style:normal}'+
  '.sf-sm{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}.sf-sm .sf-b{width:52px;height:52px;border-radius:50%;border:2.5px solid #eee;background:#fff;font-size:26px;cursor:pointer;transition:all .12s;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;font-family:inherit}.sf-sm .sf-b:hover{transform:scale(1.1);border-color:#ccc}.sf-sm .sf-b.on{border-color:#275a0a;background:#eaf3de;transform:scale(1.12)}'+
  '.sf-lab{display:flex;justify-content:space-between;font-size:10px;color:#aaa;margin:4px 4px 0}'+
  '.sf-et{display:flex;justify-content:center;gap:4px}.sf-et .sf-b{background:none;border:none;font-size:38px;line-height:1;color:#ddd;cursor:pointer;padding:0 2px;font-family:inherit}.sf-et .sf-b.on{color:#EF9F27}'+
  '.sf-ch{display:flex;flex-direction:column;gap:8px}.sf-ch .sf-b,.sf-ca{padding:11px 14px;border:2px solid #eee;border-radius:10px;background:#fff;font-size:14px;cursor:pointer;text-align:left;font-family:inherit;display:flex;align-items:center;gap:10px}.sf-ch .sf-b.on{border-color:#275a0a;background:#eaf3de;font-weight:600}.sf-ca.on{border-color:#275a0a;background:#eaf3de}.sf-ca input{width:18px;height:18px;accent-color:#275a0a}'+
  '.sf-in{width:100%;padding:11px 12px;border:1.5px solid #e4e4e0;border-radius:10px;font-size:14px;font-family:inherit;background:#fff}.sf-in:focus{outline:none;border-color:#275a0a}';
  document.head.appendChild(st);
}

function creer(box,qs,opts){
  poserCss();opts=opts||{};
  qs=qs.map(function(q){return q.type==='ouinon'?Object.assign({},q,{type:'choix',options:['👍 Oui','👎 Non'],vals:['Oui','Non']}):q;});
  var rep={};
  var vis=function(){return qs.filter(function(q){return !(q.siPayante&&opts.payante===false);});};
  function valOpt(q,i){return q.vals&&q.vals.length===q.options.length?q.vals[i]:q.options[i];}
  box.innerHTML=vis().map(function(q){
    if(q.type==='titre')return '<div class="sf-t">'+esc(q.texte)+'</div>';
    var h='<div class="sf-q" data-id="'+esc(q.id)+'"><div class="sf-l">'+esc(q.texte)+(q.requis?' <i>*</i>':'')+'</div>';
    if(q.type==='smileys'){h+='<div class="sf-sm">'+SMILEYS.map(function(e,i){return '<button type="button" class="sf-b" data-v="'+(i+1)+'" title="'+SMILEY_LABELS[i]+'">'+e+'</button>';}).join('')+'</div><div class="sf-lab"><span>'+SMILEY_LABELS[0]+'</span><span>'+SMILEY_LABELS[4]+'</span></div>';}
    else if(q.type==='etoiles'){h+='<div class="sf-et">'+[1,2,3,4,5].map(function(n){return '<button type="button" class="sf-b" data-v="'+n+'" title="'+n+' / 5">★</button>';}).join('')+'</div>';}
    else if(q.type==='choix'){h+='<div class="sf-ch">'+q.options.map(function(o,i){return '<button type="button" class="sf-b" data-i="'+i+'">'+esc(o)+'</button>';}).join('')+'</div>';}
    else if(q.type==='cases'){h+='<div class="sf-ch">'+q.options.map(function(o,i){return '<label class="sf-ca"><input type="checkbox" data-i="'+i+'"> <span>'+esc(o)+'</span></label>';}).join('')+'</div>';}
    else if(q.type==='liste'){h+='<select class="sf-in" data-sel="1"><option value="">Choisir…</option>'+q.options.map(function(o,i){return '<option value="'+i+'">'+esc(o)+'</option>';}).join('')+'</select>';}
    else if(q.type==='texte'){h+='<input class="sf-in" data-txt="1" type="text" maxlength="300">';}
    else if(q.type==='paragraphe'){h+='<textarea class="sf-in" data-txt="1" rows="3" style="resize:none"></textarea>';}
    return h+'</div>';
  }).join('');
  function q_(el){var d=el.closest('.sf-q');if(!d)return null;var id=d.getAttribute('data-id');return {q:qs.filter(function(x){return x.id===id;})[0],d:d};}
  function change(){if(opts.onChange)opts.onChange();}
  box.addEventListener('click',function(ev){
    var b=ev.target.closest('.sf-b');if(!b)return;var c=q_(b);if(!c||!c.q)return;var q=c.q;
    if(q.type==='smileys'||q.type==='etoiles'){
      var n=parseInt(b.getAttribute('data-v'),10);rep[q.id]=rep[q.id]===n?null:n;
      [].forEach.call(c.d.querySelectorAll('.sf-b'),function(x){var v=parseInt(x.getAttribute('data-v'),10);x.classList.toggle('on',q.type==='etoiles'?(rep[q.id]!=null&&v<=rep[q.id]):v===rep[q.id]);});
      change();
    }else if(q.type==='choix'){
      var i=parseInt(b.getAttribute('data-i'),10),v=valOpt(q,i);rep[q.id]=rep[q.id]===v?null:v;
      [].forEach.call(c.d.querySelectorAll('.sf-b'),function(x){x.classList.toggle('on',valOpt(q,parseInt(x.getAttribute('data-i'),10))===rep[q.id]);});
      change();
    }
  });
  box.addEventListener('change',function(ev){
    var el=ev.target,c=q_(el);if(!c||!c.q)return;var q=c.q;
    if(q.type==='cases'){
      rep[q.id]=[].filter.call(c.d.querySelectorAll('input[type=checkbox]'),function(x){return x.checked;}).map(function(x){return q.options[parseInt(x.getAttribute('data-i'),10)];});
      [].forEach.call(c.d.querySelectorAll('.sf-ca'),function(l){l.classList.toggle('on',l.querySelector('input').checked);});
      change();
    }else if(q.type==='liste'){rep[q.id]=el.value===''?null:q.options[parseInt(el.value,10)];change();}
  });
  box.addEventListener('input',function(ev){
    var el=ev.target,c=q_(el);if(!c||!c.q||!el.getAttribute('data-txt'))return;
    rep[c.q.id]=el.value.trim();change();
  });
  function rempli(q){var v=rep[q.id];return v!=null&&v!==''&&!(Array.isArray(v)&&!v.length);}
  return {
    pret:function(){return vis().every(function(q){return q.type==='titre'||!q.requis||rempli(q);});},
    avance:function(){var l=vis().filter(function(q){return q.type!=='titre';});if(!l.length)return 0;return Math.round(l.filter(rempli).length/l.length*100);},
    // cols : réponses rangées dans les colonnes d'origine ; extra : les autres questions (enregistrées en texte JSON)
    corps:function(){
      var cols={},extra={};
      vis().forEach(function(q){
        if(q.type==='titre'||!rempli(q))return;
        if(colonneOk(q))cols[q.cle]=rep[q.id];
        else extra[q.id]={q:q.texte,t:q.type,r:rep[q.id]};
      });
      return {cols:cols,extra:extra};
    }
  };
}

// affichage d'une réponse d'une question personnalisée (module Sondages, résultats)
function afficher(e){
  if(!e)return '';var r=e.r;
  if(e.t==='smileys')return SMILEYS[(parseInt(r,10)||1)-1]||'';
  if(e.t==='etoiles'){var n=parseInt(r,10)||0;return '★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n)+' ('+n+'/5)';}
  if(Array.isArray(r))return r.join(', ');
  return String(r);
}

window.SondageForm={colonneOk:colonneOk,anciens:appliquerAnciensTextes,TYPES:TYPES,SMILEYS:SMILEYS,defaut:defaut,charger:charger,creer:creer,nettoyer:nettoyer,afficher:afficher};
})();
