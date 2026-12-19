// Prototyp: alles läuft lokal im Browser (localStorage). Nichts verlässt das Gerät.
const $=s=>document.querySelector(s), view=$('#view');
const load=k=>JSON.parse(localStorage.getItem(k)||'[]'), save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Einfache lokale "Verständnis"-Logik (Platzhalter für später: echte KI)
function analyse(text){
  const out={events:[],memories:[],notes:[]};
  const re=/(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?:[^\d]{1,12}(\d{1,2})[:.](\d{2}))?/g; let m;
  while((m=re.exec(text))){
    const y=m[3]?(m[3].length==2?2000+ +m[3]:+m[3]):new Date().getFullYear();
    const d=new Date(y,m[2]-1,+m[1],m[4]||9,m[5]||0);
    if(!isNaN(d)){const first=text.split('\n').find(l=>l.trim())||'Termin';
      out.events.push({title:first.slice(0,60),when:d.toISOString()});}
  }
  (text.match(/(?:ich mag|ich bevorzuge|mein[e]? lieblings\w*)[^.\n]*/gi)||[]).forEach(x=>out.memories.push(x.trim()));
  return out;
}
const fmt=iso=>new Date(iso).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});

const tabs={
  today(){
    const ev=load('events').sort((a,b)=>a.when.localeCompare(b.when));
    const clash=new Set(ev.filter((e,i)=>ev.some((o,j)=>i!==j&&Math.abs(new Date(o.when)-new Date(e.when))<36e5)).map(e=>e.when));
    view.innerHTML=`<h1>Heute</h1><p class="sub">${new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</p>`+
      (ev.length?ev.map((e,i)=>`<div class="item"><button class="x" data-del="events:${i}">×</button><b>${esc(e.title)}</b><span>${fmt(e.when)}${clash.has(e.when)?' · Überschneidung':''}</span></div>`).join(''):'<p class="empty">Noch nichts. Gib im Eingang eine Nachricht ein.</p>');
  },
  inbox(){
    view.innerHTML=`<h1>Eingang</h1><p class="sub">Text einfügen. Der Assistent trägt ein und merkt sich, ohne zu fragen.</p>
    <textarea id="t" placeholder="z. B. eine Mail mit Termin"></textarea><button class="btn" id="go">Verarbeiten</button><div id="r"></div>`;
    $('#go').onclick=()=>{const a=analyse($('#t').value);
      save('events',[...load('events'),...a.events]);save('memory',[...load('memory'),...a.memories]);
      $('#r').innerHTML=`<p class="sub" style="margin-top:20px">${a.events.length} Termin(e) eingetragen, ${a.memories.length} Eintrag/Einträge gemerkt.</p>`;$('#t').value='';};
  },
  memory(){
    const m=load('memory');
    view.innerHTML=`<h1>Gedächtnis</h1><p class="sub">Was der Assistent über dich weiß. Lokal gespeichert.</p>`+
      (m.length?m.map((x,i)=>`<div class="item"><button class="x" data-del="memory:${i}">×</button>${esc(x)}</div>`).join(''):'<p class="empty">Noch leer.</p>');
  }
};
let cur='today';
function show(t){cur=t;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));tabs[t]();}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.tab));
view.addEventListener('click',e=>{const d=e.target.dataset.del;if(!d)return;const[k,i]=d.split(':');const a=load(k);a.splice(+i,1);save(k,a);show(cur);});
show('today');
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
