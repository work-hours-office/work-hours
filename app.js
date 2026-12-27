'use strict';
const M=HoursModel,$=id=>document.getElementById(id),KEY='work-hours-web/1/snapshot';
let records=[],settings={...M.defaults},stored=null,blocked=false,editing=null,lastSaved=null,selected=new Set();
function say(msg,error=false){$('message').textContent=msg;$('message').className=msg?'alert'+(error?' error':''):''}
try{stored=localStorage.getItem(KEY);if(stored){let s=M.decode(stored);records=s.records;settings=s.settings??settings}}catch(e){blocked=true;say('לא ניתן לקרוא את הנתונים המקומיים. לא נדרוס אותם.',true)}
function persist(r=records,s=settings){try{if(blocked||localStorage.getItem(KEY)!==stored)throw Error('הנתונים השתנו בחלון אחר. יש לרענן לפני שמירה.');let raw=M.encode(r,s);localStorage.setItem(KEY,raw);stored=raw;records=r;settings=s;clearBackup();$('local-status').textContent='✓ נשמר במכשיר';return true}catch(e){say('השמירה נכשלה: '+(e.message||'אין מקום פנוי'),true);return false}}
function el(tag,text,cls){let t=document.createElement(tag);if(text!==undefined)t.textContent=text;if(cls)t.className=cls;return t}
function button(text,fn,cls='secondary'){let b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
function show(tab){for(const v of document.querySelectorAll('.view'))v.hidden=v.id!==tab;for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));if(tab==='history')historyView();if(tab==='settings')loadSettings();window.scrollTo(0,0)}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>show(b.dataset.tab);
for(const [v,t] of Object.entries(M.kinds)){let o=el('option',t);o.value=v;$('kind').append(o)}
function identity(){return M.validName(settings.first_name)&&M.validName(settings.last_name)}
function who(){return settings.first_name+' '+settings.last_name}
function identityLabel(){$('identity-label').textContent=identity()?who():'הגדירו שם ומייל בהגדרות לפני שליחת דיווח'}
function current(id=editing??crypto.randomUUID()){let k=$('kind').value,w=M.isWork(k),second=w&&$('second').checked;return {id,date:$('date').value,start:w?M.parseTime($('start').value):-1,end:w?M.parseTime($('end').value):-1,overnight:w&&$('overnight').checked,kind:k,custom:k==='other'?$('custom').value.trim():'',notes:$('notes').value.trim(),start2:second?M.parseTime($('start2').value):-1,end2:second?M.parseTime($('end2').value):-1,overnight2:second&&$('overnight2').checked}}
function refresh(){let k=$('kind').value,w=M.isWork(k);$('work-fields').hidden=!w;$('custom-label').hidden=k!=='other';$('second-fields').hidden=!$('second').checked;$('start').required=w;$('end').required=w;$('start2').required=w&&$('second').checked;$('end2').required=w&&$('second').checked;let n=M.recordMinutes(current());$('duration').textContent=n<0?'בדקו את השעות והחפיפה':w?'סה״כ שעות: '+M.duration(n):'ללא שעות עבודה';$('save').disabled=n<0;$('email').disabled=n<0}
function reset(date=M.localDate()){editing=null;$('entry-form').reset();$('date').value=date;$('kind').value='work_home';$('start').value='08:00';$('end').value='16:24';$('start2').value='17:00';$('end2').value='19:00';$('entry-title').textContent='דיווח חדש';$('save').textContent='שמור דיווח';refresh()}
function fill(r){editing=r.id;$('date').value=r.date;$('kind').value=r.kind;$('custom').value=r.custom;$('notes').value=r.notes;$('start').value=r.start>=0?M.fmt(r.start):'08:00';$('end').value=r.end>=0?M.fmt(r.end):'16:24';$('overnight').checked=r.overnight;$('second').checked=r.start2>=0;$('start2').value=r.start2>=0?M.fmt(r.start2):'17:00';$('end2').value=r.end2>=0?M.fmt(r.end2):'19:00';$('overnight2').checked=r.overnight2;$('entry-title').textContent='עריכת דיווח';$('save').textContent='שמור שינויים';show('entry');refresh()}
$('entry-form').addEventListener('input',refresh);
$('kind').onchange=()=>{if(!editing&&M.isWork($('kind').value)){$('start').value='08:00';$('end').value=$('kind').value==='holiday_eve'?'15:00':'16:24'}refresh()};
$('parse').onclick=()=>{let p=M.parsePair($('quick').value);if(!p){say('הקלידו טווח כמו 08:00 עד 16:24',true);return}$('start').value=M.fmt(p[0]);$('end').value=M.fmt(p[1]);$('overnight').checked=p[1]<p[0];refresh();say('השעות נקלטו. אשרו ושמרו.')};
$('new').onclick=()=>{reset();say('')};
function saveEntry(){try{let r=M.validateRecord(current());let old=records.find(a=>a.id===r.id);let duplicate=records.find(a=>a.id!==r.id&&a.date===r.date&&a.kind===r.kind&&a.start===r.start&&a.end===r.end&&a.overnight===r.overnight&&a.start2===r.start2&&a.end2===r.end2&&a.overnight2===r.overnight2&&a.custom===r.custom&&a.notes===r.notes);if(duplicate){say('דיווח זה כבר קיים. לא נוצרה כפילות.');lastSaved=duplicate;$('email-last').hidden=false;return duplicate}
 const wasEditing=!!editing;let next=old?records.map(a=>a.id===r.id?r:a):[...records,r];if(!persist(next))return null;lastSaved=r;reset();$('email-last').hidden=false;$('last-saved').textContent='הדיווח האחרון נשמר: '+M.hebrewDate(r.date)+' · '+M.duration(M.recordMinutes(r));say(wasEditing?'השינויים נשמרו.':'הדיווח נשמר.');return r}catch(e){say(e.message,true);return null}}
$('entry-form').onsubmit=e=>{e.preventDefault();saveEntry()};
function canMail(){if(!identity()||!settings.email){say('יש להגדיר שם מלא וכתובת דיווח בהגדרות.',true);show('settings');return false}return true}
function mail(sub,body){let enc=encodeURIComponent;location.href='mailto:'+enc(settings.email)+'?subject='+enc(sub)+'&body='+enc(body)+(settings.email_cc?'&cc='+enc(settings.email_cc):'')}
function sendRecord(r){if(canMail())mail(M.subject(settings,r),M.body(settings,r))}
$('email').onclick=()=>{if(!canMail())return;let r=saveEntry();if(r)sendRecord(r)};
$('email-last').onclick=()=>{if(lastSaved){let currentRecord=records.find(r=>r.id===lastSaved.id);if(currentRecord)sendRecord(currentRecord);else say('הרשומה נמחקה.',true)}};
function filtered(){const m=$('filter-month').value;return records.filter(r=>r.date.startsWith(m)).sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start)}
function historyView(){let a=filtered();$('count').textContent=a.length;$('sum').textContent=M.duration(a.reduce((n,r)=>n+M.recordMinutes(r),0));let list=$('record-list');list.replaceChildren();selected=new Set([...selected].filter(id=>a.some(r=>r.id===id)));if(!a.length)list.append(el('p','אין רשומות בחודש שנבחר.','muted'));
 for(const r of [...a].reverse()){let row=el('div',undefined,'record'),title=el('div',undefined,'record-title'),c=document.createElement('input');c.type='checkbox';c.checked=selected.has(r.id);c.setAttribute('aria-label','בחר '+M.hebrewDate(r.date));c.onchange=()=>{c.checked?selected.add(r.id):selected.delete(r.id);$('delete-selected').disabled=!selected.size;$('delete-selected').textContent='מחק נבחרים ('+selected.size+')'};title.append(el('h3',M.hebrewDate(r.date)+' · '+M.label(r)),c);row.append(title);let detail=M.isWork(r.kind)?M.range(r.start,r.end,r.overnight)+(r.start2>=0?' / '+M.range(r.start2,r.end2,r.overnight2):'')+' · '+M.duration(M.recordMinutes(r)):'ללא שעות';row.append(el('p',detail));if(r.notes)row.append(el('p',r.notes,'muted'));let act=el('div',undefined,'actions');act.append(button('עריכה',()=>fill(r)),button('דווח למייל',()=>sendRecord(r),'blue'));row.append(act);list.append(row)}
 $('delete-selected').disabled=!selected.size;$('delete-selected').textContent=selected.size?'מחק נבחרים ('+selected.size+')':'מחק נבחרים'}
$('filter-month').value=M.localDate().slice(0,7);$('filter-month').onchange=()=>{selected.clear();historyView()};
$('delete-selected').onclick=()=>{if(selected.size&&confirm('למחוק '+selected.size+' רשומות?')){if(persist(records.filter(r=>!selected.has(r.id)))){selected.clear();historyView();say('הרשומות נמחקו.')}}};
function monthText(){let a=filtered();return a.map(r=>M.hebrewDate(r.date)+' · '+M.label(r)+' · '+(M.isWork(r.kind)?M.range(r.start,r.end,r.overnight)+(r.start2>=0?' / '+M.range(r.start2,r.end2,r.overnight2):'')+' · '+M.duration(M.recordMinutes(r)):'ללא שעות')+(r.notes?' · '+r.notes:'')).join('\n')+'\n\nסה״כ שעות עבודה: '+M.duration(a.reduce((n,r)=>n+M.recordMinutes(r),0))}
$('monthly-email').onclick=()=>{if(canMail()){if(!filtered().length){say('אין רשומות בחודש הזה.',true);return}mail(who()+' - דוח שעות '+$('filter-month').value,monthText())}};
function loadSettings(){for(const k of ['first_name','last_name','email_cc','reminder_gap','reminder_count'])$(k).value=settings[k];$('email-address').value=settings.email;$('reminder_start').value=M.fmt(settings.reminder_start);for(const k of ['reminder_enabled','reminder_full'])$(k).checked=settings[k];[...$('days').querySelectorAll('input')].forEach((e,i)=>e.checked=!!(settings.reminder_days&(1<<i)))}
for(let i=0;i<7;i++){let l=el('label'),c=document.createElement('input');c.type='checkbox';l.append(c,document.createTextNode(['א','ב','ג','ד','ה','ו','ש'][i]));$('days').append(l)}
$('settings-form').onsubmit=e=>{e.preventDefault();try{let s={...settings};for(let k of ['first_name','last_name','email_cc'])s[k]=$(k).value.trim();s.email=$('email-address').value.trim();for(let k of ['reminder_enabled','reminder_full'])s[k]=$(k).checked;s.reminder_setup=true;s.reminder_start=M.parseTime($('reminder_start').value);s.reminder_gap=Number($('reminder_gap').value);s.reminder_count=Number($('reminder_count').value);s.reminder_days=[...$('days').querySelectorAll('input')].reduce((n,c,i)=>n+(c.checked?1<<i:0),0);s=M.validateSettings(s);if(persist(records,s)){identityLabel();say('ההגדרות נשמרו.')}}catch(e){say(e.message,true)}};
function downloadFile(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function shareFile(blob,name,title,downloadOnly=false){
 if(!downloadOnly){
  try{
   const file=new File([blob],name,{type:blob.type});
   if(navigator.share && navigator.canShare?.({files:[file]})){
    await navigator.share({files:[file],title});
    return 'shared';
   }
  }catch(e){if(e.name==='AbortError')return 'cancelled'}
 }
 downloadFile(blob,name);
 return 'download';
}
const backupAddress=$('backup-address'),rememberBackup=$('remember-backup'),addressKey='work-hours/backup-address';
let prepared=null;
try{
 rememberBackup.checked=localStorage.getItem(addressKey+'/remember')!=='no';
 if(rememberBackup.checked)backupAddress.value=localStorage.getItem(addressKey)||'';
}catch{}
function recipient(){
 const s=backupAddress.value.trim();
 return s&&backupAddress.validity.valid&&M.validEmail(s)&&!/[?#&,;%]/.test(s)?s:'';
}
function saveAddress(){
 const address=recipient();
 try{
  if(rememberBackup.checked&&address)localStorage.setItem(addressKey,address);
  else localStorage.removeItem(addressKey);
  localStorage.setItem(addressKey+'/remember',rememberBackup.checked?'yes':'no');
  $('address-status').textContent=!address?(backupAddress.value?'הזינו כתובת אחת תקינה.':'אפשר להזין כתובת פרטית לגיבוי.'):rememberBackup.checked?'כתובת הגיבוי נשמרה במכשיר.':'הכתובת תשמש הפעם בלבד.';
 }catch{$('address-status').textContent='לא ניתן לזכור את הכתובת במכשיר.'}
}
backupAddress.onchange=saveAddress;
rememberBackup.onchange=saveAddress;
backupAddress.oninput=()=>{$('address-status').textContent='';};
const offer=$('backup-offer'),backupStatus=$('backup-status'),retryShare=$('retry-share');
function closeOffer(){
 if(offer.open)offer.close();
}
function clearBackup(){
 closeOffer();prepared=null;shareButton.disabled=false;retryShare.hidden=true;backupStatus.textContent='';
}
async function readMail(text){
 if(!text.includes('WH2-START'))return decodeMail(text);
 if(text.length>100000||text.split('WH2-START').length!==2)throw Error();
 const m=text.match(/WH2-START([\s\S]*?)WH2-END/);
 if(!m)throw Error();
 const data=m[1].replace(/[\s>\u200e\u200f]/g,'').replaceAll('-','+').replaceAll('_','/');
 if(data.length>2048)throw Error();
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const chunks=[];let size=0;
 while(true){
  const {done,value}=await reader.read();if(done)break;
  size+=value.length;if(size>2097152){await reader.cancel();throw Error()}
  chunks.push(value);
 }
 return new TextDecoder('utf-8',{fatal:true}).decode(await new Blob(chunks).arrayBuffer());
}
function canShareFile(file){
 if(typeof navigator.share!=='function')return false;
 if(typeof navigator.canShare!=='function')return true;
 try{return navigator.canShare({files:[file]})}catch{return false}
}
function makeBackupFile(raw){
 const now=new Date();
 const stem='work-hours-'+M.localDate(now)+'-'+now.toTimeString().slice(0,8).replaceAll(':','');
 // Android Chrome can report JSON support in canShare() and still block share().
 // A plain text file carries exactly the same JSON and imports through the same decoder.
 const txt=new File([raw],stem+'.txt',{type:'text/plain'});
 if(canShareFile(txt))return txt;
 return new File([raw],stem+'.json',{type:'application/json'});
}
const shareButton=$('export'),dismiss=$('skip-mail');
function sharePrompt(title,info,action,exit){
 $('share-heading').textContent=title;
 $('share-info').textContent=info;
 shareButton.hidden=!action;
 shareButton.textContent=action;
 dismiss.textContent=exit;
}
function declineShare(){
 clearBackup();
 backupStatus.textContent='הקובץ לא שותף מהיומן. בדקו את תיקיית ההורדות.';
}
function shareProblem(title,info,retry){
 sharePrompt(title,info,retry?'נסו שוב':'','סגור');
 if(!offer.open){
  backupStatus.textContent=title+' '+info;
  retryShare.hidden=!retry;
 }
}
const manualShare='פתחו את ״הורדות״, בחרו את הקובץ ולחצו על ״שיתוף״.';
async function shareBackup(){
 const file=prepared;
 if(!file||blocked||shareButton.disabled)return;
 retryShare.hidden=true;
 if(!canShareFile(file)){shareProblem('השיתוף לא זמין בדפדפן הזה',manualShare,false);return}
 shareButton.disabled=true;
 sharePrompt('פותחים את תפריט השיתוף…','בחרו אפליקציה ונמען בתפריט של הטלפון.','','סגור');
 const slow=setTimeout(()=>{
  if(prepared===file)shareProblem('תפריט השיתוף לא נפתח?',manualShare,false);
 },8000);
 try{
  // Call Web Share in the tap handler, before any asynchronous work.
  await navigator.share({files:[file]});
  if(prepared===file){
   clearBackup();
   backupStatus.textContent='בדקו באפליקציה שבחרתם שהשיתוף הושלם.';
  }
 }catch(error){
  if(prepared!==file)return;
  if(error?.name==='AbortError'){
   shareProblem('השיתוף בוטל','אפשר לנסות שוב עם אותו קובץ.',true);
  }else{
   shareProblem('לא הצלחנו לפתוח את השיתוף',manualShare,true);
  }
 }finally{
  clearTimeout(slow);
  if(prepared===file)shareButton.disabled=false;
 }
}
$('download-backup').onclick=()=>{
 clearBackup();
 let raw;
 try{raw=getBackup()}catch(e){backupStatus.textContent=e.message;return}
 try{
  const file=makeBackupFile(raw);
  downloadFile(file,file.name);
  prepared=file;
  $('backup-name').textContent=file.name;
 }catch{backupStatus.textContent='לא הצלחנו להכין את קובץ הגיבוי.';return}
 sharePrompt('לשתף את קובץ הגיבוי?','בחרו באיזו אפליקציה לשלוח ולמי.','כן','לא');
 if(typeof offer.showModal==='function')offer.showModal();
 else if(confirm('לשתף את קובץ הגיבוי?'))shareBackup();
 else declineShare();
};
offer.oncancel=event=>{event.preventDefault();declineShare()};
dismiss.onclick=declineShare;
shareButton.onclick=shareBackup;
retryShare.onclick=shareBackup;
function getBackup(){
 if(blocked||localStorage.getItem(KEY)!==stored)throw Error('רעננו את היומן ובדקו את הנתונים לפני גיבוי.');
 if(!records.length&&!stored)throw Error('שמרו תחילה דיווח או הגדרות.');
 return M.encode(records,settings);
}
function decodeMail(text){
 if(text.length>4000000||text.split('WH-START').length!==2)throw Error();
 const match=text.match(/WH-START([\s\S]*?)WH-END/);
 if(!match)throw Error();
 const binary=atob(match[1].replace(/[\s>\u200e\u200f]/g,''));
 if(binary.length>2097152)throw Error();
 return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));
}
$('read-backup').onclick=async()=>{
 const status=$('paste-status');
 try{
  if(restoreSnapshot(await readMail($('backup-paste').value))){
   $('backup-paste').value='';status.textContent=$('message').textContent;
  }else status.textContent='השחזור לא הושלם.';
 }catch{status.textContent='הגיבוי לא תקין. העתיקו גיבוי אחד בשלמותו כולל שורות ההתחלה והסיום.'}
};
$('restore').onclick=()=>$('import-file').click();
function restoreSnapshot(raw){let x=M.decode(raw),m=M.merge(records,x.records);if(!confirm('גיבוי מכיל '+x.records.length+' רשומות: '+m.added+' חדשות, '+m.duplicates+' זהות, '+m.conflicts+' התנגשויות. רשומות קיימות לא יידרסו. לשחזר?'))return false;const s=x.settings&&confirm('לשחזר גם את השם, המיילים והגדרות התזכורות?')?x.settings:settings;if(!persist(m.records,s))return false;identityLabel();loadSettings();historyView();say('שוחזרו '+m.added+' רשומות; '+m.conflicts+' התנגשויות נשמרו ללא דריסה.');return true}
$('import-file').onchange=async()=>{const f=$('import-file').files[0];$('import-file').value='';if(!f)return;try{if(f.size>2*1024*1024)throw Error('קובץ גדול מדי');restoreSnapshot(await f.text())}catch(e){say('השחזור לא בוצע: '+e.message,true)}};
function pdfFromPages(pages){const enc=new TextEncoder(),parts=[],offsets=[0],push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);pos+=b.length};let pos=0;push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');function obj(n,a,b){offsets[n]=pos;push(n+' 0 obj\n'+a);if(b){push('\nstream\n');push(b);push('\nendstream')}push('\nendobj\n')}
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 pages.forEach((p,i)=>{const n=3+i*3,img=n+1,content=n+2;obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+img+' 0 R >> >> /Contents '+content+' 0 R >>');obj(img,'<< /Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.bytes.length+' >>',p.bytes);const c=enc.encode('q 595 0 0 842 0 0 cm /Im0 Do Q');obj(content,'<< /Length '+c.length+' >>',c)});
 let x=pos;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n');return new Blob(parts,{type:'application/pdf'})}
function reportPages(){let a=filtered(),pages=[],size=14;for(let first=0;first<a.length;first+=size){let canvas=document.createElement('canvas');canvas.width=1190;canvas.height=1684;let c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,1190,1684);c.direction='rtl';c.textAlign='right';c.fillStyle='#126b77';c.font='bold 54px Arial';c.fillText('דוח שעות עבודה',1110,100);c.font='36px Arial';c.fillStyle='#16343e';c.fillText(who()+' · '+$('filter-month').value,1110,155);let y=220;c.font='bold 27px Arial';c.fillText('תאריך וסוג יום',1110,y);c.fillText('שעות עבודה',640,y);c.fillText('סה״כ',180,y);y+=35;
 for(let i=first;i<Math.min(first+size,a.length);i++){let r=a[i];c.fillStyle=i%2?'#f0f6f6':'#fff';c.fillRect(65,y-23,1060,82);c.fillStyle='#16343e';c.font='26px Arial';c.direction='rtl';c.textAlign='right';c.fillText(r.date.split('-').reverse().join('/')+' · '+M.label(r),1110,y,455);c.direction='ltr';c.textAlign='left';c.fillText(M.isWork(r.kind)?M.range(r.start,r.end,r.overnight).replace(' (יום הבא)',' +1'):'—',420,y,240);if(r.start2>=0)c.fillText(M.range(r.start2,r.end2,r.overnight2).replace(' (יום הבא)',' +1'),420,y+29,240);c.fillText(M.duration(M.recordMinutes(r)),80,y,160);if(r.notes){c.direction='rtl';c.textAlign='right';c.font='22px Arial';c.fillText(r.notes,1110,y+31,450)}y+=86}
 c.direction='rtl';c.textAlign='right';c.fillStyle='#126b77';c.font='bold 34px Arial';c.fillText('סה״כ לחודש: '+M.duration(a.reduce((n,r)=>n+M.recordMinutes(r),0)),1110,1530);c.font='24px Arial';c.fillText('עמוד '+(pages.length+1)+' מתוך '+Math.ceil(a.length/size),1110,1600);let data=atob(canvas.toDataURL('image/jpeg',.88).split(',')[1]);pages.push({w:canvas.width,h:canvas.height,bytes:Uint8Array.from(data,ch=>ch.charCodeAt(0))})}return pages}
$('pdf').onclick=()=>{if(!identity()){say('הגדירו שם עובד לפני ייצוא PDF.',true);show('settings');return}if(!filtered().length){say('אין רשומות בחודש שנבחר.',true);return}try{shareFile(pdfFromPages(reportPages()),'work-hours-'+$('filter-month').value+'.pdf','דוח שעות חודשי')}catch(e){say('יצירת PDF נכשלה.',true)}};
function calendarFile(){const dayNames=['SU','MO','TU','WE','TH','FR','SA'],pad=x=>String(x).padStart(2,'0'),icsDate=d=>M.localDate(d).replaceAll('-','')+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WorkHours//HE','CALSCALE:GREGORIAN'];let now=new Date();
for(let i=0;i<=settings.reminder_count;i++){let minute=settings.reminder_start+i*settings.reminder_gap,shift=Math.floor(minute/1440),days=dayNames.filter((_,j)=>settings.reminder_days&(1<<((j-shift+7)%7)));let d=new Date(now);d.setHours(0,minute%1440,0,0);while(d<=now||!days.includes(dayNames[d.getDay()]))d.setDate(d.getDate()+1);let end=new Date(+d+5*60000);lines.push('BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@work-hours','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART:'+icsDate(d),'DTEND:'+icsDate(end),'RRULE:FREQ=WEEKLY;BYDAY='+days.join(','),'SUMMARY:מילוי דוח שעות עבודה','DESCRIPTION:למלא דוח שעות ולהזין באדמירל','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:תזכורת למילוי דוח שעות','END:VALARM','END:VEVENT')}
lines.push('END:VCALENDAR');return new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar'})}
$('calendar').onclick=()=>{if(!settings.reminder_enabled){say('הפעילו ושמרו את הגדרות התזכורות לפני הייצוא.',true);return}shareFile(calendarFile(),'work-hours-reminders.ics','תזכורות יומן שעות')};
let lastReminder='';function reminderTick(){if(!settings.reminder_enabled)return;let n=new Date(),minute=n.getHours()*60+n.getMinutes();for(let i=0;i<=settings.reminder_count;i++){let x=settings.reminder_start+i*settings.reminder_gap,day=(n.getDay()-Math.floor(x/1440)+7)%7;if(x%1440===minute&&(settings.reminder_days&(1<<day))){let key=M.localDate(n)+'-'+minute;if(key!==lastReminder){lastReminder=key;say('תזכורת: למלא את דוח שעות העבודה וגם להזין שעות באדמירל.')}}}}
setInterval(reminderTick,20000);
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue!==stored){blocked=true;clearBackup();say('הנתונים השתנו בחלון אחר. רעננו את הדף לפני שמירה.',true)}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>say('מצב לא־מקוון לא הותקן. התחברו דרך HTTPS.',true));
reset();identityLabel();loadSettings();historyView();if(blocked)$('local-status').textContent='בדקו אחסון מקומי';
