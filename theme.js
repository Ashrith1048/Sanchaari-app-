(function(){
'use strict';
/* Ivory and sindoor: warm ivory surfaces, sindoor for the one main action, peacock for links, marigold in small doses. Dark is indigo night. */
var M={
 light:{bg:'#FBF8F3',bg2:'#F3EEE6',card:'#FFFFFF',card2:'#F5F0E8',line:'#E6DED2',line2:'#D6CCBD',ink:'#1A1714',muted:'#544C44',dim:'#6B635A',gold:'#A8381C',gold2:'#8E2E16',goldInk:'#FFFFFF',saffron:'#E9A23B',green:'#1D7347',teal:'#0B6A66',red:'#B42318'},
 dark:{bg:'#0E0C0A',bg2:'#141110',card:'#171411',card2:'#211D19',line:'#2E2822',line2:'#3A332B',ink:'#F4EEE5',muted:'#BDB3A7',dim:'#958B80',gold:'#F2825A',gold2:'#F59B78',goldInk:'#1C0B05',saffron:'#EBA640',green:'#4FC48C',teal:'#46C2B7',red:'#F47A69'}
};
var KEY='sc-mode';
function rgba(h,a){h=h.replace('#','');return 'rgba('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+','+a+')'}
function cur(){var k;try{k=localStorage.getItem(KEY)}catch(e){}return k==='dark'?'dark':'light'}
var RD='M12.5 37 H28.5 C34.3 37 34.3 28 28.5 28 H19.5 C13.7 28 13.7 19 19.5 19 H31';
function mk(attr){return '<svg '+attr+' viewBox="0 0 48 48"><rect width="48" height="48" rx="13" fill="#A8381C"/><path d="'+RD+'" fill="none" stroke="#fff" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/><path d="'+RD+'" fill="none" stroke="#A8381C" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="1.8 2.2"/><g transform="translate(29.2 6.2)"><path d="M5 13.6C5 13.6 0 8.2 0 5.2A5 5 0 0 1 10 5.2C10 8.2 5 13.6 5 13.6z" fill="#F4A62A"/><circle cx="5" cy="5.1" r="1.9" fill="#A8381C"/></g></svg>'}
var MARK=mk('class="lg" aria-hidden="true"');
var FAV='data:image/svg+xml,'+encodeURIComponent(mk('xmlns="http://www.w3.org/2000/svg"'));
function apply(k){
 k=k==='dark'?'dark':'light';var c=M[k],r=document.documentElement,st=r.style;
 var map={'--bg':c.bg,'--bg2':c.bg2,'--card':c.card,'--card2':c.card2,'--line':c.line,'--line2':c.line2,'--ink':c.ink,'--muted':c.muted,'--dim':c.dim,'--gold':c.gold,'--gold2':c.gold2,'--gold-ink':c.goldInk,'--saffron':c.saffron,'--green':c.green,'--navy':c.bg,'--teal':c.teal,'--red':c.red,'--teal-soft':rgba(c.teal,.12),'--gold-soft':rgba(c.gold,.12),'--red-soft':rgba(c.red,.1),'--hair':c.line,'--hill1':c.card2,'--hill2':c.card2,'--hill3':c.card2,'--rider':c.ink,'--phone':c.bg,'--s1':c.gold,'--s2':c.gold,'--s3':c.gold,'--shadow':'none'};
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
