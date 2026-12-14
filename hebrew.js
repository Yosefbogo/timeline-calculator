// Hebrew calendar UI and the printable monthly attendance form (print → Save as PDF).
// Built on demand from results already in this tab; nothing is uploaded.
const FORM_KEY='timeline-calculator-form-v1';
const KOLLEL_FORM={formTitle:'דו״ח חודשי להנהלת כולל מנחם',formSubtitle:'שע״י מזכירות כ״ק אדמו״ר'};
const SEDER_HE={'chassidus':'סדר חסידות','nigla aleph':'סדר נגלה א׳','nigla beis':'סדר נגלה ב׳'};
const WEEKDAY_HE=['א','ב','ג','ד','ה','ו','ש'];
const formIds=['formName','formTitle','formSubtitle'];
function formSettings(){let saved={};try{saved=JSON.parse(localStorage.getItem(FORM_KEY))||{}}catch{}return {formName:'',formTitle:'דו״ח חודשי',formSubtitle:'',...saved}}
function setFormSettings(values){const f={...formSettings(),...values};for(const id of formIds)if($(id))$(id).value=f[id];try{localStorage.setItem(FORM_KEY,JSON.stringify(f))}catch{}}
setFormSettings({});
for(const id of formIds)if($(id))$(id).addEventListener('input',()=>setFormSettings({[id]:$(id).value}));
function h12(hhmm){const [h,m]=hhmm.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')}`}
function shortTime(t,tz){const p=Kollel.parts(t,tz);return h12(p.hour+':'+p.minute)}
function hebrewLabel(key){try{return Kollel.hebrewSupported()?Kollel.hebrewDate(key).text:''}catch{return ''}}
function hebrewRangeLabel(from,to){try{return Kollel.hebrewSupported()?Kollel.hebrewMonthsBetween(from,to).map(m=>m.label).join(' · '):''}catch{return ''}}
// Hebrew month picker: fills the From/Through dates with the civil dates of that month.
(function(){const select=$('hebrewMonth');if(!select)return;if(!Kollel.hebrewSupported()){select.closest('.hebrewMonthWrap')?.classList.add('hidden');return}
const today=new Date().toISOString().slice(0,10),fmt=k=>new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'}).format(new Date(k+'T12:00Z'));
const months=Kollel.hebrewMonthsBetween(new Date(Date.parse(today)-560*86400000).toISOString().slice(0,10),today).reverse();
select.replaceChildren(new Option('Choose a Hebrew month…',''),...months.map(m=>new Option(`${m.label} · ${fmt(m.start)} – ${fmt(m.end)}, ${m.end.slice(0,4)}`,m.start+'|'+m.end)));
const sync=()=>{const v=$('from').value+'|'+$('to').value;select.value=[...select.options].some(o=>o.value===v)?v:''};
select.onchange=()=>{if(!select.value)return;const [from,to]=select.value.split('|');$('from').value=from;$('to').value=to;$('from').dispatchEvent(new Event('change',{bubbles:true}))};
for(const id of ['from','to'])$(id).addEventListener('change',sync);window.syncHebrewMonth=sync;sync()})();
function node(tag,cls,...kids){const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(k=>k!=null&&k!==false));return e}
function cell(tag,text,cls){const e=node(tag,cls);e.textContent=text??'';return e}
function buildForm(res,cfg,demo){
const rows=new Map(res.rows.map(r=>[r.date,r])),f=formSettings(),tz=cfg.timezone;
const blocks=cfg.schedule.map((s,i)=>({...s,i})).filter(s=>s.enabled);
const area=node('div','');area.id='printArea';
for(const m of Kollel.hebrewMonthsBetween(res.from,res.to)){
const page=node('section','pf-page');page.dir='rtl';page.lang='he';
const month=node('div','pf-r',cell('span','בס״ד'),node('span','',document.createTextNode('חודש '),cell('u',m.monthHe),document.createTextNode(' '+m.yearText)));
const title=node('div','pf-c',cell('b',f.formTitle),f.formSubtitle?cell('div',f.formSubtitle):null);
const name=node('div','pf-l',document.createTextNode('שם '),cell('u',f.formName||' '.repeat(28)));
page.append(node('div','pf-head',month,title,name));
const table=node('table','pf-t'),head1=node('tr',''),head2=node('tr','');
const cols=node('colgroup','');const day=3.2,entry=7.3,reason=(100-2*day)/Math.max(1,blocks.length)-2*entry;cols.append(...[day,day].map(w=>Object.assign(document.createElement('col'),{style:`width:${w}%`})));for(const b of blocks)cols.append(...[entry,entry,reason].map(w=>Object.assign(document.createElement('col'),{style:`width:${w}%`})));table.append(cols);
const dh=node('th','pf-vert',cell('span','בחודש'));dh.rowSpan=2;const wh=node('th','pf-vert',cell('span','בשבוע'));wh.rowSpan=2;head1.append(dh,wh);
for(const b of blocks){const th=node('th','pf-block',document.createTextNode((SEDER_HE[b.name.trim().toLowerCase()]||b.name)+' '));const range=cell('bdi',`${h12(b.start)}-${h12(b.end)}`);range.dir='ltr';th.append(range);th.colSpan=3;head1.append(th);head2.append(cell('th','כניסה'),cell('th','יציאה'),cell('th','הסיבה','pf-reason'))}
table.append(node('thead','',head1,head2));const body=node('tbody','');
for(let d=1;d<=30;d++){const info=m.days[d-1],row=info&&rows.get(info.key),weekday=info?new Date(info.key+'T12:00Z').getUTCDay():null;
const tr=node('tr',(d%2?'pf-odd':'')+(info?'':' pf-none'),cell('td',Kollel.gematria(d),'pf-dnum'),cell('td',info?WEEKDAY_HE[weekday]:'','pf-day'));
for(const b of blocks){const s=row?.sessions[b.i];const gaps=s?s.intervals.slice(1).map((v,j)=>`\u2066${shortTime(s.intervals[j].end,tz)}–${shortTime(v.start,tz)}\u2069`):[];
tr.append(cell('td',s?shortTime(s.start,tz):''),cell('td',s?shortTime(s.end,tz):''),cell('td',gaps.length?'הפסקה '+gaps.join(', '):'','pf-reason'))}
body.append(tr)}
table.append(body);page.append(table);
page.append(node('div','pf-foot',node('div','pf-line',cell('span','למדתי החודש:')),node('div','pf-line'),node('div','pf-line'),node('div','pf-sig',cell('span','חתימת ראש הכולל'),cell('span','חתימת חבר הכולל'))));
if(demo)page.append(cell('div','DEMO · FICTIONAL DATA','pf-demo'));
area.append(page)}
return area}
const printCss=`@media screen{#printArea{display:none}}
@media print{@page{size:letter landscape;margin:7mm}html,body{background:#fff!important}body>*:not(#printArea){display:none!important}#printArea{display:block!important}
.pf-page{display:flex;flex-direction:column;font-family:Arial,'Noto Sans Hebrew',sans-serif;color:#000;page-break-after:always;break-after:page;position:relative;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pf-page:last-child{page-break-after:auto;break-after:auto}
.pf-head{display:flex;justify-content:space-between;align-items:flex-start;font-size:11pt;margin:0 4mm 3mm}.pf-r,.pf-l{width:32%;display:flex;gap:7mm;padding-top:1mm}.pf-l{justify-content:flex-end}.pf-c{text-align:center;font-size:11pt;line-height:1.35}.pf-c b{font-size:14pt}.pf-head u{text-decoration:none;border-bottom:1px solid #000;padding:0 4mm;min-width:28mm;text-align:center;display:inline-block}
.pf-t{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9pt;border:2px solid #000}.pf-t th,.pf-t td{border:1px solid #000;text-align:center;padding:0 1mm;height:4.4mm;line-height:1;white-space:nowrap;overflow:hidden}.pf-t thead th{background:#d9d9d9;font-weight:normal;height:5.5mm;font-size:10pt}.pf-t th.pf-block{font-weight:bold;font-size:11pt;height:9mm}.pf-t th.pf-vert{width:auto}.pf-vert span{writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;font-size:9.5pt}
.pf-t tr.pf-odd td{background:#d9d9d9}.pf-t .pf-dnum{text-align:right;padding-right:1.5mm}.pf-t td.pf-reason{font-size:7.5pt;text-align:right}.pf-t td:nth-child(3n+2),.pf-t thead tr:first-child th:not(:first-child){border-left-width:2px}.pf-t thead tr:last-child th:nth-child(3n){border-left-width:2px}.pf-none td:not(.pf-dnum){background:#fff}
.pf-foot{margin:3mm 8mm 0;font-size:11pt}.pf-line{border-bottom:1px solid #000;height:7mm;display:flex;align-items:flex-end}.pf-line span{background:#fff;padding-left:3mm;transform:translateY(2px)}.pf-sig{display:flex;justify-content:space-around;margin-top:9mm;break-inside:avoid}.pf-sig span{border-top:1px solid #000;padding:1mm 16mm 0;font-size:11pt}
.pf-demo{position:absolute;top:40%;left:0;right:0;text-align:center;font-size:48pt;color:#0002;transform:rotate(-12deg);pointer-events:none}}`;
document.head.append(Object.assign(document.createElement('style'),{textContent:printCss}));
function printHebrewForm(){try{if(!result)throw Error('Calculate hours first.');if(!Kollel.hebrewSupported())throw Error('This browser does not support the Hebrew calendar. Try an up-to-date Chrome, Safari, Edge or Firefox.');
$('printArea')?.remove();document.body.append(buildForm(result,activeConfig,isDemo));
status('In the print window, choose “Save as PDF” (on iPhone: Share → Save to Files) or print directly.');
setTimeout(()=>window.print(),50)}catch(e){status(e.message,true)}}
window.addEventListener('afterprint',()=>$('printArea')?.remove());
if($('printForm'))$('printForm').onclick=printHebrewForm;
