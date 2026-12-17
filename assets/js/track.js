// Oscar Garage – Google Ads dönüşüm takibi
// Google Ads'ten gelen dönüşüm etiketlerini ('AW-XXXXXXXXX/xxxxxxxx') aşağıya yazın.
(function(){
  var ETIKET={whatsapp:'AW-18639366602/lvq9CMHNiM4dEMrT-LdF',telefon:'AW-18639366602/lvq9CMHNiM4dEMrT-LdF',randevu:'AW-18639366602/lvq9CMHNiM4dEMrT-LdF'};
  var OLAY={whatsapp:'whatsapp_tiklama',telefon:'telefon_tiklama',randevu:'randevu_formu'};
  function gonder(tur){
    try{
      if(typeof window.gtag!=='function')return;
      window.gtag('event',OLAY[tur],{event_category:'iletisim'});
      if(ETIKET[tur])window.gtag('event','conversion',{send_to:ETIKET[tur]});
    }catch(e){}
  }
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;
    var h=a.getAttribute('href')||'';
    if(h.indexOf('https://wa.me/')===0){
      var t='';try{t=new URL(a.href).searchParams.get('text')||''}catch(_){}
      gonder(/^Merhaba, randevu/.test(t)?'randevu':'whatsapp');
    }else if(h.indexOf('tel:')===0){gonder('telefon')}
  },true);
})();
