/* TAKOYONKE cloud layer: login, register, branch sync, owner dashboard */
(function(){
var C=window.TAKO_CONFIG||{},LEG="takoyonke_v3",me=null,sb=null,sync={},pushT=0,pushing=false,BN={},st="pend";
var OW={rec:[],pr:[],br:[],b:"all",r:"7"};
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function peso(n){return"\u20b1"+Number(n||0).toLocaleString("en-PH",{maximumFractionDigits:2})}
function hash(s){var h=5381,i=s.length;while(i)h=h*33^s.charCodeAt(--i);return String(h>>>0)}
function mail(u){return String(u).toLowerCase().replace(/[^a-z0-9._]/g,"")+"@takoyonke.app"}
function dstr(t){var d=new Date(t),p=function(n){return String(n).padStart(2,"0")};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())}
function when(t){return new Date(t).toLocaleString("en-PH",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}
function dlab(k){return new Date(k+"T00:00:00").toLocaleDateString("en-PH",{weekday:"short",month:"short",day:"numeric"})}
function exp(d){var x=0;(d.petty||[]).forEach(function(e){if(e.t==="out")x+=e.a});return x}
var RK={g:0,l:1,z:2};
function worst(it){return RK[it.a.s]>=RK[it.b.s]?it.a.s:it.b.s}

/* ---------- styles + gate ---------- */
var css=document.createElement("style");css.textContent=
".cl-full{position:fixed;inset:0;z-index:9000;background:var(--bg);overflow:auto;padding:max(16px,env(safe-area-inset-top)) 16px 40px;color:var(--ink)}"+
".cl-box{max-width:460px;margin:0 auto;display:flex;flex-direction:column;gap:10px}"+
".cl-logo{width:84px;height:84px;border-radius:50%;margin:10px auto 0;display:block}"+
".cl-box h2{text-align:center;margin:0;color:var(--red);letter-spacing:.2em;font-size:16px}"+
".cl-box input:not([type=checkbox]),.cl-box select{height:46px;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:0 14px;font-size:16px}"+
".cl-tabs,.cl-chips{display:flex;gap:6px;flex-wrap:wrap}"+
".cl-tabs button,.cl-chips button{flex:1;min-height:40px;padding:0 12px;border-radius:99px;border:1px solid var(--line);background:var(--card);font-weight:700;font-size:13px}"+
".cl-tabs .on,.cl-chips .on{background:var(--red);color:#fff;border-color:var(--red)}"+
".cl-m{min-height:18px;margin:0;font-size:13px;color:var(--red);text-align:center}"+
".cl-ck{display:flex;gap:8px;align-items:center;font-size:14px}"+
".cl-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:10px}"+
".cl-card h3{margin:0 0 4px;font-size:15px}"+
".cl-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}"+
".cl-tiles div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px}.cl-tiles span{font-size:12px;color:var(--muted)}.cl-tiles b{display:block;font-size:19px}"+
".cl-row{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:14px;align-items:center}"+
".cl-row small,.cl-sub{display:block;color:var(--muted);font-size:12px}"+
".cl-b{font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px}.cl-l{background:#fff1c9;color:#8a6100}.cl-z{background:#ffd9de;color:#a01227}"+
".cl-sm{height:34px!important;font-size:13px!important;padding:0 12px!important}"+
"#clDot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-left:4px;background:#e0a100}"+
"#clDot.ok{background:#2e9e5b}#clDot.off{background:#999}#clDot.err{background:#c8283e}";
document.head.appendChild(css);
var logo=(document.querySelector(".brand img")||{}).src||"";
var g=document.createElement("div");g.className="cl-full";document.body.appendChild(g);
function gate(h){bootDone();g.innerHTML='<div class="cl-box"><img class="cl-logo" src="'+logo+'" alt=""><h2>TAKOYONKE</h2><div class="cl-form">'+h+'</div></div>';g.classList.remove("hide")}
function msg(t){var m=$("clM");if(m)m.textContent=t||""}
function tabs(on){return'<div class="cl-tabs"><button id="clT1" class="'+(on?"":"on")+'">Log in</button><button id="clT2" class="'+(on?"on":"")+'">Register</button></div>'}

/* ---------- offline accounts ---------- */
function jget(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v===null?d:v}catch(e){return d}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function uname(u){return mail(u).split("@")[0]}
function accts(){return jget("tako_accts",{})}
function setAcct(u,a){var o=accts();if(a)o[u]=a;else delete o[u];jset("tako_accts",o)}
function b64(a){return btoa(String.fromCharCode.apply(null,new Uint8Array(a)))}
function unb(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
async function phash(p,salt){var k=await crypto.subtle.importKey("raw",new TextEncoder().encode(p),"PBKDF2",false,["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:unb(salt),iterations:150000},k,256))}
/* password waiting to be sent when online: encrypted with a key that cannot be exported from this phone */
function vkey(){return new Promise(function(res,rej){var o=indexedDB.open("tako_vault",1);
  o.onupgradeneeded=function(){o.result.createObjectStore("k")};o.onerror=function(){rej(o.error)};
  o.onsuccess=async function(){var db=o.result,fresh=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
    var st2=db.transaction("k","readwrite").objectStore("k"),g2=st2.get(1);
    g2.onsuccess=function(){if(g2.result)res(g2.result);else{st2.put(fresh,1);res(fresh)}};g2.onerror=function(){rej(g2.error)}}})}
async function seal(p){var iv=crypto.getRandomValues(new Uint8Array(12));return{iv:b64(iv),d:b64(await crypto.subtle.encrypt({name:"AES-GCM",iv:iv},await vkey(),new TextEncoder().encode(p)))}}
async function unseal(s){return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unb(s.iv)},await vkey(),unb(s.d)))}
async function remember(u,p,profile,waiting){
  var salt=b64(crypto.getRandomValues(new Uint8Array(16)));
  setAcct(u,{salt:salt,hash:await phash(p,salt),profile:profile,wait:waiting?await seal(p):null});
}
/* true when the request failed because there is no usable internet */
function netErr(e){return!!e&&(e.name==="AuthRetryableFetchError"||!e.status||e.status>=500)}
function limit(p){return Promise.race([p,new Promise(function(res){setTimeout(function(){res({data:{},error:{name:"AuthRetryableFetchError"}})},8000)})])}
function online(){return!!sb&&navigator.onLine}
function keepMe(p){me=p;jset("tako_me",p);try{localStorage.removeItem("tako_out")}catch(e){}}

/* connect the person using the app to the cloud; true only when it is safe to sync */
var linking=null;
function ready(){if(!linking)linking=link().catch(function(){return false}).then(function(v){linking=null;return v});return linking}
async function link(){
  if(!me||!online())return false;
  var u=uname(me.username),a=accts()[u],gs=await sb.auth.getSession(),s=gs.data.session;
  if(gs.error)return false;
  if(!s||s.user.email!==mail(u)){
    if(!a||!a.wait){if(!me.local)out();return false}   /* sign-in expired: log in again */
    var p=await unseal(a.wait),r=await limit(sb.auth.signInWithPassword({email:mail(u),password:p}));
    if(r.error&&netErr(r.error))return false;
    if(r.error){
      if(!me.local){setAcct(u,null);out();return false}   /* removed by the owner, or password changed */
      var n=await limit(sb.auth.signUp({email:mail(u),password:p,options:{data:{full_name:me.full_name,branch_id:me.branch_id}}}));
      if(n.error){if(!netErr(n.error))viewRename();return false}
      if(!n.data.session){r=await limit(sb.auth.signInWithPassword({email:mail(u),password:p}));if(r.error)return false}else r=n;
    }
    s=r.data.session;
  }
  var q=await sb.from("profiles").select("*").eq("id",s.user.id).maybeSingle();
  if(q.error)return false;
  if(!q.data){setAcct(u,null);out();return false}
  var pa=jget("tako_avp_"+u,null);
  if(pa){q.data.avatar=pa;if(!window._avBad){var ra=await sb.rpc("set_my_avatar",{img:pa});if(!ra.error){try{localStorage.removeItem("tako_avp_"+u)}catch(e){}}else window._avBad=1}}
  var old=me;keepMe(q.data);window.TAKO_USER=me;
  if(a){a.profile=me;a.wait=null;setAcct(u,a)}
  if(!old.local&&(old.approved!==me.approved||old.branch_id!==me.branch_id||old.role!==me.role)){location.reload();return false}
  if(!me.approved){location.reload();return false}
  return true;
}
function viewRename(){
  if($("clNew"))return;
  gate('<div class="cl-card"><h3>Choose another username</h3><p class="cl-sub">"'+esc(me.username)+'" is already used. Your records stay on this phone.</p></div><input id="clNew" placeholder="New username" autocapitalize="none"><button class="btn main" id="clGo">Save</button><p class="cl-m" id="clM"></p>');
  $("clGo").onclick=async function(){var u=uname($("clNew").value.trim()),a=accts(),old=uname(me.username);
    if(!u||u==="owner"||a[u]){msg("Use a different username.");return}
    var x=a[old];x.profile.username=u;x.profile.id="local:"+u;setAcct(u,x);setAcct(old,null);keepMe(x.profile);g.classList.add("hide");if(await ready())pull()};
}
async function offlineLogin(u,p){
  var a=accts()[u];
  if(!a){msg("This account has not been used on this phone yet.");return}
  if(await phash(p,a.salt)!==a.hash){msg("Wrong username or password.");return}
  if(!a.wait){a.wait=await seal(p);setAcct(u,a)}
  keepMe(a.profile);enter();
}

/* ---------- login / register / owner setup ---------- */
css.textContent+=".cl-link{background:none;border:0;color:var(--muted);font-size:13px;text-decoration:underline;padding:8px;margin:0 auto}.cl-note{font-size:12.5px;color:var(--muted);text-align:center;margin:0}";
css.textContent+=".cl-full:not(.ow){background:radial-gradient(130% 55% at 50% -8%,rgba(208,34,47,.24),transparent 62%),radial-gradient(70% 45% at 100% 100%,rgba(240,191,90,.18),transparent 70%),var(--bg);font-family:\"Plus Jakarta Sans\",system-ui,-apple-system,\"Segoe UI\",sans-serif}.cl-box{max-width:420px;gap:0;padding-top:max(14px,3vh)}.cl-logo{width:108px;height:108px;margin:8px auto 0;border:3px solid var(--card);box-shadow:0 0 0 2px rgba(240,191,90,.8),0 20px 36px -14px rgba(163,15,29,.6);animation:clUp .6s both}.cl-box h2{font-family:var(--serif);font-size:29px;font-weight:700;letter-spacing:.26em;text-indent:.26em;margin:18px 0 0;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:clUp .6s .08s both}.cl-box h2::after{content:\"\";display:block;width:46px;height:3px;border-radius:3px;margin:10px auto 0;background:var(--gold);-webkit-text-fill-color:initial}.cl-form{display:flex;flex-direction:column;gap:12px;margin-top:22px;padding:18px;background:var(--card);border:1px solid var(--line);border-radius:28px;box-shadow:var(--shadow),0 28px 50px -30px rgba(163,15,29,.45);animation:clUp .6s .16s both}.cl-tabs{flex-wrap:nowrap;gap:4px;padding:4px;background:var(--card2);border:1px solid var(--line);border-radius:999px}.cl-tabs button{min-height:42px;border:0;background:transparent;color:var(--muted);font-size:14px;font-weight:700;border-radius:999px;transition:.2s}.cl-tabs .on{background:var(--grad);color:#fff;box-shadow:0 10px 18px -10px rgba(208,34,47,.85)}.cl-box input:not([type=checkbox]),.cl-box select{height:54px;border:1.5px solid var(--line);border-radius:17px;background:var(--card2);color:var(--ink);padding:0 16px;font-size:16px;font-family:inherit;outline:0;transition:border-color .2s,box-shadow .2s,background .2s}.cl-box input:focus,.cl-box select:focus{border-color:var(--red);background:var(--card);box-shadow:0 0 0 4px rgba(208,34,47,.13)}.cl-box input::placeholder{color:var(--muted);opacity:.8}.cl-box .btn.main{height:56px;margin-top:2px;font-size:16px;font-weight:750;letter-spacing:.02em;border-radius:18px;background:var(--grad);color:#fff;border:0}.cl-box .btn.main:active{transform:scale(.985)}.cl-m{min-height:0;font-weight:600}.cl-m:empty{display:none}.cl-note{font-size:12.5px;line-height:1.45}.cl-link{align-self:center;width:auto;margin:0 auto;padding:6px 10px;font-size:13px;font-weight:600;text-decoration:none;color:var(--muted);border-bottom:1px dashed var(--muted)}@keyframes clUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}";
function viewLogin(m){
  gate(tabs(0)+'<input id="clU" placeholder="Username" autocapitalize="none" autocomplete="username"><input id="clP" type="password" placeholder="Password" autocomplete="current-password"><button class="btn main" id="clGo">Log in</button><p class="cl-m" id="clM">'+esc(m||"")+'</p><button class="cl-link" id="clOwn">Owner first-time setup</button>');
  $("clT2").onclick=viewReg;$("clGo").onclick=doLogin;$("clOwn").onclick=viewOwnSetup;
  $("clP").onkeydown=function(e){if(e.key==="Enter")doLogin()};
}
async function viewReg(){
  var bs=jget("tako_branches",[]);
  if(!bs.length&&online())bs=await getBranches();
  gate(tabs(1)+'<p class="cl-note">Employee registration. Choose the branch you start in. You can change it later from your menu when you are on duty somewhere else.</p><input id="clN" placeholder="Full name"><input id="clU" placeholder="Username (letters / numbers)" autocapitalize="none"><input id="clP" type="password" placeholder="Password (at least 6 characters)">'+
   '<select id="clB">'+(bs.length?bs.map(function(b){return'<option value="'+esc(b.id)+'">Branch: '+esc(b.name)+'</option>'}).join(""):'<option value="">Connect once to load branches</option>')+'</select>'+
   '<button class="btn main" id="clGo">Create account</button><p class="cl-m" id="clM"></p>');
  $("clT1").onclick=function(){viewLogin()};$("clGo").onclick=doReg;
}
function viewOwnSetup(){
  gate('<p class="cl-note"><b>Owner first-time setup</b><br>Do this once. Your username will be <b>owner</b>.</p><input id="clK" placeholder="Setup key" autocapitalize="none"><input id="clP" type="password" placeholder="Choose the owner password"><button class="btn main" id="clGo">Create owner account</button><p class="cl-m" id="clM"></p><button class="cl-link" id="clBk">Back to log in</button>');
  $("clGo").onclick=doOwnSetup;$("clBk").onclick=function(){viewLogin()};
}
async function doLogin(){
  var u=uname($("clU").value.trim()),p=$("clP").value;if(!u||!p){msg("Enter username and password.");return}
  msg("Signing in...");
  if(online()){
    var r=await limit(sb.auth.signInWithPassword({email:mail(u),password:p}));
    if(!r.error){await loadMe(r.data.user.id,p);return}
    var a=accts()[u];
    if(!netErr(r.error)&&!(a&&a.profile.local)){msg("Wrong username or password.");return}
  }
  offlineLogin(u,p);
}
async function doReg(){
  var n=$("clN").value.trim(),u=$("clU").value.trim(),p=$("clP").value;
  if(!n||!u){msg("Enter your name and a username.");return}
  if(mail(u)===mail("owner")){msg("That username is reserved.");return}
  if(p.length<6){msg("Password must be at least 6 characters.");return}
  var b=$("clB").value;u=uname(u);
  if(!b){msg("Connect once to load the branch list.");return}
  msg("Creating account...");
  if(online()){
    var r=await limit(sb.auth.signUp({email:mail(u),password:p,options:{data:{full_name:n,branch_id:b}}}));
    if(!r.error){if(!r.data.session){viewLogin("Account created. Now log in.");return}await loadMe(r.data.user.id,p);return}
    if(!netErr(r.error)){msg(/already/i.test(r.error.message)?"That username is taken.":"Could not register. Try another username.");return}
  }
  if(accts()[u]){msg("That username is taken.");return}
  var prof={id:"local:"+u,username:u,full_name:n,branch_id:b,role:"staff",approved:true,local:true};
  await remember(u,p,prof,true);keepMe(prof);enter();
}
async function doOwnSetup(){
  var k=$("clK").value.trim(),p=$("clP").value;
  if(!k){msg("Enter the setup key.");return}
  if(!online()){msg("Owner setup is done once, while connected.");return}
  if(p.length<6){msg("Password must be at least 6 characters.");return}
  msg("Creating owner account...");
  var r=await sb.auth.signUp({email:mail("owner"),password:p,options:{data:{full_name:"Owner",owner_key:k}}});
  if(r.error){msg("Wrong setup key, or the owner account already exists. Use Log in.");return}
  if(!r.data.session){viewLogin("Owner created. Now log in as owner.");return}
  await loadMe(r.data.user.id,p);
}
async function loadMe(id,p){
  var r=await sb.from("profiles").select("*").eq("id",id).maybeSingle();
  if(r.error||!r.data){viewLogin(r.error?"":"Profile not found. Ask the owner for help.");if(r.error&&p)msg("Please try again.");return}
  keepMe(r.data);if(p)await remember(uname(me.username),p,me,false);enter();
}
async function out(){
  try{localStorage.removeItem("tako_me");localStorage.setItem("tako_out","1")}catch(e){}
  try{if(online())await limit(sb.auth.signOut())}catch(e){}
  try{Object.keys(localStorage).forEach(function(k){if(/^sb-.*-auth-token/.test(k))localStorage.removeItem(k)})}catch(e){}
  location.reload();
}
function enter(){
  if(!me.approved){gate('<div class="cl-card"><h3>Waiting for approval</h3><p class="cl-sub">Hi '+esc(me.full_name)+'. The owner must approve your account first.</p></div><button class="btn main" id="clChk">Check again</button><button class="btn" id="clOut">Sign out</button>');
    $("clChk").onclick=function(){if(online())loadMe(me.id)};$("clOut").onclick=out;return}
  g.classList.add("hide");
  if(me.role==="owner")startOwner();else{startStaff();bootDone()}
}

/* ---------- staff: per-branch data + sync ---------- */
function setSt(s){st=s;var d=$("clDot");if(d)d.className=s==="ok"?"ok":s==="off"?"off":s==="err"?"err":""}
async function getBranches(){var d=null;if(online()){try{var r=await sb.from("branches").select("*").order("sort");if(!r.error&&r.data&&r.data.length){d=r.data;jset("tako_branches",d)}}catch(e){}}
  d=d||jget("tako_branches",[]);d.forEach(function(b){BN[b.id]=b.name});return d}
function startStaff(){
  if(window._cl)return;window._cl=1;window.TAKO_USER=me;
  KEY=LEG+"_"+me.branch_id;
  try{sync=JSON.parse(localStorage.getItem("tako_sync_"+me.branch_id))||{}}catch(e){sync={}}
  var _s=save;save=function(){_s();clearTimeout(pushT);pushT=setTimeout(push,1500)};
  S={days:{}};tmp=null;load();cur=today();renderAll();setTab("w");carryInit();ready().then(function(ok){if(ok)presStaff()});
  var rb=document.createElement("button");rb.id="clReload";rb.type="button";rb.setAttribute("aria-label","Reload and sync");rb.title="Reload / sync";rb.innerHTML=svg("ref",20);
  var tb=$("themeBtn");if(tb&&tb.parentNode)tb.parentNode.insertBefore(rb,tb.nextSibling);else(document.querySelector(".datebar")||document.body).appendChild(rb);rb.onclick=reloadNow;
  var b=document.createElement("button");b.id="clAcc";b.type="button";b.innerHTML='<b>'+accIn()+'</b><span id="clDot"></span>';b.setAttribute("aria-label","Account");
  (document.querySelector(".datebar")||document.body).appendChild(b);b.onclick=openAcct;
  getBranches().then(function(){setSt(st)});
  window.addEventListener("online",function(){getBranches();pull()});window.addEventListener("offline",function(){setSt("off")});
  document.addEventListener("visibilitychange",function(){if(!document.hidden)pull()});
  pull();
}
function saveSync(){try{localStorage.setItem("tako_sync_"+me.branch_id,JSON.stringify(sync))}catch(e){}}
async function push(){
  if(!me||pushing)return;if(!online()||!(await ready())){setSt("off");return}
  var rows=[],hs={};
  Object.keys(S.days).forEach(function(k){var h=hash(JSON.stringify(S.days[k]));if(sync[k]!==h){rows.push({branch_id:me.branch_id,day:k,data:S.days[k],updated_by:me.id,updated_at:new Date().toISOString()});hs[k]=h}});
  if(!rows.length){setSt("ok");return}
  pushing=true;setSt("pend");
  var r=await sb.from("day_records").upsert(rows,{onConflict:"branch_id,day"});
  pushing=false;
  if(r.error){setSt("err");return}
  for(var k in hs)sync[k]=hs[k];saveSync();setSt("ok");
}
async function pull(){
  if(!me||!online()||!(await ready())){setSt("off");return}
  var r=await sb.from("day_records").select("day,data").eq("branch_id",me.branch_id),ch=false;
  if(r.error){setSt("err");return}
  (r.data||[]).forEach(function(row){
    var k=row.day,loc=S.days[k],lh=loc?hash(JSON.stringify(loc)):null,ch2=hash(JSON.stringify(row.data));
    if(loc&&sync[k]!==lh)return;            // unsent local changes win; they will be pushed
    if(lh!==ch2){S.days[k]=row.data;ch=true}
    sync[k]=ch2;
  });
  saveSync();if(ch){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}renderAll()}
  await push();
}
var rlBusy=false;
async function reloadNow(){
  if(rlBusy)return;rlBusy=true;var b=$("clReload"),off=!navigator.onLine,ok=false;if(b)b.classList.add("spin");
  try{clearTimeout(pushT);if(!off){await push();await pull();ok=(st==="ok")}}catch(e){}
  if(b)b.classList.remove("spin");rlBusy=false;
  toast(off?"Offline. Saved on this phone, will upload when online.":ok?"Synced just now":"Could not sync. Will retry.",1);
}
function legacyDays(){try{return(JSON.parse(localStorage.getItem(LEG))||{}).days||{}}catch(e){return{}}}
/* ---------- owner dashboard ---------- */
var ow=null,owT=0,RMT=0,BC=["#c8283e","#e6a21f","#2a9d8f","#7b4bb7","#e76f51"];
var IC={o:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 c:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
 h:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 k:'<path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
 t:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.5 3.3-5.5 6.5-5.5s5.8 2 6.5 5.5M16 4.8a3.5 3.5 0 010 6.4M18 14.8c2 .7 3.2 2.4 3.5 5"/>',
 moon:'<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 ref:'<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
 out:'<path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H4"/>'};
function svg(k,w){return'<svg viewBox="0 0 24 24" width="'+(w||18)+'" height="'+(w||18)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+IC[k]+'</svg>'}
var cs2=document.createElement("style");cs2.textContent=
".ow{--o-bg:#f4f5f7;--o-bg2:#f7f8fa;--o-card:#fff;--o-line:#e8eaee;--o-ink:#1f2937;--o-mut:#6b7280;--o-acc:#3d6f94;--o-accs:#e8f0f6;--o-on:#fff;--o-ok:#2f855a;--o-okb:#e6f4ec;--o-warn:#a8741a;--o-warnb:#fcf3de;--o-bad:#b4414a;--o-badb:#fbeaec;--o-track:#eceef2}"+
"html[data-theme=dark] .ow{--o-bg:#12151a;--o-bg2:#1f252d;--o-card:#1a1f26;--o-line:#2a313b;--o-ink:#e8ecf1;--o-mut:#9aa4b2;--o-acc:#7fb0d6;--o-accs:#22313d;--o-on:#10202c;--o-ok:#5fc08a;--o-okb:#183226;--o-warn:#e2b25a;--o-warnb:#352b14;--o-bad:#e58a92;--o-badb:#3a2024;--o-track:#262d37}"+
".ow.cl-full{padding:0;background:var(--o-bg);color:var(--o-ink);font-size:13px;line-height:1.45}.ow *{box-sizing:border-box}.ow button{font-family:inherit}"+
".o-wrap{max-width:1040px;margin:0 auto;padding:0 18px 110px}"+
".o-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(14px + env(safe-area-inset-top)) 0 12px}"+
".o-id{display:flex;align-items:center;gap:10px;min-width:0}.o-id img{width:34px;height:34px;border-radius:50%;border:1px solid var(--o-line)}.o-id b{display:block;font-size:14px;font-weight:700}.o-id span{display:block;font-size:11.5px;color:var(--o-mut)}"+
".o-ac{display:flex;gap:8px}.o-ib{width:36px;height:36px;border-radius:10px;border:1px solid var(--o-line);background:var(--o-card);color:var(--o-mut);display:grid;place-items:center}"+
".o-pt{margin:6px 0 16px}.o-pt h2{margin:0;font-size:21px;font-weight:700;letter-spacing:-.01em}.o-pt span{font-size:12px;color:var(--o-mut)}"+
".o-fil{background:var(--o-card);border:1px solid var(--o-line);border-radius:14px;padding:14px 16px;margin-bottom:16px;display:grid;gap:12px}"+
".o-fg label{display:block;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--o-mut);margin-bottom:7px}"+
".o-sg{display:flex;flex-wrap:wrap;gap:6px}.o-sg button{height:32px;padding:0 10px;border-radius:8px;border:1px solid var(--o-line);background:var(--o-bg2);color:var(--o-ink);font-size:12px;font-weight:500;white-space:nowrap}.o-sg .on{background:var(--o-acc);border-color:var(--o-acc);color:var(--o-on);font-weight:600}"+
".o-bd{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}@media(min-width:820px){.o-bd{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.o-bd .full{grid-column:1/-1}}"+
".o-c{background:var(--o-card);border:1px solid var(--o-line);border-radius:14px;padding:18px}.o-c h3{margin:0 0 14px;font-size:14px;font-weight:700;display:flex;justify-content:space-between;align-items:center;gap:8px}.o-c h3 small{font-size:12px;font-weight:500;color:var(--o-mut)}"+
".o-kg{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(min-width:820px){.o-kg{grid-template-columns:repeat(4,1fr)}}"+
".o-k{background:var(--o-card);border:1px solid var(--o-line);border-radius:14px;padding:14px 16px}.o-k>span:first-child{display:block;font-size:12px;color:var(--o-mut)}.o-k b{display:block;font-size:20px;font-weight:700;margin:4px 0 6px;letter-spacing:-.01em}.o-k small{font-size:11.5px;color:var(--o-mut)}"+
".o-dl{display:inline-block;font-size:11.5px;font-weight:600;padding:2px 7px;border-radius:6px;margin-right:6px}.o-dl.up{background:var(--o-okb);color:var(--o-ok)}.o-dl.dn{background:var(--o-badb);color:var(--o-bad)}"+
".o-r{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--o-line)}.o-r:first-of-type{border-top:0;padding-top:2px}.o-r small,.o-sub{display:block;color:var(--o-mut);font-size:12px}.o-tap{cursor:pointer}"+
".o-p{font-size:11px;font-weight:600;padding:3px 9px;border-radius:6px;white-space:nowrap}.o-p.z{background:var(--o-badb);color:var(--o-bad)}.o-p.l{background:var(--o-warnb);color:var(--o-warn)}.o-p.g{background:var(--o-okb);color:var(--o-ok)}"+
".o-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px}"+
".o-pg{height:6px;border-radius:99px;background:var(--o-track);overflow:hidden;margin-top:8px}.o-pg i{display:block;height:100%;border-radius:99px;background:var(--o-acc)}"+
".o-cg{display:grid;grid-template-columns:40px minmax(0,1fr);gap:8px}.o-y{height:150px;display:flex;flex-direction:column;justify-content:space-between;text-align:right;font-size:11px;color:var(--o-mut);line-height:1;margin-top:-5px}"+
".o-pl{height:150px;border-bottom:1px solid var(--o-line);background:repeating-linear-gradient(to bottom,var(--o-line) 0 1px,transparent 1px 37.5px)}.o-bs{display:flex;align-items:flex-end;justify-content:space-between;gap:4px;height:100%;padding:0 2px}"+
".o-b{flex:1;max-width:48px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;min-width:0}.o-b div:first-child{border-radius:3px 3px 0 0}"+
".o-x{display:flex;justify-content:space-between;font-size:11px;color:var(--o-mut);margin:8px 0 0 48px}.o-x.e span{flex:1;text-align:center}"+
".o-lg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--o-mut);margin-top:12px}"+
".o-dn{width:116px;height:116px;border-radius:50%;display:grid;place-items:center;flex:none}.o-dn>div{width:76px;height:76px;border-radius:50%;background:var(--o-card);display:grid;place-items:center;text-align:center;align-content:center}.o-dn b{font-size:15px;line-height:1.1}.o-dn span{font-size:11px;color:var(--o-mut)}"+
".o-tb{display:grid;grid-template-columns:minmax(0,1.3fr) 1fr 1fr .7fr;gap:8px;align-items:center;padding:12px 0;border-top:1px solid var(--o-line);font-size:12.5px}.o-tb.h{border:0;padding:0 0 8px;font-size:11px;color:var(--o-mut);font-weight:600;text-transform:uppercase;letter-spacing:.05em}.o-tb>*:not(:first-child){text-align:right}"+
".o-mn{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}.o-mn b{font-size:16px;font-weight:700}.o-mn button{height:34px;min-width:34px;padding:0 12px;border-radius:8px;border:1px solid var(--o-line);background:var(--o-bg2);color:var(--o-ink);font-size:13px;font-weight:600}.o-mn span{display:flex;gap:6px}"+
".o-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.o-cal .w{font-size:11px;font-weight:600;color:var(--o-mut);text-align:center;padding-bottom:4px}"+
".o-cd{border:1px solid transparent;border-radius:10px;min-height:56px;padding:6px 2px 5px;background:var(--o-bg2);display:flex;flex-direction:column;align-items:center;justify-content:space-between;color:var(--o-ink);min-width:0;overflow:hidden}.o-cd b{font-size:12px;font-weight:600}.o-cd em{font-style:normal;font-size:10.5px;font-weight:600;color:var(--o-acc)}"+
".o-cd span{display:flex;gap:2px;min-height:6px}.o-cd span i{width:5px;height:5px;border-radius:50%}.o-cd.has{background:linear-gradient(rgba(61,111,148,calc(var(--i)*.2)),rgba(61,111,148,calc(var(--i)*.2))),var(--o-bg2)}"+
".o-cd.td{border-color:var(--o-acc)}.o-cd.sel{background:var(--o-acc);color:var(--o-on)}.o-cd.sel em{color:var(--o-on)}.o-cd.x{visibility:hidden}"+
".o-dd{padding:14px 0;border-top:1px solid var(--o-line)}.o-dd:first-of-type{border-top:0;padding-top:2px}.o-dh{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13.5px}.o-dh b:nth-child(2){flex:1}.o-dm{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:12px;color:var(--o-mut);margin-top:6px}.o-dm b{color:var(--o-ink);font-weight:600}"+
".o-tg{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.o-tg span{background:var(--o-accs);color:var(--o-acc);font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:6px}.o-tg .z{background:var(--o-badb);color:var(--o-bad)}.o-tg .l{background:var(--o-warnb);color:var(--o-warn)}"+
"details.o-dt summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:10px}details.o-dt summary::-webkit-details-marker{display:none}details.o-dt[open] summary{margin-bottom:10px}"+
".o-bt{height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--o-line);background:var(--o-bg2);color:var(--o-ink);font-weight:600;font-size:12px}.o-bt.w{background:var(--o-badb);border-color:transparent;color:var(--o-bad)}"+
".o-sk{display:flex;height:6px;border-radius:99px;overflow:hidden;background:var(--o-track);margin:12px 0 4px}.o-sk i{display:block;height:100%}"+
".o-ib.spin svg{animation:ospin .8s linear infinite}@keyframes ospin{to{transform:rotate(360deg)}}.o-ts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(82px + env(safe-area-inset-bottom));z-index:9300;background:#1f2937;color:#fff;font:600 12.5px/1.3 system-ui,sans-serif;padding:9px 16px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.25)}.o-nav{position:fixed;left:0;right:0;bottom:0;z-index:9100;background:var(--o-card);border-top:1px solid var(--o-line);padding:6px 8px calc(6px + env(safe-area-inset-bottom))}.o-nv{max-width:560px;margin:0 auto;display:grid;grid-template-columns:repeat(5,1fr)}"+
".o-nv button{border:0;background:none;color:var(--o-mut);font-size:10.5px;font-weight:600;display:flex;flex-direction:column;align-items:center;gap:3px;position:relative;padding:2px 0}.o-nv .ic{display:grid;place-items:center;width:44px;height:28px;border-radius:14px}.o-nv svg{width:20px;height:20px}"+
".o-nv .on{color:var(--o-acc)}.o-nv .on .ic{background:var(--o-accs)}.o-nv em{position:absolute;top:-3px;left:55%;background:var(--o-bad);color:#fff;font-style:normal;font-size:9.5px;font-weight:700;border-radius:99px;padding:1px 5px}";
document.head.appendChild(cs2);
/* ---------- owner UI refresh: match the staff Home visual system ---------- */
var ownerTheme=document.createElement("style");ownerTheme.textContent=".ow{--o-bg:var(--bg);--o-bg2:var(--card2);--o-card:var(--card);--o-line:var(--line);--o-ink:var(--ink);--o-mut:var(--muted);--o-acc:var(--red);--o-accs:var(--soft);--o-on:#fff;--o-ok:var(--ok);--o-okb:var(--okbg);--o-warn:var(--warn);--o-warnb:var(--warnbg);--o-bad:var(--bad);--o-badb:var(--badbg);--o-track:var(--track);font-family:\"Plus Jakarta Sans\",system-ui,-apple-system,\"Segoe UI\",sans-serif}.ow *{font-family:inherit}.ow.cl-full{padding:0 0 calc(108px + env(safe-area-inset-bottom));background:var(--page);color:var(--ink);font-size:14px;line-height:1.4}.ow .o-wrap{position:relative;isolation:isolate;max-width:560px;min-height:100vh;margin:0 auto;padding:0 16px 24px;background:var(--bg)}.ow .o-wrap::before{content:\"\";position:absolute;z-index:-1;top:0;left:0;right:0;height:calc(206px + env(safe-area-inset-top));border-radius:0 0 34px 34px;background:radial-gradient(90% 120% at 100% 0%,rgba(240,191,90,.34),transparent 55%),radial-gradient(60% 80% at 0% 100%,rgba(255,255,255,.12),transparent 60%),linear-gradient(150deg,#e5313d 0%,#b5121f 52%,#68091a 100%);box-shadow:0 22px 40px -26px rgba(104,9,26,.8)}html[data-theme=dark] .ow .o-wrap::before{background:radial-gradient(90% 120% at 100% 0%,rgba(240,191,90,.20),transparent 55%),linear-gradient(150deg,#8f1624 0%,#4b0c16 55%,#220609 100%)}.ow .o-top{margin:0;padding:calc(16px + env(safe-area-inset-top)) 0 6px;background:none;color:#fff}.ow .o-id{gap:12px}.ow .o-id img{width:44px;height:44px;border:2px solid rgba(240,191,90,.85);box-shadow:0 6px 14px -4px rgba(0,0,0,.45)}.ow .o-id b{font-family:var(--serif);font-size:15px;letter-spacing:.2em;font-weight:700;text-transform:uppercase;color:#fff}.ow .o-id span{font-size:11.5px;color:rgba(255,255,255,.78)}.ow .o-ac{gap:8px}.ow .o-ib{width:40px;height:40px;border-radius:14px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.14);color:#fff;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.ow .o-ib:active{background:rgba(255,255,255,.26)}.ow .o-pt{margin:14px 2px 20px}.ow .o-pt h2{font-family:var(--serif);font-size:32px;line-height:1.05;font-weight:700;letter-spacing:-.02em;color:#fff;margin:0 0 6px}.ow .o-pt span{display:block;font-size:12px;color:rgba(255,255,255,.82);max-width:92%}.ow .o-fil{background:var(--card);border:1px solid var(--line);border-radius:24px;padding:16px;margin:0 0 14px;gap:12px;box-shadow:var(--shadow)}.ow .o-fg label{font-size:10px;font-weight:800;letter-spacing:.14em;color:var(--muted);margin-bottom:8px}.ow .o-sg{gap:6px}.ow .o-sg button{height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card2);color:var(--muted);font-size:12.5px;font-weight:650;transition:.15s}.ow .o-sg .on{background:var(--grad);border-color:transparent;color:#fff;font-weight:750;box-shadow:0 10px 16px -10px rgba(208,34,47,.9)}.ow .o-bd{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.ow .o-bd .full{grid-column:auto}.ow .o-c{background:var(--card);border:1px solid var(--line);border-radius:24px;padding:18px 16px;margin:0;box-shadow:var(--shadow)}.ow .o-c h3{font-family:var(--serif);font-size:18px;font-weight:700;letter-spacing:-.01em;color:var(--ink);margin:0 0 14px}.ow .o-c h3 small{font-family:\"Plus Jakarta Sans\",system-ui,sans-serif;font-size:11px;font-weight:650;color:var(--muted);background:var(--card2);padding:3px 9px;border-radius:999px}.ow .o-kg{grid-template-columns:1fr 1fr;gap:10px}.ow .o-k{position:relative;overflow:hidden;--ka:var(--red);background:var(--card);border:1px solid var(--line);border-radius:22px;padding:18px 14px 14px;min-width:0;box-shadow:var(--shadow)}.ow .o-k::before{content:\"\";position:absolute;left:14px;top:0;width:30px;height:4px;border-radius:0 0 6px 6px;background:var(--ka)}.ow .o-kg .o-k:nth-child(2){--ka:var(--gold)}.ow .o-kg .o-k:nth-child(3){--ka:var(--ok)}.ow .o-kg .o-k:nth-child(4){--ka:#7b4bb7}.ow .o-k>span:first-child{font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:800;color:var(--muted)}.ow .o-k b{font-size:22px;line-height:1.15;font-weight:800;letter-spacing:-.02em;overflow-wrap:anywhere;margin:8px 0 8px}.ow .o-k small{font-size:11px;color:var(--muted)}.ow .o-kg.full .o-k:first-child{grid-column:1/-1;border:0;color:#fff;padding:20px 18px 18px;background:radial-gradient(70% 120% at 100% 0%,rgba(240,191,90,.30),transparent 60%),linear-gradient(135deg,#2c1a1c 0%,#5a0f1a 62%,#92141f 100%);box-shadow:0 22px 34px -20px rgba(92,15,26,.85)}.ow .o-kg.full .o-k:first-child::before{background:var(--gold)}.ow .o-kg.full .o-k:first-child>span:first-child{color:rgba(255,255,255,.72)}.ow .o-kg.full .o-k:first-child b{font-family:var(--serif);font-size:38px;font-weight:700;color:#fff;margin:10px 0}.ow .o-kg.full .o-k:first-child small{color:rgba(255,255,255,.72)}.ow .o-kg.full .o-k:first-child .o-dl.up{background:rgba(95,230,150,.20)!important;color:#8af5b8!important}.ow .o-kg.full .o-k:first-child .o-dl.dn{background:rgba(255,140,150,.24)!important;color:#ffc2c8!important}.ow .o-kg.full .o-k:nth-child(4){grid-column:1/-1}.ow .o-dl{border-radius:999px;padding:3px 9px}.ow .o-r{padding:12px 0;border-top:1px dashed var(--line);font-size:13px}.ow .o-r:first-of-type{border-top:0}.ow .o-r small,.ow .o-sub{font-size:11.5px;color:var(--muted)}.ow .o-p{border-radius:999px;padding:4px 10px;font-size:10px;font-weight:800;letter-spacing:.02em}.ow .o-tap:active{background:var(--card2)}.ow .o-pg{height:8px;background:var(--track);border-radius:99px}.ow .o-pg i{background:var(--grad)}.ow .o-sk{height:8px}.ow .o-pl{border-bottom:1.5px solid var(--line);background:repeating-linear-gradient(to bottom,var(--line) 0 1px,transparent 1px 37.5px)}.ow .o-b{max-width:34px}.ow .o-b div:first-child{border-radius:8px 8px 0 0}.ow .o-y,.ow .o-x{font-size:10.5px;font-weight:600}.ow .o-lg{font-size:11px;gap:10px;font-weight:600}.ow .o-dn{width:112px;height:112px}.ow .o-dn>div{width:74px;height:74px;box-shadow:0 0 0 4px var(--card)}.ow .o-dn b{font-family:var(--serif);font-size:16px}.ow .o-tb{grid-template-columns:minmax(0,1.2fr) .9fr .9fr .6fr;gap:5px;font-size:11px;padding:11px 0;border-top:1px dashed var(--line)}.ow .o-tb.h{font-size:9px;font-weight:800;letter-spacing:.08em;border:0}.ow .o-tb>*:not(:first-child){overflow-wrap:anywhere}.ow .o-mn{margin-bottom:14px}.ow .o-mn b{font-family:var(--serif);font-size:19px}.ow .o-mn button{height:38px;min-width:38px;border-radius:13px;border:1px solid var(--line);background:var(--card2);color:var(--ink)}.ow .o-cal{gap:5px}.ow .o-cal .w{font-weight:800;letter-spacing:.06em}.ow .o-cd{min-height:50px;border-radius:13px;background:var(--card2);border-color:transparent}.ow .o-cd.has{background:linear-gradient(rgba(208,34,47,calc(var(--i)*.22)),rgba(208,34,47,calc(var(--i)*.22))),var(--card2)}.ow .o-cd.td{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}.ow .o-cd.sel{background:var(--grad);color:#fff;box-shadow:0 10px 16px -10px rgba(208,34,47,.9)}.ow .o-cd.sel em{color:#fff}.ow .o-cd em{font-size:9.5px;color:var(--red)}.ow .o-tg span{border-radius:999px;font-size:10.5px;background:var(--soft);color:var(--red)}.ow .o-bt{height:36px;border-radius:13px;border:1px solid var(--line);background:var(--card2);font-size:11.5px;font-weight:700}.ow .o-bt.w{background:var(--badbg);color:var(--bad)}.ow .o-nav{left:50%;right:auto;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));width:min(calc(100% - 24px),520px);padding:8px;background:var(--nav);border:1px solid rgba(255,255,255,.08);border-radius:30px;box-shadow:0 22px 40px -14px rgba(20,4,6,.65)}.ow .o-nv{max-width:none;grid-template-columns:repeat(5,1fr);gap:2px}.ow .o-nv button{font-size:10px;font-weight:700;gap:3px;color:rgba(255,255,255,.55);padding:2px 0}.ow .o-nv .ic{width:46px;height:30px;border-radius:15px}.ow .o-nv svg{width:20px;height:20px}.ow .o-nv .on{color:#fff}.ow .o-nv .on .ic{background:var(--grad);color:#fff;box-shadow:0 10px 16px -8px rgba(229,49,61,.9)}.ow .o-nv em{top:-4px;left:56%;background:var(--gold);color:#2c1a1c;border:2px solid var(--nav)}.ow .o-ts{bottom:calc(96px + env(safe-area-inset-bottom));border-radius:16px;background:var(--dark);font-size:12px}@media(min-width:820px){.ow .o-bd{grid-template-columns:minmax(0,1fr)}.ow .o-bd .full{grid-column:auto}}";
document.head.appendChild(ownerTheme);
var cs4=document.createElement("style");cs4.textContent=".ow .o-wrap::before,html[data-theme=dark] .ow .o-wrap::before{background:radial-gradient(circle at 50% 100%,transparent 0 9px,rgba(255,255,255,.12) 10px 11px,transparent 12px 17px,rgba(255,255,255,.12) 18px 19px,transparent 20px) 0 0/38px 19px,radial-gradient(120% 150% at 90% -30%,#ea3b45 0%,#9a1424 40%,#1b0d0f 88%)}.cl-full:not(.ow)::before{content:'';position:absolute;top:0;left:0;right:0;height:calc(242px + env(safe-area-inset-top));border-radius:0 0 34px 34px;background:radial-gradient(circle at 50% 100%,transparent 0 9px,rgba(255,255,255,.12) 10px 11px,transparent 12px 17px,rgba(255,255,255,.12) 18px 19px,transparent 20px) 0 0/38px 19px,radial-gradient(120% 150% at 90% -30%,#ea3b45 0%,#9a1424 40%,#1b0d0f 88%);box-shadow:0 22px 44px -24px rgba(150,15,30,.75)}.cl-full:not(.ow) .cl-box{position:relative}.cl-full:not(.ow) .cl-box h2{background:none;color:#fff;-webkit-text-fill-color:#fff}.cl-full:not(.ow) .cl-form{margin-top:34px}";document.head.appendChild(cs4);
var cs3=document.createElement("style");cs3.textContent=".ow .o-kg .o-k:nth-child(5){--ka:#1a6fd6}.ow .o-kg .o-k:nth-child(6){--ka:#2a9d8f}.ow .o-tg .gc{background:rgba(26,111,214,.12);color:#1a6fd6}.ow .o-tb b{font-weight:700}";document.head.appendChild(cs3);
var cs5=document.createElement("style");cs5.textContent=
".o-hero{text-align:left}.o-hl{display:block;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--o-mut)}.o-hb{display:block;font-size:34px;font-weight:800;letter-spacing:-.02em;margin:4px 0 8px}"+
".o-hs{display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--o-line);font-size:12px;color:var(--o-mut)}.o-hs b{color:var(--o-ink);margin-left:4px}"+
".o-kg.full{grid-column:1/-1}"+
".o-ln svg{display:block;width:100%;height:auto;touch-action:pan-y;cursor:crosshair;user-select:none;-webkit-user-select:none}.o-gl{stroke:var(--o-line);stroke-width:1}.o-gt{fill:var(--o-mut);font-size:11px}.o-tk{stroke:var(--o-mut);stroke-width:1.4;stroke-dasharray:4 3}.o-pt2{stroke:var(--o-card);stroke-width:2.5}"+
".o-rd{margin-top:10px;background:var(--o-bg2);border-radius:12px;padding:10px 12px}.o-rh{display:flex;justify-content:space-between;gap:8px;font-size:14px}.o-rr{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding-top:6px;color:var(--o-mut)}.o-rr b{color:var(--o-ink)}"+
".o-br{padding:12px 0;border-top:1px solid var(--o-line)}.o-br:first-of-type{border-top:0;padding-top:2px}.o-bh{display:flex;justify-content:space-between;gap:8px;font-size:14px;align-items:center}.o-bm{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-size:12px;color:var(--o-mut)}.o-bm b{color:var(--o-ink);font-weight:600}"+
".o-on{font-style:normal;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:99px;background:var(--o-okb);color:var(--o-ok);margin-left:6px}"+
".o-st{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px;background:var(--o-mut);opacity:.5}.o-st.on{background:#2e9e5b;opacity:1;box-shadow:0 0 0 3px rgba(46,158,91,.18)}"+
".o-avw{position:relative;display:inline-block;flex:none}.o-sd{position:absolute;right:-2px;bottom:-2px;margin:0;border:2px solid var(--o-card);box-sizing:content-box;width:9px;height:9px}"+
".o-ex{margin-top:10px;background:var(--o-bg2);border-radius:10px;padding:8px 10px}.o-exh{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--o-mut);margin-bottom:4px}.o-exr{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:3px 0}"+
".o-sb{padding:0}.o-sh{width:100%;display:flex;align-items:center;gap:10px;padding:14px 16px;border:0;background:none;color:var(--o-ink);text-align:left;font-size:14px;font-weight:700}.o-shn{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.o-shn small{font-size:12px;font-weight:500;color:var(--o-mut)}"+
".o-cv{width:8px;height:8px;border-right:2px solid var(--o-mut);border-bottom:2px solid var(--o-mut);transform:rotate(45deg);margin:0 4px 3px;transition:transform .2s;flex:none}.o-cv.on{transform:rotate(225deg);margin-top:6px}"+
".o-sc{border-top:1px solid var(--o-line);background:var(--o-bg2)}.o-shc{padding:12px 16px 12px 28px;font-size:13.5px}"+
".o-sl{padding:0 16px 12px 28px}.o-ih,.o-ir{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:center}.o-ih{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--o-mut);font-weight:700;padding:4px 0 6px}.o-ir{padding:8px 0;border-top:1px dashed var(--o-line);font-size:12.5px}.o-in{display:flex;align-items:center;gap:6px;font-weight:600;min-width:0;overflow-wrap:anywhere}"+
".o-sq{width:8px;height:8px;border-radius:2px;flex:none;background:var(--o-ok)}.o-sq.l{background:var(--o-warn)}.o-sq.z{background:var(--o-bad)}.o-ir em{font-style:normal;margin-left:4px;font-size:10px;padding:1px 6px}"+
"details.o-dt>summary{cursor:pointer}";
document.head.appendChild(cs5);

OW.tab="o";OW.rec={};OW.mon={};OW.m=dstr(Date.now()).slice(0,7);OW.sel=dstr(Date.now());
function pad(n){return String(n).padStart(2,"0")}
function kf(n){return n>=1000?(n/1000).toFixed(n>=10000?0:1).replace(".0","")+"k":String(Math.round(n))}
function mlab(ym){return new Date(+ym.slice(0,4),+ym.slice(5,7)-1,1).toLocaleDateString("en-PH",{month:"long",year:"numeric"})}
function mshift(ym,d){var t=new Date(+ym.slice(0,4),+ym.slice(5,7)-1+d,1);return t.getFullYear()+"-"+pad(t.getMonth()+1)}
function mrange(ym){return[ym+"-01",ym+"-"+pad(new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate())]}
function bc(id){var i=OW.br.findIndex(function(b){return b.id===id});return BC[(i<0?0:i)%BC.length]}
function bn(id){return BN[id]||id}
function put(a){(a||[]).forEach(function(r){OW.rec[r.branch_id+"|"+r.day]=r})}
function rows(a,b,id){var o=[],k,r;for(k in OW.rec){r=OW.rec[k];if(r.day>=a&&r.day<=b&&(id?r.branch_id===id:(OW.b==="all"||r.branch_id===OW.b)))o.push(r)}
  var ix=function(r){return OW.br.findIndex(function(x){return x.id===r.branch_id})};return o.sort(function(x,y){return x.day<y.day?1:x.day>y.day?-1:ix(x)-ix(y)})}
function lastOf(id){var b=null,k;for(k in OW.rec){var r=OW.rec[k];if(r.branch_id===id&&(!b||r.day>b.day))b=r}return b}
function sum(rs){var s=0,e=0,dy={};rs.forEach(function(r){s+=r.data.money||0;e+=exp(r.data);dy[r.day]=1});return{s:s,e:e,n:s-e,d:Object.keys(dy).length}}
function pct(a,b){return b?Math.round(a/b*100):0}
function dl(c,p,neutral){if(!p)return"";var x=Math.round((c-p)/Math.abs(p)*100);return'<span class="o-dl '+(neutral?"":(x>=0?"up":"dn"))+'" '+(neutral?'style="background:var(--o-bg2);color:var(--o-mut)"':'')+'>'+(x>=0?"\u25b2 ":"\u25bc ")+Math.abs(x)+'%</span>'}
function gcl(r){return((r.data&&r.data.log)||[]).filter(function(e){return e.k==="gcash"})}
function gsum(rs){var t=0,n=0;rs.forEach(function(r){gcl(r).forEach(function(e){t+=e.a||0;n++})});return{t:t,n:n}}
function cohOf(r){return r&&r.data&&typeof r.data.coh==="number"?r.data.coh:null}
function cohAll(list){var t=0,n=0,per={};list.forEach(function(b){var l=lastOf(b.id),c=cohOf(l);if(c!==null){t+=c;n++;per[b.id]={v:c,day:l.day}}});return{t:t,n:n,per:per}}
function invAl(d){var o=[],l=[];(d.inv||[]).forEach(function(it){var w=worst(it);if(w==="z")o.push(it);else if(w==="l")l.push(it)});return{o:o,l:l}}
function flav(rs){var fl={};rs.forEach(function(r){var sl=r.data.sales||{};Object.keys(sl).forEach(function(id){var q=sl[id],a;try{a=q*price(id)}catch(e){return}var f=id.slice(0,2);fl[f]=fl[f]||{q:0,a:0};fl[f].q+=q;fl[f].a+=a})});
  return Object.keys(fl).sort(function(a,b){return fl[b].a-fl[a].a}).map(function(f){var it=ITEMS.filter(function(x){return x.k===f})[0];return{n:it?it.n:f,q:fl[f].q,a:fl[f].a}})}
function rng(){var td=dstr(Date.now()),from=OW.r==="m"?td.slice(0,8)+"01":dstr(Date.now()-((OW.r==="1"?1:+OW.r)-1)*864e5),f0=Date.parse(from+"T00:00:00"),len=Math.round((Date.parse(td+"T00:00:00")-f0)/864e5)+1;
  return{from:from,to:td,pf:dstr(f0-len*864e5),pt:dstr(f0-864e5),len:len}}
function niceMax(v){var p=Math.pow(10,Math.floor(Math.log10(v||1))),f=v/p;return(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p}
function exl(rs){var a=[];rs.forEach(function(r){(r.data.petty||[]).forEach(function(e){if(e.t==="out")a.push({n:e.n||"Expense",a:e.a||0,b:r.branch_id,day:r.day})})});a.sort(function(x,y){return x.day<y.day?1:x.day>y.day?-1:0});return a}
function onN(id){var n=0,k;for(k in (OW.on||{}))if(OW.on[k]&&String(OW.on[k].branch)===String(id))n++;return n}
function dayDetail(day){
  var rs=rows(day,day);if(!rs.length)return'<p class="o-sub" style="margin:0">No record for this day.</p>';
  return rs.map(function(r){var d=r.data,x=sum([r]),f=flav([r]),a=invAl(d),ex=exl([r]),gl=gcl(r);
    return'<div class="o-dd"><div class="o-dh"><span class="o-dot" style="background:'+bc(r.branch_id)+';margin:0"></span><b>'+esc(bn(r.branch_id))+'</b><b>'+peso(x.s)+'</b></div>'+
    '<div class="o-dm"><span>Expenses <b>'+peso(x.e)+'</b></span><span>Net <b>'+peso(x.n)+'</b></span>'+(d.duty?'<span>On duty <b>'+esc(d.duty)+'</b></span>':'')+'<span>GCash <b>'+peso(gsum([r]).t)+'</b></span>'+(cohOf(r)!==null?'<span>Cash on hand <b>'+peso(cohOf(r))+'</b></span>':'')+'<span>Saved <b>'+when(r.updated_at)+'</b></span></div>'+
    (f.length?'<div class="o-tg">'+f.map(function(i){return'<span>'+esc(i.n)+' x'+i.q+'</span>'}).join("")+'</div>':'')+
    (ex.length?'<div class="o-ex"><div class="o-exh">Expenses</div>'+ex.map(function(e){return'<div class="o-exr"><span>'+esc(e.n)+'</span><b>-'+peso(e.a)+'</b></div>'}).join("")+'</div>':'')+
    (gl.length?'<div class="o-tg">'+gl.map(function(e){return'<span class="gc">GCash '+peso(e.a)+' &middot; '+new Date(e.ts).toLocaleTimeString("en-PH",{hour:"numeric",minute:"2-digit"})+'</span>'}).join("")+'</div>':'')+
    (a.o.length||a.l.length?'<div class="o-tg">'+a.o.map(function(i){return'<span class="z">'+esc(i.n)+' out</span>'}).join("")+a.l.map(function(i){return'<span class="l">'+esc(i.n)+' low</span>'}).join("")+'</div>':'')+'</div>'}).join("");
}
/* ----- interactive sales line chart ----- */
function chGeo(c,i){return{x:c.L+c.pw*(c.n>1?i/(c.n-1):0)}}
function chRead(c,i){
  var tot=0;c.per[i].forEach(function(v){tot+=v});
  var h='<div class="o-rh"><b>'+esc(dlab(c.days[i]))+'</b><b>'+peso(tot)+'</b></div>';
  if(c.shown.length>1)h+=c.shown.map(function(b,k){return'<div class="o-rr"><span><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</span><b>'+peso(c.per[i][k])+'</b></div>'}).join("");
  return h;
}
function chSet(i){
  var c=OW.ch,t=document.getElementById("ocT");if(!c||!t)return;
  var x=chGeo(c,i).x;t.setAttribute("x1",x);t.setAttribute("x2",x);
  c.shown.forEach(function(b,k){var d=document.getElementById("ocD"+k);if(d){d.setAttribute("cx",x);d.setAttribute("cy",c.T+c.ph*(1-c.per[i][k]/c.mx))}});
  var r=document.getElementById("ocR");if(r)r.innerHTML=chRead(c,i);
}
function chPtr(e){
  var s=e.target.closest&&e.target.closest(".o-ln");if(!s||!OW.ch)return;
  if(e.type==="pointermove"&&!e.buttons&&e.pointerType!=="mouse")return;
  var c=OW.ch,r=s.querySelector("svg").getBoundingClientRect(),vx=(e.clientX-r.left)/r.width*c.W,i=Math.round((vx-c.L)/c.pw*(c.n-1));
  i=Math.max(0,Math.min(c.n-1,i));OW.hi=i;chSet(i);
}
document.addEventListener("pointerdown",chPtr);document.addEventListener("pointermove",chPtr);
function trend(shown,days,all){
  var n=days.length,W=640,H=230,L=46,R=14,T=14,B=28,pw=W-L-R,ph=H-T-B;
  var per=days.map(function(d){return shown.map(function(b){var r=OW.rec[b.id+"|"+d];return r?(r.data.money||0):0})});
  var top=1;per.forEach(function(a){a.forEach(function(v){if(v>top)top=v})});
  var mx=niceMax(top),c={n:n,days:days,per:per,shown:shown,mx:mx,L:L,T:T,pw:pw,ph:ph,W:W,H:H};OW.ch=c;
  if(OW.hi===undefined||OW.hi>=n||OW.hiN!==n){OW.hi=n-1;OW.hiN=n}
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Sales by day">',q;
  for(q=0;q<=4;q++){var gy=T+ph*q/4;s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+gy+'" y2="'+gy+'" class="o-gl"/><text x="'+(L-6)+'" y="'+(gy+4)+'" text-anchor="end" class="o-gt">'+(q===4?"0":kf(mx*(4-q)/4))+'</text>'}
  var xs=n<=8?days.map(function(d,i){return i}):[0,Math.round((n-1)/4),Math.round((n-1)/2),Math.round(3*(n-1)/4),n-1];
  xs.forEach(function(i){s+='<text x="'+chGeo(c,i).x+'" y="'+(H-8)+'" text-anchor="middle" class="o-gt">'+(n<=8?(+days[i].slice(8)):new Date(days[i]+"T00:00:00").toLocaleDateString("en-PH",{month:"short",day:"numeric"}))+'</text>'});
  shown.forEach(function(b,k){
    var pts=per.map(function(a,i){return chGeo(c,i).x+","+(T+ph*(1-a[k]/mx))}),col=bc(b.id);
    if(shown.length===1)s+='<polygon points="'+L+','+(T+ph)+' '+pts.join(" ")+' '+(W-R)+','+(T+ph)+'" fill="'+col+'" opacity=".12"/>';
    s+='<polyline points="'+pts.join(" ")+'" fill="none" stroke="'+col+'" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
  });
  var hx=chGeo(c,OW.hi).x;
  s+='<line id="ocT" x1="'+hx+'" x2="'+hx+'" y1="'+T+'" y2="'+(T+ph)+'" class="o-tk"/>';
  shown.forEach(function(b,k){s+='<circle id="ocD'+k+'" cx="'+hx+'" cy="'+(T+ph*(1-per[OW.hi][k]/mx))+'" r="5" fill="'+bc(b.id)+'" class="o-pt2"/>'});
  s+='</svg>';
  return'<div class="o-c full"><h3>Sales trend <small>Tap or drag to see exact sales</small></h3><div class="o-ln">'+s+'</div><div class="o-rd" id="ocR">'+chRead(c,OW.hi)+'</div>'+
    (all?'<div class="o-lg">'+shown.map(function(b){return'<span><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</span>'}).join("")+'</div>':'')+'</div>';
}
function seg(k,items,key){return'<div class="o-sg">'+items.map(function(x){return'<button data-'+k+'="'+esc(x[0])+'" class="'+(key===x[0]?"on":"")+'">'+esc(x[1])+'</button>'}).join("")+'</div>'}
function filters(){
  var h='<div class="o-fg"><label>Branch</label>'+seg("b",[["all","All branches"]].concat(OW.br.map(function(b){return[b.id,b.name]})),OW.b)+'</div>';
  if(OW.tab==="o")h+='<div class="o-fg"><label>Period</label>'+seg("r",[["1","Today"],["7","7 days"],["30","30 days"],["m","This month"]],OW.r)+'</div>';
  return'<div class="o-fil">'+h+'</div>';
}
function mnav(){return'<div class="o-mn"><button data-mm="-1" aria-label="Previous month">\u2039</button><b>'+mlab(OW.m)+'</b><span><button data-mm="0">Today</button><button data-mm="1" aria-label="Next month">\u203a</button></span></div>'}
function vOverview(){
  var R=rng(),all=OW.b==="all",td=dstr(Date.now()),rs=rows(R.from,R.to),T=sum(rs),P=sum(rows(R.pf,R.pt)),shown=OW.br.filter(function(b){return all||b.id===OW.b}),h="",G=gsum(rs),GP=gsum(rows(R.pf,R.pt)),CH=cohAll(shown);
  h+='<div class="o-c full o-hero"><span class="o-hl">Total sales</span><b class="o-hb">'+peso(T.s)+'</b><div>'+dl(T.s,P.s)+'<small style="display:inline">vs previous period</small></div>'+
    '<div class="o-hs"><span>Average per day <b>'+peso(Math.round(T.d?T.s/T.d:0))+'</b></span><span>Days recorded <b>'+T.d+'</b></span></div></div>';
  h+='<div class="o-kg full"><div class="o-k"><span>Expenses</span><b>'+peso(T.e)+'</b>'+dl(T.e,P.e,1)+'<small>'+pct(T.e,T.s)+'% of sales</small></div>'+
    '<div class="o-k"><span>Net profit</span><b>'+peso(T.n)+'</b>'+dl(T.n,P.n)+'<small>'+pct(T.n,T.s)+'% margin</small></div>'+
    '<div class="o-k"><span>GCash</span><b>'+peso(G.t)+'</b>'+dl(G.t,GP.t,1)+'<small>'+G.n+' payment'+(G.n===1?"":"s")+'</small></div>'+
    '<div class="o-k"><span>Cash on hand</span><b>'+peso(CH.t)+'</b><small>'+(CH.n?'latest per branch':'no data yet')+'</small></div></div>';
  var n=Math.max(R.len,7),days=[],i,t0=Date.now()-(n-1)*864e5;for(i=0;i<n;i++)days.push(dstr(t0+i*864e5));
  h+=trend(shown,days,all);
  /* branches */
  var bs=shown.map(function(b){var x=sum(rows(R.from,R.to,b.id));x.b=b;x.g=gsum(rows(R.from,R.to,b.id)).t;return x});
  h+='<div class="o-c full"><h3>Branches'+(all?' <small>Tap to open one</small>':'')+'</h3>'+bs.map(function(x){var c=CH.per[x.b.id],on=onN(x.b.id);
    return'<div class="o-br'+(all?' o-tap':'')+'"'+(all?' data-b="'+esc(x.b.id)+'"':'')+'><div class="o-bh"><span><i class="o-dot" style="background:'+bc(x.b.id)+'"></i>'+esc(x.b.name)+(on?' <em class="o-on">'+on+' online</em>':'')+'</span><b>'+peso(x.s)+'</b></div>'+
    '<div class="o-pg"><i style="width:'+pct(x.s,T.s)+'%;background:'+bc(x.b.id)+'"></i></div>'+
    '<div class="o-bm"><span>Net <b>'+peso(x.n)+'</b></span><span>Expenses <b>'+peso(x.e)+'</b></span><span>GCash <b>'+peso(x.g)+'</b></span><span>Cash <b>'+(c?peso(c.v):'-')+'</b></span></div></div>'}).join("")+'</div>';
  /* staff online */
  var onl=[],k;for(k in (OW.on||{}))if(OW.on[k])onl.push(OW.on[k]);
  onl=onl.filter(function(p){return all||String(p.branch)===String(OW.b)});
  h+='<div class="o-c"><h3>Staff online <small>'+onl.length+' now</small></h3>'+(onl.length?onl.map(function(p){return'<div class="o-r"><span><i class="o-st on"></i>'+esc(p.name||"Staff")+'</span><span class="o-sub" style="display:inline">'+esc(bn(p.branch))+'</span></div>'}).join(""):'<p class="o-sub" style="margin:0">No one is online right now.</p>')+'</div>';
  /* attention */
  var at="";shown.forEach(function(b){var l=lastOf(b.id);
    if(!l){at+='<div class="o-r"><b>'+esc(b.name)+'</b><span class="o-sub" style="display:inline">No records yet</span></div>';return}
    var a=invAl(l.data),st2=l.day<td;
    if(a.o.length||a.l.length||st2)at+='<div class="o-r o-tap" data-tab="k" data-b="'+esc(b.id)+'"><div><b>'+esc(b.name)+'</b>'+(st2?'<small>No record today</small>':'')+'</div><span>'+(a.o.length?'<span class="o-p z">'+a.o.length+' out</span> ':'')+(a.l.length?'<span class="o-p l">'+a.l.length+' low</span>':'')+'</span></div>'});
  h+='<div class="o-c"><h3>Needs attention</h3>'+(at||'<div class="o-r"><span class="o-p g">All clear</span><span class="o-sub" style="flex:1">Everything is stocked and updated.</span></div>')+'</div>';
  /* top sellers */
  var fs=flav(rs).slice(0,6),ft=fs.reduce(function(a,f){return a+f.a},0);
  h+='<div class="o-c"><h3>Top sellers</h3>'+(fs.length?fs.map(function(f,i){return'<div class="o-r" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><span>'+(i+1)+'. '+esc(f.n)+' <span class="o-sub" style="display:inline">'+f.q+' orders</span></span><b>'+peso(f.a)+'</b></div><div class="o-pg"><i style="width:'+pct(f.a,fs[0].a)+'%"></i></div></div>'}).join(""):'<p class="o-sub" style="margin:0">No sales in this range.</p>')+'</div>';
  /* expenses with descriptions */
  var ex=exl(rs),exT=0;ex.forEach(function(e){exT+=e.a});
  var exr=function(e){return'<div class="o-r"><div><b>'+esc(e.n)+'</b><small>'+esc(bn(e.b))+' &middot; '+esc(dlab(e.day))+'</small></div><b>-'+peso(e.a)+'</b></div>'};
  h+='<div class="o-c"><h3>Expenses <small>'+(ex.length?ex.length+' &middot; '+peso(exT):'')+'</small></h3>'+(ex.length?ex.slice(0,6).map(exr).join("")+(ex.length>6?'<details class="o-dt"><summary class="o-sub"><span>Show all '+ex.length+'</span></summary>'+ex.slice(6,80).map(exr).join("")+'</details>':''):'<p class="o-sub" style="margin:0">No expenses in this range.</p>')+'</div>';
  /* gcash log (no names) */
  var gle=[];rs.forEach(function(r){gcl(r).forEach(function(e){gle.push({e:e,b:r.branch_id})})});gle.sort(function(a,b){return(b.e.ts||0)-(a.e.ts||0)});
  h+='<div class="o-c"><details class="o-dt"><summary><h3 style="margin:0;flex:1">GCash log <small>'+(gle.length?gle.length+' &middot; '+peso(G.t):'')+'</small></h3></summary>'+(gle.length?gle.slice(0,40).map(function(x){return'<div class="o-r"><div><b>'+peso(x.e.a)+'</b><small>'+when(x.e.ts)+'</small></div><span><i class="o-dot" style="background:'+bc(x.b)+'"></i>'+esc(bn(x.b))+'</span></div>'}).join(""):'<p class="o-sub" style="margin:0">No GCash payments in this range.</p>')+'</details></div>';
  return h;
}
function vCalendar(){
  var ym=OW.m,mr=mrange(ym),y=+ym.slice(0,4),mo=+ym.slice(5,7),first=new Date(y,mo-1,1).getDay(),dim=new Date(y,mo,0).getDate(),td=dstr(Date.now()),rs=rows(mr[0],mr[1]),tot={},dots={},mx=1,h="";
  rs.forEach(function(r){tot[r.day]=(tot[r.day]||0)+(r.data.money||0);(dots[r.day]=dots[r.day]||[]).push(r.branch_id)});for(var k in tot)mx=Math.max(mx,tot[k]);
  var M=sum(rs),g='<div class="o-cal">'+["S","M","T","W","T","F","S"].map(function(w){return'<div class="w">'+w+'</div>'}).join(""),i;
  for(i=0;i<first;i++)g+='<div class="o-cd x"></div>';
  for(i=1;i<=dim;i++){var d=ym+"-"+pad(i),t=tot[d];g+='<button class="o-cd'+(t?" has":"")+(d===td?" td":"")+(d===OW.sel?" sel":"")+'" data-day="'+d+'" style="--i:'+(t?t/mx:0)+'"><b>'+i+'</b><em>'+(t?kf(t):"")+'</em><span>'+(dots[d]||[]).map(function(b){return'<i style="background:'+bc(b)+'"></i>'}).join("")+'</span></button>'}
  g+='</div>';
  h+='<div class="o-c">'+mnav()+g+'<div class="o-lg">'+OW.br.map(function(b){return'<span><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</span>'}).join("")+'</div></div>';
  h+='<div style="display:grid;gap:16px;align-content:start"><div class="o-kg" style="grid-template-columns:1fr 1fr 1fr"><div class="o-k"><span>Sales</span><b style="font-size:16px">'+peso(M.s)+'</b></div><div class="o-k"><span>Expenses</span><b style="font-size:16px">'+peso(M.e)+'</b></div><div class="o-k"><span>Net</span><b style="font-size:16px">'+peso(M.n)+'</b></div></div>';
  h+='<div class="o-c"><h3>'+dlab(OW.sel)+' <small>'+(OW.sel===td?"Today":"")+'</small></h3>'+dayDetail(OW.sel)+'</div></div>';
  return h;
}
function vHistory(){
  var mr=mrange(OW.m),rs=rows(mr[0],mr[1]),all=OW.b==="all",shown=OW.br.filter(function(b){return all||b.id===OW.b}),h='<div class="o-c full" style="padding-bottom:6px">'+mnav()+'</div>';
  h+='<div class="o-c"><h3>Branch summary <small>'+mlab(OW.m)+'</small></h3>'+shown.map(function(b){var br=rows(mr[0],mr[1],b.id),x=sum(br),best=br.slice().sort(function(a,c){return(c.data.money||0)-(a.data.money||0)})[0];
    return'<div class="o-r" style="display:block"><div style="display:flex;justify-content:space-between"><b><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</b><b>'+peso(x.s)+'</b></div><small class="o-sub" style="margin-top:3px">'+br.length+' days \u00b7 avg '+peso(Math.round(br.length?x.s/br.length:0))+'/day \u00b7 net '+peso(x.n)+(best?' \u00b7 best '+dlab(best.day):'')+'</small></div>'}).join("")+'</div>';
  var days={};rs.forEach(function(r){(days[r.day]=days[r.day]||[]).push(r)});var ks=Object.keys(days).sort().reverse();
  h+='<div class="o-c"><h3>Daily history <small>tap a day for details</small></h3>'+(ks.length?ks.map(function(k){var t=sum(days[k]);
    return'<details class="o-dt o-r" style="display:block"><summary><span><b>'+dlab(k)+'</b><small>'+days[k].map(function(r){return'<i class="o-dot" style="background:'+bc(r.branch_id)+'"></i>'+peso(r.data.money)}).join(" \u00a0")+'</small></span><b>'+peso(t.s)+'</b></summary>'+dayDetail(k)+'</details>'}).join(""):'<p class="o-sub" style="margin:0">No records this month.</p>')+'</div>';
  return h;
}
function vStock(){
  var td=dstr(Date.now()),all=OW.b==="all",h="";OW.sk=OW.sk||{};
  var RK2={z:0,l:1,g:2};
  OW.br.filter(function(b){return all||b.id===OW.b}).forEach(function(b){
    var l=lastOf(b.id),a=l?invAl(l.data):null,inv=l?(l.data.inv||[]):[],kb="b"+b.id,open=OW.sk[kb]===undefined?!all:OW.sk[kb];
    var bad=l?a.o.length+a.l.length:0;
    h+='<div class="o-c o-sb"><button type="button" class="o-sh" data-sk="'+esc(kb)+'" aria-expanded="'+(open?"true":"false")+'"><span class="o-shn"><span><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</span><small>'+(l?'Updated '+esc(dlab(l.day))+(l.day<td?' (not today)':''):'No records yet')+'</small></span>'+
      (l?(bad?'<span class="o-p '+(a.o.length?"z":"l")+'">'+bad+' to restock</span>':'<span class="o-p g">All good</span>'):'')+'<i class="o-cv'+(open?' on':'')+'"></i></button>';
    if(open&&l){
      CATS.forEach(function(cn,ci){
        var list=inv.filter(function(it){return it.c===ci}).sort(function(x,y){return RK2[worst(x)]-RK2[worst(y)]});if(!list.length)return;
        var o=0,lw=0;list.forEach(function(it){var w=worst(it);if(w==="z")o++;else if(w==="l")lw++});
        var kc="c"+b.id+"|"+ci,co=OW.sk[kc]===true;
        h+='<div class="o-sc"><button type="button" class="o-sh o-shc" data-sk="'+esc(kc)+'" aria-expanded="'+(co?"true":"false")+'"><span class="o-shn"><span>'+esc(cn)+'</span><small>'+list.length+' items</small></span>'+
          (o?'<span class="o-p z">'+o+' out</span>':'')+(lw?'<span class="o-p l">'+lw+' low</span>':'')+(!o&&!lw?'<span class="o-p g">Good</span>':'')+'<i class="o-cv'+(co?' on':'')+'"></i></button>';
        if(co)h+='<div class="o-sl"><div class="o-ih"><span>Item</span><span>Stock</span><span>In use</span></div>'+list.map(function(it){var w=worst(it);
          return'<div class="o-ir"><span class="o-in"><i class="o-sq '+w+'"></i>'+esc(it.n)+'</span><span>'+(clean(it.a.t)?esc(clean(it.a.t)):'-')+(it.a.s!=="g"?'<em class="o-p '+it.a.s+'">'+LBL[it.a.s]+'</em>':'')+'</span><span>'+(clean(it.b.t)?esc(clean(it.b.t)):'-')+(it.b.s!=="g"?'<em class="o-p '+it.b.s+'">'+LBL[it.b.s]+'</em>':'')+'</span></div>'}).join("")+'</div>';
        h+='</div>';
      });
    }
    h+='</div>';
  });
  return h;
}
function vStaff(){
  var no=0,k;for(k in (OW.on||{}))if(OW.on[k])no++;
  var h='<div class="o-c full"><h3>'+OW.pr.length+' employee'+(OW.pr.length===1?"":"s")+' <small><i class="o-st on"></i>'+no+' online</small></h3><p class="o-sub" style="margin:0">Employees register in the app and pick their branch. Remove anyone who left.</p></div>';
  OW.br.forEach(function(b){var m=OW.pr.filter(function(p){return p.branch_id===b.id});
    h+='<div class="o-c"><h3><span><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</span><small>'+m.length+'</small></h3>'+(m.length?m.map(function(p){var on=!!(OW.on&&OW.on[p.id]);return'<div class="o-r"><div class="o-pr"><span class="o-avw">'+av(p,"o-av")+'<i class="o-st '+(on?'on':'off')+' o-sd"></i></span><div>'+esc(p.full_name)+'<small>@'+esc(p.username)+' &middot; '+(on?'Online':'Offline')+'</small></div></div><button class="o-bt'+(OW.rm===p.id?" w":"")+'" data-rm="'+p.id+'">'+(OW.rm===p.id?"Tap again":"Remove")+'</button></div>'}).join(""):'<p class="o-sub" style="margin:0">No employees yet.</p>')+'</div>'});
  return h;
}
/* ---------- who is online (live presence, no database changes needed) ---------- */
var PR={ch:null};
function presStaff(){
  if(!sb||PR.ch||!me||me.local||me.role==="owner")return;
  try{
    PR.ch=sb.channel("tako-presence",{config:{presence:{key:String(me.id)}}});
    var info=function(){return{id:me.id,name:me.full_name,branch:me.branch_id}};
    PR.ch.subscribe(function(s){if(s==="SUBSCRIBED")PR.ch.track(info())});
    document.addEventListener("visibilitychange",function(){if(!PR.ch)return;if(document.hidden)PR.ch.untrack();else PR.ch.track(info())});
  }catch(e){PR.ch=null}
}
var presT=0;
function presOwner(){
  if(!sb||PR.ch||!me||me.role!=="owner")return;
  try{
    PR.ch=sb.channel("tako-presence",{config:{presence:{key:"owner-view"}}});
    PR.ch.on("presence",{event:"sync"},function(){
      var st3=PR.ch.presenceState(),o={};
      Object.keys(st3).forEach(function(k){var a=st3[k];if(a&&a.length&&a[0].id)o[a[0].id]=a[a.length-1]});
      OW.on=o;clearTimeout(presT);presT=setTimeout(function(){if(ow&&!(OW.tab==="o"&&document.querySelector(".o-ln:active")))ownRender()},500)});
    PR.ch.subscribe();
  }catch(e){PR.ch=null}
}

/* ---------- side panel (owner: left, employee: right) ---------- */
var pn=null,pnBuild=null,pnAct=null;
var PI={home:'<path d="M3 11.5 12 4l9 7.5M5.5 10v9h13v-9M10 19v-5h4v5"/>',sales:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
 wallet:'<path d="M3 7a2 2 0 012-2h13v4M3 7v10a2 2 0 002 2h14a1 1 0 001-1v-8a1 1 0 00-1-1H5a2 2 0 01-2-2zM16 14h.01"/>',
 qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2"/>',
 down:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',up:'<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',shop:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6H3zM9 20v-6h6v6"/>',cal:'<path d="M8 12h8M12 8v8"/><circle cx="12" cy="12" r="9"/>'};
function pic(k){return'<svg viewBox="0 0 24 24" aria-hidden="true">'+(PI[k]||IC[k])+'</svg>'}
function row(k,icon,label,on){return'<button type="button" class="tk-row'+(on?" on":"")+'" data-k="'+esc(k)+'"'+(on?' aria-current="true"':'')+'><i>'+pic(icon)+'</i><span>'+esc(label)+'</span><em>\u203a</em></button>'}
function sec(t){return'<h4>'+t+'</h4>'}
function card(name,role,sub){return'<div class="tk-card"><i data-k="photo" role="button" aria-label="Change photo">'+(me&&me.avatar?'<img src="'+esc(me.avatar)+'" alt="">':esc((name||"?").trim().charAt(0).toUpperCase()))+'</i><div><b>'+esc(name)+'</b><span>'+role+'</span><small>'+esc(sub)+'</small></div></div>'}
function isDark(){return document.documentElement.getAttribute("data-theme")==="dark"}
function panelFill(){if(!pn||!pnBuild)return;var h=pnBuild(),b=pn.querySelector(".tk-b"),y=b.scrollTop;b.innerHTML=h;b.scrollTop=y}
function panelShow(on){if(pn)pn.classList.toggle("open",on)}
function panel(side,build,act){
  if(!pn){pn=document.createElement("div");pn.id="tkp";
    pn.innerHTML='<div class="tk-s" data-k="x"></div><aside role="dialog" aria-modal="true" aria-label="Menu"><div class="tk-h"><b>Your space</b><button type="button" data-k="x" aria-label="Close">\u00d7</button></div><div class="tk-b"></div><div class="tk-f"><button type="button" data-k="out">'+pic("out")+'Sign out</button></div></aside>';
    document.body.appendChild(pn);
    pn.onclick=function(e){var t=e.target.closest("[data-k]");if(!t)return;var k=t.dataset.k;if(k==="x")panelShow(false);else if(k==="out"){panelShow(false);out()}else pnAct(k)}}
  pn.className=side;pnBuild=build;pnAct=act;panelFill();pn.querySelector(".tk-b").scrollTop=0;void pn.offsetWidth;panelShow(true);
}
window.TAKO_PANEL={isOpen:function(){return!!pn&&pn.classList.contains("open")},close:function(){panelShow(false)}};
var cs5=document.createElement("style");cs5.textContent=
"#tkp{position:fixed;inset:0;z-index:9300;visibility:hidden;transition:visibility 0s .32s;font-family:'Plus Jakarta Sans',system-ui,sans-serif}#tkp.open{visibility:visible;transition:none}"+
"#tkp .tk-s{position:absolute;inset:0;background:rgba(20,5,8,.5);backdrop-filter:blur(3px);opacity:0;transition:opacity .3s}#tkp.open .tk-s{opacity:1}"+
"#tkp aside{position:absolute;top:0;bottom:0;left:0;width:min(84%,340px);display:flex;flex-direction:column;background:var(--card);color:var(--ink);border-radius:0 26px 26px 0;overflow:hidden;box-shadow:0 0 50px rgba(0,0,0,.35);transform:translateX(-102%);transition:transform .32s cubic-bezier(.22,.8,.24,1);padding-top:env(safe-area-inset-top)}"+
"#tkp.r aside{left:auto;right:0;border-radius:26px 0 0 26px;transform:translateX(102%)}#tkp.open aside{transform:none}"+
"#tkp button{font-family:inherit;cursor:pointer}#tkp svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}"+
"#tkp .tk-h{display:flex;justify-content:space-between;align-items:center;padding:16px 18px 12px;font:700 22px var(--serif)}#tkp .tk-h button{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:24px;line-height:1}"+
"#tkp .tk-b{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 12px 16px}"+
"#tkp .tk-card{display:flex;gap:14px;align-items:center;padding:18px;border-radius:22px;color:#fff;background:radial-gradient(circle at 50% 100%,transparent 0 9px,rgba(255,255,255,.1) 10px 11px,transparent 12px 17px,rgba(255,255,255,.1) 18px 19px,transparent 20px) 0 0/38px 19px,radial-gradient(120% 150% at 90% -30%,#ea3b45 0%,#9a1424 45%,#1b0d0f 100%)}"+
"#tkp .tk-card i{flex:0 0 58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#fff3e0;color:#9a1424;border:3px solid #f0bf5a;font:700 24px var(--serif);font-style:normal}"+
"#tkp .tk-card div{min-width:0}#tkp .tk-card b{display:block;font:700 19px var(--serif);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tkp .tk-card span{display:inline-block;margin:5px 0;padding:2px 11px;border-radius:99px;background:rgba(255,255,255,.18);font-size:11px;font-weight:700}#tkp .tk-card small{display:block;font-size:12px;opacity:.8}"+
"#tkp h4{margin:18px 8px 6px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}"+
"#tkp .tk-row{display:flex;align-items:center;gap:13px;width:100%;padding:7px 10px;margin:2px 0;border:0;border-radius:16px;background:none;color:var(--ink);text-align:left;font-size:14.5px;font-weight:600;transition:background .2s,transform .12s}#tkp .tk-row:active{transform:scale(.98);background:var(--soft)}"+
"#tkp .tk-row i{flex:0 0 40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--soft);color:var(--red)}#tkp .tk-row span{flex:1}#tkp .tk-row em{font-style:normal;color:var(--muted);font-size:20px}"+
"#tkp .tk-row.on{background:var(--soft);font-weight:800}#tkp .tk-row.on i{background:var(--grad);color:#fff}"+
"#tkp .tk-f{padding:12px 14px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--line)}#tkp .tk-f button{display:flex;gap:10px;justify-content:center;align-items:center;width:100%;height:50px;border-radius:16px;border:1px solid rgba(208,34,47,.3);background:var(--soft);color:var(--red);font-weight:800;font-size:15px}"+
"@keyframes tkIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}section[id^='p-']:not(.hide),.o-bd.tk-in{animation:tkIn .28s ease}"+
"@media (prefers-reduced-motion:reduce){#tkp,#tkp *,section[id^='p-'],.o-bd,#boot{animation:none!important;transition:none!important}}";
cs5.textContent+="#clAcc b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#fff3e0;color:#9a1424;border:2px solid #f0bf5a;font:700 14px var(--serif)}";document.head.appendChild(cs5);

/* ---------- filter bar and menus ---------- */
function fbar(){var b=OW.b==="all"?"All branches":bn(OW.b),p={"1":"Today","7":"7 days","30":"30 days",m:"This month"}[OW.r];
  return'<button type="button" class="o-fbtn" data-o="dr" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>'+(OW.tab==="t"?"Menu":esc(b)+(OW.tab==="o"?" \u00b7 "+p:""))+'</span></button>'}
function ownerMenu(){
  panel("l",function(){var h=card(me.full_name||"Owner","Owner","@"+me.username)+sec("Profile")+row("photo","cam","Change photo")+sec("Dashboard");
    [["o","o","Overview"],["c","c","Calendar"],["h","h","History"],["k","k","Stock"],["t","t","Staff"]].forEach(function(x){h+=row("tab:"+x[0],x[1],x[2],OW.tab===x[0])});
    h+=sec("Branch")+row("b:all","shop","All branches",OW.b==="all")+OW.br.map(function(b){return row("b:"+b.id,"shop",b.name,OW.b===b.id)}).join("");
    h+=sec("Period");[["1","Today"],["7","7 days"],["30","30 days"],["m","This month"]].forEach(function(x){h+=row("r:"+x[0],"c",x[1],OW.r===x[0])});
    return h+sec("App")+row("th",isDark()?"sun":"moon",isDark()?"Light mode":"Dark mode")+row("ref","ref","Refresh data")},
  function(k){if(k==="photo"){fi.click();return}var p=k.split(":"),v=k.slice(p[0].length+1),el;
    if(p[0]==="b"){OW.b=v;ownRender()}else if(p[0]==="r"){OW.r=v;ownRender()}
    else{el=ow.querySelector(p[0]==="tab"?'.o-nv [data-tab="'+v+'"]':'[data-o="'+k+'"]');if(k!=="th")panelShow(false);if(el)el.click();if(k==="th")panelFill()}});
}
function openAcct(){
  panel("r",function(){var ld=legacyDays(),n=Object.keys(ld).filter(function(k){return!S.days[k]}).length;
    var h=card(me.full_name,"Staff","@"+me.username+" \u00b7 "+(BN[me.branch_id]||"Branch"))+sec("My shop");
    [["w","home","Home"],["s","sales","Sales"],["i","k","Inventory"],["e","wallet","Expenses"],["h","h","History"]].forEach(function(x){h+=row("tab:"+x[0],x[1],x[2],tabN===x[0])});
    h+=sec("Profile")+row("photo","cam","Change photo")+row("branch","shop","Change branch")+sec("Payment")+row("qr","qr","GCash QR code")+sec("Records")+row("save","down","Save backup")+row("load","up","Restore backup")+(n?row("imp","cal","Import "+n+" old day(s)"):"");
    return h+sec("App")+row("sync","ref",({ok:"Synced \u00b7 sync again",pend:"Saving\u2026",off:"Offline \u00b7 saved on phone",err:"Sync error \u00b7 retry"})[st]||"Sync now")+row("th",isDark()?"sun":"moon",isDark()?"Light mode":"Dark mode")},
  function(k){
    if(k==="th"){$("themeBtn").click();panelFill();return}
    if(k==="photo"){fi.click();return}
    if(k==="branch"){panelShow(false);branchPick();return}
    panelShow(false);
    if(k.slice(0,4)==="tab:")setTab(k.slice(4));
    else if(k==="qr")$("qrPop").classList.remove("hide");
    else if(k==="save")$("bkSave").click();
    else if(k==="load")$("bkLoad").click();
    else if(k==="sync")reloadNow();
    else if(k==="imp"){var ld=legacyDays();Object.keys(ld).forEach(function(x){if(!S.days[x])S.days[x]=ld[x]});save();renderAll()}});
}
/* ---------- profile photo + change branch ---------- */
PI.cam='<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
function av(p,c){var n=((p&&p.full_name)||"?").trim().charAt(0).toUpperCase();return p&&p.avatar?'<img class="'+c+'" src="'+esc(p.avatar)+'" alt="">':'<span class="'+c+'">'+esc(n)+'</span>'}
function accIn(){return me&&me.avatar?'<img src="'+esc(me.avatar)+'" alt="">':esc(((me&&me.full_name)||"?").trim().charAt(0).toUpperCase())}
function paintAcc(){var b=$("clAcc"),x=b&&b.querySelector("b");if(x)x.innerHTML=accIn()}
function shrink(f){return new Promise(function(res,rej){var u=URL.createObjectURL(f),im=new Image();
  im.onload=function(){var s=Math.min(im.width,im.height),c=document.createElement("canvas"),x=c.getContext("2d");c.width=c.height=256;x.fillStyle="#fff";x.fillRect(0,0,256,256);
    x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,256,256);URL.revokeObjectURL(u);res(c.toDataURL("image/jpeg",.82))};
  im.onerror=function(){URL.revokeObjectURL(u);rej(new Error("bad image"))};im.src=u})}
async function setAvatar(d){
  var u=uname(me.username),a=accts()[u];
  jset("tako_avp_"+u,d);me.avatar=d;keepMe(me);if(a){a.profile=me;setAcct(u,a)}
  paintAcc();panelFill();if(ow&&me&&me.role==="owner")ownRender();
  if(online()){window._avBad=0;try{await ready()}catch(e){}}
  paintAcc();panelFill();if(ow&&me&&me.role==="owner")ownRender();
  var left=jget("tako_avp_"+u,null);
  toast(left?(online()?"Photo saved on this phone. Could not upload yet, will retry.":"Photo saved on this phone. It uploads when you are online."):"Photo updated",1);
}
var fi=document.createElement("input");fi.type="file";fi.accept="image/*";fi.hidden=true;document.body.appendChild(fi);
fi.onchange=async function(){var f=fi.files&&fi.files[0];fi.value="";if(!f)return;
  try{await setAvatar(await shrink(f))}catch(e){toast("Could not read that photo. Try another one.",1)}};
function unsent(){try{return Object.keys(S.days).some(function(k){return sync[k]!==hash(JSON.stringify(S.days[k]))})}catch(e){return false}}
async function branchPick(){
  var bs=await getBranches(),d=document.createElement("div"),pick=null;d.id="clBr";document.body.appendChild(d);
  function close(){d.remove()}
  function m(t){var e=d.querySelector(".cb-m");if(e)e.textContent=t||""}
  function list(){d.innerHTML='<div class="cb-s"></div><div class="cb-p"><h3>Change branch</h3><p class="cb-n">Choose the branch you are on duty at. The app will then show and save that branch\u2019s sales and stock.</p>'+
    (bs.length?bs.map(function(b){var on=String(b.id)===String(me.branch_id);return'<button type="button" class="cb-r'+(on?" on":"")+'" data-b="'+esc(b.id)+'"'+(on?" disabled":"")+'><i class="o-dot" style="background:'+bc(b.id)+'"></i><span>'+esc(b.name)+'</span>'+(on?"<em>Current</em>":"<em>\u203a</em>")+'</button>'}).join(""):'<p class="cb-n">Connect to the internet once to load the branch list.</p>')+
    '<p class="cb-m"></p><button type="button" class="cb-x" data-x="1">Cancel</button></div>'}
  function sure(){d.innerHTML='<div class="cb-s"></div><div class="cb-p"><h3>Switch to '+esc(bn(pick))+'?</h3><p class="cb-n">Your records so far stay saved in '+esc(bn(me.branch_id))+'. From now on you will work in '+esc(bn(pick))+'. You can switch back anytime.</p><p class="cb-m"></p><button type="button" class="cb-go" data-go="1">Yes, switch</button><button type="button" class="cb-x" data-back="1">Back</button></div>'}
  async function go(){
    var u=uname(me.username),btn=d.querySelector(".cb-go");
    if(!online()){m("Connect to the internet to change branch.");return}
    if(btn)btn.disabled=true;m("Uploading your records...");clearTimeout(pushT);
    if(!(await ready())){m("Could not connect. Please try again.");if(btn)btn.disabled=false;return}
    await push();
    if(unsent()){m("Some records are not uploaded yet. Close this, tap the refresh button, then try again.");if(btn)btn.disabled=false;return}
    m("Switching...");
    var r=await sb.rpc("set_my_branch",{bid:String(pick)});
    if(r.error){m("Could not change branch. Ask the owner to run the TAKO_UPDATE.sql file in Supabase.");if(btn)btn.disabled=false;return}
    var q=await sb.from("profiles").select("*").eq("id",me.id).maybeSingle();
    if(q.error||!q.data||String(q.data.branch_id)!==String(pick)){m("The database did not accept the change. Please tell the owner.");if(btn)btn.disabled=false;return}
    var pa=jget("tako_avp_"+u,null);if(pa)q.data.avatar=pa;
    keepMe(q.data);var a=accts()[u];if(a){a.profile=me;setAcct(u,a)}
    location.reload();
  }
  d.onclick=function(e){var t=e.target.closest("[data-b],[data-x],[data-back],[data-go]"),sc=e.target.classList.contains("cb-s");
    if(sc||(t&&t.dataset.x)){close();return}
    if(t&&t.dataset.b){pick=t.dataset.b;sure();return}
    if(t&&t.dataset.back){list();return}
    if(t&&t.dataset.go)go()};
  list();
}
var cs6=document.createElement("style");cs6.textContent=
"#tkp .tk-card i{position:relative;cursor:pointer;overflow:visible}#tkp .tk-card i img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}"+
"#tkp .tk-card i::after{content:\"\";position:absolute;right:-7px;bottom:-5px;width:24px;height:24px;border-radius:50%;border:2px solid #9a1424;background:#f0bf5a url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235a0f1a' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 8h3l2-3h6l2 3h3v11H4z'/%3E%3Ccircle cx='12' cy='13' r='3.5'/%3E%3C/svg%3E\") center/13px no-repeat}"+
"#clAcc b{overflow:hidden}#clAcc b img{width:100%;height:100%;object-fit:cover;display:block}.ow .o-id img{object-fit:cover}"+
".o-pr{display:flex;align-items:center;gap:10px;min-width:0}.o-av{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none;display:grid;place-items:center;background:var(--soft);color:var(--red);font-weight:800;border:2px solid var(--gold)}"+
"#clBr{position:fixed;inset:0;z-index:9500;font-family:'Plus Jakarta Sans',system-ui,sans-serif;display:flex;align-items:flex-end;justify-content:center}#clBr .cb-s{position:absolute;inset:0;background:rgba(20,5,8,.55);backdrop-filter:blur(3px)}"+
"#clBr .cb-p{position:relative;width:min(100%,460px);max-height:88vh;overflow:auto;background:var(--card);color:var(--ink);border-radius:26px 26px 0 0;padding:20px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -20px 50px rgba(0,0,0,.35);animation:clUp .3s both}"+
"#clBr h3{margin:0 0 6px;font:700 21px var(--serif)}#clBr .cb-n{margin:0 0 14px;font-size:13px;line-height:1.45;color:var(--muted)}#clBr .cb-m{min-height:0;margin:8px 0;font-size:13px;font-weight:600;color:var(--red);text-align:center}#clBr .cb-m:empty{display:none}"+
"#clBr button{font-family:inherit;cursor:pointer}#clBr .cb-r{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;margin-bottom:8px;padding:0 14px;border-radius:16px;border:1.5px solid var(--line);background:var(--card2);color:var(--ink);font-size:15px;font-weight:700;text-align:left}"+
"#clBr .cb-r span{flex:1}#clBr .cb-r em{font-style:normal;color:var(--muted);font-size:13px;font-weight:700}#clBr .cb-r.on{border-color:var(--red);background:var(--soft);opacity:1}#clBr .cb-r.on em{color:var(--red)}"+
"#clBr .cb-go{width:100%;height:54px;border:0;border-radius:18px;background:var(--grad);color:#fff;font-size:16px;font-weight:750}#clBr .cb-go:disabled{opacity:.6}#clBr .cb-x{width:100%;height:46px;margin-top:8px;border:0;background:none;color:var(--muted);font-size:14px;font-weight:700}";
document.head.appendChild(cs6);

function bootDone(){var b=document.getElementById("boot");if(!b||b.dataset.done)return;b.dataset.done=1;requestAnimationFrame(function(){b.style.opacity=0;setTimeout(function(){b.remove()},300)})}

window.TAKO_BACK={
  depth:function(){return(OW.hist||[]).length},
  step:function(){if(OW.hist&&OW.hist.length){OW.tab=OW.hist.pop();ownRender();ow.scrollTop=0;return true}return false}
};
function ownRender(){
  var badge=0,T={o:"Overview",c:"Calendar",h:"History",k:"Stock",t:"Staff"},SB={o:"Sales performance across your branches",c:"Daily sales by month",h:"Month-by-month records per branch",k:"Latest inventory per branch",t:"Manage your employees"};
  OW.br.forEach(function(b){var l=lastOf(b.id);if(l){var a=invAl(l.data);badge+=a.o.length+a.l.length}});
  var body=OW.tab==="o"?vOverview():OW.tab==="c"?vCalendar():OW.tab==="h"?vHistory():OW.tab==="k"?vStock():vStaff();
  var dk=document.documentElement.getAttribute("data-theme")==="dark";
  var h='<div class="o-wrap"><div class="o-top"><div class="o-id"><img src="'+(me.avatar||logo)+'" alt=""><div><b>Takoyonke</b><span>Owner dashboard</span></div></div><div class="o-ac"><button class="o-ib" data-o="th" aria-label="Switch theme">'+svg(dk?"sun":"moon")+'</button><button class="o-ib" data-o="ref" aria-label="Refresh">'+svg("ref")+'</button><button class="o-ib" data-o="out" aria-label="Sign out">'+svg("out")+'</button></div></div>'+
   '<div class="o-pt"><h2>'+T[OW.tab]+'</h2><span>'+SB[OW.tab]+(OW.off?' \u00b7 offline, saved ':' \u00b7 updated ')+when(OW.t)+'</span></div>'+
   fbar()+'<div class="o-bd'+(OW.tab!==OW.shown?' tk-in':'')+'">'+body+'</div></div>'+
   '<div class="o-nav"><div class="o-nv">'+["o","c","h","k","t"].map(function(k){return'<button data-tab="'+k+'" class="'+(OW.tab===k?"on":"")+'"><span class="ic">'+svg(k,20)+'</span>'+T[k]+(k==="k"&&badge?'<em>'+badge+'</em>':'')+'</button>'}).join("")+'</div></div>';
  var sy=ow.scrollTop;ow.innerHTML=h;ow.scrollTop=sy;OW.shown=OW.tab;panelFill();bootDone();
}
function startOwner(){
  if(!ow){ow=document.createElement("div");ow.className="cl-full ow";document.body.appendChild(ow);
    ow.addEventListener("click",ownClick);document.addEventListener("visibilitychange",function(){if(!document.hidden&&me&&me.role==="owner")ownLoad()});
    owT=setInterval(function(){if(!document.hidden)ownLoad()},180000)}
  var a=$("app");if(a)a.classList.add("hide");
  ow.innerHTML='<div class="o-wrap"><p class="o-sub" style="padding-top:40px;text-align:center">Loading dashboard...</p></div>';if(jget("tako_owner",null))ownCached(true);else bootDone();ownLoad().then(function(){presOwner()});
}
function ownSave(){var c=dstr(Date.now()-90*864e5),o={};for(var k in OW.rec)if(OW.rec[k].day>=c)o[k]=OW.rec[k];jset("tako_owner",{br:OW.br,rec:o,pr:OW.pr,t:+OW.t})}
function ownCached(fresh){var c=jget("tako_owner",null)||{br:jget("tako_branches",[]),rec:{},pr:[],t:Date.now()};
  OW.br=c.br;OW.br.forEach(function(b){BN[b.id]=b.name});OW.rec=c.rec;OW.pr=c.pr;OW.t=new Date(c.t);OW.off=fresh?0:1;ownRender()}
async function ownLoad(){
  if(!online()||!(await ready())){ownCached();return false}
  var since=dstr(Date.now()-60*864e5);
  var a=await Promise.all([sb.from("branches").select("*").order("sort"),
    sb.from("day_records").select("branch_id,day,data,updated_at").gte("day",since).order("day",{ascending:false}),
    sb.from("profiles").select("*").eq("role","staff").order("created_at")]);
  if(a[0].error||a[1].error||a[2].error){ownCached();return false}
  OW.br=a[0].data||[];OW.br.forEach(function(b){BN[b.id]=b.name});put(a[1].data);OW.pr=a[2].data||[];OW.t=new Date();OW.off=0;ownSave();ownRender();ensureMonth(OW.m);return true;
}
async function ensureMonth(ym){
  if(OW.mon[ym]||OW.off||!online())return;var r=mrange(ym),x=await sb.from("day_records").select("branch_id,day,data,updated_at").gte("day",r[0]).lte("day",r[1]);
  if(x.error)return;put(x.data);OW.mon[ym]=1;ownSave();ownRender();
}
function toast(m,top){var o=document.createElement("div");o.className="o-ts"+(top?" top":"");o.textContent=m;document.body.appendChild(o);setTimeout(function(){o.remove()},2200)}
async function refresh(){
  if(OW.busy)return;OW.busy=1;OW.mon={};var b=ow.querySelector("[data-o=ref]");if(b)b.classList.add("spin");
  var ok=false;try{ok=await ownLoad()}catch(e){}
  OW.busy=0;toast(ok?"Updated just now":"Offline. Showing the last saved copy.");
}
async function ownClick(e){
  var t=e.target.closest("[data-tab],[data-b],[data-r],[data-o],[data-rm],[data-day],[data-mm],[data-sk]");if(!t||!ow.contains(t))return;var d=t.dataset;
  if(d.o==="out"){out();return}
  if(d.o==="dr"){ownerMenu();return}
  if(d.tab&&d.tab!==OW.tab)(OW.hist=OW.hist||[]).push(OW.tab);
  if(d.o==="ref"){refresh();return}
  if(d.o==="th"){try{applyTheme(document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark")}catch(x){}ownRender();return}
  if(d.sk){OW.sk=OW.sk||{};var cur0=OW.sk[d.sk],isB=d.sk.charAt(0)==="b",dflt=isB&&OW.b!=="all";OW.sk[d.sk]=cur0===undefined?!dflt:!cur0;var sy0=ow.scrollTop;ownRender();ow.scrollTop=sy0;return}
  if(d.tab)OW.tab=d.tab;if(d.b)OW.b=d.b;if(d.r)OW.r=d.r;if(d.day)OW.sel=d.day;
  if(d.mm!==undefined){OW.m=d.mm==="0"?dstr(Date.now()).slice(0,7):mshift(OW.m,+d.mm);if(d.mm==="0")OW.sel=dstr(Date.now());ensureMonth(OW.m)}
  if(d.rm){
    if(OW.off){toast("Connect to the internet to remove staff.");return}
    if(OW.rm===d.rm){OW.rm=null;t.disabled=true;await sb.rpc("remove_staff",{uid:d.rm});OW.mon={};ownLoad();return}
    OW.rm=d.rm;clearTimeout(RMT);RMT=setTimeout(function(){OW.rm=null;ownRender()},3000);
  }
  ownRender();if(d.tab)ow.scrollTop=0;
}

/* ---------- start ---------- */
window.addEventListener("online",function(){if(me&&me.role==="owner")ownLoad()});
(async function(){
  if(window.supabase&&C.url&&!/PASTE/.test(C.url))sb=window.supabase.createClient(C.url,C.key);
  getBranches();
  var cp=jget("tako_me",null);
  if(cp){me=cp;enter();if(me.role!=="owner"&&online())ready();return}
  if(sb&&online()&&!jget("tako_out",0)){var s=(await sb.auth.getSession()).data.session;if(s){await loadMe(s.user.id);return}}
  viewLogin();
})();
/* ---------- carry-over inventory: use another duty's "In use" as today's "Stock" ---------- */
var CY={rows:[],br:"all",loading:false,err:""};
function carryCss(){var c=document.createElement("style");c.textContent=
".cy-card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px;margin:0 0 12px;display:flex;flex-direction:column;gap:8px}"+
".cy-card h3{margin:0;font-size:15px}.cy-card p{margin:0;font-size:12.5px;color:var(--muted);line-height:1.4}"+
".cy-btns{display:flex;gap:8px;flex-wrap:wrap}.cy-btns button{flex:1;min-width:140px;min-height:46px;border-radius:14px;font-weight:750;font-size:14px;border:1px solid var(--line);background:var(--card2);color:var(--ink)}"+
".cy-btns .cy-main{background:var(--grad,var(--red));color:#fff;border:0}"+
".cy-ov{position:fixed;inset:0;z-index:8500;background:var(--bg);overflow:auto;padding:max(14px,env(safe-area-inset-top)) 14px 40px;color:var(--ink)}"+
".cy-in{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:10px}"+
".cy-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.cy-top h2{margin:0;font-size:18px}"+
".cy-x{height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);font-weight:700;color:var(--ink)}"+
".cy-chips{display:flex;gap:6px;flex-wrap:wrap}.cy-chips button{min-height:36px;padding:0 12px;border-radius:99px;border:1px solid var(--line);background:var(--card);font-weight:700;font-size:13px;color:var(--ink)}.cy-chips .on{background:var(--red);color:#fff;border-color:var(--red)}"+
".cy-row{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:6px}"+
".cy-d{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.cy-d b{font-size:15px}.cy-d span{font-size:12px;font-weight:800;color:var(--red)}"+
".cy-m{font-size:13px;color:var(--muted)}.cy-m b{color:var(--ink)}"+
".cy-pv{font-size:12.5px;color:var(--ink);background:var(--card2);border-radius:10px;padding:8px;line-height:1.5;max-height:92px;overflow:auto}"+
".cy-tg{display:inline-block;font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px;background:var(--warnbg);color:var(--warn)}.cy-tg.e{background:var(--badbg);color:var(--bad)}"+
".cy-use{min-height:44px;border-radius:13px;border:0;background:var(--grad,var(--red));color:#fff;font-weight:800;font-size:14px}.cy-use.arm{background:var(--warn)}.cy-use:disabled{opacity:.45}"+
".cy-msg{font-size:13px;text-align:center;color:var(--muted);padding:10px}";
document.head.appendChild(c)}
function carryInit(){
  carryCss();
  var p=$("p-i");if(!p||$("cyCard"))return;
  var d=document.createElement("div");d.className="cy-card";d.id="cyCard";
  d.innerHTML='<h3>Start of duty</h3><p>Take the leftover <b>In use</b> of the last duty (any staff, any branch) and make it your <b>Stock</b> for this date. You can still edit everything.</p>'+
   '<div class="cy-btns"><button type="button" class="cy-main" id="cyFind">Find previous inventory</button><button type="button" id="cyMine">Move my In use to Stock</button></div><p id="cyNote"></p>';
  var dc=p.querySelector(".dutycard");
  if(dc&&dc.parentNode===p){var nx=dc.nextElementSibling;p.insertBefore(d,nx&&nx.classList.contains("empty")?nx.nextSibling:dc.nextSibling)}else p.insertBefore(d,p.firstChild);
  $("cyFind").onclick=cyOpen;
  $("cyMine").onclick=function(){var b=this;
    var v=V();if(!v.inv.some(function(it){return clean(it.b.t)||it.b.s!=="g"})){cyNote("Your In use is empty.");return}
    arm(b,cyMoveMine,"Tap again: In use → Stock")};
}
function cyNote(t){var n=$("cyNote");if(n)n.textContent=t||""}
function cyCopy(o){return JSON.parse(JSON.stringify(o))}
/* own In use -> own Stock on the date shown (today or any date) */
function cyMoveMine(){
  var d=D(),snap=cyCopy(d.inv);
  d.inv.forEach(function(it){it.a={t:clean(it.b.t),s:it.b.s};it.b={t:"",s:"g"}});
  save();renderInv();renderHist();cyNote("Done. In use moved to Stock for "+dlab(cur)+". In use is now blank.");
  snack("In use moved to Stock",true,function(){var x=D();x.inv=snap;save();renderInv();renderHist();cyNote("Undone.")});
}
function agoTxt(k){var t=new Date(dstr(Date.now())+"T00:00:00"),x=new Date(k+"T00:00:00"),n=Math.round((t-x)/864e5);
  return n===0?"Today":n===1?"Yesterday":n>1?n+" days ago":"Future date"}
function brName(id){return BN[id]||"Branch"}
async function cyLoad(){
  CY.loading=true;CY.err="";cyDraw();
  if(!online()){CY.loading=false;CY.err="You are offline. Connect to the internet to see other staff's inventory.";cyDraw();return}
  var from=new Date();from.setDate(from.getDate()-30);
  var r=await sb.rpc("inv_feed",{since:dstr(from)});
  CY.loading=false;
  if(r.error){CY.err="Could not load. Ask the owner to run the TAKO_UPDATE2.sql file in Supabase.";cyDraw();return}
  /* what this phone has not uploaded yet counts too, for my own branch */
  var rows=(r.data||[]).filter(function(x){return !(x.branch_id===String(me.branch_id)&&x.day===cur)});
  CY.rows=rows;cyDraw();
}
function cyOpen(){
  var o=$("cyOv");if(!o){o=document.createElement("div");o.id="cyOv";o.className="cy-ov";document.body.appendChild(o)}
  o.classList.remove("hide");o.style.display="block";CY.br="all";cyLoad();
}
function cyClose(){var o=$("cyOv");if(o)o.style.display="none"}
function cySum(inv){var f=0,l=0,z=0;inv.forEach(function(it){if(clean(it.b.t))f++;if(it.b.s==="l")l++;if(it.b.s==="z")z++});return{f:f,l:l,z:z,n:inv.length}}
function cyDraw(){
  var o=$("cyOv");if(!o)return;
  var bs={};CY.rows.forEach(function(r){bs[r.branch_id]=r.branch_name||brName(r.branch_id)});
  var h='<div class="cy-in"><div class="cy-top"><h2>Previous inventory</h2><button type="button" class="cy-x" id="cyX">Close</button></div>'+
   '<div class="cy-m">Pick the duty you are taking over from. Check the <b>date</b> first: if there was no duty for a few days, choose the latest date that has the leftover stock.</div>';
  var ids=Object.keys(bs);
  if(ids.length>1){h+='<div class="cy-chips"><button type="button" data-br="all" class="'+(CY.br==="all"?"on":"")+'">All branches</button>'+ids.map(function(i){return'<button type="button" data-br="'+esc(i)+'" class="'+(CY.br===i?"on":"")+'">'+esc(bs[i])+'</button>'}).join("")+'</div>'}
  if(CY.loading)h+='<div class="cy-msg">Loading...</div>';
  else if(CY.err)h+='<div class="cy-msg">'+esc(CY.err)+'</div><button type="button" class="cy-x" id="cyRe">Try again</button>';
  else{
    var list=CY.rows.filter(function(r){return CY.br==="all"||r.branch_id===CY.br});
    if(!list.length)h+='<div class="cy-msg">No saved inventory found in the last 30 days.</div>';
    list.forEach(function(r,i){
      var s=cySum(r.inv),has=s.f>0||s.l>0||s.z>0,pv=r.inv.filter(function(it){return clean(it.b.t)||it.b.s!=="g"}).map(function(it){
        return esc(it.n)+": "+(clean(it.b.t)?esc(clean(it.b.t)):"-")+(it.b.s==="g"?"":" ("+LBL[it.b.s]+")")}).join(" · ");
      h+='<div class="cy-row"><div class="cy-d"><b>'+esc(dlab(r.day))+'</b><span>'+agoTxt(r.day)+'</span></div>'+
       '<div class="cy-m">Branch: <b>'+esc(r.branch_name||brName(r.branch_id))+'</b> · On duty: <b>'+(r.duty?esc(r.duty):"not recorded")+'</b></div>'+
       '<div class="cy-m">In use filled: <b>'+s.f+'</b> of '+s.n+(s.l?' · <span class="cy-tg">'+s.l+' low</span>':'')+(s.z?' <span class="cy-tg e">'+s.z+' out</span>':'')+(r.taken?' <span class="cy-tg">Already taken</span>':'')+'</div>'+
       (has?'<div class="cy-pv">'+pv+'</div>':'<div class="cy-pv">In use was left blank on this date.</div>')+
       '<button type="button" class="cy-use" data-i="'+CY.rows.indexOf(r)+'"'+(has?'':' disabled')+'>Use this inventory for '+esc(dlab(cur))+'</button></div>'});
  }
  h+='</div>';o.innerHTML=h;
  $("cyX").onclick=cyClose;var re=$("cyRe");if(re)re.onclick=cyLoad;
}
document.addEventListener("click",function(e){
  var o=$("cyOv");if(!o||!o.contains(e.target))return;
  var c=e.target.closest("button");if(!c)return;
  if(c.dataset.br){CY.br=c.dataset.br;cyDraw();return}
  if(c.classList.contains("cy-use")){var r=CY.rows[parseInt(c.dataset.i,10)];
    var mine=V().inv.some(function(it){return clean(it.a.t)});
    var go=function(){cyApply(r)};
    if(mine)arm(c,go,"Replace my Stock? Tap again");else go()}
});
async function cyApply(src){
  var d=D(),snap=cyCopy(d.inv),k;
  src.inv.forEach(function(s){
    var hit=d.inv.filter(function(it){return it.c===s.c&&it.n.trim().toLowerCase()===String(s.n).trim().toLowerCase()})[0];
    if(!hit){var id=d.inv.reduce(function(a,x){return Math.max(a,x.id)},0)+1;hit={id:id,c:s.c,n:s.n,a:{t:"",s:"g"},b:{t:"",s:"g"}};d.inv.push(hit)}
    hit.a={t:clean(s.b.t),s:s.b.s};      /* their In use becomes my Stock (Low / Out kept) */
    hit.b={t:"",s:"g"};                    /* my In use starts blank and Good */
  });
  d.invFrom={branch:src.branch_id,day:src.day,duty:src.duty||"",ts:Date.now()};
  save();renderInv();renderHist();cyClose();
  /* blank the In use of the one who was taken from */
  var ok=true;
  if(src.branch_id===String(me.branch_id)&&S.days[src.day]){
    S.days[src.day].inv.forEach(function(it){it.b={t:"",s:"g"}});S.days[src.day].taken=true;S.days[src.day].takenBy=me.full_name||"";save();
  }else{
    var r=await sb.rpc("inv_release",{bid:String(src.branch_id),d:src.day,who:me.full_name||""});
    ok=!r.error;
  }
  cyNote("Stock filled from "+dlab(src.day)+" ("+(src.branch_name||brName(src.branch_id))+(src.duty?", "+src.duty:"")+"). Their In use is now blank."+(ok?"":" (Could not blank their In use. Check your internet.)"));
  snack("Stock loaded from "+dlab(src.day),true,function(){var x=D();x.inv=snap;delete x.invFrom;save();renderInv();renderHist();cyNote("Undone on your side.")});
}

})();
