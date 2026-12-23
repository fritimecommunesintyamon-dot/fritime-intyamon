/* Mise en page du mail « calendrier envoyé à Fri-Time » et du budget (partagé avec la page Exemples de mails).
   Dépend de esc(), fd() et fraisDe() définis par la page qui l'utilise. */
function campBudgetDonnees(acts){
  var totCom=0,totAutres=0;
  var lignes=acts.map(function(a){
    var l=fraisDe(a);
    var com=l.filter(function(f){return f.par==='comite';});
    var aut=l.filter(function(f){return f.par!=='comite';});
    var tc=com.reduce(function(s,f){return s+(Number(f.montant)||0);},0);
    var ta=aut.reduce(function(s,f){return s+(Number(f.montant)||0);},0);
    totCom+=tc;totAutres+=ta;
    return {a:a,com:com,total:tc,autres:ta};
  });
  return {lignes:lignes,total:totCom,autres:totAutres};
}

function campBudgetHtml(acts,mail){
  var d=campBudgetDonnees(acts);var Tx=function(k,dft,v){return FriBrevo.T(k,dft,v||{});};
  var chf=function(n){return (Math.round(n*100)/100).toFixed(2).replace(/\.00$/,'');};
  var fs=mail?'14px':'11pt',fp=mail?'12px':'9.5pt';
  var F='font-family:Arial,Helvetica,sans-serif;';
  var rows=d.lignes.map(function(x,k){
    var det=x.com.length?x.com.map(function(f){return '<div style="margin-top:2px">'+esc(f.lib||'Frais')+' <span style="color:#888">· '+chf(Number(f.montant)||0)+' CHF</span></div>';}).join(''):'<div style="color:#aaa;margin-top:2px">'+Tx('fritime_cal.aucun_frais','Aucun frais pour le comité')+'</div>';
    return '<tr><td style="'+F+'padding:12px 4px 12px 0;border-bottom:1px solid #e8e5dc;vertical-align:top;font-size:'+fs+';color:#222"><div style="font-weight:700">'+esc(x.a.nom)+'</div>'+(x.a.date?'<div style="font-size:'+fp+';color:#888">'+fd(x.a.date)+'</div>':'')+'</td>'
      +'<td style="'+F+'padding:12px 8px;border-bottom:1px solid #e8e5dc;vertical-align:top;font-size:'+fp+';color:#444">'+det+'</td>'
      +'<td style="'+F+'padding:12px 0 12px 4px;border-bottom:1px solid #e8e5dc;vertical-align:top;text-align:right;white-space:nowrap;font-size:'+fs+';font-weight:700;color:'+(x.total>0?'#222':'#bbb')+'">'+(x.total>0?chf(x.total)+' CHF':'—')+'</td></tr>';
  }).join('');
  var head='<tr><td style="'+F+'padding:0 4px 6px 0;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#999;border-bottom:2px solid #275a0a">'+Tx('fritime_cal.col_activite','Activité')+'</td><td style="'+F+'padding:0 8px 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#999;border-bottom:2px solid #275a0a">'+Tx('fritime_cal.col_frais','Frais du comité')+'</td><td style="'+F+'padding:0 0 6px 4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#999;border-bottom:2px solid #275a0a;text-align:right">'+Tx('fritime_cal.col_total','Total')+'</td></tr>';
  var tot='<table role="presentation" style="border-collapse:collapse;width:100%;margin-top:14px"><tr><td style="'+F+'background:#fdf3e1;border:2px solid #EF9F27;border-radius:10px;padding:14px 16px;font-size:'+fs+';font-weight:700;color:#5a3b00">'+Tx('fritime_cal.total_comite','Total à la charge du comité')+'</td><td style="'+F+'background:#fdf3e1;border:2px solid #EF9F27;border-left:0;border-radius:10px;padding:14px 16px;text-align:right;white-space:nowrap;font-size:'+(mail?'22px':'16pt')+';font-weight:800;color:#5a3b00">'+chf(d.total)+' CHF</td></tr></table>';
  var note=d.autres>0?'<div style="'+F+'font-size:'+fp+';color:#888;margin-top:8px">'+Tx('fritime_cal.non_compte','Non compté : {montant} CHF de frais pris en charge par le prestataire ou par d\'autres.',{montant:chf(d.autres)})+'</div>':'';
  return '<table role="presentation" class="budtab" style="border-collapse:collapse;width:100%">'+head+rows+'</table>'+tot+note;
}

function campMailCorps(r,msgTexte){
  var c=r.c,JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],MOIS=['JAN','FÉV','MARS','AVR','MAI','JUIN','JUIL','AOÛT','SEPT','OCT','NOV','DÉC'];
  var F='font-family:Arial,Helvetica,sans-serif;';
  var hh=function(h){return h?String(h).slice(0,5).replace(':','h'):'';};
  var lignes=r.acts.map(function(a){
    var x=a.date?new Date(String(a.date).slice(0,10)+'T12:00:00'):null;if(x&&isNaN(x))x=null;
    var hor=hh(a.heureDebut)&&hh(a.heureFin)?hh(a.heureDebut)+' à '+hh(a.heureFin):hh(a.heureDebut);
    return '<tr><td style="'+F+'width:64px;padding:12px 12px 12px 0;border-bottom:1px solid #e8e5dc;vertical-align:top"><table role="presentation" style="border-collapse:collapse;width:56px"><tr><td style="'+F+'background:#275a0a;color:#fff;text-align:center;border-radius:8px;padding:6px 0"><div style="font-size:20px;font-weight:800;line-height:1.1">'+(x?x.getDate():'?')+'</div><div style="font-size:10px;letter-spacing:.08em;color:#f6c25b;font-weight:700">'+(x?MOIS[x.getMonth()]:'')+'</div></td></tr></table></td>'
      +'<td style="'+F+'padding:12px 0;border-bottom:1px solid #e8e5dc;vertical-align:top;font-size:14px;color:#222"><div style="font-weight:700;font-size:15px">'+esc(a.nom)+'</div>'
      +'<div style="color:#791f1f;font-weight:700;font-size:13px;margin-top:2px">'+esc((x?JOURS[x.getDay()]+' '+fd(a.date):'')+(hor?' · '+hor:''))+'</div>'
      +(a.lieu?'<div style="color:#666;font-size:13px;margin-top:2px">📍 '+esc(a.lieu)+'</div>':'')+'</td></tr>';
  }).join('');
  var msg=esc(msgTexte||'').replace(/\n/g,'<br>');
  var dl=c.deadline?String(c.deadline).slice(0,10):'';
  var titreSec=function(t){return '<div style="'+F+'font-size:12px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;color:#EF9F27;margin:26px 0 8px">'+t+'</div>';};
  return '<div style="background:#f5f5f3;padding:20px 8px"><table role="presentation" style="border-collapse:collapse;width:100%;max-width:640px;margin:0 auto;background:#fff;border-radius:12px">'
    +'<tr><td style="'+F+'background:#1a1a1a;padding:24px 28px;text-align:center;border-radius:12px 12px 0 0"><div style="font-size:20px;font-weight:700;color:#fff"><img src="https://fritime-intyamon-1t2w.vercel.app/logo-fritime-small.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">Fri-Time Intyamon</div></td></tr>'
    +'<tr><td style="'+F+'background:#fff;padding:8px 26px 26px;font-size:14px;line-height:1.6;color:#222">'
    +(c.theme?'<div style="margin-top:16px"><span style="background:#EF9F27;color:#1a1a1a;font-size:12px;font-weight:700;border-radius:20px;padding:3px 12px">'+FriBrevo.T('fritime_cal.theme','Thème : {theme}',{theme:c.theme})+'</span></div>':'')
    +(c.periode?'<div style="font-size:14px;color:#555;margin-top:8px">'+esc(c.periode)+'</div>':'')
    +(msg?'<p style="margin:16px 0 0">'+msg+'</p>':'')
    +(dl?'<div style="margin-top:16px;background:#fcebeb;border-left:4px solid #791f1f;color:#791f1f;font-weight:700;padding:10px 14px;border-radius:6px">'+FriBrevo.T('fritime_cal.deadline','Inscriptions des familles jusqu\'au {date}',{date:fd(dl)})+'</div>':'')
    +titreSec(FriBrevo.T('fritime_cal.titre_activites','Activités du calendrier',{}))+'<table role="presentation" style="border-collapse:collapse;width:100%">'+lignes+'</table>'
    +titreSec(FriBrevo.T('fritime_cal.titre_budget','Budget : frais à la charge du comité',{}))+campBudgetHtml(r.acts,true)
    +'<div style="font-size:12px;color:#888;margin-top:22px;padding-top:12px;border-top:1px solid #e8e5dc">'+FriBrevo.T('fritime_cal.pied','La version imprimable est jointe à ce mail, avec le budget en dernière page. Ouvre le fichier dans ton navigateur, puis « Imprimer » ou « Enregistrer en PDF ».',{})+'</div>'
    +'</td></tr></table></div>';
}

