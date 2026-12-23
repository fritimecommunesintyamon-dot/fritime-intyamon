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

module.exports = { habillerEntete };
