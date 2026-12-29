// Online saving with a Discord login. Designs always stay on this PC too. Discord is only asked for the basic profile, never the email.
const Online={URL:'https://nneimrslrmqcqpwfbqhj.supabase.co/functions/v1/cloud/',SITE:'https://dimebagsledders.github.io/DimezDesignz/',
app:location.host==='gear.designer',
get can(){return this.app||location.origin+location.pathname.replace(/index\.html$/,'')===this.SITE},
get me(){try{const m=JSON.parse(localStorage.getItem('dz_online'));return m&&m.token?m:null}catch{return null}},
set me(v){v?localStorage.setItem('dz_online',JSON.stringify(v)):localStorage.removeItem('dz_online')},
async call(path,o={}){const m=this.me;let r;try{r=await fetch(this.URL+path,{...o,headers:{...(m&&path!=='token'?{Authorization:'Bearer '+m.token}:{})}})}catch{throw new Error('Online saving could not be reached. Your designs are still saved in this browser.')}
 if(!r.ok){let t='';try{t=(await r.json()).error}catch{}if(r.status===401&&path!=='token'&&m)this.me=null;throw new Error(t||'Online saving had a problem. Your designs are still saved in this browser.')}return r},
rand(){return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
async sha(s){return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
async finish(code,verifier,name){const r=await(await this.call('token',{method:'POST',body:JSON.stringify({code,verifier})})).json();this.me={token:r.token,name:String(name||'Discord').slice(0,40)}},
turn:0,
async login(wait){const v=this.rand(),c=await this.sha(v);if($('#boot').hidden)await save();
 if(!this.app){sessionStorage.setItem('dz_login',v);location.href=this.URL+'login?'+new URLSearchParams({c,b:this.SITE});return}
 // the app opens the normal browser, where people are already signed in to Discord, and waits for it to come back
 const turn=++this.turn;await jpost('onlinelogin',{c});if(wait)wait();else dlg('Log in with Discord',el('p',{},'Your browser just opened Discord. Press Authorize there, then come back here.'),[el('button',{class:'btn',onclick:()=>{this.turn++;designsDlg()}},'Cancel')]);
 for(let i=0;i<600&&turn===this.turn;i++){await new Promise(q=>setTimeout(q,1000));const r=await jget('onlinewait');if(turn!==this.turn)return;if(r.err)throw new Error(r.err);if(r.code){await this.finish(r.code,v,r.name);toast('Logged in as '+this.me.name);return wait||designsDlg()}}
 if(turn===this.turn)throw new Error('The login took too long. Try again.')},
async returned(){const h=new URLSearchParams(location.hash.slice(1));if(!h.has('dz_code')&&!h.has('dz_error'))return;history.replaceState(null,'',location.pathname+location.search);const v=sessionStorage.getItem('dz_login');sessionStorage.removeItem('dz_login');let t;
 if(!v)return;try{if(h.has('dz_error'))throw new Error(h.get('dz_error'));await this.finish(h.get('dz_code'),v,h.get('dz_name'));t='Logged in as '+this.me.name+'. Your online designs are under My designs.'}catch(e){this.gate(e.message);return}
 while(!$('#boot').hidden)await new Promise(q=>setTimeout(q,300));toast(t,6000)},
// one file: a list of what is inside, then the pictures one after another
async pack(){await save();const id=D.id,f=[['design.json',new Uint8Array(await(await api('design/'+id+'/design.json')).arrayBuffer())]];
 for(const k in D.gear)for(const l of D.gear[k].layers)if(l.type==='paint'){const n=k+'.'+l.id+'.png';let r;try{r=await api('design/'+id+'/'+n)}catch{continue}f.push([n,new Uint8Array(await r.arrayBuffer())])}
 let thumb='';try{const b=await createImageBitmap(await(await api('design/'+id+'/thumb.png')).blob()),c=el('canvas');c.width=150;c.height=180;c.getContext('2d').drawImage(b,0,0,150,180);thumb=c.toDataURL('image/webp',.8)}catch{}
 const j=o=>{const b=new TextEncoder().encode(JSON.stringify(o)),n=new Uint8Array(4);new DataView(n.buffer).setUint32(0,b.length,true);return[n,b]};
 return{id,body:new Uint8Array(await new Blob([...j({name:D.name,thumb}),...j({v:1,files:f.map(([n,b])=>[n,b.length])}),...f.map(x=>x[1])]).arrayBuffer())}},
unpack(b){try{const n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n)));let at=4+n;const out=new Map();for(const[name,len]of h.files){if(!/^(design\.json|[\w-]{1,60}\.[a-z0-9]{1,20}\.png)$/.test(name)||!(len>=0)||at+len>b.length)throw 0;out.set(name,b.slice(at,at+len));at+=len}const d=JSON.parse(new TextDecoder().decode(out.get('design.json')));if(h.v!==1||!d||typeof d.gear!=='object')throw 0;return[d,out]}catch{throw new Error('That online design could not be read.')}},
async put(){const{id,body}=await this.pack();await this.call('save?id='+id,{method:'POST',body})},
async open(id,how){const[d,files]=this.unpack(new Uint8Array(await(await this.call('load?id='+id)).arrayBuffer()));await save();
 if(!how&&(await jget('designs')).some(x=>x.id===id))return dlg('This design is also in this browser',el('p',{},'Which one do you want to keep here?'),[el('button',{class:'btn',onclick:designsDlg},'Cancel'),el('button',{class:'btn',onclick:()=>this.go(()=>this.open(id,'both'))},'Keep both'),el('button',{class:'btn pri',onclick:()=>this.go(()=>this.open(id,'swap'))},'Use the online one')]);
 const to=how==='both'?uid()+uid():id;d.id=to;d.name=String(d.name||'Design').slice(0,40-(how==='both'?7:0))+(how==='both'?' online':'');files.set('design.json',new TextEncoder().encode(JSON.stringify(d)));
 if(how==='swap')await api('design/'+to,{method:'DELETE'});for(const[n,b]of files)if(n!=='design.json')await api('design/'+to+'/'+n,{method:'POST',body:b});await api('design/'+to+'/name.txt',{method:'POST',body:d.name});await api('design/'+to+'/design.json',{method:'POST',body:files.get('design.json')});
 shut();clearTimeout(st);dirtyPaint.clear();D.unsaved=false;await openDesign(to);D.unsaved=true;later();toast('Opened '+d.name)},
async go(fn){if(this.busy)return;this.busy=true;try{await fn()}catch(e){toast(e.message,7000);if(!$('#modal').hidden)designsDlg()}finally{this.busy=false}},
ask(title,text,yes,fn){dlg(title,el('p',{},text),[el('button',{class:'btn',onclick:designsDlg},'Keep'),el('button',{class:'btn danger',onclick:()=>this.go(async()=>{await fn();await designsDlg()})},yes)])},
box(){const b=el('div',{class:'online'});if(!this.can)return b;const m=this.me,btn=(t,fn,c='btn')=>el('button',{class:c,onclick:e=>{const x=e.currentTarget;x.disabled=true;this.go(fn).finally(()=>x.disabled=false)}},t);
 if(!m){b.append(el('h3',{},'Online designs'),el('p',{},'Log in to save designs online and open them on the site or in the PC app.'),btn('Log in with Discord',()=>this.login(),'btn pri'),el('p',{class:'fine'},'We only see your Discord name and picture, never your email or password. Only your Discord ID and the designs you save are kept, and you can delete them at any time.'),el('h3',{class:'here'},this.app?'On this PC':'In this browser'));return b}
 const list=el('div',{class:'cards'},el('p',{},'Loading'));
 b.append(el('h3',{},'Online designs'),el('p',{},'Logged in as '+m.name),el('div',{class:'onbtn'},btn('Save this design online',async()=>{await this.put();toast('Saved online');await designsDlg()},'btn pri'),btn('Log out',async()=>{try{await this.call('logout',{method:'POST'})}catch{}this.me=null;await designsDlg()}),btn('Delete everything online',async()=>this.ask('Delete everything online?','This deletes all your online designs and logs you out everywhere. It cannot be undone. Designs in this browser stay.','Delete it all',async()=>{await this.call('forget',{method:'POST'});this.me=null;toast('Everything online was deleted')}),'btn danger')),list,el('h3',{class:'here'},this.app?'On this PC':'In this browser'));
 this.call('list').then(r=>r.json()).then(L=>list.replaceChildren(...(L.length?L.map(d=>{const c=el('button',{class:'card',onclick:()=>this.go(()=>this.open(d.id))},el('img',{class:'im',alt:'',src:d.thumb||''}),el('div',{class:'tx'},el('b',{},d.name),el('small',{},new Date(d.updated).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})))),x=el('span',{class:'ib',role:'button',title:'Delete',html:IC.del});x.onclick=e=>{e.stopPropagation();this.ask('Delete '+d.name+' online?','The online copy cannot be brought back. A copy in this browser stays.','Delete',()=>this.call('delete?id='+d.id,{method:'POST'}))};c.append(x);return c}):[el('p',{},'Nothing online yet.')]))).catch(e=>{list.replaceChildren(el('p',{},e.message))});
 return b}};
// the first screen. Skipping lasts until the app or the browser tab is closed
Online.gate=function(msg){const g=$('#gate'),say=t=>{$('#gmsg').textContent=t||''},go=$('#glogin'),skip=$('#gskip');if(!this.can||this.me||(!msg&&sessionStorage.getItem('dz_skip')))return;say(msg);go.disabled=false;g.hidden=false;go.focus({focusVisible:false});
 skip.onclick=()=>{this.turn++;sessionStorage.setItem('dz_skip','1');g.hidden=true};
 go.onclick=async()=>{go.disabled=true;say('Opening Discord');try{await this.login(()=>say('Your browser just opened Discord. Press Authorize there, then come back here.'));if(this.app&&this.me)g.hidden=true}catch(e){say(e.message)}finally{if(this.app)go.disabled=false}}};
Online.returned().then(()=>Online.gate());
