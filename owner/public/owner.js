'use strict';
const $=id=>document.getElementById(id), frame=$('page');
let selecting=false, selected=null, page=null, revision=null, version=0, history=[], generation=0;
function status(msg){$('status').textContent=msg;}
async function api(path,body){
  const res=await fetch('/api/'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();if(!res.ok)throw Error(data.error||'Request refused');return data;
}
async function start(){
  const s=await api('status');
  $('auth').hidden=s.authenticated;$('studio').hidden=!s.authenticated;$('logout').hidden=!s.authenticated;
  $('enroll').hidden=s.enrolled;$('login').hidden=!s.enrolled;$('auth-note').textContent=s.enrolled?'Use the registered owner passkey.':'Initial enrollment requires the private bootstrap secret.';
  if(s.authenticated){const w=await api('workspace');if(w.terminalUrl){$('terminal').href=w.terminalUrl;$('terminal').hidden=false;$('terminal-note').hidden=true;}frame.src='/index.html';}
}
async function authenticate(enroll,secret){
  if(!window.PublicKeyCredential?.parseCreationOptionsFromJSON||!PublicKeyCredential.parseRequestOptionsFromJSON)throw Error('Use a browser with modern passkey support.');
  const prefix=enroll?'enroll':'login';
  const opts=await api(prefix+'/options',enroll?{secret}:{});
  const credential=await (enroll?navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(opts)}):navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(opts)}));
  await api(prefix+'/verify',credential.toJSON());await start();
}
$('enroll').addEventListener('submit',e=>{e.preventDefault();const secret=$('secret').value;$('secret').value='';authenticate(true,secret).catch(e=>status(e.message));});
$('login').onclick=()=>authenticate(false).catch(e=>status(e.message));
$('logout').onclick=async()=>{await api('logout',{});location.reload();};
$('home').onclick=()=>frame.src='/index.html';
$('select').onclick=()=>{selecting=!selecting;$('select').setAttribute('aria-pressed',String(selecting));};
function pathOf(el,doc){const path=[];while(el!==doc.body){if(!el.parentElement)throw Error('Not a body element');path.unshift([...el.parentElement.children].indexOf(el));el=el.parentElement;}return path;}
function locate(doc,path){let el=doc.body;for(const i of path){el=el?.children[i];}return el;}
function baseline(el){return (el.textContent||'').trim().slice(0,8000);}
function editable(el){return el.children.length===0&&!['SCRIPT','STYLE','INPUT','TEXTAREA','SELECT','OPTION','CANVAS','SVG','VIDEO','AUDIO','IFRAME'].includes(el.tagName.toUpperCase());}
function showHistory(){
  const list=$('history');list.replaceChildren();
  for(const row of [...history].reverse()){const li=document.createElement('li');li.textContent=row.at+' · '+row.mode+' · '+(row.revision===revision?'current source':'stale source')+' · '+row.text;list.append(li);}
}
function overlay(doc){
  // Only apply the latest edit for each distinct element, against the untouched source.
  const latest=new Map();for(const row of history)if(row.revision===revision&&row.mode==='text')latest.set(JSON.stringify(row.path),row);
  for(const row of latest.values()){const el=locate(doc,row.path);if(el&&editable(el)&&baseline(el)===row.original){el.dataset.ownerOriginal=row.original;el.textContent=row.text;el.title='Private owner overlay; source unchanged';el.style.outline='1px dashed #337b4e';}}
}
frame.addEventListener('load',async()=>{
  const serial=++generation;selected=null;$('edit').hidden=true;$('picked').textContent='';history=[];revision=null;
  try{
    const doc=frame.contentDocument;const url=new URL(frame.contentWindow.location.href);
    if(url.origin!==location.origin)throw Error('External content cannot be edited.');
    page=url.pathname==='/'?'/index.html':url.pathname;
    const result=await api('edits?page='+encodeURIComponent(page));if(serial!==generation)return;
    revision=result.revision;version=result.version;history=result.edits;overlay(doc);showHistory();
    doc.addEventListener('click',e=>{
      if(!selecting)return;const el=e.target;if(!(el instanceof frame.contentWindow.Element)||el===doc.body)return;
      e.preventDefault();e.stopImmediatePropagation();
      selected={path:pathOf(el,doc),original:el.dataset.ownerOriginal??baseline(el),text:baseline(el),canText:editable(el)};
      $('picked').textContent=el.tagName.toLowerCase()+' · '+selected.original.slice(0,180);$('edit').hidden=false;
      $('mode').value=selected.canText?'text':'annotation';$('mode').options[1].disabled=!selected.canText;$('text').value=selected.canText?selected.text:'';
    },true);
    doc.addEventListener('click',e=>{const a=e.target.closest?.('a');if(a&&a.origin!==location.origin){e.preventDefault();status('External link: open it from the public site.');}},true);
  }catch(e){status(e.message);}
});
$('edit').addEventListener('submit',async e=>{
  e.preventDefault();if(!selected||!revision)return;
  try{
    const result=await api('edits',{page,revision,path:selected.path,original:selected.original,text:$('text').value,mode:$('mode').value,version});
    version=result.version;history.push(result.entry);showHistory();
    status('Private revision saved. Source and public site unchanged.');frame.contentWindow.location.reload();
  }catch(e){status(e.message);}
});
start().catch(e=>status(e.message));
