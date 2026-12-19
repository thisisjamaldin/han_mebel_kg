const $=id=>document.getElementById(id);
const token=document.querySelector('meta[name="local-token"]').content;
let selectedThread='', previewUrl='';
async function api(path,data={}) {
  const response=await fetch('/api/'+path,{method:'POST',headers:{'content-type':'application/json','x-local-token':token},body:JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok) throw new Error(result.error||'Request failed.');
  return result;
}
function notice(text,error=false){$('notice').textContent=text;$('notice').classList.toggle('error',error);}
function action(id,fn){$(id).addEventListener('click',async()=>{const el=$(id);el.disabled=true;try{await fn();}catch(e){notice(e.message,true);}finally{el.disabled=false;}});}
const titles={compose:['Create a post','Prepare media and write a caption with Gemini.'],inbox:['Instagram inbox','Read conversations and send replies.'],edit:['Edit a post','Revise a caption on a published post.'],drafts:['Saved drafts','Your private Supabase caption drafts.'],settings:['Settings','Configure your local connections.']};
document.querySelectorAll('[data-tab]').forEach(btn=>btn.addEventListener('click',()=>{
  const name=btn.dataset.tab;
  document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!==name);
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===btn));
  [$('title').textContent,$('subtitle').textContent]=titles[name];notice('');
}));
$('media').addEventListener('change',()=>{
  if(previewUrl) URL.revokeObjectURL(previewUrl);
  $('preview').replaceChildren();
  const file=$('media').files[0];if(!file)return;
  if(file.size>14*1024*1024){$('media').value='';notice('Media must be 14 MB or smaller.',true);return;}
  previewUrl=URL.createObjectURL(file);
  const el=document.createElement(file.type.startsWith('video/')?'video':'img');
  el.src=previewUrl;if(el.tagName==='VIDEO')el.controls=true;else el.alt='Selected product preview';
  $('preview').append(el);
});
async function getMedia(){
  const f=$('media').files[0];if(!f)throw new Error('Choose a media file first.');
  const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(f);});
  return {mime:f.type,data};
}
action('generate',async()=>{notice('Generating caption…');const r=await api('caption',{...await getMedia(),language:$('language').value,notes:$('notes').value});$('caption').value=r.caption.slice(0,2200);notice('Caption generated. Review before publishing.');});
action('publish',async()=>{const media=await getMedia();const caption=$('caption').value;if(!caption.trim())throw new Error('Enter a caption first.');if(!confirm('Publish this media and caption to your signed-in Instagram account?'))return;notice('Publishing. Check the Instagram browser if prompted.');const r=await api('publish',{...media,caption,confirm:true});notice(r.message);});
action('saveDraft',async()=>{await api('drafts',{caption:$('caption').value});notice('Caption saved to Supabase.');});
action('setKey',async()=>{await api('settings',{key:$('key').value});$('key').value='';notice('Gemini key set for this server session.');});
action('clearKey',async()=>{await api('settings',{clearKey:true});$('key').value='';$('auto').checked=false;notice('Key cleared and automatic replies stopped.');});
action('login',async()=>{try{notice('Opening Instagram…');const r=await api('login',{username:$('username').value,password:$('password').value});notice(r.message);}finally{$('password').value='';}});
action('browser',async()=>notice((await api('browser')).message));
$('auto').addEventListener('change',async()=>{const enabled=$('auto').checked;if(enabled&&!confirm('Enable automatic replies and send unread customer conversations to Gemini?')){$('auto').checked=false;return;}try{await api('auto',{enabled});notice(enabled?'Automatic replies enabled.':'Automatic replies stopped.');}catch(e){$('auto').checked=false;notice(e.message,true);}});
action('cloudLogin',async()=>{try{await api('cloud-login',{email:$('email').value,password:$('cloudPassword').value});notice('Signed in to Supabase.');}finally{$('cloudPassword').value='';}});
action('cloudLogout',async()=>{await api('cloud-logout');notice('Signed out of Supabase.');});
action('editSubmit',async()=>{if(!confirm('Update this Instagram post caption?'))return;notice((await api('edit',{url:$('postUrl').value,caption:$('editCaption').value})).message);});
action('revise',async()=>{const r=await api('revise',{caption:$('editCaption').value,notes:$('editNotes').value});$('editCaption').value=r.caption.slice(0,2200);notice('Revision ready for review.');});
function item(text,fn){const b=document.createElement('button');b.className='item';b.textContent=text;b.addEventListener('click',()=>fn().catch(e=>notice(e.message,true)));return b;}
action('refresh',async()=>{const r=await api('inbox');$('threads').replaceChildren();for(const t of r.threads){$('threads').append(item(t.name,async()=>{selectedThread=t.url;$('conversation').textContent=t.name;const v=await api('thread',{url:t.url});$('messages').replaceChildren();for(const m of v.messages){const el=document.createElement('div');el.className='bubble';el.textContent=m;$('messages').append(el);}}));}notice('Inbox refreshed.');});
action('send',async()=>{if(!selectedThread)throw new Error('Select a conversation first.');if(!confirm('Send this reply to the selected conversation?'))return;const message=$('reply').value;const r=await api('send',{url:selectedThread,message,confirm:true});$('reply').value='';notice(r.message);});
action('loadDrafts',async()=>{const r=await api('drafts');$('draftList').replaceChildren();for(const d of r.drafts){$('draftList').append(item(d.caption,async()=>{$('caption').value=d.caption;document.querySelector('[data-tab="compose"]').click();}));}});
api('status').then(s=>{$('auto').checked=s.auto;}).catch(e=>notice(e.message,true));
setInterval(()=>api('status').then(s=>{if(s.last && s.last.includes('paused')){ $('auto').checked=false;notice(s.last,true);}}).catch(()=>{}),30000);
