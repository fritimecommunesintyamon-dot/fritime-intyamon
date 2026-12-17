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
