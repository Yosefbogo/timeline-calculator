// Timeline Calculator app: UI, settings, steps and downloads. Embedded into index.html by build.js.
// map-controls.js and hebrew.js are inserted at their markers below and share this scope.
'use strict';
const ICON={check:'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',chev:'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',x:'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'};
const offlineSource='<!doctype html>\n'+document.documentElement.outerHTML;
const $=id=>document.getElementById(id), engine=$('engine').textContent;
let dayChanges={};// one-day schedule changes by date, e.g. a fast day: {'2026-12-20':{1:{start:'11:00',end:'12:30'},2:{off:true}}}
let worker=null,result=null,loaded=false,running=false,editing=-1,activeConfig=null,isDemo=false,preDemo=null,runId=0,fileLabel='';
// the demo borrows the place, time zone and dates; put the user's own back when it ends
function leaveDemo(){if(!isDemo)return;isDemo=false;const p=preDemo;preDemo=null;if(!p)return;// anything the user changed during the demo is kept
if(areaMode==='circle'&&$('lat').value==='40.67'&&$('lon').value==='-73.94'){$('lat').value=p.lat;$('lon').value=p.lon;$('radius').value=p.radius;areaMode=p.areaMode;selectionBounds=p.bounds;refreshArea()}
if($('timezone').value==='America/New_York')$('timezone').value=p.timezone;
if($('from').value==='2026-11-02'&&$('to').value==='2026-11-06'){$('from').value=p.from;$('to').value=p.to;$('hebrewMonth').value=p.hebrew;datesChosen=p.chosen;customDates=p.custom;refreshMonthBtn()}}
let areaMode='circle',selectionBounds=null;const open={1:true,2:true,3:true};
const COLORS=['#4fae84','#5b9bd5','#e0a64f','#b57edc','#e07a6b','#3fb0b5'];
let names=['Morning','Midday','Afternoon'];
const hasLocation=()=>$('lat').value.trim()!==''&&$('lon').value.trim()!=='';
function el(tag,props={},...kids){const e=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='class')e.className=v;else if(k==='style')e.style.cssText=v;else if(k in e)e[k]=v;else e.setAttribute(k,v)}e.append(...kids);return e}
function settingsChanged(){invalidate();if(loaded&&!running)status('Settings changed. Calculate hours to refresh the results.',false,true);updateUI()}
const WEEK=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],SUN_FRI=[0,1,2,3,4,5],SUN_THU=[0,1,2,3,4];
function weekTimesOf(i){const w={};document.querySelectorAll('#alts'+i+' .altRow').forEach(r=>{const [a,b]=r.querySelectorAll('input');if(a.value&&b.value)w[r.querySelector('select').value]={start:a.value,end:b.value}});return Object.keys(w).length?{weekTimes:w}:{}}
function drawSchedules(schedule=names.map((name,i)=>({name,enabled:true,start:['08:00','11:00','15:00'][i]||'19:00',end:['09:00','14:00','19:00'][i]||'20:00',days:SUN_FRI}))){
names=schedule.map(s=>s.name);$('schedules').replaceChildren();schedule.forEach((block,i)=>{
const check=el('input',{type:'checkbox',id:'enabled'+i,checked:block.enabled,'aria-label':'Count '+block.name});
const name=el('input',{id:'name'+i,class:'blockName',value:block.name,maxLength:60,'aria-label':'Time block '+(i+1)+' name'});
const remove=el('button',{class:'rm',type:'button',innerHTML:ICON.x,title:'Remove block','aria-label':'Remove '+block.name,disabled:schedule.length===1});
remove.onclick=()=>{const current=config().schedule;current.splice(i,1);for(const d of Object.keys(dayChanges)){const o={};for(const [k,v] of Object.entries(dayChanges[d]))if(+k<i)o[k]=v;else if(+k>i)o[k-1]=v;if(Object.keys(o).length)dayChanges[d]=o;else delete dayChanges[d]}drawSchedules(current);settingsChanged()};
const times=el('div',{class:'times'},el('input',{type:'time',id:'start'+i,value:block.start,'aria-label':block.name+' start'}),el('span',{textContent:'to'}),el('input',{type:'time',id:'end'+i,value:block.end,'aria-label':block.name+' end'}));
const own=Array.isArray(block.days)?block.days.map(Number):SUN_FRI;
const days=el('div',{class:'blockDays',role:'group','aria-label':'Days '+block.name+' counts'},...WEEK.map((d,k)=>el('label',{title:d},el('input',{type:'checkbox',id:`bday${i}_${k}`,checked:own.includes(k),'aria-label':d}),el('span',{textContent:d[0],'aria-hidden':'true'}))));
// different hours on one weekday, e.g. Friday 11:00–12:00
const alts=el('div',{class:'altTimes',id:'alts'+i});
const addAlt=(wd,st,en)=>{const sel=el('select',{class:'altDay','aria-label':block.name+': day with different hours'},...WEEK.map((d,k)=>el('option',{value:String(k),textContent:'On '+d+'s',selected:k===wd})));
const s1=el('input',{type:'time',class:'altStart',value:st,'aria-label':block.name+' start on that day'}),e1=el('input',{type:'time',class:'altEnd',value:en,'aria-label':block.name+' end on that day'});
const x=el('button',{type:'button',class:'rm',innerHTML:ICON.x,'aria-label':'Remove different hours for '+block.name});const row=el('div',{class:'altRow'},el('div',{class:'altTop'},sel,x),el('div',{class:'times'},s1,el('span',{textContent:'to'}),e1));
x.onclick=()=>{row.remove();settingsChanged()};[sel,s1,e1].forEach(z=>z.addEventListener('change',settingsChanged));alts.append(row)};
for(const [wd,t] of Object.entries(block.weekTimes||{}))addAlt(Number(wd),t.start,t.end);
const altAdd=el('button',{type:'button',class:'linkBtn altAdd',textContent:'+ Different hours on one day'});
altAdd.onclick=()=>{const on=WEEK.map((_,k)=>k).filter(k=>$(`bday${i}_${k}`).checked),used=[...alts.querySelectorAll('select')].map(x=>+x.value),wd=[5,...on].find(k=>on.includes(k)&&!used.includes(k))??on[0]??5;addAlt(wd,$('start'+i).value,$('end'+i).value);settingsChanged();alts.lastChild.querySelector('select').focus()};
const card=el('div',{class:'block'+(block.enabled?'':' off'),style:'--c:'+COLORS[i%COLORS.length]},el('div',{class:'blockTop'},name,el('label',{class:'switch'},check,el('span')),remove),times,days,alts,altAdd);
check.addEventListener('change',()=>card.classList.toggle('off',!check.checked));
card.querySelectorAll('input').forEach(x=>x.addEventListener('change',settingsChanged));$('schedules').append(card)})}
drawSchedules();
const KOLLEL_BREAKS=10; // Kolel preset: breaks of up to 10 minutes count as present
const DEFAULT_BLOCKS=[{name:'Morning',enabled:true,start:'08:00',end:'09:00',days:SUN_FRI},{name:'Midday',enabled:true,start:'11:00',end:'14:00',days:SUN_FRI},{name:'Afternoon',enabled:true,start:'15:00',end:'19:00',days:SUN_FRI}];
// Kolel Menachem: Sunday to Thursday all three sedarim; Friday Chassidus as usual and Nigla Aleph 11:00–12:00
const KOLLEL_BLOCKS=[{name:'Chassidus',enabled:true,start:'08:00',end:'09:00',days:SUN_FRI},{name:'Nigla Aleph',enabled:true,start:'11:00',end:'14:00',days:SUN_FRI,weekTimes:{5:{start:'11:00',end:'12:00'}}},{name:'Nigla Beis',enabled:true,start:'15:30',end:'19:00',days:SUN_THU}];
const sameBlocks=(a,b)=>a.length===b.length&&a.every((x,i)=>x.name===b[i].name&&x.start===b[i].start&&x.end===b[i].end);
// Two uses: regular hours (CSV or a plain English PDF) or kolel (sedarim and the Hebrew monthly form).
let mode='hours',uiReady=false;
function setMode(m,fill){m=m==='kollel'?'kollel':'hours';const changed=m!==mode;mode=m;const k=mode==='kollel';
document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.mode===mode)));
if(fill&&changed){if(k){drawSchedules(KOLLEL_BLOCKS.map(b=>({...b})));$('flagHolidays').checked=true;$('ignoreBreaks').value=KOLLEL_BREAKS;$('timezone').value='America/New_York';setFormSettings(KOLLEL_FORM);if(!hasLocation())useKM(true)}else if(sameBlocks(config().schedule,KOLLEL_BLOCKS)){drawSchedules(DEFAULT_BLOCKS.map(b=>({...b})));$('flagHolidays').checked=false;$('ignoreBreaks').value=0}}
const d=$('downloads');if(d){if(k)d.append($('printForm'),$('sheetCsv'),$('detailCsv'),$('plainPdf'));else d.append($('sheetCsv'),$('plainPdf'),$('detailCsv'),$('printForm'));
$('printForm').classList.toggle('hidden',!k);$('plainPdf').classList.toggle('hidden',k);$('sheetCsv').classList.toggle('pri',!k);$('sheetCsv').textContent=k?'Download sheet CSV':'Download CSV';
$('formNameLabel').textContent=k?'Your name on the form (שם)':'Name on the report';$('formNameHint').textContent=k?'Printed next to שם on the monthly form. Saved on this device.':'Optional. Printed at the top of the PDF. Saved on this device.';$('formDetails').classList.toggle('hidden',!k)}
if(uiReady){refreshMonthBtn();if(result)render();updateUI()}}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(b.dataset.mode===mode)return;if(datesChosen){datesChosen=false;customDates=false;$('from').value=$('to').value='';$('hebrewMonth').value=''}// months differ between modes, so dates are chosen again
setMode(b.dataset.mode,true);settingsChanged();saveSettings();status(mode==='kollel'?'Kolel sedarim filled in. Your PDF will be the Hebrew monthly form.':'Regular hours: download a CSV or a simple PDF.')});
// "Sun–Fri" for a run of days, "Sun, Tue" otherwise; blocks on fewer days are named: "Sun–Fri (Fri: Chassidus only)"
function dayList(ds){const S=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],a=[...ds].sort();if(!a.length)return 'No days';if(a.length>2&&a.at(-1)-a[0]===a.length-1)return S[a[0]]+'–'+S[a.at(-1)];return a.map(d=>S[d]).join(', ')}
function describeDays(blocks){const S=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],all=[...new Set(blocks.flatMap(b=>b.days))].sort(),odd=all.filter(d=>!blocks.every(b=>b.days.includes(d))||blocks.some(b=>b.days.includes(d)&&b.weekTimes&&b.weekTimes[d]));
return dayList(all)+(odd.length?' ('+odd.map(d=>{const on=blocks.filter(b=>b.days.includes(d));return S[d]+': '+on.map(b=>b.name+(b.weekTimes&&b.weekTimes[d]?' '+b.weekTimes[d].start+'–'+b.weekTimes[d].end:'')).join(', ')+(on.length<blocks.length?' only':'')}).join('; ')+')':'')}
// The radius box shows feet; saved settings and the calculation use meters.
const FT_PER_M=3.28084,toFeet=m=>Math.round(m*FT_PER_M),radiusMeters=()=>Math.round(Number($('radius').value)/FT_PER_M*100)/100;
const settingsIds=['lat','lon','radius','timezone','from','to','maxGap','maxAccuracy','flagHolidays'];
function config(){const c={areaMode,bounds:selectionBounds};for(const id of settingsIds)c[id]=$(id).type==='checkbox'?$(id).checked:$(id).value;for(const k of ['lat','lon','radius','maxGap','maxAccuracy'])c[k]=Number(c[k]);c.radius=radiusMeters();c.maxAccuracy=Math.round(Number($('maxAccuracy').value)/FT_PER_M*100)/100;c.ignoreBreaks=Math.min(60,Math.max(0,Number($('ignoreBreaks').value)||0));c.breaksPreset=1;c.presetV=2;c.schedule=names.map((name,i)=>({name:$('name'+i).value.trim()||'Block '+(i+1),enabled:$('enabled'+i).checked,start:$('start'+i).value,end:$('end'+i).value,days:WEEK.map((_,k)=>k).filter(k=>$(`bday${i}_${k}`).checked),...weekTimesOf(i)}));c.days=[...new Set(c.schedule.flatMap(s=>s.days))].sort();c.dayChanges=JSON.parse(JSON.stringify(dayChanges));c.mode=mode;return c}
function apply(c){if(!c||!Array.isArray(c.schedule)||c.schedule.length<1||c.schedule.length>12||!(Array.isArray(c.days)||c.schedule.every(s=>Array.isArray(s.days))))throw Error('Invalid settings file.');c={...c,schedule:c.schedule.map((s,i)=>({...s,days:Kollel.blockDays(c,i)}))};/* the Kolel preset before 2.9 had no Nigla Aleph on Friday; it is 11:00–12:00 */if(!c.presetV&&c.mode!=='hours'&&sameBlocks(c.schedule,KOLLEL_BLOCKS)){const a=c.schedule[1];if(!a.weekTimes&&String(a.days)==='0,1,2,3,4')c.schedule[1]={...a,days:[0,1,2,3,4,5],weekTimes:{5:{start:'11:00',end:'12:00'}}}}/* older settings: one day list for all blocks plus the Friday switch */for(const id of settingsIds)if(c[id]!==undefined){if($(id).type==='checkbox')$(id).checked=!!c[id];else $(id).value=c[id]}if(c.radius!==undefined&&c.radius!=='')$('radius').value=toFeet(Number(c.radius));if(c.maxAccuracy!==undefined&&c.maxAccuracy!=='')$('maxAccuracy').value=toFeet(Number(c.maxAccuracy));$('ignoreBreaks').value=Number(c.ignoreBreaks)>0?Math.min(60,Number(c.ignoreBreaks)):0;if(!c.breaksPreset&&(c.mode==='kollel'||(c.mode===undefined&&sameBlocks(c.schedule,KOLLEL_BLOCKS))))$('ignoreBreaks').value=KOLLEL_BREAKS;areaMode=c.areaMode==='rectangle'?'rectangle':'circle';selectionBounds=c.bounds||null;if(areaMode==='circle'&&Number(c.lat)===40.66876&&Number(c.lon)===-73.94163&&Number(c.radius)===21){const K=kmPlace();$('lat').value=K.lat;$('lon').value=K.lon;$('radius').value=toFeet(K.radius)}
if(areaMode==='rectangle'&&selectionBounds&&selectionBounds.south===40.66845&&selectionBounds.north===40.6688&&selectionBounds.west===-73.9418&&selectionBounds.east===-73.94135){const K=kmPlace();areaMode='circle';selectionBounds=null;$('lat').value=K.lat;$('lon').value=K.lon;$('radius').value=toFeet(K.radius)}dayChanges=c.dayChanges&&typeof c.dayChanges==='object'&&!Array.isArray(c.dayChanges)?JSON.parse(JSON.stringify(c.dayChanges)):{};if(c.flagHolidays===undefined)$('flagHolidays').checked=c.mode?c.mode==='kollel':sameBlocks(c.schedule,KOLLEL_BLOCKS);refreshArea();drawSchedules(c.schedule);window.syncHebrewMonth?.();setMode(c.mode||(sameBlocks(c.schedule,KOLLEL_BLOCKS)?'kollel':'hours'),false)}
try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;if(tz){Kollel.parts(Date.now(),tz);$('timezone').value=tz}}catch{}
try{const stored=localStorage.getItem('timeline-calculator-v1');if(stored){const c=JSON.parse(stored);c.from=c.to='';apply(c)}}catch{}
function smooth(){return matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}
let toastTimer=null;
function status(s,error=false,quiet=false){$('status').setAttribute('aria-live',error?'assertive':'polite');$('status').textContent=s;$('status').classList.toggle('error',error);if(quiet&&!error)return;$('toast').textContent=s;$('toast').classList.toggle('error',error);$('toast').classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.add('hidden'),error?7000:3500)}
$('toast').onclick=()=>$('toast').classList.add('hidden');
function invalidate(){result=null;$('sheetCsv').disabled=$('detailCsv').disabled=$('plainPdf').disabled=true;$('resultsWrap').classList.add('hidden');$('resultsEmpty').classList.remove('hidden');$('resultsEmpty').textContent=loaded?'Calculate hours to see your timesheet.':'Your timesheet will appear here.'}
document.querySelectorAll('#s2 input:not([type=file]),#s2 select,#s3 input:not([type=file]):not(#schedules input),#s3 select:not(#schedules select)').forEach(x=>x.addEventListener('change',settingsChanged));
function newWorker(){if(worker)worker.terminate();const blob=new Blob([engine,`let data;self.onmessage=async({data:m})=>{try{if(m.type==='load'){self.postMessage({type:'progress',text:'Reading JSON on your device…'});const raw=m.demo||JSON.parse(await m.file.text());data=Kollel.normalize(raw);self.postMessage({type:'loaded',count:data.recognized,visits:data.visits.length,points:data.points.length,places:data.places.slice(0,500)});}else if(m.type==='run'){if(!data)throw Error('Load a file first.');self.postMessage({type:'result',id:m.id,result:Kollel.analyze(data,m.config)});}else if(m.type==='day'){if(!data)throw Error('Load a file first.');self.postMessage({type:'day',date:m.date,row:Kollel.analyze(data,{...m.config,from:m.date,to:m.date}).rows[0]||null});}}catch(e){self.postMessage({type:'error',message:e.message});}};`],{type:'text/javascript'});const url=URL.createObjectURL(blob);worker=new Worker(url);URL.revokeObjectURL(url);
worker.onmessage=({data:m})=>{
if(m.type==='progress'){$('fileInfo').textContent=m.text}
if(m.type==='error'){running=false;if(!loaded)showFile(null);status(m.message,true);setBusy(false)}
if(m.type==='loaded'){loaded=true;setBusy(false);$('fileCard').classList.remove('loading');$('fileIcon').innerHTML=ICON.check;$('fileInfo').textContent=`${m.visits.toLocaleString()} visits, ${m.points.toLocaleString()} GPS points${isDemo?' (fictional demo)':''}`;
showPlaces(m.places);
invalidate();open[1]=false;status(isDemo?'Demo loaded. These visits are fictional.':'File read on your device.',false,true);updateUI();}
if(m.type==='day'){if(!result)return;const k=result.rows.findIndex(r=>r.date===m.date);if(k<0||!m.row)return;result.rows[k]=m.row;render();if(editing===k&&$('editor').open)openEdit(k);status('Schedule changed for this day; hours recounted.',false,true);return}
if(m.type==='result'){if(m.id!==runId)return;running=false;if(JSON.stringify(config())!==JSON.stringify(activeConfig)){updateUI();status('Settings changed while calculating. Calculate hours to refresh the results.',false,true);return}result=m.result;render();status(`${result.stays} matched stay${result.stays===1?'':'s'}${isDemo?' in the demo data':''}.`,false,true);nearMissHint();open[3]=false;updateUI();$('s4').scrollIntoView({behavior:smooth()})}};
worker.onerror=()=>{status('Stopped: the file may be too large for this device. Try a computer.',true);loaded=false;running=false;showFile(null);setBusy(false)}}
function setBusy(b){$('file').disabled=$('demo').disabled=b;updateUI()}
function showFile(label){fileLabel=label||'';$('uploadBox').classList.toggle('hidden',!!label);$('fileCard').classList.toggle('hidden',!label);$('fileName').textContent=label||'';if(!label){$('file').value=''}}
function load(file,demo,label){loaded=false;running=false;invalidate();showFile(label);$('fileCard').classList.add('loading');$('fileIcon').textContent='…';$('fileInfo').textContent='Reading on your device…';setBusy(true);newWorker();worker.postMessage({type:'load',file,demo})}
function placeArt(kind){const g='<rect width="56" height="56" fill="#dbe5ee"/><g stroke="#fff" stroke-width="5"><path d="M-2 20L58 16M-2 40L58 37M18-2L21 58M40-2L42 58"/></g>';const shape=kind==='circle'?'<circle cx="29" cy="28" r="15" fill="rgba(47,95,138,.18)" stroke="#2f5f8a" stroke-width="2"/><path d="M29 31s-5-4.4-5-8.2a5 5 0 0 1 10 0c0 3.8-5 8.2-5 8.2z" fill="#2f5f8a"/><circle cx="29" cy="22.8" r="1.8" fill="#fff"/>':kind==='rect'?'<rect x="14" y="15" width="30" height="26" rx="3" fill="rgba(47,95,138,.18)" stroke="#2f5f8a" stroke-width="2"/>':'<path d="M28 38s-8-7-8-13a8 8 0 0 1 16 0c0 6-8 13-8 13z" fill="#fff" stroke="#9fb3c4" stroke-width="2"/><circle cx="28" cy="25" r="2.6" fill="#9fb3c4"/>';return `<svg width="56" height="56" viewBox="0 0 56 56">${g}${shape}</svg>`}
function refreshArea(){const rect=areaMode==='rectangle'&&selectionBounds,set=hasLocation();
$('kmPreset')?.classList.toggle('on',isKM());let title='Choose on map',sub='Tap your building on a street map';
if(isKM()){title='Kolel Menachem';sub='62 ft circle · Kingston Ave & Union St'}
else if(rect){const b=selectionBounds,midLat=(b.south+b.north)/2,midLon=(b.west+b.east)/2;const w=Kollel.distance({lat:midLat,lon:b.west},{lat:midLat,lon:b.east}),h=Kollel.distance({lat:b.south,lon:midLon},{lat:b.north,lon:midLon});title='Your rectangle';sub=`About ${toFeet(w)} × ${toFeet(h)} ft · ${midLat.toFixed(5)}, ${midLon.toFixed(5)}`}
else if(set){title='Your pin';sub=`${Number($('radius').value)||0} ft circle · ${Number($('lat').value).toFixed(5)}, ${Number($('lon').value).toFixed(5)}`}
$('placeTitle').textContent=title;$('placeSub').textContent=sub;$('placeCard').classList.toggle('set',set);$('placeGo').innerHTML=ICON.chev;$('placeArt').innerHTML=placeArt(set?(rect?'rect':'circle'):'none');$('mapBtn').textContent=set?'Change on map':'Choose on map';$('sum2').textContent=set?`${title}, ${sub}`:'No location chosen yet.';
for(const row of document.querySelectorAll('#placeList .placeRow'))row.classList.toggle('on',!rect&&set&&Math.abs(row._p.lat-Number($('lat').value))<1e-6&&Math.abs(row._p.lon-Number($('lon').value))<1e-6);$('placePicks').classList.toggle('hidden',!document.querySelector('#placePicks .placeRow:not(.on)'));updateUI()}
for(const id of ['lat','lon'])$(id).addEventListener('change',()=>{areaMode='circle';selectionBounds=null;refreshArea()});
// Typing a radius always means a circle: a saved rectangle becomes a circle around its center.
$('radius').addEventListener('input',()=>{if(areaMode==='rectangle'){areaMode='circle';selectionBounds=null}refreshArea()});
for(const id of ['lat','lon'])$(id).addEventListener('paste',e=>{const c=Kollel.parseLocation(e.clipboardData?.getData('text'));if(!c)return;e.preventDefault();$('lat').value=c.lat;$('lon').value=c.lon;areaMode='circle';selectionBounds=null;refreshArea();invalidate();status('Pasted coordinates filled in latitude and longitude.')});

// Map tiles. Without a key: OpenStreetMap's standard map (free, no account).
// With a free MapTiler key (restricted to the site's address): MapTiler Streets plus a Map / Satellite switch.
const MAPTILER_KEY='';
if(MAPTILER_KEY){const k=encodeURIComponent(MAPTILER_KEY),attr='<a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">&copy; OpenStreetMap contributors</a>';
window.mapTileLayers=[{name:'Map',url:'https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key='+k,attribution:attr},{name:'Satellite',url:'https://api.maptiler.com/maps/satellite/256/{z}/{x}/{y}.jpg?key='+k,attribution:attr}]}let topPlace=null;window.mapDefaultView=()=>topPlace&&mode!=='kollel'?{center:[topPlace.lat,topPlace.lon],zoom:16}:{center:[kmPlace().lat,kmPlace().lon],zoom:17};
/*MAP_CONTROLS*/
/*HEBREW*/
// Custom dates dropdown: native selects are cluttered on Android. The hidden #hebrewMonth select holds the state.
var customDates=false,datesChosen=false; // dates start unchosen on every visit; the user must pick them
function datesReady(){return datesChosen&&!(customDates&&!$('from').value&&!$('to').value)}
// Function declarations (hoisted): saved settings are applied before this point and refresh the dates button.
function shortDate(k){return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'}).format(new Date(k+'T12:00Z'))}
function civilMonths(){const now=new Date(),out=[];for(let i=0;i<18;i++){const a=new Date(Date.UTC(now.getFullYear(),now.getMonth()-i,1)),b=new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+1,0));out.push([a.toISOString().slice(0,10),b.toISOString().slice(0,10)])}return out}
function monthName(k){return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(k+'T12:00Z'))}
function monthChoice(){if(!datesChosen)return {kind:'none'};const v=$('hebrewMonth').value,f=$('from').value,t=$('to').value;if(mode==='kollel'&&v)return {kind:'month',value:v};if(mode!=='kollel'&&!customDates&&f&&t&&civilMonths().some(([a,b])=>a===f&&b===t))return {kind:'civil',value:f+'|'+t};if(customDates||$('from').value||$('to').value)return {kind:'custom'};return {kind:'all'}}
function refreshMonthBtn(){if(!$('monthMain'))return;const c=monthChoice();let main='All dates in file',sub='Every day in your Timeline',rtl=false;$('monthBtn').classList.toggle('needs',c.kind==='none');if(c.kind==='none'){main='Choose dates';sub=mode==='kollel'?'A Hebrew month, all dates, or custom':'A month, all dates, or custom'}
if(c.kind==='month'){const [f,t]=c.value.split('|'),h=Kollel.hebrewDate(f);main=`${h.monthHe} ${h.yearText}`;sub=`${shortDate(f)} – ${shortDate(t)}, ${t.slice(0,4)}`;rtl=true}
else if(c.kind==='civil'){const [f,t]=c.value.split('|');main=monthName(f);sub=`${shortDate(f)} – ${shortDate(t)}, ${t.slice(0,4)}`}
else if(c.kind==='custom'){const f=$('from').value,t=$('to').value;main='Custom dates';sub=f||t?`${f?shortDate(f):'Start'} – ${t?shortDate(t)+', '+t.slice(0,4):'end'}`:'Choose a start and end date'}
$('monthMain').textContent=main;$('monthMain').lang=rtl?'he':'en';$('monthMain').dir=rtl?'rtl':'ltr';$('monthMain').style.textAlign='left';$('monthSub').textContent=sub;$('customDates').classList.toggle('hidden',c.kind!=='custom')}
function setRange(from,to){$('from').value=from;$('to').value=to;window.syncHebrewMonth?.();$('from').dispatchEvent(new Event('change',{bubbles:true}));refreshMonthBtn()}
function closeMonthMenu(focus){$('monthMenu').classList.add('hidden');$('monthBtn').setAttribute('aria-expanded','false');if(focus)$('monthBtn').focus()}
function openMonthMenu(){const c=monthChoice(),rows=[];
const add=(main,sub,selected,pick,rtl)=>{const b=el('button',{type:'button',class:'dropItem'+(selected?' on':''),role:'option','aria-selected':String(selected)},el('span',{class:'dropItemMain',textContent:main,dir:rtl?'rtl':'ltr',lang:rtl?'he':'en'}),el('span',{class:'dropItemSub',textContent:sub}));b.onclick=()=>{datesChosen=true;closeMonthMenu(true);pick();refreshMonthBtn();if(typeof updateUI==='function')updateUI()};rows.push(b)};
add('All dates in file','Everything',c.kind==='all',()=>{customDates=false;setRange('','')});
if(mode!=='kollel'){rows.push(el('div',{class:'dropGroup',textContent:'Month',role:'presentation'}));civilMonths().forEach(([f,t],i)=>add(monthName(f),(i===0?'This month: ':'')+`${shortDate(f)} – ${shortDate(t)}`,c.kind==='civil'&&c.value===f+'|'+t,()=>{customDates=false;setRange(f,t)}))}
const opts=mode==='kollel'?[...$('hebrewMonth').options].filter(o=>o.value):[];if(opts.length)rows.push(el('div',{class:'dropGroup',textContent:'Hebrew month',role:'presentation'}));
opts.forEach((o,i)=>{const [f,t]=o.value.split('|'),h=Kollel.hebrewDate(f);add(`${h.monthHe} ${h.yearText}`,(i===0?'This month: ':'')+`${shortDate(f)} – ${shortDate(t)}`,c.value===o.value,()=>{customDates=false;setRange(f,t)},true)});
rows.push(el('div',{class:'dropGroup',textContent:'Other',role:'presentation'}));
add('Custom dates…','Pick start & end',c.kind==='custom',()=>{customDates=true;if($('hebrewMonth').value)setRange('','');else refreshMonthBtn();setTimeout(()=>$('from').focus(),60)});
$('monthMenu').replaceChildren(...rows);$('monthMenu').classList.remove('hidden');$('monthBtn').setAttribute('aria-expanded','true');
placeMonthMenu();const on=$('monthMenu').querySelector('.on')||$('monthMenu').querySelector('.dropItem');on.scrollIntoView({block:'nearest'});on.focus({preventScroll:true})}
// Open downward or upward, whichever has more room between the header area and the fixed bottom bar.
function placeMonthMenu(){const menu=$('monthMenu'),btn=$('monthBtn').getBoundingClientRect(),barTop=$('bar').getBoundingClientRect().top,below=barTop-btn.bottom-14,above=btn.top-14,up=below<260&&above>below;
menu.classList.toggle('up',up);menu.style.maxHeight=Math.max(160,Math.min(380,up?above:below))+'px'}
$('monthBtn').onclick=()=>$('monthMenu').classList.contains('hidden')?openMonthMenu():closeMonthMenu();
document.addEventListener('pointerdown',e=>{if(!$('monthMenu').classList.contains('hidden')&&!$('monthDrop').contains(e.target))closeMonthMenu()});
$('monthMenu').addEventListener('keydown',e=>{const items=[...$('monthMenu').querySelectorAll('.dropItem')],i=items.indexOf(document.activeElement);
if(e.key==='Escape'){e.preventDefault();closeMonthMenu(true)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus()}else if(e.key==='Tab')closeMonthMenu()});
for(const id of ['from','to'])$(id).addEventListener('change',()=>{if(customDates)datesChosen=true;refreshMonthBtn()});
refreshMonthBtn();
// Collapse the place step (layout B) once a location is applied from the map.
$('mapApply').addEventListener('click',()=>{if(!$('mapDialog').open){open[2]=false;updateUI()}});
$('addBlock').onclick=()=>{const current=config().schedule;if(current.length>=12){status('Up to 12 time blocks are supported.',true);return}current.push({name:'Block '+(current.length+1),enabled:true,start:'19:00',end:'20:00',days:[...current.at(-1).days]});drawSchedules(current);settingsChanged()};
$('offline').onclick=()=>download(offlineSource,'Timeline-Calculator.html','text/html');
$('file').onchange=()=>{const f=$('file').files[0];if(!f)return;leaveDemo();load(f,null,`${f.name} · ${(f.size/1048576).toFixed(1)} MB`)};
const box=$('uploadBox');box.ondragover=e=>{e.preventDefault();box.classList.add('drag')};box.ondragleave=()=>box.classList.remove('drag');box.ondrop=e=>{e.preventDefault();box.classList.remove('drag');const f=e.dataTransfer.files[0];if(f){leaveDemo();load(f,null,`${f.name} · ${(f.size/1048576).toFixed(1)} MB`)}};
$('demo').onclick=()=>{if(!isDemo)preDemo={lat:$('lat').value,lon:$('lon').value,radius:$('radius').value,timezone:$('timezone').value,areaMode,bounds:selectionBounds,from:$('from').value,to:$('to').value,hebrew:$('hebrewMonth').value,chosen:datesChosen,custom:customDates};isDemo=true;const c=config();c.lat=40.67;c.lon=-73.94;c.radius=20;c.timezone='America/New_York';c.areaMode='circle';c.bounds=null;c.from='2026-11-02';c.to='2026-11-06';apply(c);datesChosen=true;customDates=true;refreshMonthBtn();open[2]=false;const v=(d,s,e)=>({startTime:`2026-11-${d}T${s}:00-05:00`,endTime:`2026-11-${d}T${e}:00-05:00`,visit:{topCandidate:{placeLocation:'geo:40.67,-73.94',semanticType:'Demo Location'}}});load(null,{semanticSegments:[v('02','08:12','14:16'),v('02','15:10','16:00'),v('02','16:15','19:05'),v('03','08:00','10:10'),v('03','11:20','13:50'),v('04','08:05','14:20'),v('06','08:00','10:15')]},'Demo data')};
function placeName(n){const t=String(n||'');if(/HOME/i.test(t))return 'Home';if(/WORK/i.test(t))return 'Work';if(!t||/^(UNKNOWN|Timeline place|Demo Location)$/i.test(t))return 'Frequent place';return /^[A-Z_]+$/.test(t)?t.charAt(0)+t.slice(1).toLowerCase().replaceAll('_',' '):t}
var filePlaces=[];function showPlaces(places){filePlaces=places;topPlace=places[0]||null;$('placeList').replaceChildren(...places.slice(0,3).map(p=>{const row=el('button',{type:'button',class:'placeRow'},el('span',{class:'pIco'}),el('span',{class:'pTxt'},el('b',{textContent:placeName(p.name)}),el('small',{textContent:`From your Timeline · ${p.count} visit${p.count===1?'':'s'}`})));row._p=p;row.onclick=()=>{$('place').replaceChildren(new Option('',JSON.stringify(p)));$('place').value=JSON.stringify(p);$('place').onchange()};return row}));refreshArea()}
// Kolel Menachem, Kingston Ave & Union St, Crown Heights: a 19 m circle, placed by the kolel's own member on the map.
// Function declarations (hoisted): refreshArea runs while saved settings load, before this point.
function kmPlace(){return {lat:40.66863,lon:-73.94208,radius:19}}
function isKM(){const K=kmPlace();return areaMode==='circle'&&hasLocation()&&Math.abs(Number($('lat').value)-K.lat)<1e-6&&Math.abs(Number($('lon').value)-K.lon)<1e-6&&Number($('radius').value)===toFeet(K.radius)}
function useKM(quiet){const K=kmPlace();areaMode='circle';selectionBounds=null;$('lat').value=K.lat;$('lon').value=K.lon;$('radius').value=toFeet(K.radius);refreshArea();invalidate();open[2]=false;updateUI();if(!quiet)status('Kolel Menachem selected.')}
$('kmPreset').onclick=()=>{useKM();saveSettings()};
$('place').onchange=()=>{if(!$('place').value)return;const p=JSON.parse($('place').value);$('lat').value=p.lat;$('lon').value=p.lon;areaMode='circle';selectionBounds=null;refreshArea();invalidate();open[2]=false;updateUI();status('Place selected from your file.')};
// A small circle can miss visits that Google recorded a few meters away (it stores the place's own point, not where you tapped).
function nearMissHint(){if(!result||result.rows.some(r=>r.minutes>0)||areaMode==='rectangle'||!hasLocation())return;const pin={lat:Number($('lat').value),lon:Number($('lon').value)},radius=radiusMeters()||0;
const near=filePlaces.map(p=>({p,d:Kollel.distance(pin,p)})).filter(x=>x.d>radius&&x.d<=250).sort((a,b)=>a.d-b.d)[0];
if(near)status(`No time matched. A place you visited ${near.p.count} time${near.p.count===1?'':'s'} is ${toFeet(near.d)} ft from your pin, outside your ${toFeet(radius)} ft circle. Make the circle bigger, or pick that place in step 2.`,true)}
// Saves settings (never history). Skipped for demo data so its fictional place is not kept.
function saveSettings(c=config()){if(isDemo)return;try{localStorage.setItem('timeline-calculator-v1',JSON.stringify(c))}catch{}}
function chooseDatesFirst(){open[3]=true;updateUI();$('monthDrop').scrollIntoView({behavior:smooth(),block:'center'});setTimeout(openMonthMenu,350)}
function calculate(){try{if(!loaded)throw Error('Add your Timeline file first.');if(!hasLocation())throw Error('Choose your place on the map first.');if(!datesReady()){if(datesChosen){$('from').focus();throw Error('Enter a start or end date.')}chooseDatesFirst();throw Error('Choose your dates first.')}const c=config();if(!c.schedule.some(s=>s.enabled&&s.days.length))throw Error('Choose at least one day for a time block.');if(!c.schedule.some(s=>s.enabled))throw Error('Turn on at least one time block.');if(!(c.maxAccuracy>0))throw Error('GPS uncertainty must be positive.');Kollel.parts(Date.now(),c.timezone);activeConfig=c;saveSettings(c);running=true;updateUI();status('Calculating…',false,true);worker.postMessage({type:'run',config:c,id:++runId})}catch(e){status(e.message,true)}}
function download(text,name,type){const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
const sheetCsv=()=>download(Kollel.csv(result.rows,activeConfig.timezone,false,activeConfig.schedule.map(s=>s.name),activeConfig),fileName('csv'),'text/csv;charset=utf-8');
$('sheetCsv').onclick=sheetCsv;$('detailCsv').onclick=()=>download(Kollel.csv(result.rows,activeConfig.timezone,true,activeConfig.schedule.map(s=>s.name),activeConfig),fileName('csv','intervals'),'text/csv;charset=utf-8');
// a Jewish holiday or fast on this day, when the setting is on
function holidayFor(r){return activeConfig&&activeConfig.flagHolidays?Kollel.jewishDay(r.date):null}
// A day needs review when something about it is uncertain: no evidence, gaps, or a holiday whose schedule was not changed.
function needsReview(r){if(r.reviewed)return false;if(holidayFor(r)&&!(activeConfig.dayChanges||{})[r.date])return true;return /No matching|separate stays/.test(r.notes)}
function chipsFor(r){const out=[],h=holidayFor(r);if(h)out.push([h.name,'hol']);if(/Schedule changed/.test(r.notes))out.push(['Schedule changed','plan']);if(/GPS-derived/.test(r.notes))out.push(['From GPS points','info']);if(r.reviewed)out.push(['Reviewed','ok']);else{if(/No matching/.test(r.notes))out.push(['No location evidence']);if(/separate stays/.test(r.notes))out.push(['Gaps deducted']);}return out}
// 437 minutes -> "7h 17m" (or "7 hours 17 minutes" in full)
function hm(minutes,full){const t=Math.round(minutes),h=Math.floor(t/60),m=t%60;if(full)return [h||!m?`${h} hour${h===1?'':'s'}`:'',m?`${m} minute${m===1?'':'s'}`:''].filter(Boolean).join(' ');return h&&m?`${h}h ${m}m`:h?`${h}h`:`${m}m`}
// Day label on a result card. Kolel: Hebrew day large, Hebrew month and the English date small. Regular: English date.
function dayLabel(date,fmt){const wd=el('span',{textContent:fmt({weekday:'short'},date).toUpperCase()});let h=null;try{if(mode==='kollel'&&Kollel.hebrewSupported())h=Kollel.hebrewDate(date)}catch{}
if(!h)return el('div',{class:'d'},wd,el('b',{textContent:fmt({day:'numeric'},date)}));
return el('div',{class:'d heb'},wd,el('b',{textContent:h.dayText,dir:'rtl',lang:'he'}),el('small',{textContent:h.monthHe,dir:'rtl',lang:'he'}),el('small',{class:'eng',textContent:fmt({month:'short',day:'numeric'},date)}))}
function render(){const rows=result.rows,tz=activeConfig.timezone,sch=activeConfig.schedule;const fmt=(o,d)=>Kollel.formatter({timeZone:'UTC',...o}).format(new Date(d+'T12:00Z'));
{const t=Math.round(rows.reduce((n,r)=>n+r.minutes,0)),h=Math.floor(t/60),m=t%60;$('hours').textContent=h;$('hoursWord').textContent=h===1?'hour':'hours';$('mins').textContent=m;$('minsWord').textContent=m===1?'minute':'minutes';$('minsPart').classList.toggle('hidden',!m);$('total').setAttribute('aria-label',hm(t,true))}$('dayCount').textContent=rows.filter(r=>r.minutes>0).length;const toReview=rows.filter(needsReview).length;$('reviewCount').textContent=toReview||'Nothing';drawHolidays(rows);const withHours=rows.filter(r=>r.minutes>0).length;$('dayWord').textContent=withHours===1?'day':'days';$('rangeText').textContent=`${fmt({month:'short',day:'numeric'},result.from)} – ${fmt({month:'short',day:'numeric',year:'numeric'},result.to)}${isDemo?' (demo)':''}`;const hr=mode==='kollel'&&hebrewRangeLabel(result.from,result.to);if(hr)$('rangeText').replaceChildren(el('span',{class:'hebMain',dir:'rtl',lang:'he',textContent:hr}),el('span',{class:'engSub',textContent:$('rangeText').textContent}));// Kolel: Hebrew dates first, English smaller
$('sheetCsv').disabled=$('detailCsv').disabled=$('plainPdf').disabled=false;$('resultsWrap').classList.remove('hidden');$('resultsEmpty').classList.add('hidden');
$('legend').replaceChildren(...sch.map((s,i)=>s.enabled?el('span',{},el('i',{style:'background:'+COLORS[i%COLORS.length]}),s.name):'').filter(Boolean));
const len=s=>{const [a,b]=[s.start,s.end].map(t=>t.split(':').map(Number));return (b[0]*60+b[1])-(a[0]*60+a[1])};
const cards=[];rows.forEach((r,index)=>{if($('onlyReview').checked&&!needsReview(r))return;
const track=el('div',{class:'track'});sch.forEach((s0,i)=>{const s=Kollel.daySchedule(activeConfig,r.date,i);if(!s||s.off)return;const ses=r.sessions[i],pct=ses?Math.min(100,ses.minutes/len(s)*100):0;track.append(el('span',{style:`flex:${len(s)}`},el('i',{style:`width:${pct}%;background:${COLORS[i%COLORS.length]}`})))});
const times=r.sessions.map((s,i)=>s?[sch[i].name,timeRange(s.start,s.end,tz)]:null).filter(Boolean);
const mid=el('div',{class:'mid'},track);if(times.length)mid.append(el('div',{class:'times2'},...times.map(([n,t])=>el('span',{},n+' ',el('b',{textContent:t})))));for(const [t,k] of chipsFor(r))mid.append(el('span',{class:'chip'+(k?' '+k:''),textContent:t}));
const card=el('button',{class:'day',type:'button',title:r.notes,'aria-label':`Review ${fmt({weekday:'long',month:'long',day:'numeric'},r.date)}, ${hm(r.minutes,true)}`},dayLabel(r.date,fmt),mid,el('div',{class:'h',textContent:hm(r.minutes)}));card.onclick=()=>openEdit(index);cards.push(card)});
$('results').replaceChildren(...cards);if(!cards.length)$('results').append(el('p',{class:'hint',textContent:'No days to display for these filters.'}))}
$('onlyReview').onchange=()=>{if(result)render()};
function hhmm(t){const p=Kollel.parts(t,activeConfig.timezone);return p.hour+':'+p.minute}
function openEdit(index,openPlan){editing=index;const r=result.rows[index];$('editTitle').textContent='Review '+new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'}).format(new Date(r.date+'T12:00Z'))+(hebrewLabel(r.date)?' · '+hebrewLabel(r.date):'');$('editFields').replaceChildren();activeConfig.schedule.forEach((block,i)=>{const p=Kollel.daySchedule(activeConfig,r.date,i);if(!p||p.off){$('editFields').append(el('input',{id:'edit'+i,type:'hidden',value:''}));return}$('editFields').append(el('label',{class:'field',htmlFor:'edit'+i,textContent:`${block.name} (${p.start}–${p.end})`}),el('input',{id:'edit'+i,class:'txt',placeholder:p.start+'-'+p.end,value:r.sessions[i]?.intervals.map(v=>hhmm(v.start)+'-'+hhmm(v.end)).join(', ')||''}))});drawDayPlan(r);if(openPlan){$('dayPlan').open=true;setTimeout(()=>$('dayPlanSum').scrollIntoView({block:'nearest'}),50)}$('editNotes').value=r.notes;$('editError').textContent='';$('editor').showModal()}
$('cancelEdit').onclick=()=>$('editor').close();
// "Change this day's schedule" in the day review: times per seder, or no seder, for this date only
function drawDayPlan(r){const ch=dayChanges[r.date]||{},rows=[];activeConfig.schedule.forEach((b,i)=>{const usual=Kollel.daySchedule({...activeConfig,dayChanges:{}},r.date,i);if(!usual)return;const o=ch[i]||{},off=!!o.off;
const st=el('input',{type:'time',id:'dpStart'+i,value:o.start||usual.start,disabled:off,'aria-label':b.name+' start this day'}),en=el('input',{type:'time',id:'dpEnd'+i,value:o.end||usual.end,disabled:off,'aria-label':b.name+' end this day'});
const no=el('input',{type:'checkbox',id:'dpOff'+i,checked:off});no.onchange=()=>{st.disabled=en.disabled=no.checked;row.classList.toggle('off',no.checked)};
const row=el('div',{class:'dpRow'+(off?' off':''),style:'--c:'+COLORS[i%COLORS.length]},el('b',{textContent:b.name}),el('div',{class:'times'},st,el('span',{textContent:'to'}),en),el('label',{class:'dpOff'},no,el('span',{textContent:mode==='kollel'?'No seder':'Off this day'})));rows.push(row)});
const hd=holidayFor(r);$('dpHoliday').textContent=hd?hd.name+(hd.kind==='fast'?' (fast day)':hd.kind==='yomtov'?' (Yom Tov)':hd.kind==='chol'?'':'')+'. ':'';$('dayPlanRows').replaceChildren(...rows);$('dayPlanError').textContent='';const has=!!dayChanges[r.date];$('dayPlan').open=has;$('dayPlanSum').textContent=has?'Schedule changed for this day':'Change this day\u2019s schedule';$('dayPlanReset').classList.toggle('hidden',!has);$('dayPlan').classList.toggle('has',has)}
// Jewish calendar box above the day list: each flagged day, and whether it has been dealt with
function drawHolidays(rows){const box=$('holidays'),list=[];rows.forEach((r,i)=>{const h=holidayFor(r);if(h)list.push([r,i,h])});box.classList.toggle('hidden',!list.length);if(!list.length){box.replaceChildren();return}
const fmt=d=>Kollel.formatter({timeZone:'UTC',weekday:'short',month:'short',day:'numeric'}).format(new Date(d+'T12:00Z'));
box.replaceChildren(el('div',{class:'holHead',textContent:'Jewish calendar'}),el('p',{textContent:(mode==='kollel'?'The sedarim':'Your schedule')+' may be different on these days. Tap one to change its schedule.'}),...list.map(([r,i,h])=>{const done=(activeConfig.dayChanges||{})[r.date]?'Schedule changed':r.reviewed?'Reviewed':'';
const b=el('button',{type:'button',class:'holRow'+(done?' done':'')},el('span',{class:'holDate',textContent:fmt(r.date)}),el('span',{class:'holName',textContent:h.name}),el('span',{class:'holAct',textContent:done?'\u2713 '+done:'Change schedule'}));b.onclick=()=>openEdit(i,true);return b}))}
function setDayChange(date,change){if(change)dayChanges[date]=change;else delete dayChanges[date];activeConfig={...activeConfig,dayChanges:JSON.parse(JSON.stringify(dayChanges))};saveSettings();worker.postMessage({type:'day',date,config:activeConfig})}
$('dayPlanApply').onclick=()=>{try{const r=result.rows[editing],change={},used=[];activeConfig.schedule.forEach((b,i)=>{const usual=Kollel.daySchedule({...activeConfig,dayChanges:{}},r.date,i);if(!usual)return;if($('dpOff'+i).checked){change[i]={off:true};return}const start=$('dpStart'+i).value,end=$('dpEnd'+i).value;if(!start||!end||start>=end)throw Error(b.name+': the end must be after the start.');if(used.some(u=>u.start<end&&u.end>start))throw Error('Sedarim cannot overlap.');used.push({start,end});if(start!==usual.start||end!==usual.end)change[i]={start,end}});setDayChange(r.date,Object.keys(change).length?change:null)}catch(e){$('dayPlanError').textContent=e.message}};
$('dayPlanAllOff').onclick=()=>{document.querySelectorAll('#dayPlanRows input[type=checkbox]').forEach(x=>{x.checked=true;x.dispatchEvent(new Event('change'))})};
$('dayPlanReset').onclick=()=>setDayChange(result.rows[editing].date,null);
$('editForm').onsubmit=e=>{e.preventDefault();try{const row=result.rows[editing],used=[];const sessions=activeConfig.schedule.map((block,i)=>{const value=$('edit'+i).value.trim();if(!value)return null;const name=activeConfig.schedule[i].name,schedule=Kollel.daySchedule(activeConfig,row.date,i);if(!schedule||schedule.off)throw Error(name+' does not count on this day. Change the schedule first.');const intervals=value.split(',').map(s=>{const m=s.trim().match(/^(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})$/);if(!m||m[1]>=m[2]||m[1]<schedule.start||m[2]>schedule.end||![m[1],m[2]].every(x=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x)))throw Error(name+': enter valid, ordered times within its scheduled hours.');return {start:Kollel.localTime(row.date,m[1],activeConfig.timezone),end:Kollel.localTime(row.date,m[2],activeConfig.timezone)}}).sort((a,b)=>a.start-b.start);for(let j=1;j<intervals.length;j++)if(intervals[j].start<intervals[j-1].end)throw Error(name+': intervals overlap.');for(const v of intervals){if(used.some(x=>x.start<v.end&&x.end>v.start))throw Error('Time blocks cannot count the same minutes twice.');used.push(v)}const old=row.sessions[i];return {start:intervals[0].start,end:intervals.at(-1).end,actualStart:old?.actualStart??intervals[0].start,actualEnd:old?.actualEnd??intervals.at(-1).end,minutes:intervals.reduce((n,v)=>n+(v.end-v.start)/60000,0),intervals}});row.sessions=sessions;row.minutes=sessions.reduce((n,s)=>n+(s?.minutes||0),0);row.notes=$('editNotes').value.trim();if(!row.notes.includes('Manually reviewed'))row.notes+=(row.notes?'; ':'')+'Manually reviewed; credited times may be adjusted';row.reviewed=true;render();$('editor').close()}catch(err){$('editError').textContent=err.message}};
$('exportSettings').onclick=()=>download(JSON.stringify(config(),null,2),'location-settings.json','application/json');$('importSettings').onchange=async()=>{try{apply(JSON.parse(await $('importSettings').files[0].text()));invalidate();saveSettings();status('Settings imported.')}catch(e){status(e.message,true)}$('importSettings').value=''};
$('reset').onclick=()=>{try{for(const k of ['timeline-calculator-v1','timeline-calculator-form-v1','timeline-calculator-welcomed'])localStorage.removeItem(k)}catch{}location.reload()};
$('clear').onclick=()=>{if(worker)worker.terminate();worker=null;loaded=false;running=false;leaveDemo();showFile(null);showPlaces([]);open[1]=true;invalidate();updateUI();status('History removed from this tab. Saved settings are unchanged.')};
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>{open[b.dataset.open]=true;updateUI()};
function updateUI(){
const done={1:loaded,2:hasLocation(),3:!!result};
$('sum1').textContent=loaded?`${fileLabel}: ${$('fileInfo').textContent}`:'';
const sch=document.getElementById('name0')?config():null;if(sch){const on=sch.schedule.filter(s=>s.enabled);$('sum3').textContent=`${on.length} time block${on.length===1?'':'s'}: ${on.map(s=>s.name).join(', ')}. ${describeDays(on)}`;refreshMonthBtn()}
const next=$('barNext');
for(const s of document.querySelectorAll('.step')){const n=+s.dataset.step,isDone=n<4&&done[n];s.classList.toggle('done',!!isDone);s.classList.toggle('collapsed',!!isDone&&n<4&&!open[n]);s.classList.toggle('todo',n===4&&!result);s.querySelector('.rail b').innerHTML=isDone||(n===4&&result)?ICON.check:n}
next.disabled=running;
if(!loaded){next.textContent=running?'Reading file…':'Choose Timeline file';next.onclick=()=>$('file').click()}
else if(!hasLocation()){next.textContent='Choose your place on the map';next.onclick=()=>$('openMap').click()}
else if(!result){next.textContent=running?'Calculating…':datesReady()?'Calculate hours':'Choose your dates';next.onclick=datesReady()?calculate:chooseDatesFirst}
else{next.textContent=mode==='kollel'?'Download Duch':'Download CSV';next.onclick=mode==='kollel'?downloadHebrewForm:sheetCsv}}
document.addEventListener('input',e=>{if(e.target.closest('#s3'))updateUI()});
if(hasLocation())open[2]=false;
refreshArea();updateUI();
function openGuide(id){const d=$('guide');if(!d.open)d.showModal();playGuideVideo();const t=id&&document.getElementById(id);d.querySelector('.gBody').scrollTop=t?t.offsetTop-70:0}
document.addEventListener('click',e=>{const b=e.target.closest('[data-guide]');if(b){e.preventDefault();openGuide(b.dataset.guide)}const a=e.target.closest('.gToc a');if(a){e.preventDefault();openGuide(a.getAttribute('href').slice(1))}});
$('guideClose').onclick=()=>$('guide').close();
// How-to videos (Android, iPhone): only the chosen one plays, only while the guide is open; a missing file (offline copy) hides the videos.
let guideVid=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iphone':'android',vidsMissing=false;
const guideVideos=()=>[...document.querySelectorAll('#gVids video')];
function showGuideVideo(){for(const v of guideVideos()){const on=!vidsMissing&&v.dataset.vid===guideVid;v.hidden=!on;if(!on)v.pause()}for(const b of document.querySelectorAll('.gTabs button'))b.setAttribute('aria-selected',b.dataset.vid===guideVid);document.querySelector('.gTabs').hidden=vidsMissing;$('gBig').hidden=vidsMissing}
function playGuideVideo(){showGuideVideo();const v=guideVideos().find(v=>!v.hidden);if(!v)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches){v.controls=true;return}v.play().catch(()=>{})}
document.querySelector('.gTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;guideVid=b.dataset.vid;playGuideVideo()});
for(const v of guideVideos())v.querySelector('source').addEventListener('error',()=>{vidsMissing=true;showGuideVideo()});
showGuideVideo();
// Full screen: native player on iPhone; elsewhere the Fullscreen API, turned sideways on phones so the video fills the screen.
function bigGuideVideo(){const v=guideVideos().find(v=>!v.hidden);if(!v)return;v.play().catch(()=>{});
 if(v.requestFullscreen&&document.fullscreenEnabled){v.controls=true;v.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock(v.videoHeight>v.videoWidth?'portrait':'landscape').catch(()=>{})).catch(()=>{v.controls=false})}
 else if(v.webkitEnterFullscreen){v.webkitEnterFullscreen()}}
$('gBig').onclick=bigGuideVideo;for(const v of guideVideos())v.addEventListener('click',()=>{if(!v.controls)bigGuideVideo()});
document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement)return;try{screen.orientation.unlock()}catch{}for(const v of guideVideos())v.controls=matchMedia('(prefers-reduced-motion: reduce)').matches});
$('guide').addEventListener('close',()=>guideVideos().forEach(v=>v.pause()));$('guide').addEventListener('click',e=>{if(e.target.id==='guide')$('guide').close()});
if(/^#(guide|privacy|terms)$/.test(location.hash))openGuide({'#guide':'g-use','#privacy':'g-privacy','#terms':'g-terms'}[location.hash]);
$('mapBtn').onclick=()=>$('openMap').click();$('clearPlace').onclick=()=>{$('lat').value='';$('lon').value='';areaMode='circle';selectionBounds=null;try{const k='timeline-calculator-v1',c=JSON.parse(localStorage.getItem(k)||'null');if(c){c.lat='';c.lon='';c.areaMode='circle';c.bounds=null;localStorage.setItem(k,JSON.stringify(c))}}catch{}refreshArea();invalidate();open[2]=true;updateUI();status('Place cleared.')};
uiReady=true;setMode(mode,false);
// First visit: ask once whether this is for Kolel Menachem or regular hours. Not shown to returning users.
(function(){const W='timeline-calculator-welcomed';let seen=true;try{seen=!!localStorage.getItem(W)||!!localStorage.getItem('timeline-calculator-v1')}catch{}
const d=$('welcome');let chosen=false;d.addEventListener('cancel',e=>e.preventDefault());
// A choice is required: if the browser closes it anyway (e.g. Escape or Back), show it again.
d.addEventListener('close',()=>{if(!chosen)requestAnimationFrame(()=>{if(!d.open)d.showModal()})});
d.querySelectorAll('[data-welcome]').forEach(b=>b.onclick=()=>{chosen=true;try{localStorage.setItem(W,'1')}catch{}d.close();if(b.dataset.welcome==='kollel'&&mode!=='kollel'){setMode('kollel',true);settingsChanged();status('Kolel Menachem set up: sedarim, place and Hebrew form.')}saveSettings()});
if(!seen&&!/^#(guide|privacy|terms)$/.test(location.hash)&&typeof d.showModal==='function')d.showModal()})();
// Hide the bottom bar while the results card's own download button is on screen, so the same button never shows twice.
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>$('bar').classList.toggle('tucked',e.isIntersecting),{rootMargin:'0px 0px -60px 0px'}).observe($('downloads'));
