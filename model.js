(function(root){
'use strict';
const FORMAT='david.workhours.records';
const kinds={work_home:'עבודה מהבית',office:'פעילות משרדית',sick:'יום מחלה',vacation:'חופשה',kinneret:'יום כנרת',holiday:'חג',holiday_eve:'ערב חג',other:'אחר'};
const defaults={first_name:'',last_name:'',email:'',email_cc:'',reminder_setup:false,reminder_enabled:false,reminder_full:false,reminder_start:985,reminder_gap:15,reminder_count:3,reminder_days:31};
const isWork=k=>['work_home','office','holiday_eve'].includes(k);
const validText=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim()===s&&!/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(s);
const validName=s=>validText(s,40)&&/^[\p{L}\p{M} '\u2019\u05f3\u05f4-]+$/u.test(s)&&/\p{L}/u.test(s);
const validEmail=s=>typeof s==='string'&&s.length<=254&&(s===''||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const duration=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
function parseTime(s){const m=/^(\d{1,2})(?::(\d{2}))?$/.exec(String(s).trim());return m&&+m[1]<24&&+(m[2]||0)<60?+m[1]*60+ +(m[2]||0):-1}
function minutes(a,b,night){if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=1440||b>=1440||a===b||typeof night!=='boolean')return -1;return b<a?(night?1440-a+b:-1):(night?-1:b-a)}
function recordMinutes(r){if(!Object.hasOwn(kinds,r.kind))return -1;
 if(!isWork(r.kind))return r.start===-1&&r.end===-1&&!r.overnight&&r.start2===-1&&r.end2===-1&&!r.overnight2?0:-1;
 const a=minutes(r.start,r.end,r.overnight);if(a<0)return -1;
 if(r.start2===-1&&r.end2===-1&&!r.overnight2)return a;
 const b=minutes(r.start2,r.end2,r.overnight2);return b>=0&&r.start2>=r.start+a?a+b:-1}
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.slice(0,4)==='0000')return false;const d=new Date(s+'T00:00:00Z');return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s}
function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const hebMonths=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
function hebrewDate(d){return +d.slice(8)+' ב'+hebMonths[+d.slice(5,7)-1]+' '+d.slice(0,4)}
function label(r){return r.kind==='other'?r.custom:kinds[r.kind]}
function range(a,b,n){return fmt(a)+'-'+fmt(b)+(n?' (יום הבא)':'')}
function subject(s,r){return s.first_name+' '+s.last_name+' - '+label(r)+' '+hebrewDate(r.date)}
function body(s,r){const pre='תאור: '+s.first_name+' '+s.last_name+' - '+label(r)+'\nתאריך: '+hebrewDate(r.date);
 return !isWork(r.kind)?pre+'\nסה״כ שעות עבודה: ללא שעות':pre+'\nמשעה עד שעה: '+range(r.start,r.end,r.overnight)+(r.start2>=0?', '+range(r.start2,r.end2,r.overnight2):'')+'\nסה״כ שעות עבודה: '+duration(recordMinutes(r))}
function validateSettings(s){if(!s||typeof s!=='object')throw Error('הגדרות לא תקינות');
 for(const k of ['first_name','last_name'])if(s[k]!==''&&!validName(s[k]))throw Error('שם לא תקין');
 for(const k of ['email','email_cc'])if(!validEmail(s[k]))throw Error('כתובת מייל לא תקינה');
 for(const k of ['reminder_setup','reminder_enabled','reminder_full'])if(typeof s[k]!=='boolean')throw Error('הגדרת תזכורת לא תקינה');
 for(const [k,min,max] of [['reminder_start',0,1439],['reminder_gap',10,120],['reminder_count',0,6],['reminder_days',1,127]])if(!Number.isInteger(s[k])||s[k]<min||s[k]>max)throw Error('ערך תזכורת לא תקין');
 return Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]]))}
function validateRecord(raw,v=4){if(!raw||typeof raw!=='object')throw Error('רשומה לא תקינה');
 const {id,date,start,end,overnight}=raw;
 const r={id,date,start,end,overnight,kind:v>=2?raw.kind:'work_home',custom:v>=2?raw.custom:'',notes:v>=2?raw.notes:'',start2:v>=3?raw.start2:-1,end2:v>=3?raw.end2:-1,overnight2:v>=3?raw.overnight2:false};
 if(typeof id!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/).test(id)||!validDate(date)||typeof overnight!=='boolean'||typeof r.overnight2!=='boolean'||![start,end,r.start2,r.end2].every(Number.isInteger)||!validText(r.custom,40)||!validText(r.notes,120)||(r.kind==='other'?!r.custom:!!r.custom)||recordMinutes(r)<0)throw Error('נמצאה רשומה לא תקינה');
 return r}
function decode(raw){if(typeof raw==='string'&&raw.length>2*1024*1024)throw Error('קובץ גדול מדי');const x=typeof raw==='string'?JSON.parse(raw):raw;
 if(!x||x.format!==FORMAT||!Number.isInteger(x.version)||x.version<1||x.version>4||!Array.isArray(x.records)||x.records.length>10000)throw Error('פורמט גיבוי לא נתמך');
 const records=x.records.map(r=>validateRecord(r,x.version));if(new Set(records.map(r=>r.id)).size!==records.length)throw Error('מזהים כפולים בגיבוי');
 return {records,settings:x.version===4?validateSettings(x.settings):null}}
function encode(records,settings){const s=JSON.stringify({format:FORMAT,version:4,records:records.map(r=>validateRecord(r)),settings:validateSettings(settings)});if(new TextEncoder().encode(s).length>2*1024*1024)throw Error('קובץ גיבוי גדול מדי');decode(s);return s}
function merge(existing,incoming){const known=new Map(existing.map(r=>[r.id,r]));let dup=0,conflicts=0,added=[];for(const r of incoming){const old=known.get(r.id);if(!old){added.push(r);known.set(r.id,r)}else if(JSON.stringify(old)===JSON.stringify(r))dup++;else conflicts++}if(known.size>10000)throw Error('יותר מדי רשומות');return {records:[...existing,...added],added:added.length,duplicates:dup,conflicts}}
function parsePair(value){const m=String(value).match(/(?:^|[^\d/:])([0-2]?\d)(?:[:.]([0-5]\d))?\s*(?:עד|ועד|[-–—]|to)\s*(?:השעה\s+)?([0-2]?\d)(?:[:.]([0-5]\d))?(?=$|[^\d/:])/i);if(!m)return null;const a=parseTime(m[1]+':'+(m[2]||'00')),b=parseTime(m[3]+':'+(m[4]||'00'));return a>=0&&b>=0&&a!==b?[a,b]:null}
root.HoursModel={FORMAT,kinds,defaults,isWork,validName,validEmail,fmt,duration,parseTime,minutes,recordMinutes,localDate,hebrewDate,label,range,subject,body,validateSettings,validateRecord,decode,encode,merge,parsePair};
})(typeof globalThis==='object'?globalThis:window);
