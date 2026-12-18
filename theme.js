(function(){
'use strict';
/* Night Departure: near-black night with bone text, ember as the single accent, brass for hairlines. Light is warm bone paper with ink. Light --gold is a deeper ember so accent text keeps 4.5:1; fills use --ember. */
var M={
 light:{bg:'#F3EEE5',bg2:'#EAE3D7',card:'#FBF8F2',card2:'#EFE8DC',line:'#DDD4C5',line2:'#CBBFAD',ink:'#141416',muted:'#5A544C',dim:'#645E55',gold:'#B8410E',gold2:'#9E370B',goldInk:'#FFFFFF',ember:'#FF6B2C',emberInk:'#141416',brass:'#76592A',saffron:'#C9A86A',green:'#1D6B4A',teal:'#1D6B4A',red:'#B42318'},
 dark:{bg:'#0B0B0D',bg2:'#141416',card:'#141416',card2:'#1C1C20',line:'#26262A',line2:'#34343A',ink:'#EFE8DC',muted:'#9A948A',dim:'#8C867D',gold:'#FF6B2C',gold2:'#FF8A55',goldInk:'#0B0B0D',ember:'#FF6B2C',emberInk:'#0B0B0D',brass:'#C9A86A',saffron:'#C9A86A',green:'#7BC6A4',teal:'#7BC6A4',red:'#F47A69'}
};
var KEY='sc-mode';
function rgba(h,a){h=h.replace('#','');return 'rgba('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+','+a+')'}
function cur(){var k;try{k=localStorage.getItem(KEY)}catch(e){}return k==='light'?'light':'dark'}
var RD='M12.5 37 H28.5 C34.3 37 34.3 28 28.5 28 H19.5 C13.7 28 13.7 19 19.5 19 H31';
function mk(attr){return '<svg '+attr+' viewBox="0 0 48 48"><rect width="48" height="48" rx="13" fill="#FF6B2C"/><path d="'+RD+'" fill="none" stroke="#fff" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/><path d="'+RD+'" fill="none" stroke="#FF6B2C" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="1.8 2.2"/><g transform="translate(29.2 6.2)"><path d="M5 13.6C5 13.6 0 8.2 0 5.2A5 5 0 0 1 10 5.2C10 8.2 5 13.6 5 13.6z" fill="#C9A86A"/><circle cx="5" cy="5.1" r="1.9" fill="#0B0B0D"/></g></svg>'}
var MARK=mk('class="lg" aria-hidden="true"');
var FAV='data:image/svg+xml,'+encodeURIComponent(mk('xmlns="http://www.w3.org/2000/svg"'));
function apply(k){
 k=k==='dark'?'dark':'light';var c=M[k],r=document.documentElement,st=r.style;
 var map={'--bg':c.bg,'--bg2':c.bg2,'--card':c.card,'--card2':c.card2,'--line':c.line,'--line2':c.line2,'--ink':c.ink,'--muted':c.muted,'--dim':c.dim,'--gold':c.gold,'--gold2':c.gold2,'--gold-ink':c.goldInk,'--saffron':c.saffron,'--green':c.green,'--navy':c.bg,'--teal':c.teal,'--red':c.red,'--ember':c.ember,'--ember-ink':c.emberInk,'--brass':c.brass,'--ok':c.green,'--teal-soft':rgba(c.teal,.12),'--gold-soft':rgba(c.gold,.12),'--red-soft':rgba(c.red,.1),'--hair':c.line,'--hill1':c.card2,'--hill2':c.card2,'--hill3':c.card2,'--rider':c.ink,'--phone':c.bg,'--s1':c.gold,'--s2':c.gold,'--s3':c.gold,'--shadow':'none'};
 for(var p in map)st.setProperty(p,map[p]);
 r.setAttribute('data-mode',k);st.colorScheme=k;
 var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',c.bg);
 var l=document.querySelector('link[rel="icon"]');if(l)l.setAttribute('href',FAV);
 var bs=document.querySelectorAll('[data-mode-toggle]');for(var i=0;i<bs.length;i++){if(bs[i].getAttribute('role')!=='switch')bs[i].setAttribute('aria-pressed',String(k==='dark'));bs[i].setAttribute('aria-checked',String(k==='dark'))}
}
function set(k){try{localStorage.setItem(KEY,k)}catch(e){}apply(k)}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-mode-toggle]');if(b){e.preventDefault();set(cur()==='dark'?'light':'dark')}});
window.SCTheme={apply:apply,set:set,current:cur,mark:MARK};
apply(cur());
})();
