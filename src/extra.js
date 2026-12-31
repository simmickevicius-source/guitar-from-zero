/* Phone-app extras: microphone tuner, "Wait for me", install, updates, backup. All sound stays on the phone. */
{
const $=(q,r=document)=>r.querySelector(q),el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
/* ---------- pitch detection (McLeod method): coarse at half rate, then refined at full rate ---------- */
const nsdf=(x,W,l)=>{let a=0,m=0;for(let i=0;i<W;i++){const p=x[i],q=x[i+l];a+=p*q;m+=p*p+q*q}return m?2*a/m:0};
const detect=(x,sr)=>{let e=0;for(let i=0;i<x.length;i++)e+=x[i]*x[i];const rms=Math.sqrt(e/x.length);if(rms<.0012)return{rms};
 let dc=0;for(let i=0;i<x.length;i++)dc+=x[i];dc/=x.length;x=x.map(q=>q-dc);
 const n=x.length>>1,h=new Float32Array(n);for(let i=0;i<n;i++)h[i]=(x[2*i]+x[2*i+1])/2;const r2=sr/2,lo=Math.max(4,Math.floor(r2/1500)),hi=Math.ceil(r2/70),W=n-hi-1;
 const v=new Float32Array(hi+1);for(let l=2;l<=hi;l++)v[l]=nsdf(h,W,l);
 const pk=[];let l=2;while(l<hi&&v[l]>0)l++;while(l<hi){while(l<hi&&v[l]<=0)l++;let b=l;while(l<hi&&v[l]>0){if(v[l]>v[b])b=l;l++}if(b>=lo&&b<hi&&v[b]>0)pk.push(b)}
 if(!pk.length)return{rms};const ht=p=>{const a=v[p-1],b=v[p],c=v[p+1],d=a-2*b+c;return d<0?Math.min(1,b-(a-c)*(a-c)/(8*d)):b};const top=Math.max(...pk.map(ht));if(top<.8)return{rms};const c=pk.find(p=>ht(p)>=top*.93),W2=x.length-2*c-8;
 let b=2*c,bv=-1;for(let q=2*c-3;q<=2*c+3;q++){const y=nsdf(x,W2,q);if(y>bv){bv=y;b=q}}const y0=nsdf(x,W2,b-1),y2=nsdf(x,W2,b+1),d=y0-2*bv+y2,f=sr/(b+(d?(y0-y2)/(2*d):0));
 return{rms,f,clear:bv}};
self.g0detect=detect;
/* ---------- microphone ---------- */
let mic=null;
const micOff=()=>{if(!mic)return;const m=mic;mic=null;clearInterval(m.iv);m.st.getTracks().forEach(t=>t.stop());m.src.disconnect();m.off?.();try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}lock()};
// removes mains hum and handling noise below the lowest string; top trims string stiffness that would bias the reading
const clean=(ac,src,top)=>{let n=src;for(const[t,f,q]of[['highpass',68,.54],['highpass',68,1.31],['lowpass',top,.7]]){const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=t==='highpass'?20*Math.log10(q):20*Math.log10(q);n.connect(b);n=b}return n};
self.g0clean=clean;
const micOn=async(cb,off,top=3000)=>{micOff();g0.stop();const ac=g0.snd();try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch{}
 if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error,{name:'NotFoundError'});
 const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}});
 if(ac.state!=='running')await ac.resume();
 const src=ac.createMediaStreamSource(st),an=ac.createAnalyser();an.fftSize=4096;clean(ac,src,top).connect(an);const b=new Float32Array(4096),m=mic={st,src,off};
 m.iv=setInterval(()=>{if(mic!==m)return;an.getFloatTimeDomainData(b);cb(detect(b,ac.sampleRate))},55);lock()};
const why=e=>e?.name==='NotAllowedError'?'The microphone is blocked. Tap the icon beside the address, or open the app\'s settings on your phone, and allow the microphone.':e?.name==='NotFoundError'?'No microphone found on this device.':'The microphone could not start. Close other apps that use it and try again.';
/* ---------- tuner ---------- */
const cents=(f,t)=>1200*Math.log2(f/t);
const dial=(c,note)=>{const a=(c==null?0:Math.max(-50,Math.min(50,c)))*1.2,R=150,p=(d,r)=>{const t=(d-90)*Math.PI/180;return `${(180+r*Math.cos(t)).toFixed(1)} ${(176+r*Math.sin(t)).toFixed(1)}`};let h=`<path d="M${p(-60,R)}A${R} ${R} 0 0 1 ${p(60,R)}" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="10"/><path d="M${p(-7,R)}A${R} ${R} 0 0 1 ${p(7,R)}" fill="none" stroke="currentColor" stroke-width="14"/>`;for(let i=-50;i<=50;i+=10)h+=`<path d="M${p(i*1.2,R-12)}L${p(i*1.2,R-(i%50?20:28))}" stroke="currentColor" stroke-width="2"/>`;
 return `<svg viewBox="0 0 360 190" aria-hidden="true">${h}<path d="M${p(a,58)}L${p(a,R-4)}" stroke="${c==null?'currentColor':'var(--needle,#d93a24)'}" stroke-opacity="${c==null?.25:1}" stroke-width="6" stroke-linecap="round"/><text x="180" y="178" text-anchor="middle" font-family="Shrikhand,serif" font-size="54" fill="currentColor">${note||'–'}</text></svg>`};
const tuner=()=>{const at=document.querySelectorAll('main [data-t]')[1].closest('.row').nextElementSibling;if(!at)return;
 const S=[6,5,4,3,2,1],T=S.map(s=>g0.hz(g0.midi(s,0))),N=S.map(s=>g0.nn(g0.midi(s,0)));let pick=null,ok=new Set,hist=[],hold=0,last=0,was=-1;
 const box=el(`<section class="mic" id="tn"><div id="dl">${dial()}</div><p class="say" id="sy" aria-live="polite">Use your phone's microphone to tune</p><small id="ct">Pluck one string and let it ring</small><div class="strs">${S.map((s,i)=>`<button data-k="${i}" aria-pressed="false" aria-label="String ${s}, ${N[i]}"><b>${N[i]}</b><small>${s}</small></button>`).join('')}</div><button class="go" id="mo">Start tuner</button></section>`);
 at.after(box);const say=(t,c)=>{if($('#sy').textContent!==t)$('#sy').textContent=t;if(c!=null)$('#ct').textContent=c};
 const paint=()=>box.querySelectorAll('[data-k]').forEach((b,i)=>{b.classList.toggle('ok',ok.has(i)&&pick!==i);b.setAttribute('aria-pressed',pick===i)});
 box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;pick=pick===k?null:k;hist=[];hold=0;paint();if(mic)say(pick===null?'Pluck any string':`Pluck string ${S[k]}`,pick===null?'The app works out which string it is':'Tap it again to go back to automatic')});
 const idle=()=>{box.classList.remove('good');$('#dl').innerHTML=dial();const b=$('#mo');if(b)b.textContent='Start tuner'};
 const hear=r=>{const now=performance.now();if(!r.f||r.clear<.88){if(now-last>1800){hist=[];hold=0;box.classList.remove('good');$('#dl').innerHTML=dial(null,pick===null?'':N[pick])}return}
  last=now;hist.push(r.f);if(hist.length>5)hist.shift();const f=[...hist].sort((a,b)=>a-b)[hist.length>>1];
  let k=pick;if(k===null){k=0;T.forEach((t,i)=>{if(Math.abs(cents(f,t))<Math.abs(cents(f,T[k])))k=i})}
  if(k!==was){was=k;hold=0}const c=cents(f,T[k]),good=Math.abs(c)<=5;box.classList.toggle('good',good);box.style.setProperty('--needle',good?'#fff':'#d93a24');$('#dl').innerHTML=dial(c,N[k]);
  const abs=Math.abs(c),name=`string ${S[k]}`;
  if(good){hold++;say(hold>5?`String ${S[k]} is in tune`:'Hold it there…',`${f.toFixed(1)} Hz`);if(hold===6){ok.add(k);paint();navigator.vibrate?.(40);if(ok.size===6)say('All six strings are in tune','Go round once more, because tightening one string loosens the others a little')}}
  else{hold=0;if(ok.has(k)&&abs>12){ok.delete(k);paint()}const how=abs>150?'far too':abs>25?'too':'slightly too';say(c<0?`${name[0].toUpperCase()+name.slice(1)} is ${how} low: tighten${abs>150?' slowly':' a little'}`:`${name[0].toUpperCase()+name.slice(1)} is ${how} high: loosen${abs>150?'':' a little'}`,`${f.toFixed(1)} Hz, aim for ${T[k].toFixed(1)}${abs>250?'. Make sure this is really '+name:''}`)}};
 $('#mo').onclick=async()=>{if(mic)return micOff();$('#mo').textContent='Stop tuner';say('Pluck any string','The app works out which string it is');try{await micOn(hear,idle,900);g0.today()}catch(e){idle();say('Tuner not available',why(e))}}};
/* ---------- Wait for me ---------- */
const waiter=()=>{const st=self.g0step,row=$('#pl')?.parentElement;if(!st||!row||$('#wm'))return;
 const b=el('<button id="wm">Wait for me</button>'),msg=el('<p class="wait" id="wx" aria-live="polite"></p>');row.append(b);row.after(msg);
 let i=0,right=0,floor=1,armed=true,quiet=0,tries=0;const N=st.notes,next=k=>{while(k<N.length&&!N[k].s)k++;return k};
 const ask=()=>{st.show(i);right=0;tries=0};
 const off=()=>{b.setAttribute('aria-pressed','false');b.textContent='Wait for me'};
 const hear=r=>{floor=Math.min(floor*1.12+1e-5,r.rms);if(!armed){if(r.rms>floor*1.7&&r.rms>.002||r.rms<.0014){quiet=r.rms<.0014?1:0;armed=true}else return}
  if(!r.f||r.clear<.86)return;const n=N[i],m=69+12*Math.log2(r.f/440),want=g0.midi(n.s,n.f);let d=((m-want)%12+18)%12-6;
  if(Math.abs(d)<.45){if(++right>=2){armed=false;floor=r.rms;i=next(i+1);if(i>=N.length){msg.textContent='You played the whole thing. Well done!';navigator.vibrate?.([40,60,40]);micOff();st.show(next(0));return}msg.textContent='Yes! Next note.';ask()}}
  else{right=0;if(++tries===14)msg.textContent=`That sounds like ${g0.nn(Math.round(m)+1200)}. You need ${g0.nn(want)}: string ${n.s}, ${n.f?'fret '+n.f:'open'}.`}};
 b.onclick=async()=>{if(mic)return micOff();i=next(0);armed=true;floor=1;try{b.setAttribute('aria-pressed','true');b.textContent='Stop listening';await micOn(hear,off);ask();msg.textContent='Play the red note. I will wait until I hear it.';g0.today()}catch(e){off();msg.textContent=why(e)}}};
self.onplayer=()=>setTimeout(waiter);
self.onhalt=()=>{if(mic)micOff()};
/* ---------- keep the screen on while playing ---------- */
let wl=null,busy=false;const lock=async()=>{const need=(busy||mic)&&!document.hidden;try{if(need&&!wl){wl=await navigator.wakeLock?.request('screen');wl?.addEventListener('release',()=>wl=null)}else if(!need&&wl){wl.release();wl=null}}catch{}};
self.onrun=v=>{busy=v;lock()};document.addEventListener('visibilitychange',()=>{if(document.hidden)micOff();lock()});
/* ---------- install, updates, backup ---------- */
let inst=null;const alone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const bar=(t,label,f)=>{$('#bar')?.remove();const b=el(`<div id="bar" role="status"><span></span>${label?'<button class="go"></button>':''}</div>`);$('span',b).textContent=t;if(label){$('button',b).textContent=label;$('button',b).onclick=f}document.body.append(b);if(!label)setTimeout(()=>b.remove(),5000)};
const foot=()=>{if($('#ft'))return;const m=$('main');
 if(!alone){const c=el('<div id="in"></div>');m.prepend(c);const draw=()=>{c.innerHTML=inst?'<button class="go" style="width:100%;margin-bottom:16px">Install on this phone</button>':'';if(inst)$('button',c).onclick=async()=>{inst.prompt();await inst.userChoice;inst=null;draw()}};draw();foot.draw=draw}
 const f=el(`<section class="foot" id="ft"><h3 style="margin-top:0">Your progress</h3><p>Saved on this phone only. Save a backup now and then, in case you change phones or clear your browser data.</p><div class="row"><button id="bk">Save backup</button><button id="rs2">Restore backup</button><input type="file" id="bf" accept=".json,application/json" hidden></div><p><small>Version __VERSION__. Updates arrive by themselves when you open the app with internet.</small></p></section>`);m.append(f);
 $('#bk').onclick=async()=>{const blob=new Blob([JSON.stringify(g0.S)],{type:'application/json'}),name='guitar-progress.json',a=el('<a></a>');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3);bar('Backup saved to your downloads')};
 $('#rs2').onclick=()=>$('#bf').click();$('#bf').onchange=async e=>{try{const o=JSON.parse(await e.target.files[0].text());if(typeof o?.done!=='object'||typeof o?.days!=='object')throw 0;const c={done:{},days:{},best:{},tun:{v:o.tun?.v==='E'?'E':'A',t:+o.tun?.t||0}};for(const k in o.done)if(/^\d+$/.test(k))c.done[k]=+o.done[k]||0;for(const k in o.days)if(/^\d{4}-\d\d-\d\d$/.test(k))c.days[k]=1;for(const k in o.best||{})c.best[k]=+o.best[k]||0;g0.restore(c);bar('Progress restored')}catch{bar('That file is not a guitar backup')}}};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;foot.draw?.()});addEventListener('appinstalled',()=>{inst=null;foot.draw?.();bar('Installed. Look for the guitar icon on your phone.')});
self.onview=v=>{if(v==='tune')tuner();if(v==='learn')foot()};
onview(...g0.view);waiter();navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='new')bar('A new version is ready','Update',()=>location.reload())});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});let away=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)away=Date.now();else if(away&&Date.now()-away>18e5)navigator.serviceWorker.controller?.postMessage('check')})}
}
