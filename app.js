// Prototyp: alles läuft lokal im Browser (localStorage). Nichts verlässt das Gerät.
const $=s=>document.querySelector(s), view=$('#view');
const load=k=>JSON.parse(localStorage.getItem(k)||'[]'), save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Einfache lokale "Verständnis"-Logik (Platzhalter für später: echte KI)
const WD=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
function parseWhen(t){
  const l=t.toLowerCase(),now=new Date();let d=null,m;
  if((m=l.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})?/))){const y=m[3]?(m[3].length==2?2000+ +m[3]:+m[3]):now.getFullYear();d=new Date(y,m[2]-1,+m[1]);}
  else if(/übermorgen/.test(l)){d=new Date(now);d.setDate(d.getDate()+2);}
  else if(/morgen/.test(l)){d=new Date(now);d.setDate(d.getDate()+1);}
  else if(/heute/.test(l)){d=new Date(now);}
  else{const i=WD.findIndex(w=>l.includes(w));if(i>=0){d=new Date(now);let diff=(i-now.getDay()+7)%7;if(diff==0)diff=7;d.setDate(d.getDate()+diff);}}
  if(!d)return null;
  let h=9,mi=0;if((m=l.match(/(\d{1,2})(?:[:.](\d{2}))?\s*uhr/)||l.match(/\b(\d{1,2})[:.](\d{2})\b/))){h=+m[1];mi=+(m[2]||0);}
  d.setHours(h,mi,0,0);return d;
}
function analyse(text){
  const out={events:[],memories:[]};
  text.split('\n').map(x=>x.trim()).filter(Boolean).forEach(line=>{
    if(/^(merk dir|merke dir|ich mag|ich bevorzuge|mein[e]? lieblings)/i.test(line)){out.memories.push(line.replace(/^(merk dir|merke dir)[:,]?\s*/i,''));return;}
    const d=parseWhen(line);
    if(d){const title=line.replace(/\b(heute|übermorgen|morgen|um|am|\d{1,2}[:.]\d{2}|\d{1,2}\s*uhr|\d{1,2}\.\d{1,2}\.(\d{2,4})?|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/gi,'').replace(/\s+/g,' ').trim()||'Termin';
      out.events.push({title:title.charAt(0).toUpperCase()+title.slice(1),when:d.toISOString()});}
  });
  return out;
}
const fmt=iso=>new Date(iso).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});

const tabs={
  chat(){
    const h=load('chat');
    view.innerHTML=`<div id="log">${h.length?h.map(x=>`<div class="msg ${x.r}">${esc(x.t)}</div>`).join(''):'<div class="hero"><b>Mono</b><span>Schreib einfach los.</span></div>'}</div>
    <form id="f"><input id="i" placeholder="Nachricht" autocomplete="off"><button type="button" id="mic" aria-label="Sprechen"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><button>↑</button></form>`;
    window.scrollTo(0,document.body.scrollHeight);
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const note=t=>{$('#i').placeholder=t;};
    if(!SR)$('#mic').onclick=()=>note('Spracheingabe wird hier nicht unterstützt');
    else $('#mic').onclick=()=>{
      const b=$('#mic');if(b.classList.contains('rec')){window._rec&&window._rec.stop();return;}
      const r=window._rec=new SR();r.lang='de-DE';r.interimResults=true;r.continuous=true;
      r.onstart=()=>b.classList.add('rec');
      r.onresult=ev=>{$('#i').value=[...ev.results].map(x=>x[0].transcript).join(' ');};
      r.onend=()=>{b.classList.remove('rec');if($('#i').value.trim())$('#f').requestSubmit();};
      r.onerror=ev=>{b.classList.remove('rec');note(ev.error==='aborted'||ev.error==='no-speech'?'Hat nicht geklappt. Nutze das Mikrofon auf der Tastatur':'Fehler: '+ev.error+(ev.error==='not-allowed'?' (Mikrofon/Diktierfunktion erlauben)':''));};
      try{r.start();}catch(x){note('Fehler: '+x.message);}};
    $('#f').onsubmit=e=>{e.preventDefault();const t=$('#i').value.trim();if(!t)return;
      const a=analyse(t);save('events',[...load('events'),...a.events]);save('memory',[...load('memory'),...a.memories]);
      let r=[];a.events.forEach(ev=>r.push(`Eingetragen: ${ev.title}, ${fmt(ev.when)}`));a.memories.forEach(x=>r.push(`Gemerkt: ${x}`));
      if(!r.length)r.push('Notiert. (Ohne KI verstehe ich noch nur Termine und „merk dir …“.)');
      save('chat',[...h,{r:'me',t},{r:'ai',t:r.join('\n')}]);tabs.chat();};
  },
  today(){
    const ev=load('events').sort((a,b)=>a.when.localeCompare(b.when));
    const clash=new Set(ev.filter((e,i)=>ev.some((o,j)=>i!==j&&Math.abs(new Date(o.when)-new Date(e.when))<36e5)).map(e=>e.when));
    view.innerHTML=`<h1>Heute</h1><p class="sub">${new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</p>`+
      (ev.length?ev.map((e,i)=>`<div class="item${clash.has(e.when)?' clash':''}"><button class="x" data-del="events:${i}">×</button><b>${esc(e.title)}</b><span>${fmt(e.when)}${clash.has(e.when)?' · <em>⚠︎ Überschneidung</em>':''}</span></div>`).join(''):'<p class="empty">Noch nichts. Gib im Eingang eine Nachricht ein.</p>');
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
    view.innerHTML=`<h1>Gedächtnis</h1><p class="sub">Was Mono über dich weiß. Lokal gespeichert.</p>`+
      (m.length?m.map((x,i)=>`<div class="item"><button class="x" data-del="memory:${i}">×</button>${esc(x)}</div>`).join(''):'<p class="empty">Noch leer.</p>');
  }
};
let cur='chat';
function show(t){cur=t;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));tabs[t]();}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.tab));
view.addEventListener('click',e=>{const d=e.target.dataset.del;if(!d)return;const[k,i]=d.split(':');const a=load(k);a.splice(+i,1);save(k,a);show(cur);});

// --- Sperre (PIN): schützt die Ansicht auf diesem Gerät. Kein Konto, keine Server.
const enc=new TextEncoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function hashPin(pin,salt){const k=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
  return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:200000},k,256));}
function lockScreen(setup,done){
  document.body.classList.add('locked');
  view.innerHTML=`<div class="hero"><b>Mono</b><span>${setup?'Wähle eine PIN (4–8 Ziffern)':'PIN eingeben'}</span>
  <form id="lf"><input id="pin" type="password" inputmode="numeric" pattern="[0-9]*" minlength="4" maxlength="8" autocomplete="off" autofocus>
  ${setup?'<input id="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" placeholder="Wiederholen" autocomplete="off">':''}
  <button class="btn">${setup?'Speichern':'Entsperren'}</button><p id="le" class="sub"></p></form></div>`;
  $('#lf').onsubmit=async e=>{e.preventDefault();const p=$('#pin').value,err=$('#le');
    if(!/^\d{4,8}$/.test(p)){err.textContent='4–8 Ziffern bitte.';return;}
    if(setup){if(p!==$('#pin2').value){err.textContent='PINs stimmen nicht überein.';return;}
      const salt=crypto.getRandomValues(new Uint8Array(16));localStorage.setItem('pin',JSON.stringify({s:b64(salt),h:await hashPin(p,salt)}));}
    else{const r=JSON.parse(localStorage.getItem('pin'));if(await hashPin(p,unb64(r.s))!==r.h){err.textContent='Falsche PIN.';$('#pin').value='';return;}}
    document.body.classList.remove('locked');done();};
}
function gate(done){lockScreen(!localStorage.getItem('pin'),done);}
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();
  else if(hiddenAt&&Date.now()-hiddenAt>60000&&localStorage.getItem('pin')&&!document.body.classList.contains('locked'))gate(()=>show(cur));});
gate(()=>show('chat'));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update());
