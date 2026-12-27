const $ = id => document.getElementById(id);
const messagesEl = $("messages"), promptEl = $("prompt"), welcomeEl = $("welcome");
const KEY = "nexora.conversations.v1";
const MEMORY_KEY = "nexora.personal-notes.v1";
const FOLDERS_KEY = "nexora.folders.v1";
let folders = readFolders();
function readFolders(){try{const v=JSON.parse(localStorage.getItem(FOLDERS_KEY)||'["General"]');return Array.isArray(v)&&v.length?v.filter(x=>typeof x==="string"&&x.trim()).slice(0,30):["General"]}catch{return["General"]}}
function saveFolders(){try{localStorage.setItem(FOLDERS_KEY,JSON.stringify(folders))}catch{toast("Could not save folders on this device.")}}
let webSearchEnabled = false, abortController = null;
let chats = readChats(), activeId = chats[0]?.id || null, pendingImage = null, pendingDocument = null, busy = false, recognition = null;
function readChats(){try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v.filter(x=>x&&x.id&&Array.isArray(x.messages)):[]}catch{return[]}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(chats.slice(0,35).map(c=>({...c,folder:c.folder||"General",messages:c.messages.slice(-50).map(m=>({role:m.role,text:m.text,at:m.at,sources:m.sources||[]}))}))))}catch{toast("Device storage is full. Some older chats may not be saved.")}}
function active(){return chats.find(c=>c.id===activeId)}
function ensureChat(text){if(!active()){const c={id:crypto.randomUUID?.()||String(Date.now()),title:text.slice(0,38),folder:$("historyFolderFilter")?.value&&$("historyFolderFilter").value!=="all"?$("historyFolderFilter").value:"General",messages:[],updatedAt:Date.now()};chats.unshift(c);activeId=c.id}return active()}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function format(s){
 const parts=String(s).split(/\x60{3}([\w-]*)\n([\s\S]*?)\x60{3}/g);
 return parts.map((part,i)=>{
  if(i%3===2)return "<pre class=\"code-block\"><code>"+escapeHtml(part)+"</code></pre>";
  if(i%3===1)return "";
  const lines=part.split(/\r?\n/);let out="",list="";
  const closeList=()=>{if(list){out+="</"+list+">";list=""}};
  for(const raw of lines){
   const line=raw.trimEnd();if(!line.trim()){closeList();continue}
   const heading=line.match(/^(#{1,3})\s+(.+)$/);
   const bullet=line.match(/^\s*[-*]\s+(.+)$/);
   const ordered=line.match(/^\s*\d+[.)]\s+(.+)$/);
   if(heading){closeList();const n=heading[1].length;out+="<h"+n+">"+formatInline(heading[2])+"</h"+n+">"}
   else if(bullet||ordered){const kind=bullet?"ul":"ol";if(list!==kind){closeList();list=kind;out+="<"+kind+">"}out+="<li>"+formatInline((bullet||ordered)[1])+"</li>"}
   else{closeList();out+="<p>"+formatInline(line)+"</p>"}
  }
  closeList();return out;
 }).join("");
}
function formatInline(s){return escapeHtml(s).replace(/\x60([^\x60]+)\x60/g,"<code>$1</code>").replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>")}
function toast(s){let n=$("toast");if(!n){n=document.createElement("div");n.id="toast";n.className="toast";document.body.append(n)}n.textContent=s;n.classList.add("visible");clearTimeout(toast.t);toast.t=setTimeout(()=>n.classList.remove("visible"),3200)}
function scrollDown(){$("chatArea").scrollTo({top:$("chatArea").scrollHeight,behavior:"smooth"})}
function drawHistory(){
 const list=$("historyList");if(!list)return;
 const filter=$("historySearch")?.value.trim().toLowerCase()||"";
 const folderFilter=$("historyFolderFilter")?.value||"all";
 const folderSelect=$("historyFolderFilter");
 if(folderSelect){const current=folderSelect.value;folderSelect.innerHTML='<option value="all">All folders</option>'+folders.map(f=>'<option value="'+escapeHtml(f)+'">'+escapeHtml(f)+'</option>').join("");folderSelect.value=folders.includes(current)?current:"all"}
 list.innerHTML="";
 const visible=chats.slice(0,35).filter(c=>(folderFilter==="all"||(c.folder||"General")===folderFilter)&&(!filter||(c.title||"").toLowerCase().includes(filter)||(c.messages||[]).some(m=>(m.text||"").toLowerCase().includes(filter))));
 visible.forEach(c=>{
  const entry=document.createElement("div");entry.className="history-entry";
  const b=document.createElement("button");b.className="history-item"+(c.id===activeId?" selected":"");b.textContent=c.title||"New chat";b.addEventListener("click",()=>{activeId=c.id;render();$("historyPanel").classList.remove("expanded");$("sidebar").classList.remove("open")});
  const folder=document.createElement("select");folder.className="history-folder-select";folder.setAttribute("aria-label","Move chat to folder");folders.forEach(name=>{const option=document.createElement("option");option.value=name;option.textContent=name;folder.append(option)});folder.value=folders.includes(c.folder)?c.folder:"General";folder.addEventListener("change",()=>{c.folder=folder.value;persist();drawHistory()});
  entry.append(b,folder);list.append(entry);
 });
 if(!visible.length){const empty=document.createElement("p");empty.className="history-empty";empty.textContent=filter?"No matching conversations.":"No conversations in this folder yet.";list.append(empty)}
}

function addMessage(role,text,imageData,documentName,sources=[]){const row=document.createElement("div");row.className="message "+(role==="user"?"user":"assistant");if(role==="user"){const b=document.createElement("div");b.className="bubble";if(imageData){const im=document.createElement("img");im.src=imageData;im.alt="Attached image";b.append(im)}if(documentName){const file=document.createElement("div");file.className="file-chip";file.textContent="▤ "+documentName;b.append(file)}const span=document.createElement("span");span.innerHTML=format(text);b.append(span);row.append(b)}else{const mark=document.createElement("div");mark.className="message-mark";mark.textContent="N";const b=document.createElement("div");b.className="bubble";b.innerHTML=format(text);row.append(mark,b);if(Array.isArray(sources)&&sources.length){const sourceBox=document.createElement("div");sourceBox.className="source-links";const label=document.createElement("span");label.textContent="Sources";sourceBox.append(label);sources.forEach(source=>{if(!source||!/^https:\/\//i.test(source.url||""))return;const link=document.createElement("a");link.href=source.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=source.title||"Open source";sourceBox.append(link)});row.append(sourceBox)}if(text&&text!=="Thinking…"){const actions=document.createElement("div");actions.className="message-actions";const listen=document.createElement("button");listen.type="button";listen.textContent="▶ Listen";listen.addEventListener("click",()=>speak(text));const copy=document.createElement("button");copy.type="button";copy.textContent="▢ Copy";copy.addEventListener("click",()=>copyText(text));actions.append(listen,copy);row.append(actions)}}messagesEl.append(row);welcomeEl.style.display="none";return row}
function render(){messagesEl.innerHTML="";const c=active();if(!c||!c.messages.length)welcomeEl.style.display="";else{welcomeEl.style.display="none";c.messages.forEach(m=>addMessage(m.role,m.text,null,null,m.sources||[]))}drawHistory();scrollDown()}
function setBusy(v){busy=v;$("sendBtn").disabled=false;$("sendBtn").textContent=v?"■":"↑";$("sendBtn").setAttribute("aria-label",v?"Stop generating":"Send message");$("sendBtn").classList.toggle("stop",v)}
function speak(text){if(!("speechSynthesis"in window))return toast("Spoken responses aren't supported in this browser.");speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text.replace(/[*#`]/g,""));u.rate=1;speechSynthesis.speak(u)}

async function copyText(text){try{await navigator.clipboard.writeText(text);toast("Copied to clipboard.")}catch{const box=document.createElement("textarea");box.value=text;document.body.append(box);box.select();try{document.execCommand("copy");toast("Copied to clipboard.")}catch{toast("Copy isn't available in this browser.")}box.remove()}}
function exportChat(){const c=active();if(!c||!c.messages.length)return toast("There is no conversation to export yet.");const body=c.messages.map(m=>(m.role==="user"?"You":"NEXORA")+":\n"+m.text).join("\n\n");const blob=new Blob([c.title+"\n\n"+body],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(c.title||"nexora-chat").replace(/[^a-z0-9-_]+/gi,"-").slice(0,48)+".txt";document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);toast("Chat exported.")}

function newChat(){activeId=null;messagesEl.innerHTML="";welcomeEl.style.display="";pendingImage=null;$("attachmentPreview").hidden=true;$("imageInput").value="";promptEl.value="";drawHistory();promptEl.focus()}
function closeSidebar(){$("sidebar").classList.remove("open")}
$("newChat").addEventListener("click",newChat);
$("exportBtn").addEventListener("click",exportChat);
$("sendBtn").addEventListener("click",()=>{if(busy&&abortController)abortController.abort()});
$("searchBtn").addEventListener("click",()=>{webSearchEnabled=!webSearchEnabled;$("searchBtn").classList.toggle("enabled",webSearchEnabled);$("searchBtn").setAttribute("aria-pressed",String(webSearchEnabled));toast(webSearchEnabled?"Web search is on for your next messages.":"Web search is off.")});
$("memoryBtn").addEventListener("click",()=>{const current=localStorage.getItem(MEMORY_KEY)||"";const next=window.prompt("Saved personal notes (stored only in this browser on this device):",current);if(next===null)return;try{if(next.trim())localStorage.setItem(MEMORY_KEY,next.trim().slice(0,4000));else localStorage.removeItem(MEMORY_KEY);toast(next.trim()?"Personal notes saved on this device.":"Personal notes cleared.")}catch{toast("Could not save notes on this device.")}});
$("clearBtn").addEventListener("click",()=>{if(activeId)chats=chats.filter(c=>c.id!==activeId);persist();newChat()});
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("historyNav").addEventListener("click",()=>{$("historyPanel").classList.toggle("expanded");drawHistory()});
$("historySearch").addEventListener("input",drawHistory);
$("historyFolderFilter").addEventListener("change",drawHistory);
$("addFolderBtn").addEventListener("click",()=>{const name=window.prompt("Name your new folder:");if(name===null)return;const clean=name.trim().slice(0,32);if(!clean)return;if(folders.some(x=>x.toLowerCase()===clean.toLowerCase()))return toast("That folder already exists.");if(folders.length>=30)return toast("You have reached the folder limit.");folders.push(clean);saveFolders();$("historyFolderFilter").value=clean;drawHistory();toast("Folder created on this device.")});

$("closeHistory").addEventListener("click",()=>$("historyPanel").classList.remove("expanded"));
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>{promptEl.value=b.dataset.prompt||"";promptEl.focus()}));
promptEl.addEventListener("input",()=>{promptEl.style.height="auto";promptEl.style.height=Math.min(promptEl.scrollHeight,150)+"px"});
$("imageInput").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;const isPdf=f.type==="application/pdf"||f.name.toLowerCase().endsWith(".pdf");if(!isPdf&&!["image/jpeg","image/png","image/webp"].includes(f.type))return toast("Choose a JPG, PNG, WEBP image or PDF.");if(f.size>5*1024*1024)return toast("Please choose a file under 5 MB.");try{const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});const data=String(url).split(",")[1];if(isPdf){pendingImage=null;pendingDocument={name:f.name,data}}else{pendingDocument=null;pendingImage={mimeType:f.type,data,preview:url}}$("attachmentPreview").hidden=false;$("attachmentPreview").innerHTML=(isPdf?"PDF ready: ":"Image ready: ")+escapeHtml(f.name)+' <button type="button" id="removeImage">Remove</button>';$("removeImage").onclick=()=>{pendingImage=null;pendingDocument=null;$("attachmentPreview").hidden=true;$("imageInput").value=""}}catch{toast("Could not read that file.")}});
$("chatForm").addEventListener("submit",async e=>{e.preventDefault();const text=promptEl.value.trim();if((!text&&!pendingImage&&!pendingDocument)||busy)return;const img=pendingImage,doc=pendingDocument,body=text||(doc?"Please read this PDF and help me understand it.":"Please describe this image."),c=ensureChat(body);if(!c.messages.length)c.title=body.slice(0,38);c.messages.push({role:"user",text:body,at:Date.now()});c.updatedAt=Date.now();addMessage("user",body,img?.preview,doc?.name);persist();drawHistory();const payload=c.messages.slice(-20).map(m=>({role:m.role,text:m.text}));if(img)payload[payload.length-1].image={mimeType:img.mimeType,data:img.data};if(doc)payload[payload.length-1].document={mimeType:"application/pdf",data:doc.data};promptEl.value="";promptEl.style.height="auto";pendingImage=null;pendingDocument=null;$("attachmentPreview").hidden=true;$("imageInput").value="";const thinking=addMessage("model","Thinking…");thinking.querySelector(".bubble").classList.add("typing");setBusy(true);try{abortController=new AbortController();let answer="";const res=await fetch("/api/chat-stream",{method:"POST",headers:{"Content-Type":"application/json"},signal:abortController.signal,body:JSON.stringify({messages:payload,search:webSearchEnabled,memory:localStorage.getItem(MEMORY_KEY)||"",mode:$("modeSelect")?.value||"balanced"})});if(!res.ok){const err=await res.json().catch(()=>({}));throw new Error(err.error||"Unable to get a response.")}if(!res.body)throw new Error("Streaming isn't supported by this browser. Please update Chrome.");const reader=res.body.getReader();const decoder=new TextDecoder();let buffer="",sources=[];const bubble=thinking.querySelector(".bubble");while(true){const part=await reader.read();if(part.done)break;buffer+=decoder.decode(part.value,{stream:true});const lines=buffer.split(/\r?\n/);buffer=lines.pop()||"";for(const line of lines){if(!line.startsWith("data:"))continue;let event;try{event=JSON.parse(line.slice(5).trim())}catch{continue}if(event.error)throw new Error(event.error);if(event.text){answer+=event.text;bubble.innerHTML=format(answer);scrollDown()}if(event.done&&Array.isArray(event.sources))sources=event.sources}}if(!answer)throw new Error("The AI returned an empty response. Please try again.");bubble.innerHTML=format(answer);bubble.classList.remove("typing");const actions=document.createElement("div");actions.className="message-actions";const listen=document.createElement("button");listen.type="button";listen.textContent="▶ Listen";listen.onclick=()=>speak(answer);const copy=document.createElement("button");copy.type="button";copy.textContent="▢ Copy";copy.onclick=()=>copyText(answer);actions.append(listen,copy);thinking.append(actions);if(sources.length){const sourceBox=document.createElement("div");sourceBox.className="source-links";const label=document.createElement("span");label.textContent="Sources";sourceBox.append(label);sources.forEach(source=>{if(!source||!/^https:\/\//i.test(source.url||""))return;const link=document.createElement("a");link.href=source.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=source.title||"Open source";sourceBox.append(link)});thinking.append(sourceBox)}c.messages.push({role:"model",text:answer,at:Date.now(),sources});c.updatedAt=Date.now();persist()}catch(err){const bubble=thinking.querySelector(".bubble");bubble.classList.remove("typing");if(err.name==="AbortError"){if(answer){bubble.innerHTML=format(answer)+"<p><em>Generation stopped.</em></p>";c.messages.push({role:"model",text:answer,at:Date.now(),sources:[]});persist()}else bubble.textContent="Generation stopped."}else bubble.textContent="Sorry — "+err.message}finally{abortController=null;setBusy(false);promptEl.focus();scrollDown()}});
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
$("micBtn").addEventListener("click",()=>{if(!SR)return toast("Voice input isn't supported here. Try a recent version of Safari or Chrome.");if(recognition){recognition.stop();recognition=null;$("micBtn").classList.remove("recording");return}recognition=new SR();recognition.lang=navigator.language||"en-US";recognition.interimResults=true;recognition.onresult=e=>{promptEl.value=Array.from(e.results).map(x=>x[0].transcript).join("");promptEl.dispatchEvent(new Event("input"))};recognition.onerror=()=>toast("Microphone permission may be needed.");recognition.onend=()=>{recognition=null;$("micBtn").classList.remove("recording")};try{recognition.start();$("micBtn").classList.add("recording")}catch{toast("Microphone is unavailable.")}});
render();
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
