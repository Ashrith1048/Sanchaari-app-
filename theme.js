(function(){
'use strict';
/* Minimal palette: white, near-black, two greys, one coral accent. */
var M={
 light:{bg:'#FFFFFF',bg2:'#FAFAFA',card:'#FFFFFF',card2:'#F4F4F5',line:'#EBEBEB',line2:'#DBDBDB',ink:'#111111',muted:'#5F6368',dim:'#8E8E93',gold:'#D9643A',gold2:'#E3774E',goldInk:'#FFFFFF',saffron:'#D9643A',green:'#1F7A4D',teal:'#1F7A4D',red:'#D93025'},
 dark:{bg:'#000000',bg2:'#0A0A0A',card:'#121212',card2:'#1C1C1E',line:'#262626',line2:'#363636',ink:'#F5F5F5',muted:'#A8A8A8',dim:'#737373',gold:'#EC8559',gold2:'#F09A74',goldInk:'#111111',saffron:'#EC8559',green:'#3DBE7A',teal:'#3DBE7A',red:'#FF6B5E'}
};
var KEY='sc-mode';
function rgba(h,a){h=h.replace('#','');return 'rgba('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+','+a+')'}
function cur(){var k;try{k=localStorage.getItem(KEY)}catch(e){}return k==='dark'?'dark':'light'}
var SP='M24.13 38C30.81 38 34.89 34.78 34.89 29.55C34.89 25.47 32.32 23.09 26.53 21.87L23.93 21.31C20.6 20.58 19.25 19.65 19.25 17.97C19.25 15.99 21.2 14.61 23.96 14.61C26.88 14.61 28.79 16.19 28.99 18.76H34.23C34.07 13.3 30.19 10 23.95 10C17.77 10 13.64 13.31 13.64 18.25C13.64 22.12 16.24 24.62 21.62 25.78L24.47 26.4C27.91 27.15 29.33 28.17 29.33 29.92C29.33 32.03 27.28 33.39 24.16 33.39C20.69 33.39 18.59 31.65 18.52 28.66H13.11C13.11 34.56 17.17 38 24.13 38Z';
var MARK='<svg class="lg" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#E3774E"/><path fill="#fff" d="'+SP+'"/></svg>';
var FAV='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#E3774E"/><path fill="#fff" d="'+SP+'"/></svg>');
function apply(k){
 k=k==='dark'?'dark':'light';var c=M[k],r=document.documentElement,st=r.style;
 var map={'--bg':c.bg,'--bg2':c.bg2,'--card':c.card,'--card2':c.card2,'--line':c.line,'--line2':c.line2,'--ink':c.ink,'--muted':c.muted,'--dim':c.dim,'--gold':c.gold,'--gold2':c.gold2,'--gold-ink':c.goldInk,'--saffron':c.saffron,'--green':c.green,'--navy':c.bg,'--teal':c.teal,'--red':c.red,'--teal-soft':rgba(c.teal,.12),'--gold-soft':rgba(c.gold,.12),'--red-soft':rgba(c.red,.1),'--hair':c.line,'--hill1':c.card2,'--hill2':c.card2,'--hill3':c.card2,'--rider':c.ink,'--phone':c.bg,'--s1':c.gold,'--s2':c.gold,'--s3':c.gold,'--shadow':'none'};
 for(var p in map)st.setProperty(p,map[p]);
 r.setAttribute('data-mode',k);st.colorScheme=k;
 var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',c.bg);
 var l=document.querySelector('link[rel="icon"]');if(l)l.setAttribute('href',FAV);
 var bs=document.querySelectorAll('[data-mode-toggle]');for(var i=0;i<bs.length;i++){bs[i].setAttribute('aria-pressed',String(k==='dark'));bs[i].setAttribute('aria-checked',String(k==='dark'))}
}
function set(k){try{localStorage.setItem(KEY,k)}catch(e){}apply(k)}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-mode-toggle]');if(b){e.preventDefault();set(cur()==='dark'?'light':'dark')}});
window.SCTheme={apply:apply,set:set,current:cur,mark:MARK};
apply(cur());
})();
