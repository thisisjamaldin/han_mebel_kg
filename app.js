const URL_BASE="https://zdwmcvactkhneaciuoqm.supabase.co";
const PUBLIC_KEY="sb_publishable_ILqZFxtpgTcr321uzBHLuQ_fK5ldlk0";
const $=id=>document.getElementById(id);
let session=null, filePath="", fileMime="", container="", peer="", preview="";
try {session=JSON.parse(sessionStorage.getItem("han-session")||"null");} catch {}
function notice(s,bad=false){$("notice").textContent=s;$("notice").classList.toggle("error",bad);}
function store(s){session=s;if(s)sessionStorage.setItem("han-session",JSON.stringify(s));else sessionStorage.removeItem("han-session");}
async function request(path,options={}){
  const r=await fetch(URL_BASE+path,{...options,headers:{apikey:PUBLIC_KEY,...(session?.access_token?{Authorization:"Bearer "+session.access_token}:{}),...options.headers}});
  const raw=await r.text();let data;try{data=raw?JSON.parse(raw):{};}catch{throw Error("Invalid server response.");}
  if(!r.ok)throw Error(data.error||data.message||data.msg||"Request failed ("+r.status+").");
  return data;
}
async function auth(grant,body){
  const s=await request("/auth/v1/token?grant_type="+grant,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  s.expires_at=Date.now()+Number(s.expires_in||3600)*1000;store(s);
}
async function ensure(){
  if(!session)throw Error("Sign in first.");
  if(session.expires_at<Date.now()+60000)await auth("refresh_token",{refresh_token:session.refresh_token});
}
async function api(action,body={}){
  await ensure();
  return request("/functions/v1/han-studio/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
}
function run(id,fn){$(id).addEventListener("click",async()=>{const el=$(id);el.disabled=true;try{await fn();}catch(e){notice(e.message,true);}finally{el.disabled=false;}});}
const titles={compose:"Create a post",inbox:"Instagram inbox",posts:"Published posts",settings:"Settings"};
function tab(name){
  document.querySelectorAll(".panel").forEach(p=>p.hidden=p.id!==(session?name:"auth"));
  document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));
  $("title").textContent=session?titles[name]:"Sign in";
  $("subtitle").textContent=session?"Manage your online Instagram workspace.":"Sign in to your private workspace.";
}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{tab(b.dataset.tab);notice("");}));
async function status(){
  const s=await api("status");
  $("connection").textContent=s.connected?"Instagram: @"+s.username:"Instagram disconnected";
  $("appId").value=s.appId||"";$("callback").value=s.callback;$("webhook").value=s.webhook;
  $("verify").value=s.verifyToken||"";$("auto").checked=s.auto;
  $("saved").textContent="App secret "+(s.hasSecret?"saved":"missing")+" · Gemini key "+(s.hasGemini?"saved":"missing");
}
async function start(){
  if(session){try{await status();}catch{store(null);}}
  $("workspace").hidden=!session;
  document.querySelectorAll("nav button").forEach(b=>b.disabled=!session);
  tab("compose");
}
run("signIn",async()=>{try{await auth("password",{email:$("email").value,password:$("password").value});await start();notice("Signed in.");}finally{$("password").value="";}});
run("signOut",async()=>{try{await request("/auth/v1/logout",{method:"POST"});}catch{}store(null);peer="";filePath="";await start();notice("Signed out.");});
run("saveSettings",async()=>{
  await api("settings",{appId:$("appId").value,secret:$("secret").value,gemini:$("gemini").value});
  $("secret").value="";$("gemini").value="";await status();notice("Settings saved securely.");
});
run("authorize",async()=>{const r=await api("authorize");location.assign(r.url);});
$("auto").addEventListener("change",async()=>{
  const enabled=$("auto").checked;
  if(enabled&&!confirm("Enable automatic replies? Customer messages will be sent to Google Gemini.")){$("auto").checked=false;return;}
  try{await api("auto",{enabled});notice(enabled?"Automatic replies enabled.":"Automatic replies disabled.");}
  catch(e){$("auto").checked=!enabled;notice(e.message,true);}
});
$("media").addEventListener("change",()=>{
  filePath="";fileMime="";$("preview").replaceChildren();if(preview)URL.revokeObjectURL(preview);
  const f=$("media").files[0];if(!f)return;
  if(!["image/jpeg","video/mp4","video/quicktime"].includes(f.type)||f.size>20*1024*1024){$("media").value="";notice("Choose JPEG, MP4 or MOV up to 20 MB.",true);return;}
  preview=URL.createObjectURL(f);const el=document.createElement(f.type.startsWith("video/")?"video":"img");
  el.src=preview;if(el.tagName==="VIDEO")el.controls=true;$("preview").append(el);
});
async function upload(){
  if(filePath)return filePath;
  const f=$("media").files[0];if(!f)throw Error("Choose media first.");
  await ensure();
  const ext={"image/jpeg":"jpg","video/mp4":"mp4","video/quicktime":"mov"}[f.type];
  if(!ext)throw Error("Unsupported media.");
  const path=session.user.id+"/"+crypto.randomUUID()+"."+ext;
  const r=await fetch(URL_BASE+"/storage/v1/object/studio-media/"+path,{method:"POST",headers:{
    apikey:PUBLIC_KEY,Authorization:"Bearer "+session.access_token,"Content-Type":f.type},body:f});
  if(!r.ok)throw Error("Media upload failed ("+r.status+").");
  filePath=path;fileMime=f.type;return path;
}
run("generate",async()=>{
  notice("Uploading media for analysis…");const path=await upload();
  const r=await api("caption",{path,mime:fileMime,language:$("language").value,text:$("notes").value});
  $("caption").value=r.caption;notice("Caption ready. Review before publishing.");
});
async function checkPublish(){
  if(!container)throw Error("No pending upload.");
  const r=await api("publish-ready",{containerId:container});
  if(r.publishedId){container="";$("checkPublish").hidden=true;notice("Published on Instagram.");return true;}
  return false;
}
run("publish",async()=>{
  const caption=$("caption").value.trim();if(!caption)throw Error("Enter a caption.");
  if(!confirm("Publish this media and caption to Instagram?"))return;
  const path=await upload();
  const r=await api("publish",{path,caption,type:fileMime.startsWith("video/")?"video":"image"});
  container=r.containerId;$("checkPublish").hidden=false;
  notice("Instagram is processing the media.");
  for(let i=0;i<5;i++){await new Promise(r=>setTimeout(r,3000));if(await checkPublish())return;}
  notice("Still processing. Select Check publishing status shortly.");
});
run("checkPublish",async()=>{if(!await checkPublish())notice("Still processing.");});
run("saveDraft",async()=>{
  await ensure();const caption=$("caption").value.trim();if(!caption||caption.length>2200)throw Error("Enter a caption.");
  await request("/rest/v1/drafts",{method:"POST",headers:{"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({caption})});
  notice("Draft saved.");
});
run("loadDraft",async()=>{
  await ensure();const r=await request("/rest/v1/drafts?select=caption&order=created_at.desc&limit=1");
  if(!r.length)throw Error("No drafts yet.");$("caption").value=r[0].caption;notice("Latest draft loaded.");
});
function button(label,fn){
  const el=document.createElement("button");el.className="item";el.textContent=label;
  el.addEventListener("click",()=>Promise.resolve().then(fn).catch(e=>notice(e.message,true)));return el;
}
async function messages(){
  await ensure();return request("/rest/v1/studio_messages?select=peer_id,direction,body,sent_at&order=sent_at.asc&limit=1000");
}
function conversation(all,id){
  peer=id;$("peer").textContent="Customer "+id;$("messages").replaceChildren();
  for(const m of all.filter(x=>x.peer_id===id)){
    const p=document.createElement("div");p.className="bubble";p.textContent=(m.direction==="in"?"Customer: ":"You: ")+m.body;$("messages").append(p);
  }
}
run("refresh",async()=>{
  const all=await messages();$("threads").replaceChildren();
  for(const id of [...new Set(all.map(x=>x.peer_id))])$("threads").append(button("Customer "+id,()=>conversation(all,id)));
  if(peer)conversation(all,peer);
  notice(all.length?"Inbox refreshed.":"No messages yet. Configure Meta webhooks in Settings.");
});
run("send",async()=>{
  if(!peer)throw Error("Select a conversation.");const message=$("reply").value.trim();if(!message)throw Error("Enter a reply.");
  if(!confirm("Send this reply to the selected customer?"))return;
  await api("send",{peer,message});$("reply").value="";$("refresh").click();notice("Reply sent.");
});
run("loadPosts",async()=>{
  const r=await api("posts");$("postList").replaceChildren();
  for(const p of r.posts)$("postList").append(button((p.caption||p.media_type).slice(0,180),()=>{
    $("editCaption").value=p.caption||"";$("editLink").href=p.permalink;$("editLink").hidden=false;
  }));
  if(!r.posts.length)notice("No published posts found.");
});
run("revise",async()=>{
  const r=await api("caption",{revise:true,text:$("editCaption").value,language:$("language").value});
  $("editCaption").value=r.caption;notice("Revision ready to copy into Instagram.");
});
run("copy",async()=>{await navigator.clipboard.writeText($("editCaption").value);notice("Caption copied.");});
start().catch(e=>notice(e.message,true));
