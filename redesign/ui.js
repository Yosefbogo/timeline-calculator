// Redesigned front end (side-by-side test). Layered on the same app code and engine: one screen at a time,
// a month calendar for results. Appended after app.js, so it shares its scope.
(function(){
const svg=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const main=document.querySelector('main'),B=document.body;
const top=el('div',{id:'rTop'},el('button',{id:'rBack',type:'button',class:'rIcon',innerHTML:svg('M15 6l-6 6 6 6'),'aria-label':'Back'}),el('b',{id:'rTitle'}),el('button',{id:'rGear',type:'button',class:'rIcon',innerHTML:svg('M4 7h10M18 7h2M4 17h4M12 17h8M14 7a2 2 0 104 0 2 2 0 10-4 0M8 17a2 2 0 104 0 2 2 0 10-4 0'),'aria-label':'Settings'}));
const home=el('section',{id:'rHome',class:'rScreen'}),month=el('section',{id:'rMonth',class:'rScreen'}),setupHead=el('div',{id:'rSetupHead',class:'rScreen'}),done=el('button',{id:'rDone',type:'button',class:'rCta'});
const fileHint=el('button',{type:'button',id:'rGo',class:'rCta',textContent:'Continue'});
main.prepend(top,home,month,setupHead);$('s3').after(done);$('s1').querySelector('.stepBody').append(fileHint);
const choice=(cls,icon,title,sub,go)=>{const b=el('button',{type:'button',class:'rChoice '+cls},el('span',{class:'rArt',innerHTML:svg(icon)}),el('span',{},el('b',{textContent:title}),el('small',{textContent:sub})));b.onclick=go;return b};
home.append(el('h1',{textContent:'Your hours, straight from your phone.'}),el('p',{textContent:'Add your Google Timeline file and get your report.'}),
choice('hero','M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6','Kolel Menachem','Sedarim, place and Yom Tov days are set for you',()=>pick('kollel')),
choice('','M12 7v5l3 2M3 12a9 9 0 1018 0 9 9 0 10-18 0','My own hours','Any place, any schedule. CSV or a simple PDF',()=>pick('hours')),
el('p',{class:'rLock',textContent:'Your location history never leaves this phone.'}),el('button',{type:'button',class:'linkBtn',textContent:'Guide & privacy',onclick:()=>openGuide('g-use')}));
let screen='home',from='home',auto=false;
function pick(m){if(m!==mode){datesChosen=false;customDates=false;$('from').value=$('to').value='';$('hebrewMonth').value='';setMode(m,true);settingsChanged()}else if(m==='kollel'&&!hasLocation())useKM(true);saveSettings();go(m==='kollel'?'month':'file')}
function drawMonths(){const rows=[...$('hebrewMonth').options].filter(o=>o.value).slice(0,8).map((o,i)=>{const [f,t]=o.value.split('|'),h=Kollel.hebrewDate(f);
const b=el('button',{type:'button',class:'rMonthBtn'+(i===0?' now':'')},el('span',{dir:'rtl',lang:'he',textContent:`${h.monthHe} ${h.yearText}`}),el('small',{textContent:(i===0?'This month · ':'')+`${shortDate(f)} – ${shortDate(t)}`}));
b.onclick=()=>{datesChosen=true;customDates=false;setRange(f,t);next()};return b});
month.replaceChildren(el('h1',{textContent:'Which month?'}),el('p',{textContent:'Pick the Duch you are filling in.'}),...rows,el('button',{type:'button',class:'linkBtn',textContent:'Other dates…',onclick:()=>go('setup')}))}
// after a choice: get the file, then the results
function next(){if(!loaded)go('file');else run()}
function run(){if(!hasLocation()||!datesReady()){go('setup');return}go('results');if(!result&&!running)calculate()}
function go(s){if(s!==screen&&screen!=='setup')from=screen;screen=s;paint();window.scrollTo(0,0)}
function paint(){B.dataset.screen=screen;B.dataset.mode=mode;const k=mode==='kollel';
$('rTitle').textContent=screen==='setup'?(k?'Kolel settings':'Place & hours'):screen==='home'?'Timeline Calculator':k?'Kolel Menachem':'My hours';
if(screen==='month')drawMonths();
if(screen==='setup'){open[2]=open[3]=true;for(const id of ['s2','s3'])$(id).classList.remove('collapsed','done');drawWeek()}
done.textContent=screen==='setup'&&loaded?'Show my hours':'Done';fileHint.classList.toggle('hidden',!loaded)}
function drawWeek(){const c=config(),on=c.schedule.map((s,i)=>[s,i]).filter(([s])=>s.enabled),min=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const all=on.flatMap(([s])=>[s,...Object.values(s.weekTimes||{})]),a=Math.min(...all.map(s=>min(s.start))),z=Math.max(...all.map(s=>min(s.end)));
const rows=WEEK.map((d,k)=>{const bars=on.filter(([s])=>s.days.includes(k)).map(([s,i])=>{const t=Kollel.weekTimes(s,k);return el('i',{style:`left:${(min(t.start)-a)/(z-a)*100}%;width:${(min(t.end)-min(t.start))/(z-a)*100}%;background:${COLORS[i%COLORS.length]}`,title:`${s.name} ${t.start}–${t.end}`})});
return bars.length?el('div',{class:'wk'},el('span',{textContent:d.slice(0,3)}),el('span',{class:'wkT'},...bars)):''});
setupHead.replaceChildren(el('h1',{textContent:'The week at a glance'}),...(on.length&&z>a?rows:[]),el('div',{class:'rKey'},...on.map(([s,i])=>el('span',{},el('i',{style:'background:'+COLORS[i%COLORS.length]}),s.name))))}
const cal=el('div',{id:'rCal'}),look=el('div',{id:'rLook'}),more=el('details',{class:'more',id:'rMore'},el('summary',{textContent:'More downloads'}),el('div',{}));
document.querySelector('#resultsWrap .resDays').prepend(cal,$('legend'),look);$('downloads').after(more);
function drawCal(){const rows=result.rows,now=new Date(),today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`,k=mode==='kollel'&&Kollel.hebrewSupported(),F=(o,d)=>Kollel.formatter({timeZone:'UTC',...o}).format(new Date(d+'T12:00Z'));
const months=new Map();rows.forEach((r,i)=>{const h=k?Kollel.hebrewDate(r.date):null,key=k?`${h.monthHe} ${h.yearText}`:F({month:'long',year:'numeric'},r.date);if(!months.has(key))months.set(key,[]);months.get(key).push([r,i,h])});
cal.replaceChildren(...[...months].map(([name,list])=>{const g=el('div',{class:'rGrid',dir:k?'rtl':'ltr'},...WEEK.map((d,n)=>el('span',{class:'rHd',textContent:k?WEEKDAY_HE[n]:d[0]})));
const lead=new Date(list[0][0].date+'T12:00Z').getUTCDay();for(let n=0;n<lead;n++)g.append(el('span'));let prev=Date.parse(list[0][0].date);
for(const [r,i,h] of list){for(let gap=(Date.parse(r.date)-prev)/86400000-1;gap>0;gap--)g.append(el('span'));prev=Date.parse(r.date);
const used=activeConfig.schedule.some((_,j)=>{const p=Kollel.daySchedule(activeConfig,r.date,j);return p&&!p.off}),hol=holidayFor(r),need=needsReview(r)&&(r.date<today||!!hol);/* days still to come are not problems */
const c=el('button',{type:'button',class:'rCell'+(!used&&!r.minutes?' idle':'')+(r.minutes?' has':'')+(used&&need?' look':'')+(hol?' hol':''),'aria-label':`${F({weekday:'long',month:'long',day:'numeric'},r.date)}, ${hm(r.minutes,true)}${need?', needs a look':''}`},
el('b',{textContent:h?h.dayText:F({day:'numeric'},r.date)}),el('span',{class:'rDots'},...r.sessions.map((s,j)=>s?el('i',{style:'background:'+COLORS[j%COLORS.length]}):'').filter(Boolean)),el('small',{dir:'ltr',textContent:used||r.minutes?hm(r.minutes):''}));c.onclick=()=>openEdit(i);g.append(c)}
return el('div',{},months.size>1?el('h3',{textContent:name}):'',g)}));
const bad=rows.map((r,i)=>[r,i]).filter(([r])=>needsReview(r)&&(r.date<today||!!holidayFor(r))&&activeConfig.schedule.some((_,j)=>{const p=Kollel.daySchedule(activeConfig,r.date,j);return p&&!p.off}));
$('reviewCount').textContent=bad.length||'Nothing';
look.replaceChildren(el('h2',{textContent:bad.length?`${bad.length} day${bad.length===1?'':'s'} to check`:'Everything looks right'}),...bad.map(([r,i])=>{const h=holidayFor(r),why=h?[h.name,'The schedule may be different']:/No matching/.test(r.notes)?['No location found','Phone off, or you weren’t there?']:['Left and came back','Time away is not counted'];
const b=el('button',{type:'button',class:'rIssue'+(h?' p':'')},el('span',{class:'rDt'},el('b',{textContent:F({month:'short',day:'numeric'},r.date)}),el('small',{textContent:k?Kollel.hebrewDate(r.date).dayText:F({weekday:'short'},r.date)})),el('span',{class:'rTx'},el('b',{textContent:why[0]}),why[1]),el('span',{class:'rGoTxt',textContent:'Check'}));b.onclick=()=>openEdit(i,!!h);return b}))}
function tidy(){const k=mode==='kollel',box=more.lastChild;box.append($('sheetCsv'),$('detailCsv'),$('plainPdf'),$('formDetails'));if(!k){$('downloads').append($('sheetCsv'),$('plainPdf'))}else $('downloads').append($('printForm'))}
const oRender=render;render=function(){oRender();drawCal();tidy()};
const oMode=setMode;setMode=function(m,f){oMode(m,f);tidy()};
const oUpdate=updateUI;updateUI=function(){oUpdate();fileHint.classList.toggle('hidden',!loaded);if(screen==='setup'){for(const id of ['s2','s3'])$(id).classList.remove('collapsed','done');drawWeek()}
if(auto&&loaded&&!running){auto=false;setTimeout(()=>{if(screen==='file')run()},0)}};
$('file').addEventListener('change',()=>{auto=true});$('demo').addEventListener('click',()=>{auto=true});
fileHint.onclick=run;done.onclick=()=>{if(loaded)run();else go(from==='setup'?'home':from)};
$('rGear').onclick=()=>go('setup');
$('rBack').onclick=()=>go(screen==='setup'?from:screen==='results'?(mode==='kollel'?'month':'file'):screen==='file'&&mode==='kollel'?'month':'home');
tidy();paint();
})();
