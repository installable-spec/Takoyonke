/* TAKOYONKE cloud layer: login, register, branch sync, owner dashboard */
(function(){
var C=window.TAKO_CONFIG||{},LEG="takoyonke_v3",me=null,sb=null,sync={},pushT=0,pushing=false,BN={},st="pend";
var OW={rec:[],pr:[],br:[],b:"all",r:"1"};
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function peso(n){return"\u20b1"+Number(n||0).toLocaleString("en-PH",{maximumFractionDigits:2})}
function hash(s){var h=5381,i=s.length;while(i)h=h*33^s.charCodeAt(--i);return String(h>>>0)}
/* a day with no sales, no expenses, no GCash, no duty name and no cash count is "empty" */
function dayEmpty(d){
  if(!d)return true;
  if((d.money||0)>0)return false;
  var k;for(k in (d.sales||{}))if(d.sales[k])return false;
  for(k in (d.order||{}))if(d.order[k])return false;
  if((d.petty||[]).length||(d.log||[]).length)return false;
  if(d.duty&&String(d.duty).trim())return false;
  if(d.count&&d.count.a!==undefined&&d.count.a!==null&&d.count.a!=="")return false;
  return true;
}
function mail(u){return String(u).toLowerCase().replace(/[^a-z0-9._]/g,"")+"@takoyonke.app"}
function dstr(t){var d=new Date(t),p=function(n){return String(n).padStart(2,"0")};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())}
function when(t){return new Date(t).toLocaleString("en-PH",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}
function ydKey(){var d=new Date();d.setDate(d.getDate()-1);return dstr(d.getTime())}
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
  S={days:{}};tmp=null;load();cur=today();renderAll();setTab("w");carryInit();ready().then(function(ok){if(ok)presStaff()});setTimeout(function(){tourMaybe("staff")},1000);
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
  /* a day the owner deleted on the server: remove it here too (only if nothing unsent on this phone) */
  var onSrv={};(r.data||[]).forEach(function(row){onSrv[row.day]=1});
  Object.keys(S.days).forEach(function(k){
    if(onSrv[k]||k===cur||sync[k]===undefined)return;
    if(sync[k]===hash(JSON.stringify(S.days[k]))){delete S.days[k];delete sync[k];ch=true}
  });
  saveSync();if(ch){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}renderAll()}
  await pruneEmpty();
  await push();
}
/* past days with no record and no duty name are removed automatically (here and in the cloud) */
async function pruneEmpty(){
  if(!me)return;var td=today(),del=[];
  Object.keys(S.days).forEach(function(k){if(k<td&&k!==cur&&dayEmpty(S.days[k]))del.push(k)});
  if(!del.length)return;
  del.forEach(function(k){delete S.days[k];delete sync[k]});
  saveSync();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  if(!me.local&&online()&&(await ready())){for(var i=0;i<del.length;i++){try{await sb.rpc("delete_my_day",{d:del[i]})}catch(e){}}}
  renderAll();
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
".o-dy{display:inline-block;margin-left:4px;padding:1px 9px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.03em;vertical-align:1px}.o-dy.y{background:#fff1cc;color:#8a5a00;box-shadow:0 0 0 1.5px #f0b429}.o-dy.t{background:var(--o-okb);color:var(--o-ok)}html[data-theme=\"dark\"] .o-dy.y{background:#3a2e0d;color:#f5c451;box-shadow:0 0 0 1.5px #b88a1c}"+
".o-cv{width:8px;height:8px;border-right:2px solid var(--o-mut);border-bottom:2px solid var(--o-mut);transform:rotate(45deg);margin:0 4px 3px;transition:transform .2s;flex:none}.o-cv.on{transform:rotate(225deg);margin-top:6px}"+
".o-sc{border-top:1px solid var(--o-line);background:var(--o-bg2)}.o-shc{padding:12px 16px 12px 28px;font-size:13.5px}"+
".o-sl{padding:0 16px 12px 28px}.o-ih,.o-ir{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:center}.o-ih{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--o-mut);font-weight:700;padding:4px 0 6px}.o-ir{padding:8px 0;border-top:1px dashed var(--o-line);font-size:12.5px}.o-in{display:flex;align-items:center;gap:6px;font-weight:600;min-width:0;overflow-wrap:anywhere}"+
".o-sq{width:8px;height:8px;border-radius:2px;flex:none;background:var(--o-ok)}.o-sq.l{background:var(--o-warn)}.o-sq.z{background:var(--o-bad)}.o-ir em{font-style:normal;margin-left:4px;font-size:10px;padding:1px 6px}"+
"details.o-dt>summary{cursor:pointer}";
document.head.appendChild(cs5);

var cs6=document.createElement("style");cs6.textContent=
"#snack{top:calc(10px + env(safe-area-inset-top))!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%);width:max-content;max-width:min(92vw,340px)!important;padding:6px 6px 6px 14px!important;font-size:12.5px!important;border-radius:99px!important;gap:8px!important;z-index:9400!important;animation:snD .25s both}#snack button{height:28px!important;padding:0 12px!important;font-size:12px!important;border-radius:99px!important}@keyframes snD{from{opacity:0;transform:translate(-50%,-10px)}to{opacity:1;transform:translate(-50%,0)}}"+
".o-ts{bottom:auto!important;top:calc(12px + env(safe-area-inset-top))!important;padding:7px 14px!important;font-size:12px!important;border-radius:99px!important}"+
".ow .o-kg.full .o-k:nth-child(4){grid-column:auto}.ow .o-kg .o-k:nth-child(5){--ka:#2a9d8f}"+
".ow .o-k{padding-top:16px}.ow .o-k::before{display:none}"+
".ow .o-ki{position:absolute;right:12px;top:12px;width:32px;height:32px;border-radius:11px;display:grid;place-items:center;background:var(--card2);color:var(--ka)}.ow .o-ki svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}"+
".ow .o-kg .o-k:nth-child(n+2) .o-ki{background:color-mix(in srgb,var(--ka) 14%,transparent)}"+
".ow .o-main .o-ki{background:rgba(255,255,255,.16);color:#fff;width:36px;height:36px;right:16px;top:16px}.ow .o-main::after{content:'';position:absolute;right:-34px;bottom:-46px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,rgba(240,191,90,.30),transparent 70%);pointer-events:none}"+
".ow .o-k b{margin:6px 0 6px}"+
".ow .o-bd.tk-in>*{animation:oUp .5s both}.ow .o-bd.tk-in>*:nth-child(2){animation-delay:.05s}.ow .o-bd.tk-in>*:nth-child(3){animation-delay:.1s}.ow .o-bd.tk-in>*:nth-child(4){animation-delay:.15s}.ow .o-bd.tk-in>*:nth-child(5){animation-delay:.2s}.ow .o-bd.tk-in>*:nth-child(n+6){animation-delay:.25s}@keyframes oUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}"+
".ow .o-st.on{animation:oPl 2s infinite}@keyframes oPl{0%{box-shadow:0 0 0 0 rgba(46,158,91,.5)}70%{box-shadow:0 0 0 7px rgba(46,158,91,0)}100%{box-shadow:0 0 0 0 rgba(46,158,91,0)}}"+
".ow .o-pa{filter:drop-shadow(0 3px 4px rgba(0,0,0,.12))}.ow .o-rd{background:linear-gradient(135deg,var(--card2),var(--card));border:1px solid var(--line)}.ow .o-rh b:last-child{font-size:17px;color:var(--red)}"+
".ow .o-br{border-radius:16px;padding:12px 10px;margin:0 -10px;transition:background .15s}.ow .o-br.o-tap:active{background:var(--card2)}.ow .o-pg i{transition:width .5s}"+
".ow .o-bm span{background:var(--card2);padding:3px 9px;border-radius:99px}"+
".ow .o-sb{overflow:hidden;position:relative;padding:0}.ow .o-sb::before{content:'';position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--bc,var(--red))}.ow .o-sh{padding-left:20px;transition:background .15s}.ow .o-sh:active{background:var(--card2)}.ow .o-shc{padding-left:30px}.ow .o-sc{background:var(--card2)}"+
".ow .o-nav{background:color-mix(in srgb,var(--card) 86%,transparent);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-top:1px solid var(--line)}.ow .o-nv .on{color:var(--red)}.ow .o-nv .on .ic{background:var(--grad);color:#fff;box-shadow:0 8px 14px -8px rgba(208,34,47,.9)}.ow .o-nv .ic{transition:.2s}"+
".ow .o-r.o-tap{border-radius:12px}.ow .o-p.g{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ok) 25%,transparent)}"+
".ow .o-c{transition:box-shadow .2s}.ow .o-c h3 small{background:var(--soft);color:var(--red)}";
document.head.appendChild(cs6);

var cs7=document.createElement("style");cs7.textContent=
"nav{background:#1b0f10!important}html[data-theme=dark] nav{background:#2a1b1c!important}nav button{color:rgba(255,255,255,.72)!important}nav button.on{color:#fff!important}nav button .ic svg{stroke:currentColor!important;opacity:1!important}"+
".ow .o-nav{background:var(--card)!important}.ow .o-nv button{color:var(--muted)!important}.ow .o-nv button.on{color:var(--red)!important}.ow .o-nv .on .ic{color:#fff!important}.ow .o-nv svg{stroke:currentColor!important;fill:none!important}";
document.head.appendChild(cs7);
var cs8=document.createElement("style");cs8.textContent="/* ===== owner skin v8 : staff-Home look, balanced type ===== */\n:root{--o-sans:\"Inter\",\"Segoe UI\",system-ui,-apple-system,Roboto,\"Helvetica Neue\",Arial,sans-serif;--o-disp:\"Manrope\",\"Inter\",\"Segoe UI\",system-ui,-apple-system,Roboto,Arial,sans-serif}\n.ow{--serif:var(--o-disp);font-family:var(--o-sans);font-size:13px;--c-red:#d0222f;--c-purple:#7b4bb7;--c-gold:#e0a62a;--c-blue:#1a6fd6;--c-amber:#e08a00}\n.ow *{font-family:inherit}\n.ow .o-c h3 small{font-family:inherit}\nhtml[data-theme=dark] .ow{--c-red:#ff6b77;--c-purple:#b99cf0;--c-gold:#f0bf5a;--c-blue:#6fb0ff;--c-amber:#f0b04a}\n/* header */\n.ow .o-id b{font-size:13px;letter-spacing:.18em}\n.ow .o-id span{font-size:11px}\n.ow .o-pt{margin:10px 2px 16px}\n.ow .o-pt h2{font-size:25px;font-weight:800;letter-spacing:-.025em}\n.ow .o-pt span{font-size:11.5px}\n.ow .o-fbtn,.ow .o-fbtn span{font-family:var(--o-sans)}\n.ow .o-fbtn{height:42px;font-size:12.5px;font-weight:700;border:0;border-radius:15px;margin-bottom:12px}\n/* layout: calm single column on phones, two columns on wide screens */\n@media(min-width:900px){\n .ow .o-wrap{max-width:1000px}\n .ow .o-bd{grid-template-columns:repeat(2,minmax(0,1fr))}\n .ow .o-bd .full,.ow .o-bd .o-sec,.ow .o-bd>.o-kg{grid-column:1/-1}\n .ow .o-kg.full{grid-template-columns:repeat(4,minmax(0,1fr))}\n .ow .o-nav{width:min(calc(100% - 24px),560px)}\n}\n/* section labels */\n.ow .o-sec{grid-column:1/-1;display:flex;align-items:center;gap:10px;margin:10px 4px -4px;font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}\n.ow .o-sec::after{content:\"\";flex:1;height:1px;background:var(--line)}\n/* KPI tiles: one colour each, like the staff Home tiles */\n.ow .o-kg{gap:9px}\n.ow .o-k{border:0;border-radius:19px;padding:14px 13px 15px;box-shadow:var(--shadow);background:linear-gradient(150deg,color-mix(in srgb,var(--ka) 12%,var(--card)),var(--card) 72%)}\n.ow .o-kg .o-k:nth-child(2){--ka:var(--c-red)}\n.ow .o-kg .o-k:nth-child(3){--ka:var(--ok)}\n.ow .o-kg .o-k:nth-child(4){--ka:var(--c-blue)}\n.ow .o-kg .o-k:nth-child(5){--ka:var(--c-gold)}\n.ow .o-k:not(.o-main)::after{content:\"\";position:absolute;left:13px;right:13px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--ka);opacity:.9}\n.ow .o-k>span:first-child{font-size:9.5px;letter-spacing:.12em;padding-right:34px}\n.ow .o-k b{font-size:17px;font-weight:800;margin:7px 0 6px}\n.ow .o-k small{font-size:10.5px}\n.ow .o-dl{font-size:10.5px;padding:2px 8px}\n.ow .o-ki{width:30px;height:30px;border-radius:10px}\n/* hero = staff \"Today's sales\" card */\n.ow .o-kg.full .o-k:first-child{padding:18px 16px 16px;border-radius:24px;background:radial-gradient(90% 130% at 100% 0,rgba(233,50,62,.5),transparent 62%),linear-gradient(150deg,#2d1517,#110808);box-shadow:0 26px 40px -24px rgba(110,10,25,.9)}\n.ow .o-kg.full .o-k:first-child>span:first-child{color:var(--gold);font-size:10px;letter-spacing:.18em}\n.ow .o-kg.full .o-k:first-child b{font-size:32px;font-weight:800;letter-spacing:-.03em;margin:8px 0}\n.ow .o-kg.full .o-k:first-child small{font-size:11px}\n/* cards */\n.ow .o-c{--cc:var(--red);--ct:var(--red);border:0;border-radius:20px;padding:15px 14px 13px 18px;box-shadow:var(--shadow)}\n.ow .o-c:not(.o-sb){position:relative;overflow:hidden;background:linear-gradient(135deg,color-mix(in srgb,var(--cc) 8%,var(--card)),var(--card) 62%)}\n.ow .o-c:not(.o-sb)::before{content:\"\";position:absolute;left:0;top:14px;bottom:14px;width:4px;border-radius:0 4px 4px 0;background:var(--cc)}\n.ow .c-red{--cc:var(--c-red);--ct:var(--c-red)}\n.ow .c-purple{--cc:var(--c-purple);--ct:var(--c-purple)}\n.ow .c-green{--cc:var(--ok);--ct:var(--ok)}\n.ow .c-amber{--cc:var(--c-amber);--ct:var(--warn)}\n.ow .c-gold{--cc:var(--c-gold);--ct:#9a6a00}\nhtml[data-theme=dark] .ow .c-gold{--ct:#f0bf5a}\n.ow .c-blue{--cc:var(--c-blue);--ct:var(--c-blue)}\n.ow .o-c h3{font-size:14.5px;font-weight:800;letter-spacing:-.005em;margin:0 0 11px}\n.ow .o-c h3 small{background:color-mix(in srgb,var(--cc) 14%,transparent);color:var(--ct);font-size:10.5px;font-weight:700;padding:3px 9px;letter-spacing:.01em}\n.ow .o-r{padding:10px 0;font-size:12.5px}\n.ow .o-r b{font-weight:700}\n.ow .o-r small,.ow .o-sub{font-size:11px}\n.ow .o-p{font-size:9.5px;padding:3px 9px;letter-spacing:.04em;text-transform:uppercase}\n.ow .x-exp .o-r>b{color:var(--bad)}\n.ow .c-blue .o-r>div>b{color:var(--ct)}\n.ow .c-gold .o-pg i{background:linear-gradient(90deg,#e0a62a,#f0bf5a)}\n.ow .c-amber .o-r b{font-size:12.5px}\n.ow .o-pg{height:7px}\n.ow .o-bh{font-size:13px}.ow .o-bh b{font-weight:800}\n.ow .o-bm{font-size:11px}.ow .o-bm span{padding:3px 9px}\n.ow .o-rh{font-size:13px}.ow .o-rh b:last-child{font-size:15px}\n.ow .o-rr{font-size:12px}\n.ow .o-lg{font-size:10.5px}\n.ow .o-y,.ow .o-x{font-size:10px}\n.ow .o-tb{font-size:11px}\n.ow .o-mn b{font-size:16px;font-weight:800}\n.ow .o-cd b{font-size:11.5px}\n.ow .o-dh{font-size:12.5px}.ow .o-dm{font-size:11px}.ow .o-exr{font-size:12px}\n.ow .o-tg span{font-size:10.5px;font-weight:700}\n.ow .o-bt{font-size:11px}\n.ow .o-nv button{font-size:9.5px;font-weight:700}\n.ow .o-ts{font-size:11.5px}\n.ow .o-c.o-sb{padding:0}\n";document.head.appendChild(cs8);
var cs9=document.createElement("style");cs9.textContent="/* ===== owner compact v9 ===== */\n.ow .o-wrap{padding:0 12px 20px}\n.ow .o-wrap::before{height:calc(150px + env(safe-area-inset-top))}\n.ow .o-top{padding-top:calc(10px + env(safe-area-inset-top))}\n.ow .o-id img{width:36px;height:36px}\n.ow .o-id b{font-size:11.5px}.ow .o-id span{font-size:10px}\n.ow .o-ib{width:34px;height:34px;border-radius:12px}\n.ow .o-pt{margin:6px 2px 12px}.ow .o-pt h2{font-size:20px}.ow .o-pt span{font-size:10.5px}\n.ow .o-fbtn{height:36px;font-size:11.5px;margin-bottom:10px}\n.ow .o-bd{gap:10px}\n.ow .o-kg{gap:7px}\n.ow .o-kg.full{grid-template-columns:repeat(3,minmax(0,1fr))}\n.ow .o-kg.full .o-k:first-child{grid-column:1/-1;padding:13px 14px 12px;border-radius:18px}\n.ow .o-kg.full .o-k:nth-child(4){grid-column:auto}\n.ow .o-kg.full .o-k:first-child b{font-size:25px;margin:5px 0}\n.ow .o-k{padding:10px 9px 11px;border-radius:15px}\n.ow .o-k>span:first-child{font-size:8.5px;letter-spacing:.08em;padding-right:0}\n.ow .o-k b{font-size:14px;margin:5px 0 4px}\n.ow .o-k small{font-size:9.5px}\n.ow .o-k .o-ki{display:none}\n.ow .o-kg.full .o-k:first-child .o-ki{display:grid;width:24px;height:24px}\n.ow .o-dl{font-size:9.5px;padding:1px 6px}\n.ow .o-c{border-radius:16px;padding:12px 11px 10px 15px}\n.ow .o-c h3{font-size:13px;margin:0 0 8px}\n.ow .o-c h3 small{font-size:9.5px;padding:2px 7px}\n.ow .o-r{padding:8px 0;font-size:12px}\n.ow .o-br{padding:9px 0;border-top:1px dashed var(--line)}.ow .o-br:first-of-type{border-top:0;padding-top:2px}\n.ow .o-bh{font-size:12.5px;margin-bottom:5px}\n.ow .o-bm3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:7px}\n.ow .o-bm3 span{display:flex;flex-direction:column;gap:1px;min-width:0;background:var(--card2);border-radius:9px;padding:5px 7px;font-size:8.5px;font-weight:800;letter-spacing:.08em;color:var(--muted)}\n.ow .o-bm3 b{font-size:11.5px;font-weight:800;letter-spacing:0;color:var(--ink);overflow-wrap:anywhere}\n.ow .o-pg{height:5px}\n.ow .o-nav{padding:5px;border-radius:24px}.ow .o-nv .ic{width:40px;height:26px}.ow .o-nv svg{width:18px;height:18px}.ow .o-nv button{font-size:9px}\n.ow .o-cd{min-height:44px}\n";document.head.appendChild(cs9);
var cs10=document.createElement("style");cs10.textContent="/* ===== owner v10: same design as the employee screens ===== */\n"+
".ow.cl-full{padding:0;background:var(--bg);color:var(--ink);font-size:14px;line-height:1.35;font-family:\"Plus Jakarta Sans\",Inter,\"Segoe UI\",system-ui,-apple-system,Roboto,Arial,sans-serif;--serif:Fraunces,\"Playfair Display\",Georgia,\"Times New Roman\",serif}\n"+
".o2{max-width:560px;margin:0 auto;min-height:100vh;background:var(--bg);position:relative}\n"+
".o2 .oact{display:flex;gap:8px}.oib{width:34px;height:34px;padding:0;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.14);color:#fff;display:grid;place-items:center;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.oib:active{background:rgba(255,255,255,.26)}\n"+
".o2 .brand small{font-size:10px}\n"+
".o2 .datebar .ofil{display:flex;flex:1;width:100%;justify-content:space-between;align-items:center;gap:8px;padding:0 12px;font-size:13.5px;font-weight:650;text-align:left;height:32px;min-width:0}.o2 .datebar .ofil span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n"+
"#ofoot{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:100%;max-width:560px;z-index:20;background:linear-gradient(to top,var(--bg) 62%,transparent)}\n"+
".o2 nav{display:grid;grid-template-columns:repeat(5,1fr)}.o2 nav button{position:relative;cursor:pointer}.o2 nav em{position:absolute;top:-3px;left:56%;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--gold);color:#2c1a1c;font-weight:800;font-size:10px;line-height:17px;font-style:normal;text-align:center;border:2px solid var(--nav);box-sizing:content-box}\n"+
".o2 .cd{position:relative}.o2 .cd .dts{position:absolute;left:0;right:0;bottom:3px;display:flex;gap:2px;justify-content:center;pointer-events:none}.o2 .cd .dts i{width:5px;height:5px;border-radius:50%;box-shadow:0 0 0 1px rgba(255,255,255,.7)}.o2 .cd.ms::after{content:\"\";position:absolute;top:4px;right:5px;width:6px;height:6px;border-radius:50%;background:var(--bad,#c62828)}.o2 .cal-leg .msl{display:inline-flex;align-items:center;gap:5px;margin-left:10px}.o2 .cal-leg .msl i{width:7px;height:7px;border-radius:50%;background:var(--bad,#c62828);margin:0}.o2 .mrow{width:100%;background:none;border:0;border-top:1px dashed var(--line);text-align:left;color:inherit;font:inherit;cursor:pointer}\n.oan-btn{width:100%;height:36px;margin:2px 0 10px;background:var(--soft);color:var(--red);border:1px solid var(--line);border-radius:12px;font-weight:700;font-size:13px;cursor:pointer}\n.oan{background:var(--card2);border-radius:14px;padding:10px 12px;margin:0 0 10px;font-size:12.5px}.oan p{margin:0}.oan ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}.oan li{display:flex;gap:8px;line-height:1.4}.oan li i{font-style:normal;flex:none}\n.opie{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.opie svg{width:170px;height:170px;flex:none;margin:0 auto}.opie .lg{flex:1;min-width:150px;display:grid;gap:3px}.opie .lg button{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:10px;background:none;color:inherit;font:inherit;font-size:12.5px;text-align:left;cursor:pointer}.opie .lg button.on{background:var(--card2)}.opie .lg i{width:10px;height:10px;border-radius:3px;flex:none}.opie .lg b{margin-left:auto;white-space:nowrap}.opie .lg span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.opie-h{font-size:13px;margin-bottom:8px;line-height:1.4}.opie-h b{font-family:var(--serif)}\n.ob2{display:block}.ob2 .snap{margin-bottom:6px}\n"+
".bcard{padding:13px 14px}.bcard.o-tap{cursor:pointer}.bcard.o-tap:active{background:var(--card2)}\n"+
".bcard .bh{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px}.bcard .bh>span{display:flex;align-items:center;gap:6px;font-weight:700;min-width:0}.bcard .bh b{font-family:var(--serif);font-size:19px}\n"+
".bpg{height:6px;border-radius:4px;background:var(--track);margin:9px 0 10px;overflow:hidden}.bpg i{display:block;height:100%;border-radius:4px}\n"+
".b3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.b3 span{display:flex;flex-direction:column;gap:2px;min-width:0;background:var(--card2);border-radius:12px;padding:7px 9px;font-size:9.5px;font-weight:800;letter-spacing:.1em;color:var(--muted)}.b3 b{font-size:13px;letter-spacing:0;color:var(--ink);font-weight:800;overflow-wrap:anywhere}\n"+
".orow{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 0;border-top:1px dashed var(--line);font-size:13px}.orow:first-of-type{border-top:0}.orow small{display:block;color:var(--muted);font-size:11.5px}\n"+
".odt summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;font-size:14px}.odt summary::-webkit-details-marker{display:none}.odt summary small{color:var(--muted)}.odt[open] summary{margin-bottom:8px}\n"+
".o2 .fl{display:flex;justify-content:space-between;align-items:baseline;gap:8px}\n"+
".o2 .cal-day .cdh{display:block;font-family:var(--serif);font-size:16px;margin-bottom:6px}\n"+
".o2 .cal-day .o-dd,.o2 .hdet .o-dd{margin-top:8px}\n"+
".opick{background:linear-gradient(135deg,var(--soft),var(--card2));border-radius:20px;padding:12px;margin-top:8px}.opick .btn{margin-top:8px;height:40px;background:var(--card);width:100%}\n"+
".o2 .btn.w{background:var(--badbg);color:var(--bad)}.o2 .btn.full{width:100%}\n"+
".o2 .hcard em.o-p{margin-left:6px;vertical-align:middle}\n"+
".o2 .o-c{background:var(--card);border:0;border-radius:20px;box-shadow:var(--shadow);padding:13px;margin:0 0 10px}.o2 .o-c::before{display:none}.o2 .o-c:not(.o-sb){background:var(--card)}\n"+
".o2 .o-c h3{font-family:var(--serif);font-size:17px;margin:0 0 10px}\n"+
"";document.head.appendChild(cs10);



OW.tab="o";OW.b="all";OW.r="1";OW.hr=14;OW.tr=7;OW.an=false;OW.pi=0;OW.op="";OW.flash=true;OW.rec={};OW.mon={};OW.m=dstr(Date.now()).slice(0,7);OW.sel=dstr(Date.now());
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
function cohAll(list){var t=0,n=0,per={},td0=dstr(Date.now());list.forEach(function(b){var l=OW.rec[b.id+"|"+td0],c=cohOf(l);if(c!==null){t+=c;n++;per[b.id]={v:c,day:l.day}}});return{t:t,n:n,per:per}}
function invAl(d){var o=[],l=[];(d.inv||[]).forEach(function(it){var w=worst(it);if(w==="z")o.push(it);else if(w==="l")l.push(it)});return{o:o,l:l}}
function flav(rs){var fl={};rs.forEach(function(r){var sl=r.data.sales||{};Object.keys(sl).forEach(function(id){var q=sl[id],a;try{a=q*price(id)}catch(e){return}var f=id.slice(0,2);fl[f]=fl[f]||{q:0,a:0};fl[f].q+=q;fl[f].a+=a})});
  return Object.keys(fl).sort(function(a,b){return fl[b].a-fl[a].a}).map(function(f){var it=ITEMS.filter(function(x){return x.k===f})[0]||EXTRAS.filter(function(x){return x.k===f})[0];return{n:it?it.n:f,q:fl[f].q,a:fl[f].a}})}
function rng(){var td=dstr(Date.now()),from=OW.r==="m"?td.slice(0,8)+"01":dstr(Date.now()-((OW.r==="1"?1:+OW.r)-1)*864e5),f0=Date.parse(from+"T00:00:00"),len=Math.round((Date.parse(td+"T00:00:00")-f0)/864e5)+1;
  return{from:from,to:td,pf:dstr(f0-len*864e5),pt:dstr(f0-864e5),len:len}}
function niceMax(v){var p=Math.pow(10,Math.floor(Math.log10(v||1))),f=v/p;return(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p}
function exl(rs){var a=[];rs.forEach(function(r){(r.data.petty||[]).forEach(function(e){if(e.t==="out")a.push({n:e.n||"Expense",a:e.a||0,b:r.branch_id,day:r.day})})});a.sort(function(x,y){return x.day<y.day?1:x.day>y.day?-1:0});return a}
function onN(id){var n=0,k;for(k in (OW.on||{}))if(OW.on[k]&&String(OW.on[k].branch)===String(id))n++;return n}
function dayDetail(day){
  var rs=rows(day,day);if(!rs.length)return'<p class="o-sub" style="margin:0">No record for this day.</p>';
  return rs.map(function(r){var d=r.data,x=sum([r]),f=flav([r]),a=invAl(d),ex=exl([r]),gl=gcl(r);
    return'<div class="o-dd"><div class="o-dh"><span class="o-dot" style="background:'+bc(r.branch_id)+';margin:0"></span><b>'+esc(bn(r.branch_id))+'</b><b>'+peso(x.s)+'</b></div>'+
    '<div class="o-dm"><span>Expenses <b>'+peso(x.e)+'</b></span>'+(d.duty?'<span>On duty <b>'+esc(d.duty)+'</b></span>':'')+'<span>GCash <b>'+peso(gsum([r]).t)+'</b></span>'+(cohOf(r)!==null?'<span>Cash on hand <b>'+peso(cohOf(r))+'</b></span>':'')+(dayIn(r.data)?'<span>Cash added <b>'+peso(dayIn(r.data))+'</b></span>':'')+'<span>Saved <b>'+when(r.updated_at)+'</b></span></div>'+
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
  s+='<defs>'+shown.map(function(b,k){return'<linearGradient id="ocG'+k+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+bc(b.id)+'" stop-opacity=".28"/><stop offset="1" stop-color="'+bc(b.id)+'" stop-opacity="0"/></linearGradient>'}).join("")+'</defs>';
  shown.forEach(function(b,k){
    var P=per.map(function(a,i){return[chGeo(c,i).x,T+ph*(1-a[k]/mx)]}),col=bc(b.id),d="M"+P[0][0]+","+P[0][1],j;
    for(j=1;j<P.length;j++){d+=" L"+P[j][0]+","+P[j][1]}
    s+='<path d="'+d+' L'+P[P.length-1][0]+','+(T+ph)+' L'+P[0][0]+','+(T+ph)+' Z" fill="url(#ocG'+k+')"/>';
    s+='<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" class="o-pa"/>';
    P.forEach(function(pp,ix){var v=per[ix][k];s+='<circle cx="'+pp[0]+'" cy="'+pp[1]+'" r="'+(v>0?3.6:2.2)+'" fill="'+(v>0?col:'var(--card)')+'" stroke="'+col+'" stroke-width="1.6" class="o-dp"/>'});
  });
  var hx=chGeo(c,OW.hi).x;
  s+='<line id="ocT" x1="'+hx+'" x2="'+hx+'" y1="'+T+'" y2="'+(T+ph)+'" class="o-tk"/>';
  shown.forEach(function(b,k){s+='<circle id="ocD'+k+'" cx="'+hx+'" cy="'+(T+ph*(1-per[OW.hi][k]/mx))+'" r="5" fill="'+bc(b.id)+'" class="o-pt2"/>'});
  s+='</svg>';
  return'<div class="o-c full c-red"><h3>Sales trend <small>Tap or drag to see exact sales</small></h3><button type="button" class="oan-btn" data-an="1">'+(OW.an?'Hide analysis':'\ud83d\udcca Analyze this graph')+'</button>'+(OW.an?anHtml(c):'')+'<div class="o-ln">'+s+'</div><div class="o-rd" id="ocR">'+chRead(c,OW.hi)+'</div>'+
    (all?'<div class="o-lg">'+shown.map(function(b){return'<span><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</span>'}).join("")+'</div>':'')+'</div>';
}
function seg(k,items,key){return'<div class="o-sg">'+items.map(function(x){return'<button data-'+k+'="'+esc(x[0])+'" class="'+(key===x[0]?"on":"")+'">'+esc(x[1])+'</button>'}).join("")+'</div>'}
function filters(){
  var h='<div class="o-fg"><label>Branch</label>'+seg("b",[["all","All branches"]].concat(OW.br.map(function(b){return[b.id,b.name]})),OW.b)+'</div>';
  if(OW.tab==="o")h+='<div class="o-fg"><label>Period</label>'+seg("r",[["1","Today"],["7","7 days"],["30","30 days"],["m","This month"]],OW.r)+'</div>';
  return'<div class="o-fil">'+h+'</div>';
}
function mnav(){return'<div class="o-mn"><button data-mm="-1" aria-label="Previous month">\u2039</button><b>'+mlab(OW.m)+'</b><span><button data-mm="0">Today</button><button data-mm="1" aria-label="Next month">\u203a</button></span></div>'}
/* ===== owner screens, built from the employee-side design ===== */
function addD(k,n){return dstr(Date.parse(k+"T00:00:00")+n*864e5)}
function odn(k){return new Date(k+"T00:00:00").toLocaleDateString("en-PH",{month:"short",day:"numeric"})}
function dfull(k){return new Date(k+"T00:00:00").toLocaleDateString("en-PH",{weekday:"long",month:"long",day:"numeric"})}
function nl(a){a=a.map(esc);return a.length>2?a.slice(0,2).join(", ")+" +"+(a.length-2)+" more":a.join(", ")}
function oq(cls,tab,b,ic,t,s){return'<button type="button" class="qk '+cls+'" data-tab="'+tab+'"'+(b?' data-b="'+esc(b)+'"':'')+'><span class="qi">'+ic+'</span><span><b>'+t+'</b><small>'+s+'</small></span></button>'}
function ot(l,v,s){return'<div class="tile"><span>'+l+'</span><b>'+v+'</b><small>'+s+'</small></div>'}
function pt(a,b){if(!b)return a?"new":"";var p=Math.round((a-b)/Math.abs(b)*100);return(p>=0?"\u25b2 ":"\u25bc ")+Math.abs(p)+"%"}
function otk(mx){var raw=(mx||1)/4,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p,st=(f<=1?1:f<=2?2:f<=5?5:10)*p,t=[];for(var v=0;v<=mx+st/2;v+=st)t.push(Math.round(v*100)/100);return t}
function dayMini(rs){var s=0,e=0,g=0,du=[];rs.forEach(function(r){s+=r.data.money||0;e+=exp(r.data);g+=gsum([r]).t;if(r.data.duty&&du.indexOf(r.data.duty)<0)du.push(r.data.duty)});return{s:s,e:e,g:g,duty:du.join(", ")}}
function anHtml(c){
  var tot=c.per.map(function(a){return a.reduce(function(x,y){return x+y},0)}),rec=[],i,sm=0;
  tot.forEach(function(v,i){if(v>0){rec.push(i);sm+=v}});
  if(rec.length<2)return'<div class="oan"><p>Not enough sales days yet. Record at least 2 days with sales to see an analysis.</p></div>';
  var avg=sm/rec.length,bi=rec[0],li=rec[0],L=[];
  rec.forEach(function(i){if(tot[i]>tot[bi])bi=i;if(tot[i]<tot[li])li=i});
  var hf=Math.floor(rec.length/2),a1=0,a2=0;rec.forEach(function(i,n){if(n<hf)a1+=tot[i];else a2+=tot[i]});a1/=hf||1;a2/=(rec.length-hf)||1;
  var ch=a1?Math.round((a2-a1)/a1*100):0;
  L.push([(ch>=5?"\u2197\ufe0f":ch<=-5?"\u2198\ufe0f":"\u27a1\ufe0f"),"<b>"+(ch>=5?"Sales are going up":ch<=-5?"Sales are going down":"Sales are steady")+"</b> \u2014 the later days average "+peso(Math.round(a2))+" vs "+peso(Math.round(a1))+" earlier ("+(ch>=0?"+":"")+ch+"%)."]);
  L.push(["\ud83d\udcb0","<b>Average:</b> "+peso(Math.round(avg))+" per sales day, "+peso(sm)+" in total over "+rec.length+" day"+(rec.length===1?"":"s")+"."]);
  L.push(["\ud83c\udfc6","<b>Best day:</b> "+odn(c.days[bi])+" with "+peso(tot[bi])+" ("+Math.round(tot[bi]/avg*100-100)+"% above average)."]);
  L.push(["\ud83d\udd3b","<b>Weakest day:</b> "+odn(c.days[li])+" with "+peso(tot[li])+"."]);
  var wd={},wn=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],k;
  rec.forEach(function(i){var w=new Date(c.days[i]+"T00:00:00").getDay();(wd[w]=wd[w]||[]).push(tot[i])});
  var bw=-1,bv=0;for(k in wd){var av=wd[k].reduce(function(x,y){return x+y},0)/wd[k].length;if(av>bv){bv=av;bw=k}}
  if(Object.keys(wd).length>=3)L.push(["\ud83d\udcc5","<b>Strongest weekday:</b> "+wn[bw]+"s, around "+peso(Math.round(bv))+" a day."]);
  var lr=rec[rec.length-1];if(lr!==undefined)L.push(["\ud83d\udccd","<b>Latest sales day</b> ("+odn(c.days[lr])+") was "+peso(tot[lr])+", "+(tot[lr]>=avg?Math.round(tot[lr]/avg*100-100)+"% above":Math.round(100-tot[lr]/avg*100)+"% below")+" the average."]);
  if(c.shown.length>1){var bs=c.shown.map(function(b,x){var t=0;c.per.forEach(function(a){t+=a[x]});return{n:b.name,t:t}}).sort(function(a,b){return b.t-a.t});
    if(sm)L.push(["\ud83c\udfea","<b>Top branch:</b> "+esc(bs[0].n)+" with "+Math.round(bs[0].t/sm*100)+"% of the sales."])}
  var miss=c.n-rec.length;if(miss>0)L.push(["\u26a0\ufe0f","<b>"+miss+" day"+(miss===1?"":"s")+" with no sales</b> in this range."]);
  if(rec.length>=3)L.push(["\ud83d\udd2e","<b>At this pace:</b> about "+peso(Math.round(avg*30))+" if it continues for 30 selling days."]);
  return'<div class="oan"><ul>'+L.map(function(x){return'<li><i>'+x[0]+'</i><span>'+x[1]+'</span></li>'}).join("")+'</ul></div>';
}
function pieCard(rs){
  var fs=flav(rs).sort(function(a,b){return b.a-a.a}),tot=0;fs.forEach(function(f){tot+=f.a});
  if(!tot)return'<h3 class="sech">Best sellers</h3><div class="card"><div class="empty">No sales in this range.</div></div>';
  var cols=["#c8202f","#e89a2b","#8f1d2c","#f2707e","#6b4f4b","#d8b36a"],sl=fs.slice(0,5).map(function(f){return{n:f.n,a:f.a,q:f.q}}),ot=fs.slice(5);
  if(ot.length){var oa=0,oq=0;ot.forEach(function(f){oa+=f.a;oq+=f.q});sl.push({n:"Others",a:oa,q:oq})}
  var sel=OW.pi===undefined?0:OW.pi;if(sel>=sl.length)sel=-1;
  var cx=90,cy=90,r=72,ang=-Math.PI/2,ps="",lg="";
  sl.forEach(function(x,i){
    var fr=x.a/tot,a2=ang+fr*2*Math.PI,mid=(ang+a2)/2,col=i===5||x.n==="Others"?"#a39a96":cols[i%cols.length],tr=i===sel?' transform="translate('+(Math.cos(mid)*7).toFixed(1)+','+(Math.sin(mid)*7).toFixed(1)+')"':'';
    if(sl.length===1)ps+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+col+'" data-pi="'+i+'" style="cursor:pointer"/>';
    else{var x1=cx+r*Math.cos(ang),y1=cy+r*Math.sin(ang),x2=cx+r*Math.cos(a2),y2=cy+r*Math.sin(a2);
      ps+='<path d="M'+cx+','+cy+' L'+x1.toFixed(2)+','+y1.toFixed(2)+' A'+r+','+r+' 0 '+(fr>.5?1:0)+' 1 '+x2.toFixed(2)+','+y2.toFixed(2)+' Z" fill="'+col+'" stroke="var(--card)" stroke-width="2" data-pi="'+i+'"'+tr+' style="cursor:pointer"/>'}
    if(fr>=.08)ps+='<text x="'+(cx+r*.62*Math.cos(mid)).toFixed(1)+'" y="'+(cy+r*.62*Math.sin(mid)+4).toFixed(1)+'" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" pointer-events="none"'+tr+'>'+Math.round(fr*100)+'%</text>';
    lg+='<button type="button" data-pi="'+i+'" class="'+(i===sel?'on':'')+'"><i style="background:'+col+'"></i><span>'+esc(x.n)+'</span><b>'+(fr<.01?'<1':Math.round(fr*100))+'%</b></button>';
    ang=a2});
  var hs=sel>=0?sl[sel]:null;
  return'<h3 class="sech">Best sellers</h3><div class="card"><div class="opie-h">'+(hs?'<b>'+esc(hs.n)+'</b> is <b>'+Math.round(hs.a/tot*100)+'%</b> of sales \u00b7 '+hs.q+' box'+(hs.q===1?'':'es')+' \u00b7 '+peso(hs.a):'Tap a slice to see its share')+'</div><div class="opie"><svg viewBox="0 0 180 180" role="img" aria-label="Best sellers pie chart">'+ps+'</svg><div class="lg">'+lg+'</div></div></div>';
}
function vOverview(){
  var R=rng(),all=OW.b==="all",td=dstr(Date.now()),rs=rows(R.from,R.to),T=sum(rs),P=sum(rows(R.pf,R.pt)),
    shown=OW.br.filter(function(b){return all||b.id===OW.b}),h="",G=gsum(rs),CH=cohAll(shown),bx=0,pcs=0;
  rs.forEach(function(r){var sl=r.data.sales||{};ITEMS.forEach(function(it){SIZES.forEach(function(z){var q=sl[it.k+z]||0;bx+=q;pcs+=q*z})})});
  var lbl={"1":"Today\u2019s sales","7":"Sales \u00b7 last 7 days","30":"Sales \u00b7 last 30 days",m:"Sales \u00b7 this month"}[OW.r]||"Total sales";
  var cp=pt(T.s,P.s),cmp=cp?(cp==="new"?"New":cp)+" "+(OW.r==="1"?"vs yesterday":"vs previous period"):"";
  h+='<div class="dcard"><small>'+lbl+'</small><b class="big">'+peso(T.s)+'</b><div class="sub">'+bx+' box'+(bx===1?"":"es")+' \u00b7 '+pcs+' pieces'+(cmp?' \u00b7 '+cmp:'')+'</div>'+
    '<div class="split"><span>Cash<b>'+peso(Math.round((T.s-G.t)*100)/100)+'</b></span><span>GCash<b>'+peso(G.t)+'</b></span><span>Cash on hand<b>'+peso(CH.t)+'</b></span></div></div>';
  var ne=exl(rs).length;
  h+='<div class="snap">'+ot("Expenses",peso(T.e),ne+" entr"+(ne===1?"y":"ies"))+ot("Average / day",peso(T.d?Math.round(T.s/T.d):0),T.d+" recorded day"+(T.d===1?"":"s"))+'</div>';
  var nT=Math.max(R.len,7),dT=[],iT,t0=Date.now()-(nT-1)*864e5;for(iT=0;iT<nT;iT++)dT.push(dstr(t0+iT*864e5));
  h+=trend(shown,dT,all);
  /* keep the day running */
  var q="",bad=0,nr=[];
  shown.forEach(function(b){var l=lastOf(b.id);if(!OW.rec[b.id+"|"+td])nr.push(b.name);if(!l)return;
    var nm={l:[],z:[]};(l.data.inv||[]).forEach(function(it){var w=worst(it);if(w==="l")nm.l.push(it.n);else if(w==="z")nm.z.push(it.n)});
    if(!nm.l.length&&!nm.z.length)return;bad++;
    var pr=[];if(nm.l.length)pr.push(nl(nm.l)+(nm.l.length===1?" is":" are")+" low");if(nm.z.length)pr.push(nl(nm.z)+(nm.z.length===1?" is":" are")+" out");
    q+=oq("warn","k",b.id,"!","Stock needs attention"+(all?" \u00b7 "+esc(b.name):""),pr.join(" \u00b7 "))});
  if(!bad)q+=oq("good","k","","\u2713","Stock looks good","Everything stocked");
  if(nr.length)q+=oq("","h","",svg("h",18),"No record today",nl(nr));
  var onl=[],k;for(k in (OW.on||{}))if(OW.on[k])onl.push(OW.on[k]);
  onl=onl.filter(function(p){return all||String(p.branch)===String(OW.b)});
  q+=oq("","t","",svg("t",18),onl.length+" online",onl.length?nl(onl.map(function(p){return p.name||"Staff"})):"No one is online right now");
  var dyS={};shown.forEach(function(b){for(var kk in OW.rec)if(OW.rec[kk].branch_id===b.id)dyS[OW.rec[kk].day]=1});var nd=Object.keys(dyS).length;
  q+=oq("","h","",svg("h",18),"History",nd+" day"+(nd===1?"":"s")+" recorded");
  h+='<h3 class="sech">Keep the day running</h3><div class="quick">'+q+'</div>';
  /* branches */
  var bs=shown.map(function(b){var br=rows(R.from,R.to,b.id),x=sum(br);x.b=b;x.g=gsum(br).t;return x});
  h+='<h3 class="sech">Branches'+(all?' <small style="font:600 12px var(--o-sans,inherit);color:var(--muted)">tap to open one</small>':'')+'</h3>'+bs.map(function(x){var c=CH.per[x.b.id],on=onN(x.b.id);
    return'<div class="card bcard'+(all?' o-tap':'')+'"'+(all?' data-b="'+esc(x.b.id)+'"':'')+'><div class="bh"><span><i class="o-dot" style="background:'+bc(x.b.id)+'"></i>'+esc(x.b.name)+(on?' <em class="o-on">'+on+' online</em>':'')+'</span><b>'+peso(x.s)+'</b></div>'+
    '<div class="bpg"><i style="width:'+pct(x.s,T.s)+'%;background:'+bc(x.b.id)+'"></i></div>'+
    '<div class="b3"><span>COH<b>'+peso(c?c.v:0)+'</b></span><span>EX<b>'+peso(x.e)+'</b></span><span>GCASH<b>'+peso(x.g)+'</b></span></div></div>'}).join("");
  /* best sellers */
  h+=pieCard(rs);
  /* expenses */
  var ex=exl(rs),exT=0;ex.forEach(function(e){exT+=e.a});
  var exr=function(e){return'<div class="orow"><div><b>'+esc(e.n)+'</b><small>'+esc(bn(e.b))+' \u00b7 '+esc(dlab(e.day))+'</small></div><b>-'+peso(e.a)+'</b></div>'};
  h+='<h3 class="sech">Expenses</h3><div class="card"><div class="fl"><h3>Entries in this range</h3><b class="red">'+peso(exT)+'</b></div>'+(ex.length?ex.slice(0,6).map(exr).join("")+(ex.length>6?'<details class="odt"><summary>Show all '+ex.length+'</summary>'+ex.slice(6,80).map(exr).join("")+'</details>':''):'<div class="empty">No expenses in this range.</div>')+'</div>';
  /* gcash log */
  var gle=[];rs.forEach(function(r){gcl(r).forEach(function(e){gle.push({e:e,b:r.branch_id})})});gle.sort(function(a,b){return(b.e.ts||0)-(a.e.ts||0)});
  h+='<div class="card"><details class="odt"><summary><b>GCash log</b> <small>'+(gle.length?gle.length+' \u00b7 '+peso(G.t):'')+'</small></summary>'+(gle.length?gle.slice(0,40).map(function(x){return'<div class="orow"><div><b>'+peso(x.e.a)+'</b><small>'+when(x.e.ts)+'</small></div><span><i class="o-dot" style="background:'+bc(x.b)+'"></i> '+esc(bn(x.b))+'</span></div>'}).join(""):'<div class="empty" style="margin-top:8px">No GCash payments in this range.</div>')+'</details></div>';
  return h;
}
function vCalendar(){
  var ym=OW.m,mr=mrange(ym),y=+ym.slice(0,4),mo=+ym.slice(5,7),first=new Date(y,mo-1,1).getDay(),dim=new Date(y,mo,0).getDate(),td=dstr(Date.now()),rs=rows(mr[0],mr[1]),tot={},mx=0,i,d,h="";
  var shownB=OW.br.filter(function(b){return OW.b==="all"||b.id===OW.b}),firstD={},dots={},miss={},k2;
  for(k2 in OW.rec){var rr=OW.rec[k2];if(!firstD[rr.branch_id]||rr.day<firstD[rr.branch_id])firstD[rr.branch_id]=rr.day}
  rs.forEach(function(r){tot[r.day]=(tot[r.day]||0)+(r.data.money||0);(dots[r.day]=dots[r.day]||[]).push(r.branch_id)});for(d in tot)mx=Math.max(mx,tot[d]);
  for(i=1;i<=dim;i++){d=ym+"-"+pad(i);if(d>=td)break;shownB.forEach(function(b){if(!firstD[b.id]||d<firstD[b.id])return;var r0=OW.rec[b.id+"|"+d];if(!r0||dayEmpty(r0.data))(miss[d]=miss[d]||[]).push(b.name)})}
  var M=sum(rs),cst=function(l,v){return'<span>'+l+'<b>'+v+'</b></span>'};
  h+='<div class="card cal"><div class="cal-head"><div class="cal-ttl">'+mlab(ym)+'</div><div class="cal-nav"><button type="button" class="cal-today" data-mm="0">Today</button><button type="button" data-mm="-1" aria-label="Previous month">\u2039</button><button type="button" data-mm="1" aria-label="Next month"'+(ym>=td.slice(0,7)?' disabled':'')+'>\u203a</button></div></div>'+
    '<div class="cal-stats">'+cst("Days recorded",M.d)+cst("Sales",peso(M.s))+cst("Expenses",peso(M.e))+'</div>'+
    '<div class="cal-dow"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div><div class="cal-grid">';
  for(i=0;i<first;i++)h+='<span class="cd e"></span>';
  for(i=1;i<=dim;i++){d=ym+"-"+pad(i);var cl="cd",has=tot[d]!==undefined;
    if(has){var m=tot[d],r=mx?m/mx:0;cl+=" r h"+(m<=0?0:r<=.34?1:r<=.67?2:3)}
    if(d===td)cl+=" td";if(d===OW.sel)cl+=" sel";if(miss[d])cl+=" ms";
    h+='<button type="button" class="'+cl+'" data-day="'+d+'"'+(d>td?' disabled':'')+'><span>'+i+'</span>'+(shownB.length>1&&dots[d]?'<span class="dts">'+shownB.filter(function(b){return dots[d].indexOf(b.id)>=0}).map(function(b){return'<i style="background:'+bc(b.id)+'"></i>'}).join("")+'</span>':'')+'</button>'}
  h+='</div><div class="cal-leg"><i class="h0"></i>No sales<span class="msl"><i></i>Missing</span><span class="sp"></span>Less<i class="h1"></i><i class="h2"></i><i class="h3"></i>More</div>'+
    '<div class="cal-day"><b class="cdh">'+dfull(OW.sel)+(OW.sel===td?' \u00b7 Today':'')+'</b>'+dayDetail(OW.sel)+'</div></div>';
  var mk=Object.keys(miss).sort().reverse(),ml="";
  mk.slice(0,12).forEach(function(k3){ml+='<button type="button" class="orow mrow" data-day="'+k3+'"><div><b>'+dfull(k3)+'</b><small>No record: '+miss[k3].map(esc).join(", ")+'</small></div><span>›</span></button>'});
  h+='<h3 class="sech">Missing records</h3><div class="card">'+(mk.length?'<div class="orow" style="border:0;padding-top:0"><small>Past days this month where a branch saved nothing. Tap to open the day.</small></div>'+ml+(mk.length>12?'<div class="empty">+ '+(mk.length-12)+' more days</div>':''):'<div class="empty">No missing records in '+mlab(ym)+'. Nice work!</div>')+'</div>';
  return h;
}
function oChart(days,data,sel){
  var mx=1;data.forEach(function(x){if(x)mx=Math.max(mx,x.s)});
  var tk=otk(mx);mx=tk[tk.length-1];
  var bw=Math.min(560,window.innerWidth||360)-28-26-40,slot=Math.min(96,Math.max(50,Math.floor((bw-10)/days.length))),L=4,top=14,ph=190,W=L+days.length*slot+6,H=top+ph+52,t0=dstr(Date.now());
  function y(v){return top+(mx-v)/mx*ph}
  var ax="",g='<defs><linearGradient id="obg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e58a98"/><stop offset="1" stop-color="#b81e36"/></linearGradient></defs>',apts=[],hits="";
  tk.forEach(function(t){g+='<line x1="'+L+'" x2="'+W+'" y1="'+y(t)+'" y2="'+y(t)+'" stroke="'+(t===0?"var(--cg0)":"var(--cg)")+'"/>';ax+='<text x="36" y="'+(y(t)+4)+'" text-anchor="end" font-size="10" fill="var(--cm)">'+kf(t)+'</text>'});
  days.forEach(function(k,i){
    var x=data[i],X=L+i*slot,cx=X+slot/2,dw=new Date(k+"T00:00:00").toLocaleDateString("en-US",{weekday:"short"});
    if(k===sel)g+='<rect x="'+X+'" y="0" width="'+slot+'" height="'+H+'" fill="var(--cs)"/>';
    if(x){
      var bh=Math.max(y(0)-y(x.s),x.s?2:0);
      g+='<rect x="'+(X+10)+'" y="'+(y(0)-bh)+'" width="'+(slot-20)+'" height="'+bh+'" rx="3" fill="url(#obg)"/>';
      if(x.s)g+='<text x="'+cx+'" y="'+(y(x.s)-5)+'" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ci)">'+kf(x.s)+'</text>';
      var a=0,c=0;for(var j=Math.max(0,i-2);j<=i;j++)if(data[j]){a+=data[j].s;c++}
      apts.push([cx,y(a/c)]);
      g+='<text x="'+cx+'" y="'+(top+ph+45)+'" text-anchor="middle" font-size="9" fill="'+(x.duty?"var(--cm)":"var(--cr)")+'">'+esc(x.duty?x.duty.slice(0,8):"no duty")+'</text>';
    }
    g+='<text x="'+cx+'" y="'+(top+ph+16)+'" text-anchor="middle" font-size="10" fill="'+(k===t0?"var(--ct)":"var(--cm)")+'" font-weight="'+(k===t0?700:400)+'">'+dw+'</text><text x="'+cx+'" y="'+(top+ph+30)+'" text-anchor="middle" font-size="10" fill="'+(x?"var(--ci)":"var(--cf)")+'">'+odn(k)+'</text>';
    hits+='<rect data-ck="'+k+'" x="'+X+'" y="0" width="'+slot+'" height="'+H+'" fill="transparent" style="cursor:pointer"/>';
  });
  var ln=apts.length>1?'<polyline points="'+apts.map(function(a){return a.join(",")}).join(" ")+'" fill="none" stroke="var(--ca)" stroke-width="2.2" stroke-linejoin="round" stroke-dasharray="5 4" pointer-events="none"/>':"";
  return'<div style="display:flex"><div><svg width="40" height="'+H+'">'+ax+'</svg></div><div class="o-cbox" style="flex:1;min-width:0;overflow-x:auto"><svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Daily sales chart">'+g+ln+hits+'</svg></div></div>';
}
function vHistory(){
  var td=dstr(Date.now()),n=OW.hr===undefined?14:OW.hr,all=OW.b==="all",h="";
  var first=n?addD(td,-(n-1)):null,rs=rows(first||"0000-00-00",td),by={},ks;
  rs.forEach(function(r){(by[r.day]=by[r.day]||[]).push(r)});ks=Object.keys(by).sort();
  var start=first||(ks.length?ks[0]:td),days=[],d;for(d=start;d<=td;d=addD(d,1))days.push(d);
  var data=days.map(function(k){return by[k]?dayMini(by[k]):null});
  var sel=OW.hs;if(days.indexOf(sel)<0){sel=days[days.length-1];for(var q=days.length-1;q>=0;q--)if(data[q]){sel=days[q];break}}
  var cs=0,cc=0,ce=0,best=null;data.forEach(function(x,i){if(x){cs+=x.s;ce+=x.e;cc++;if(!best||x.s>best.s)best={s:x.s,k:days[i]}}});
  var ps=null;if(n){var pr=sum(rows(addD(first,-n),addD(first,-1)));ps=pr.s}
  var kp=function(l,v,sub,cls,st){return'<div class="kpi"><span>'+l+'</span><b'+(st?' style="'+st+'"':'')+'>'+peso(v)+'</b><small class="'+(cls||"")+'">'+(sub||"&nbsp;")+'</small></div>'};
  var cp=ps!==null?pt(cs,ps):"";
  h+='<div class="card dash"><div class="dh"><h3>Business dashboard</h3><span>'+(days.length?odn(days[0])+' \u2013 '+odn(days[days.length-1]):'')+'</span></div>'+
    '<div class="chips sm">'+[[7,"7 days"],[14,"14 days"],[30,"30 days"],[0,"All"]].map(function(c){return'<button type="button" class="chip'+(n===c[0]?" on":"")+'" data-hr="'+c[0]+'">'+c[1]+'</button>'}).join("")+'</div>'+
    '<div class="kpis">'+kp("Total sales",cs,cp?cp+" vs previous "+n+" days":"",cp&&cs>=ps?"up":"dn")+kp("Expenses",ce,Math.round(cs?ce/cs*100:0)+"% of sales","","color:var(--ink)")+kp("Average / day",cc?Math.round(cs/cc*100)/100:0,cc+" recorded day"+(cc===1?"":"s"))+kp("Best day",best?best.s:0,best?odn(best.k):"")+'</div>'+
    '<div class="leg"><span><i style="background:#d4506a"></i>Sales</span><span><i style="background:var(--ca)"></i>3-day average</span></div>'+
    (cc?oChart(days,data,sel):'<div class="empty">No days recorded yet in this range.</div>');
  var sx=data[days.indexOf(sel)];
  if(cc){
    if(!sx)h+='<div class="opick"><b>'+nice(sel)+'</b><div class="empty">No record for this day.</div></div>';
    else{var pi=-1,i2;for(i2=days.indexOf(sel)-1;i2>=0;i2--)if(data[i2]){pi=i2;break}
      var px=pi>=0?data[pi]:null,pp=px?pt(sx.s,px.s):"";
      h+='<div class="opick"><b>'+nice(sel)+'</b><div style="font-size:13px;margin:2px 0 6px;color:'+(sx.duty?"var(--cm)":"var(--cr)")+'">\ud83d\udc64 '+(sx.duty?"On duty: "+esc(sx.duty):"No seller recorded")+'</div>'+
      '<div class="hg"><span>Sales<b>'+peso(sx.s)+'</b></span><span>Expenses<b>'+peso(sx.e)+'</b></span><span>GCash<b>'+peso(sx.g)+'</b></span></div>'+
      (px?'<div style="font-size:12px;color:var(--cm)">vs '+odn(days[pi])+': sales <b class="'+(sx.s>=px.s?"up":"dn")+'">'+(pp||"same")+'</b></div>':'')+
      '<button type="button" class="btn full" data-open="'+sel+'">See full day details</button></div>'}
  }
  h+='</div>';
  /* daily records */
  var emp=0;ks.slice().reverse().forEach(function(k){if(k<td&&by[k].every(function(r){return dayEmpty(r.data)}))emp++});
  h+='<h3 class="sech">Daily records</h3>'+(emp?'<button type="button" class="btn full" style="margin:0 0 10px" data-de="1">Remove '+emp+' empty day'+(emp===1?'':'s')+'</button>':'');
  if(!ks.length)h+='<div class="card empty">No records in this range.</div>';
  ks.slice().reverse().forEach(function(k){
    var m=dayMini(by[k]),o=OW.op===k,lo=0,zo=0,em=by[k].every(function(r){return dayEmpty(r.data)});
    by[k].forEach(function(r){var a=invAl(r.data);lo+=a.l.length;zo+=a.o.length});
    h+='<div class="hwrap" data-wrap="'+k+'"><button type="button" class="hcard'+(o?" on":"")+'" data-hd="'+k+'"><b>'+nice(k)+'</b>'+(em?' <em class="o-p l">No data</em>':'')+'<div class="duty'+(m.duty?'':' no')+'">\ud83d\udc64 '+(m.duty?'On duty: '+esc(m.duty):'No seller recorded')+'</div>'+
      '<div class="hg"><span>Sales<b>'+peso(m.s)+'</b></span><span>Expenses<b>'+peso(m.e)+'</b></span><span>GCash<b>'+peso(m.g)+'</b></span></div><small>Inventory: '+lo+' low, '+zo+' out \u00b7 '+(o?'tap to close':'tap to see all details')+'</small></button>'+
      (o?'<div class="hdet">'+dayDetail(k)+'<button type="button" class="btn full" style="margin-top:12px" data-dd="'+k+'">Delete this day</button></div>':'')+'</div>';
  });
  return h;
}
function vStock(){
  var td=dstr(Date.now()),all=OW.b==="all",h="";OW.sk=OW.sk||{};
  var RK2={z:0,l:1,g:2};
  OW.br.filter(function(b){return all||b.id===OW.b}).forEach(function(b){
    var l=lastOf(b.id),a=l?invAl(l.data):null,inv=l?(l.data.inv||[]):[],kb="b"+b.id,open=OW.sk[kb]===undefined?!all:OW.sk[kb];
    var bad=l?a.o.length+a.l.length:0;
    h+='<div class="o-c o-sb" style="--bc:'+bc(b.id)+'"><button type="button" class="o-sh" data-sk="'+esc(kb)+'" aria-expanded="'+(open?"true":"false")+'"><span class="o-shn"><span><i class="o-dot" style="background:'+bc(b.id)+'"></i>'+esc(b.name)+'</span><small>'+(l?'Updated '+esc(dlab(l.day))+(l.day===td?' <b class=\"o-dy t\">Today</b>':l.day===ydKey()?' <b class=\"o-dy y\">Yesterday</b>':l.day<td?' (not today)':''):'No records yet')+'</small></span>'+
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
    return h+sec("App")+row("th",isDark()?"sun":"moon",isDark()?"Light mode":"Dark mode")+row("ref","ref","Refresh data")+row("tour","home","Replay tour")},
  function(k){if(k==="photo"){fi.click();return}if(k==="tour"){panelShow(false);tourStart("owner");return}var p=k.split(":"),v=k.slice(p[0].length+1),el;
    if(p[0]==="b"){OW.b=v;ownRender()}else if(p[0]==="r"){OW.r=v;ownRender()}
    else{el=ow.querySelector(p[0]==="tab"?'.o-nv [data-tab="'+v+'"]':'[data-o="'+k+'"]');if(k!=="th")panelShow(false);if(el)el.click();if(k==="th")panelFill()}});
}
function openAcct(){
  panel("r",function(){var ld=legacyDays(),n=Object.keys(ld).filter(function(k){return!S.days[k]}).length;
    var h=card(me.full_name,"Staff","@"+me.username+" \u00b7 "+(BN[me.branch_id]||"Branch"))+sec("My shop");
    [["w","home","Home"],["s","sales","Sales"],["i","k","Inventory"],["e","wallet","Expenses"],["h","h","History"]].forEach(function(x){h+=row("tab:"+x[0],x[1],x[2],tabN===x[0])});
    h+=sec("Profile")+row("photo","cam","Change photo")+row("branch","shop","Change branch")+sec("Payment")+row("qr","qr","GCash QR code")+sec("Records")+row("save","down","Save backup")+row("load","up","Restore backup")+(n?row("imp","cal","Import "+n+" old day(s)"):"");
    return h+sec("App")+row("sync","ref",({ok:"Synced \u00b7 sync again",pend:"Saving\u2026",off:"Offline \u00b7 saved on phone",err:"Sync error \u00b7 retry"})[st]||"Sync now")+row("th",isDark()?"sun":"moon",isDark()?"Light mode":"Dark mode")+row("tour","home","Replay tour")},
  function(k){
    if(k==="tour"){panelShow(false);tourStart("staff");return}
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
  var badge=0,T={o:"Overview",c:"Calendar",h:"History",k:"Stock",t:"Staff"},PT={o:"Your business, at a glance.",c:"Calendar",h:"Business history",k:"Stock",t:"Your team"};
  OW.br.forEach(function(b){var l=lastOf(b.id);if(l){var a=invAl(l.data);badge+=a.o.length+a.l.length}});
  var body=OW.tab==="o"?vOverview():OW.tab==="c"?vCalendar():OW.tab==="h"?vHistory():OW.tab==="k"?vStock():vStaff();
  var dk=document.documentElement.getAttribute("data-theme")==="dark";
  var bl=OW.b==="all"?"All branches":bn(OW.b),pl={"1":"Today","7":"7 days","30":"30 days",m:"This month"}[OW.r],fl=OW.tab==="t"?"Menu":bl+(OW.tab==="o"?" \u00b7 "+pl:"");
  var h='<div class="o2"><header><div class="toprow"><div class="brand"><img src="'+(me.avatar||logo)+'" alt=""><div><h1>TAKOYONKE</h1><small>Owner dashboard</small></div></div>'+
    '<div class="oact"><button type="button" class="oib" data-o="th" aria-label="Switch theme">'+svg(dk?"sun":"moon")+'</button><button type="button" class="oib" data-o="ref" aria-label="Refresh">'+svg("ref")+'</button><button type="button" class="oib" data-o="out" aria-label="Sign out">'+svg("out")+'</button></div></div>'+
    '<div id="ptitle">'+PT[OW.tab]+'</div><div class="datebar"><button type="button" class="ofil" data-o="dr" aria-haspopup="dialog"><span>'+esc(fl)+'</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div>'+
    '<div id="dnote">'+(OW.off?'Offline \u00b7 saved ':'Updated ')+when(OW.t)+'</div></header>'+
    '<main><div class="ob2'+(OW.tab!==OW.shown?' tk-in':'')+'">'+body+'</div></main>'+
    '<footer id="ofoot"><nav>'+["o","c","h","k","t"].map(function(k){return'<button type="button" data-tab="'+k+'" class="'+(OW.tab===k?"on":"")+'"><span class="ic">'+svg(k,22)+'</span>'+T[k]+(k==="k"&&badge?'<em>'+badge+'</em>':'')+'</button>'}).join("")+'</nav></footer></div>';
  var sy=ow.scrollTop,oc=ow.querySelector(".o-cbox"),psl=oc?oc.scrollLeft:null;
  ow.innerHTML=h;ow.scrollTop=sy;
  var nc=ow.querySelector(".o-cbox");if(nc)nc.scrollLeft=(psl!==null&&!OW.flash)?psl:nc.scrollWidth;OW.flash=false;
  OW.shown=OW.tab;panelFill();bootDone();
}
function startOwner(){
  if(!ow){ow=document.createElement("div");ow.className="cl-full ow";document.body.appendChild(ow);
    ow.addEventListener("click",ownClick);document.addEventListener("visibilitychange",function(){if(!document.hidden&&me&&me.role==="owner")ownLoad()});
    owT=setInterval(function(){if(!document.hidden)ownLoad()},180000)}
  var a=$("app");if(a)a.classList.add("hide");
  ow.innerHTML='<div class="o-wrap"><p class="o-sub" style="padding-top:40px;text-align:center">Loading dashboard...</p></div>';if(jget("tako_owner",null))ownCached(true);else bootDone();ownLoad().then(function(){presOwner();setTimeout(function(){tourMaybe("owner")},600)});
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
async function ownDel(keys){
  if(!keys.length)return;
  if(OW.off||!online()){toast("Connect to the internet to delete.");return}
  var bad=0,sy=ow.scrollTop;
  for(var i=0;i<keys.length;i++){var r=OW.rec[keys[i]];if(!r)continue;
    var x=await sb.rpc("owner_delete_day",{bid:String(r.branch_id),d:r.day});
    if(x.error)bad++;else delete OW.rec[keys[i]]}
  ownSave();ownRender();ow.scrollTop=sy;
  toast(bad?"Could not delete. Run TAKO_UPDATE3.sql in Supabase first.":"Deleted",1);
}
async function ownClick(e){
  var t=e.target.closest("[data-tab],[data-b],[data-r],[data-o],[data-rm],[data-day],[data-mm],[data-sk],[data-dd],[data-de],[data-hr],[data-hd],[data-ck],[data-open],[data-tr],[data-an],[data-pi]");if(!t||!ow.contains(t))return;var d=t.dataset;
  if(d.o==="out"){out();return}
  if(d.o==="dr"){ownerMenu();return}
  if(d.dd||d.de){ /* delete a day / remove all empty days (two taps) */
    if(!t.dataset.armed){t.dataset.armed=1;t._t=t.textContent;t.textContent="Tap again to confirm";t.classList.add("w");setTimeout(function(){if(t.isConnected&&t.dataset.armed){delete t.dataset.armed;t.textContent=t._t;t.classList.remove("w")}},3000);return}
    delete t.dataset.armed;var keys=[],td1=dstr(Date.now()),k1,r1;
    if(d.dd)rows(d.dd,d.dd).forEach(function(r){keys.push(r.branch_id+"|"+r.day)});
    else for(k1 in OW.rec){r1=OW.rec[k1];if(r1.day<td1&&(OW.b==="all"||r1.branch_id===OW.b)&&dayEmpty(r1.data))keys.push(k1)}
    ownDel(keys);return}
  if(d.tab&&d.tab!==OW.tab)(OW.hist=OW.hist||[]).push(OW.tab);
  if(d.o==="ref"){refresh();return}
  if(d.o==="th"){try{applyTheme(document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark")}catch(x){}ownRender();return}
  if(d.sk){OW.sk=OW.sk||{};var cur0=OW.sk[d.sk],isB=d.sk.charAt(0)==="b",dflt=isB&&OW.b!=="all";OW.sk[d.sk]=cur0===undefined?!dflt:!cur0;var sy0=ow.scrollTop;ownRender();ow.scrollTop=sy0;return}
  if(d.tab){OW.tab=d.tab;OW.flash=true}if(d.b)OW.b=d.b;if(d.r)OW.r=d.r;if(d.day)OW.sel=d.day;
  if(d.hr!==undefined){OW.hr=+d.hr;OW.flash=true}if(d.ck)OW.hs=d.ck;if(d.hd)OW.op=OW.op===d.hd?"":d.hd;if(d.an)OW.an=!OW.an;if(d.pi!==undefined)OW.pi=OW.pi===+d.pi?-1:+d.pi;if(d.tr){OW.tr=+d.tr;OW.flash=true}if(d.open){OW.op=d.open;if(OW.hr&&d.open<addD(dstr(Date.now()),-(OW.hr-1)))OW.hr=0}
  if(d.mm!==undefined){OW.m=d.mm==="0"?dstr(Date.now()).slice(0,7):mshift(OW.m,+d.mm);if(d.mm==="0")OW.sel=dstr(Date.now());ensureMonth(OW.m)}
  if(d.rm){
    if(OW.off){toast("Connect to the internet to remove staff.");return}
    if(OW.rm===d.rm){OW.rm=null;t.disabled=true;await sb.rpc("remove_staff",{uid:d.rm});OW.mon={};ownLoad();return}
    OW.rm=d.rm;clearTimeout(RMT);RMT=setTimeout(function(){OW.rm=null;ownRender()},3000);
  }
  ownRender();if(d.tab)ow.scrollTop=0;
  if(d.open){var wr=ow.querySelector('[data-wrap="'+d.open+'"]');if(wr)wr.scrollIntoView({behavior:"smooth",block:"start"})}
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
/* ---------- carry-over inventory ---------- */
var CY={rows:[],br:"all",loading:false,err:"",sel:null,open:{}};
function carryCss(){var c=document.createElement("style");c.textContent=
".cy-bar{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}.cy-bar button{min-height:46px;border-radius:14px;font-weight:750;font-size:13px;line-height:1.2;padding:6px 8px;border:1px solid var(--line);background:var(--card);color:var(--ink);box-shadow:var(--shadow)}"+
".cy-bar .cy-main{background:var(--grad,var(--red));color:#fff;border:0}.cy-bar button.arm{background:var(--warn);color:#fff;border:0}"+
".cy-bar #cyMine{grid-column:1/-1;min-height:54px;font-size:14px;background:var(--grad,var(--red));color:#fff;border:0;box-shadow:0 8px 18px -6px rgba(184,30,54,.6),0 0 0 3px var(--soft)}.cy-bar #cyMine.arm{background:var(--warn);box-shadow:var(--shadow)}.cy-bar #cyFind{grid-column:1/-1;min-height:42px;background:var(--card);color:var(--ink);border:1px solid var(--line);box-shadow:var(--shadow)}"+
".cy-ov{position:fixed;inset:0;z-index:8500;background:var(--bg);overflow:auto;padding:max(14px,env(safe-area-inset-top)) 14px 110px;color:var(--ink)}"+
".cy-in{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:10px}"+
".cy-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.cy-top h2{margin:0;font-size:19px}"+
".cy-x{height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);font-weight:700;color:var(--ink)}"+
".cy-chips{display:flex;gap:6px;flex-wrap:wrap}.cy-chips button{min-height:36px;padding:0 14px;border-radius:99px;border:1px solid var(--line);background:var(--card);font-weight:700;font-size:13px;color:var(--ink)}.cy-chips .on{background:var(--red);color:#fff;border-color:var(--red)}"+
".cy-row{position:relative;text-align:left;width:100%;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:13px 38px 13px 14px;display:flex;flex-direction:column;gap:6px;color:var(--ink);box-shadow:var(--shadow)}.cy-row:active{background:var(--card2)}"+
".cy-d{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.cy-d b{font-size:16px}.cy-d span{font-size:12px;font-weight:800;color:var(--red)}"+
".cy-m{font-size:13px;color:var(--muted)}.cy-m b{color:var(--ink)}"+
".cy-pl{display:flex;gap:6px;flex-wrap:wrap}.cy-tg{display:inline-block;font-size:11px;font-weight:800;padding:3px 9px;border-radius:99px;background:var(--card2);color:var(--muted)}.cy-tg.l{background:var(--warnbg);color:var(--warn)}.cy-tg.e{background:var(--badbg);color:var(--bad)}.cy-tg.g{background:var(--okbg);color:var(--ok)}"+
".cy-cv{position:absolute;right:15px;top:50%;width:8px;height:8px;margin-top:-6px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .2s}.cy-cv.on{transform:rotate(45deg)}"+
".cy-cat{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}.cy-ch{position:relative;width:100%;display:flex;align-items:center;gap:8px;padding:13px 36px 13px 14px;border:0;background:none;color:var(--ink);font-weight:750;font-size:14px;text-align:left}.cy-ch small{margin-left:auto;font-size:12px;color:var(--muted);font-weight:600}"+
".cy-items{padding:0 14px 8px}.cy-it{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px dashed var(--line);font-size:13.5px}.cy-it b{font-weight:600}.cy-it span{color:var(--muted);text-align:right}.cy-it .cy-tg{margin-left:6px}"+
".cy-none{padding:4px 14px 12px;font-size:13px;color:var(--muted)}"+
".cy-fix{position:fixed;left:0;right:0;bottom:0;z-index:8600;padding:10px 14px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg) 28%)}.cy-fix button{display:block;width:100%;max-width:520px;margin:0 auto}"+
".cy-use{min-height:52px;border-radius:16px;border:0;background:var(--grad,var(--red));color:#fff;font-weight:800;font-size:15px;box-shadow:0 12px 20px -12px rgba(208,34,47,.9)}.cy-use.arm{background:var(--warn)}.cy-use:disabled{opacity:.45}"+
".cy-msg{font-size:13px;text-align:center;color:var(--muted);padding:12px}";
document.head.appendChild(c);var c2=document.createElement("style");c2.textContent="/* ===== Find previous inventory : balanced professional type ===== */\n.cy-ov{font-family:var(--o-sans);--serif:var(--o-disp);font-size:13px;line-height:1.4;font-variant-numeric:tabular-nums}\n.cy-ov *{font-family:inherit}\n.cy-bar button,.cy-fix button{font-family:var(--o-sans)}\n.cy-bar button{font-size:12.5px;font-weight:700;letter-spacing:.005em;border:0}\n.cy-ov .cy-in{gap:9px}\n.cy-ov .cy-top h2{font-family:var(--o-disp);font-size:18px;font-weight:800;letter-spacing:-.015em}\n.cy-ov .cy-x{height:34px;padding:0 14px;border:0;border-radius:12px;font-size:12px;font-weight:700;box-shadow:var(--shadow)}\n.cy-ov .cy-chips button{min-height:31px;padding:0 13px;font-size:11.5px;font-weight:700;border:0;box-shadow:var(--shadow)}\n.cy-ov .cy-chips .on{background:var(--grad);color:#fff}\n.cy-ov .cy-row{border:0;border-radius:18px;padding:13px 36px 13px 18px;gap:5px;overflow:hidden}\n.cy-ov .cy-row::before{content:\"\";position:absolute;left:0;top:12px;bottom:12px;width:4px;border-radius:0 4px 4px 0;background:var(--ok)}\n.cy-ov .cy-row.is-l::before{background:var(--warn)}\n.cy-ov .cy-row.is-z::before{background:var(--bad)}\n.cy-ov .cy-d b{font-family:var(--o-disp);font-size:14.5px;font-weight:800;letter-spacing:-.01em}\n.cy-ov .cy-d span{font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase}\n.cy-ov .cy-m{font-size:12px;font-weight:500;line-height:1.45}\n.cy-ov .cy-m b{font-weight:700}\n.cy-ov .cy-tg{font-size:9.5px;font-weight:800;padding:3px 9px;letter-spacing:.06em;text-transform:uppercase}\n.cy-ov .cy-msg{font-size:12.5px;font-weight:500}\n.cy-ov .seg button{font-size:12px;font-weight:700;letter-spacing:.005em}\n.cy-ov .seg .n{font-size:10px;font-weight:800}\n.cy-ov .card.cat{padding:14px 13px 8px 17px}\n.cy-ov .cat h3{font-family:var(--o-disp);font-size:15px;font-weight:800;letter-spacing:-.01em}\n.cy-ov .cat h3 small{font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}\n.cy-ov .cat .sub{font-size:11.5px;font-weight:500}\n.cy-ov .ih{font-size:9.5px;font-weight:800;letter-spacing:.12em}\n.cy-ov .ir{padding-top:10px;padding-bottom:10px}\n.cy-ov .ir .in b{font-size:13px;font-weight:700;letter-spacing:-.005em;line-height:1.25}\n.cy-ov .ic input{font-size:12.5px;font-weight:600;height:34px;letter-spacing:0}\n.cy-ov .ic input::placeholder{font-weight:500}\n.cy-ov .ic .st{font-size:10.5px;font-weight:800;height:26px;letter-spacing:.04em;text-transform:uppercase}\n.cy-fix .cy-use{font-size:14px;font-weight:800;letter-spacing:.01em}\n";document.head.appendChild(c2)}
function carryInit(){
  carryCss();
  var p=$("p-i");if(!p||$("cyBar"))return;
  var d=document.createElement("div");d.className="cy-bar";d.id="cyBar";
  d.innerHTML='<button type="button" id="cyMine"></button><button type="button" class="cy-main" id="cyFind">Find previous inventory</button>';
  var dc=p.querySelector(".dutycard");
  if(dc&&dc.parentNode===p)p.insertBefore(d,dc.nextSibling);else p.insertBefore(d,p.firstChild);
  $("cyFind").onclick=cyOpen;
  $("cyMine").onclick=function(){
    var src=cyPrev();if(!src){snack("No earlier In use found");return}
    var b=this,go=function(){cyApply(src)};
    if(V().inv.some(function(it){return clean(it.a.t)}))arm(b,go,"Replace Stock? Tap again");else go()};
  var _ri=renderInv;renderInv=function(){_ri();cyLabel()};cyLabel();
}
function cyShort(k){return new Date(k+"T00:00:00").toLocaleDateString("en-PH",{month:"short",day:"numeric"})}
/* the latest earlier day of my own branch that has an In use filled in */
function cyPrev(){
  var ks=Object.keys(S.days).sort().reverse(),i,k,d;
  for(i=0;i<ks.length;i++){k=ks[i];if(k>=cur)continue;d=S.days[k];
    if((d.inv||[]).some(function(it){return clean(it.b.t)||it.b.s!=="g"}))return{branch_id:String(me.branch_id),branch_name:BN[me.branch_id]||"",day:k,duty:d.duty||"",inv:d.inv}}
  return null;
}
function cyLabel(){var b=$("cyMine");if(!b||b.dataset.armed)return;var s=cyPrev();b.textContent=s?"Yesterday's In use ("+cyShort(s.day)+")":"Yesterday's In use"}
function cyCopy(o){return JSON.parse(JSON.stringify(o))}
function agoTxt(k){var t=new Date(dstr(Date.now())+"T00:00:00"),x=new Date(k+"T00:00:00"),n=Math.round((t-x)/864e5);
  return n===0?"Today":n===1?"Yesterday":n>1?n+" days ago":"Future date"}
function brName(id){return BN[id]||"Branch"}
async function cyLoad(all){all=all===true;
  CY.loading=true;CY.err="";cyDraw();
  if(!online()){CY.loading=false;CY.err="You are offline. Connect to the internet to see other staff's inventory.";cyDraw();return}
  var from=new Date();from.setDate(from.getDate()-60);CY.all=all;
  var r=await sb.rpc("inv_feed",{since:all?"2000-01-01":dstr(from)});
  CY.loading=false;
  if(r.error){CY.err="Could not load. Ask the owner to run TAKO_UPDATE2.sql in Supabase.";cyDraw();return}
  CY.rows=(r.data||[]).filter(function(x){return !(x.branch_id===String(me.branch_id)&&x.day===cur)});var seen={};CY.rows.forEach(function(x){if(!seen[x.branch_id]){seen[x.branch_id]=1;x.latest=true}});cyDraw();
}
function cyOpen(){
  var o=$("cyOv");if(!o){o=document.createElement("div");o.id="cyOv";o.className="cy-ov";document.body.appendChild(o)}
  o.style.display="block";CY.br="all";CY.sel=null;CY.open={};CY.date="";cyLoad();
}
function cyClose(){var o=$("cyOv");if(o)o.style.display="none";var f=$("cyFix");if(f)f.remove()}
function cyFilled(it){return clean(it.b.t)||it.b.s!=="g"}
function cySum(inv){var f=0,l=0,z=0;inv.forEach(function(it){if(cyFilled(it))f++;if(it.b.s==="l")l++;if(it.b.s==="z")z++});return{f:f,l:l,z:z,n:inv.length}}
function cyDraw(){
  var o=$("cyOv");if(!o)return;var fx=$("cyFix");if(fx)fx.remove();
  var h='<div class="cy-in">',r=CY.sel!==null?CY.rows[CY.sel]:null;
  if(r){
    var s=cySum(r.inv),cc=CY.cat||0,CN=["Ingredients","Sauces","Supplies"];
    h+='<div class="cy-top"><h2>'+esc(dlab(r.day))+'</h2><button type="button" class="cy-x" id="cyBack">Back</button></div>'+
      '<div class="cy-m">'+agoTxt(r.day)+' &middot; <b>'+esc(r.branch_name||brName(r.branch_id))+'</b> &middot; On duty: <b>'+(r.duty?esc(r.duty):"not recorded")+'</b></div>';
    h+='<div class="seg">'+CN.map(function(n,ci){var k=r.inv.filter(function(it){return it.c===ci&&cyFilled(it)}).length;return'<button type="button" data-cc="'+ci+'" class="'+(cc===ci?"on":"")+'">'+n+'<span class="n">'+(k||"")+'</span></button>'}).join("")+'</div>';
    var list=r.inv.filter(function(it){return it.c===cc}),RKc={z:0,l:1,g:2};
    h+='<section class="card cat"><h3>'+esc(CATS[cc])+'<small>'+list.length+' items</small></h3><div class="sub">'+esc(CATSUB[cc])+'</div>';
    if(!list.length)h+='<div class="empty">Nothing here.</div>';
    else{
      h+='<div class="ih"><span>Item</span><span>Stock</span><span>In use</span></div>';
      list.sort(function(x,y){return RKc[worst(x)]-RKc[worst(y)]}).forEach(function(it){
        var slotH=function(o){return'<div class="ic"><input value="'+esc(clean(o.t))+'" readonly tabindex="-1" placeholder="-"><button type="button" class="st '+o.s+'" tabindex="-1" style="pointer-events:none">'+LBL[o.s]+'</button></div>'};
        h+='<div class="ir s-'+worst(it)+'"><div class="in"><b>'+esc(it.n)+'</b></div>'+slotH(it.a)+slotH(it.b)+'</div>'});
    }
    h+='</section></div>';o.innerHTML=h;
    var f=document.createElement("div");f.id="cyFix";f.className="cy-fix";f.innerHTML='<button type="button" class="cy-use" data-i="'+CY.sel+'"'+(s.f?'':' disabled')+'>Use their In use as my Stock</button>';document.body.appendChild(f);
    $("cyBack").onclick=function(){CY.sel=null;cyDraw()};return;
  }
  var bs={};CY.rows.forEach(function(x){bs[x.branch_id]=x.branch_name||brName(x.branch_id)});
  h+='<div class="cy-top"><h2>Previous inventory</h2><button type="button" class="cy-x" id="cyX">Close</button></div>';
  var ids=Object.keys(bs);
  if(ids.length>1)h+='<div class="cy-chips"><button type="button" data-br="all" class="'+(CY.br==="all"?"on":"")+'">All</button>'+ids.map(function(i){return'<button type="button" data-br="'+esc(i)+'" class="'+(CY.br===i?"on":"")+'">'+esc(bs[i])+'</button>'}).join("")+'</div>';
  h+='<div class="cy-chips" style="align-items:center"><span style="font-size:11.5px;font-weight:700">Go to date</span><input type="date" id="cyDate" value="'+esc(CY.date||"")+'" style="height:31px;border-radius:12px;border:0;padding:0 10px;font:inherit;box-shadow:var(--shadow)">'+(CY.date?'<button type="button" id="cyDX">Clear</button>':'')+'</div>';
  if(CY.loading)h+='<div class="cy-msg">Loading...</div>';
  else if(CY.err)h+='<div class="cy-msg">'+esc(CY.err)+'</div><button type="button" class="cy-x" id="cyRe">Try again</button>';
  else{
    var any=false;
    CY.rows.forEach(function(x,i){
      if(CY.br!=="all"&&x.branch_id!==CY.br)return;if(CY.date&&x.day!==CY.date)return;any=true;var s2=cySum(x.inv);
      h+='<button type="button" class="cy-row '+(s2.z?"is-z":s2.l?"is-l":"is-g")+'" data-i="'+i+'"><div class="cy-d"><b>'+esc(dlab(x.day))+'</b><span>'+agoTxt(x.day)+'</span></div>'+
        '<div class="cy-m"><b>'+esc(x.branch_name||brName(x.branch_id))+'</b> &middot; '+(x.duty?esc(x.duty):"no name")+'</div>'+
        '<div class="cy-pl"><span class="cy-tg">'+s2.f+' in use</span>'+(s2.l?'<span class="cy-tg l">'+s2.l+' low</span>':'')+(s2.z?'<span class="cy-tg e">'+s2.z+' out</span>':'')+(x.latest?'<span class="cy-tg g">Latest</span>':'')+(x.taken?'<span class="cy-tg">Taken</span>':'')+'</div><i class="cy-cv"></i></button>'});
    if(!any)h+='<div class="cy-msg">'+(CY.date?"No saved inventory on that date.":"No saved inventory yet.")+'</div>';
  }
  if(!CY.loading&&!CY.err&&!CY.all)h+='<button type="button" class="cy-x" id="cyOld" style="margin:12px auto 0;display:block">Show older days</button>';
  h+='</div>';o.innerHTML=h;
  var co=$("cyOld");if(co)co.onclick=function(){cyLoad(true)};
  var cd=$("cyDate");if(cd)cd.onchange=function(){CY.date=cd.value||"";if(CY.date&&!CY.all&&CY.date<dstr(Date.now()-60*864e5))cyLoad(true);else cyDraw()};
  var cdx=$("cyDX");if(cdx)cdx.onclick=function(){CY.date="";cyDraw()};
  var cx=$("cyX");if(cx)cx.onclick=cyClose;var re=$("cyRe");if(re)re.onclick=cyLoad;
}
document.addEventListener("click",function(e){
  var c=e.target.closest&&e.target.closest("button");if(!c)return;
  var o=$("cyOv"),f=$("cyFix");
  if(!((o&&o.contains(c))||(f&&f.contains(c))))return;
  if(c.dataset.br){CY.br=c.dataset.br;cyDraw();return}
  if(c.dataset.cc!==undefined){CY.cat=parseInt(c.dataset.cc,10);var sy=o.scrollTop;cyDraw();o.scrollTop=sy;return}
  if(c.classList.contains("cy-row")){CY.sel=parseInt(c.dataset.i,10);CY.cat=0;cyDraw();o.scrollTop=0;return}
  if(c.classList.contains("cy-use")){var r=CY.rows[parseInt(c.dataset.i,10)],go=function(){cyApply(r)};
    if(V().inv.some(function(it){return clean(it.a.t)}))arm(c,go,"Replace Stock? Tap again");else go()}
});
async function cyApply(src){
  var d=D(),snap=cyCopy(d.inv);
  src.inv.forEach(function(s){
    var hit=d.inv.filter(function(it){return it.c===s.c&&it.n.trim().toLowerCase()===String(s.n).trim().toLowerCase()})[0];
    if(!hit){var id=d.inv.reduce(function(a,x){return Math.max(a,x.id)},0)+1;hit={id:id,c:s.c,n:s.n,a:{t:"",s:"g"},b:{t:"",s:"g"}};d.inv.push(hit)}
    hit.a={t:clean(s.b.t),s:s.b.s};hit.b={t:"",s:"g"};
  });
  d.invFrom={branch:src.branch_id,day:src.day,duty:src.duty||"",ts:Date.now()};
  save();renderInv();renderHist();cyClose();
  var ok=true;
  if(src.branch_id===String(me.branch_id)&&S.days[src.day]){
    S.days[src.day].inv.forEach(function(it){it.b={t:"",s:"g"}});S.days[src.day].taken=true;S.days[src.day].takenBy=me.full_name||"";save();
  }else{
    var r=await sb.rpc("inv_release",{bid:String(src.branch_id),d:src.day,who:me.full_name||""});ok=!r.error;
  }
  snack(ok?"Stock loaded from "+cyShort(src.day):"Loaded, but their In use was not cleared",true,function(){var x=D();x.inv=snap;delete x.invFrom;save();renderInv();renderHist()});
}

/* ---------- guided tour: roams through the real screens, shown once per user ---------- */
var TI={
 hi:'<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8z"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
 cart:'<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
 tool:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
 box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
 back:'<path d="M4 12h16M9 7l-5 5 5 5"/>',
 find:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 ok:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
 wal:'<path d="M3 7a2 2 0 012-2h13v4M3 7v10a2 2 0 002 2h14a1 1 0 001-1v-8a1 1 0 00-1-1H5a2 2 0 01-2-2zM16 14h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>',
 chart:'<path d="M3 20h18M6 16l4-5 3 3 5-7"/>',
 team:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.5 3.3-5.5 6.5-5.5s5.8 2 6.5 5.5M16 4.8a3.5 3.5 0 010 6.4M18 14.8c2 .7 3.2 2.4 3.5 5"/>',
 shop:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6H3zM9 20v-6h6v6"/>'
};
function tkHead(txt){return function(){var a=ow?ow.querySelectorAll(".o-c"):[],i;for(i=0;i<a.length;i++){var h=a[i].querySelector("h3");if(h&&h.textContent.indexOf(txt)===0)return a[i]}return null}}
function tkNav(k){return function(){return ow&&ow.querySelector('.o-nv [data-tab="'+k+'"]')}}
var TOUR={
 staff:[
  {ic:"hi",h:"Welcome to Takoyonke",p:"Let me walk you through the app. It takes about a minute."},
  {tab:"w",sel:".datebar",ic:"cal",h:"Pick the date",p:"Use the arrows or tap the date. Today opens by default. Old dates are for checking past records."},
  {tab:"s",sel:"#sizeSeg",ic:"cart",h:"Choose the box size",p:"On Sales, pick 6, 9 or 12 pcs first."},
  {tab:"s",sel:".srow",ic:"cart",h:"Tap + for each flavor",p:"Add the boxes your customer ordered. The total updates as you go."},
  {tab:"s",sel:"#done",ic:"ok",h:"Save the sale",p:"Press Save sale when the order is paid. A small Undo appears at the top if you tapped by mistake."},
  {tab:"s",sel:"#tools",ic:"tool",h:"Log, GCash and calculator",p:"Log shows every saved order. GCash records payments. The calculator helps with change."},
  {tab:"i",sel:".dutycard",ic:"user",h:"Who is on duty",p:"Type the name of the seller for this date. The owner sees it in the records."},
  {tab:"i",sel:"#cyMine",ic:"back",h:"Start with yesterday's In use",p:"Tap this to fill today's Stock from the last In use that was saved."},
  {tab:"i",sel:"#cyFind",ic:"find",h:"Take over from anyone",p:"Need another staff or another branch? Find their inventory, check the date, open it and tap Use."},
  {tab:"i",sel:function(){return $("cats")&&($("cats").querySelector(".ir")||$("cats"))},ic:"box",h:"Stock and In use",p:"Stock is what you start with. In use is what is left after selling. Tap a status to switch Good, Low or Out."},
  {tab:"e",sel:"#eNote",up:".card",ic:"wal",h:"Expenses",p:"Write what you bought and the amount. The owner can read your description."},
  {tab:"e",sel:"#ccIn",up:".card",ic:"wal",h:"Count your cash",p:"At closing, enter the cash you counted. The app shows if the drawer is short, over or balanced."},
  {tab:"h",sel:"#p-h .card",ic:"clock",h:"History",p:"Every day is saved here with sales, inventory and the log. You can download any day as an image."},
  {tab:"w",sel:"#clAcc",ic:"user",h:"Your account",p:"Change your photo or branch, open the GCash QR, make a backup or switch theme. The dot shows if you are synced. You can replay this tour here."}
 ],
 owner:[
  {ic:"hi",h:"Welcome, Owner",p:"Here is a quick look around your dashboard."},
  {tab:"o",sel:".o-main",ic:"chart",h:"Total sales",p:"Your sales for the chosen period, compared with the one before. Expenses, net, GCash and cash on hand are right below."},
  {tab:"o",sel:".o-ln",ic:"chart",h:"Interactive chart",p:"Tap or drag on the chart to see the exact sales of each branch on that day."},
  {tab:"o",sel:".o-fbtn",ic:"shop",h:"Branch and period",p:"Tap here to focus on one branch or change the period."},
  {tab:"o",sel:tkHead("Staff online"),ic:"team",h:"Who is online",p:"See which employees have the app open right now."},
  {tab:"o",sel:tkHead("Expenses"),ic:"wal",h:"Expenses",p:"Every expense shows its description, branch and date."},
  {tab:"c",sel:tkNav("c"),ic:"cal",h:"Calendar",p:"Browse each day of the month. Open a day to see its details."},
  {tab:"h",sel:tkNav("h"),ic:"clock",h:"History",p:"Month-by-month records for every branch."},
  {tab:"k",sel:".o-sh",ic:"box",h:"Stock",p:"Branches stay folded. Tap one, then a category, to see its items."},
  {tab:"t",sel:tkNav("t"),ic:"team",h:"Staff",p:"Manage employees and see who is online."},
  {tab:"o",ic:"ok",h:"All set",p:"Replay this tour any time from the menu button."}
 ]
};
function tourCss(){var c=document.createElement("style");c.id="trCss";c.textContent=
".tr-ov{position:fixed;inset:0;z-index:9800;touch-action:none;font-family:\"Plus Jakarta Sans\",system-ui,sans-serif}"+
".tr-dim{position:absolute;inset:0;background:rgba(20,8,10,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);transition:opacity .25s}"+
".tr-sp{position:fixed;border-radius:16px;box-shadow:0 0 0 100vmax rgba(20,8,10,.66),0 0 0 3px var(--gold,#f0bf5a);transition:top .3s,left .3s,width .3s,height .3s,opacity .2s;pointer-events:none;animation:trB 1.6s infinite}"+
"@keyframes trB{50%{box-shadow:0 0 0 100vmax rgba(20,8,10,.66),0 0 0 6px rgba(240,191,90,.55)}}"+
".tr-tt{position:fixed;width:min(340px,calc(100vw - 24px));background:var(--card,#fff);color:var(--ink,#222);border-radius:22px;padding:16px 16px 14px;box-shadow:0 24px 50px -16px rgba(0,0,0,.65);transition:top .3s,left .3s,opacity .2s}"+
".tr-hd{display:flex;align-items:center;gap:12px;margin-bottom:8px}.tr-ic{flex:none;width:42px;height:42px;border-radius:14px;display:grid;place-items:center;color:#fff;background:var(--grad,linear-gradient(135deg,#e5313d,#9a1424))}.tr-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}"+
".tr-hd h3{margin:0;font-size:16.5px;line-height:1.2;font-weight:800}.tr-hd small{display:block;font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.06em;margin-bottom:2px}"+
".tr-tt p{margin:0 0 14px;font-size:13.5px;line-height:1.5;color:var(--muted)}.tr-bar{height:4px;border-radius:9px;background:var(--line);margin:0 0 14px;overflow:hidden}.tr-bar i{display:block;height:100%;background:var(--grad,var(--red));border-radius:9px;transition:width .3s}"+
".tr-bt{display:flex;gap:8px;align-items:center}.tr-bt button{height:44px;border-radius:14px;font-weight:750;font-size:14px;border:0}.tr-sk{background:none;color:var(--muted);padding:0 8px}.tr-bk{background:var(--card2);color:var(--ink);padding:0 16px}.tr-nx{flex:1;background:var(--grad,var(--red));color:#fff;box-shadow:0 10px 18px -12px rgba(208,34,47,.9)}"+
".tr-mid{top:50%!important;left:50%!important;transform:translate(-50%,-50%)}";
document.head.appendChild(c)}
var tourOn=false;
function tourKey(k){return"tako_tour_v2_"+k+"_"+uname((me&&me.username)||"x")}
async function tourMaybe(kind){
  if(!me||tourOn||jget(tourKey(kind),0))return;
  try{if(sb&&online()&&!me.local){var s=(await sb.auth.getSession()).data.session,m=s&&s.user&&s.user.user_metadata;if(m&&m["tour_"+kind]){jset(tourKey(kind),1);return}}}catch(e){}
  if(jget(tourKey(kind),0))return;
  jset(tourKey(kind),1);   /* mark as seen right away: it appears once per user */
  try{if(sb&&online()&&!me.local){var d={};d["tour_"+kind]=true;sb.auth.updateUser({data:d})}}catch(e){}
  tourStart(kind);
}
function tourStart(kind){
  if(tourOn)return;tourOn=true;if(!$("trCss"))tourCss();
  var L=TOUR[kind],i=0,o=document.createElement("div");o.className="tr-ov";
  o.innerHTML='<div class="tr-dim"></div><div class="tr-sp" style="opacity:0"></div><div class="tr-tt"></div>';document.body.appendChild(o);
  var dim=o.querySelector(".tr-dim"),sp=o.querySelector(".tr-sp"),tt=o.querySelector(".tr-tt");
  function go(tab){try{if(kind==="staff"){if(typeof setTab==="function")setTab(tab)}else{var b=ow&&ow.querySelector('.o-nv [data-tab="'+tab+'"]');if(b&&OW.tab!==tab)b.click()}}catch(e){}}
  function find(s){var el=null;try{el=typeof s.sel==="function"?s.sel():s.sel?document.querySelector(s.sel):null}catch(e){}
    if(el&&s.up)el=el.closest(s.up)||el;
    if(el&&(!el.getBoundingClientRect||(el.offsetWidth===0&&el.offsetHeight===0)))el=null;return el}
  function end(){window.removeEventListener("resize",place);o.remove();tourOn=false;go(kind==="staff"?"w":"o");try{if(kind==="staff")window.scrollTo(0,0);else if(ow)ow.scrollTop=0}catch(e){}}
  var tgt=null;
  function place(){
    var s=L[i],W=window.innerWidth,H=window.innerHeight,tw=tt.offsetWidth,th=tt.offsetHeight;
    if(!tgt){tt.classList.add("tr-mid");sp.style.opacity=0;dim.style.opacity=1;return}
    tt.classList.remove("tr-mid");dim.style.opacity=0;
    var r=tgt.getBoundingClientRect(),pd=6;
    sp.style.opacity=1;sp.style.top=(r.top-pd)+"px";sp.style.left=(r.left-pd)+"px";sp.style.width=(r.width+pd*2)+"px";sp.style.height=(r.height+pd*2)+"px";
    var top,big=r.height>H*0.5;
    if(big)top=H-th-14;else if(r.top+r.height/2>H*0.5)top=r.top-pd-th-14;else top=r.bottom+pd+14;
    top=Math.max(10,Math.min(H-th-10,top));
    var left=Math.max(12,Math.min(W-tw-12,r.left+r.width/2-tw/2));
    tt.style.top=top+"px";tt.style.left=left+"px";
  }
  function draw(){
    var s=L[i],last=i===L.length-1;
    if(s.tab)go(s.tab);
    tt.style.opacity=0;
    setTimeout(function(){
      tgt=find(s);
      if(tgt&&tgt.scrollIntoView&&getComputedStyle(tgt).position!=="fixed"){try{tgt.scrollIntoView({block:"center"})}catch(e){}}
      tt.innerHTML='<div class="tr-hd"><span class="tr-ic"><svg viewBox="0 0 24 24">'+TI[s.ic]+'</svg></span><div><small>'+(i+1)+' OF '+L.length+'</small><h3>'+esc(s.h)+'</h3></div></div><p>'+esc(s.p)+'</p><div class="tr-bar"><i style="width:'+((i+1)/L.length*100)+'%"></i></div>'+
        '<div class="tr-bt">'+(last?'':'<button type="button" class="tr-sk">Skip</button>')+(i?'<button type="button" class="tr-bk">Back</button>':'')+'<button type="button" class="tr-nx">'+(last?"Get started":"Next")+'</button></div>';
      tt.querySelector(".tr-nx").onclick=function(){if(last)end();else{i++;draw()}};
      var b=tt.querySelector(".tr-bk");if(b)b.onclick=function(){i--;draw()};var k=tt.querySelector(".tr-sk");if(k)k.onclick=end;
      requestAnimationFrame(function(){place();tt.style.opacity=1});
    },s.tab?160:0);
  }
  window.addEventListener("resize",place);
  draw();
}

})();
