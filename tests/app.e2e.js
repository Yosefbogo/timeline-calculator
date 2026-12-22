// End-to-end checks of the real page in a phone-sized and a desktop browser.
// Run after `node build.js`:  node --test tests/app.e2e.js
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium) and Python 3 for a local server.
// Every request outside the local server is blocked and recorded, so the privacy rules are checked too.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
let chromium,devices;try{({chromium,devices}=require('playwright'))}catch{}
const ROOT=path.join(__dirname,'..'),PORT=8700+Math.floor(Math.random()*200),BASE=`http://127.0.0.1:${PORT}/`;
const skip=!chromium&&'Playwright is not installed';
let server,browser;
before(async()=>{if(skip)return;server=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:ROOT,stdio:'ignore'});
 for(let i=0;i<50;i++){try{await fetch(BASE);break}catch{await new Promise(r=>setTimeout(r,100))}}browser=await chromium.launch()});
after(async()=>{await browser?.close();server?.kill()});

// A fresh page; `welcomed` skips the first-visit pop-up. Returns the page, its errors and outside requests.
async function open({phone=true,welcomed=true,settings,viewport}={}){
 const ctx=await browser.newContext({...(phone?devices['Pixel 7']:{viewport:viewport||{width:1440,height:900}}),acceptDownloads:true});
 const outside=[],errors=[];
 await ctx.route(u=>!u.href.startsWith(BASE),r=>{outside.push(r.request().url());r.abort()});
 await ctx.addInitScript(([w,s])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');if(w)localStorage.setItem('timeline-calculator-welcomed','1');if(s)localStorage.setItem('timeline-calculator-v1',JSON.stringify(s))},[welcomed,settings]);
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(BASE);await page.waitForFunction(()=>window.uiReady===true||typeof updateUI==='function');
 return {page,ctx,errors,outside}}
const ev=(page,fn,arg)=>page.evaluate(fn,arg);
async function demo(page){await page.click('#demo');await page.waitForFunction(()=>typeof loaded!=='undefined'&&loaded);
 for(let i=0;i<6&&!(await ev(page,()=>!!(typeof result!=='undefined'&&result)));i++){await page.click('#barNext');await page.waitForTimeout(400)}
 await page.waitForFunction(()=>typeof result!=='undefined'&&result)}
async function grab(page,id){const [d]=await Promise.all([page.waitForEvent('download'),ev(page,i=>document.getElementById(i).click(),id)]);
 return {name:d.suggestedFilename(),text:fs.readFileSync(await d.path(),'latin1')}}
const KM={lat:40.66863,lon:-73.94208,radius:19};

test('first visit: the pop-up cannot be dismissed, and choosing Kolel Menachem is remembered',{skip},async()=>{
 const {page,ctx,errors,outside}=await open({welcomed:false});
 assert.ok(await page.isVisible('#welcome'));
 await page.keyboard.press('Escape');await page.waitForTimeout(150);assert.ok(await page.isVisible('#welcome'),'Escape must not close it');
 await page.click('[data-welcome=kollel]');assert.ok(!(await page.isVisible('#welcome')));
 const s=await ev(page,()=>[mode,Number($('lat').value),Number($('ignoreBreaks').value),$('timezone').value]);
 assert.deepEqual(s,['kollel',KM.lat,10,'America/New_York']);
 await page.reload();await page.waitForTimeout(200);
 assert.ok(!(await page.isVisible('#welcome')),'shown only once');
 assert.equal(await ev(page,()=>mode),'kollel');assert.equal(await page.textContent('#placeTitle'),'Kolel Menachem');
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);await ctx.close()});

test('regular hours demo: total, CSV with place columns and a clean file name; nothing leaves the device',{skip},async()=>{
 const {page,ctx,errors,outside}=await open();await demo(page);
 assert.equal(await page.textContent('#total'),'15 hours 48 minutes');
 const csv=await grab(page,'sheetCsv');assert.equal(csv.name,'hours-Nov-2-6-2026-demo.csv');
 const lines=csv.text.split('\r\n');assert.ok(lines[0].startsWith('"Day"'));assert.ok(lines[0].endsWith('"Area","Center latitude","Center longitude","Radius (ft)","Radius (m)","North","South","East","West"'));
 assert.match(lines[1],/"Circle","40.67","-73.94","66"/);
 const iv=await grab(page,'detailCsv');assert.equal(iv.name,'hours-Nov-2-6-2026-intervals-demo.csv');
 const pdf=await grab(page,'plainPdf');assert.ok(pdf.text.startsWith('%PDF-'));assert.equal(pdf.name,'hours-Nov-2-6-2026-demo.pdf');
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);await ctx.close()});

test('kolel mode: sedarim, 10-minute breaks, Hebrew form PDF named after the Hebrew month',{skip},async()=>{
 const {page,ctx,errors}=await open();await page.click('#demo');await page.waitForFunction(()=>loaded);
 await ev(page,()=>{setMode('kollel',true);settingsChanged()});
 assert.deepEqual(await ev(page,()=>config().schedule.map(s=>s.name)),['Chassidus','Nigla Aleph','Nigla Beis']);
 assert.equal(await ev(page,()=>config().ignoreBreaks),10);
 await ev(page,()=>calculate());await page.waitForFunction(()=>result);
 await ev(page,()=>{$('formName').value='Test'});
 const pdf=await grab(page,'printForm');assert.ok(pdf.text.startsWith('%PDF-'));assert.match(pdf.name,/^kolel-[A-Za-z-]+-demo\.pdf$/);
 assert.deepEqual(errors,[]);await ctx.close()});

test('short breaks: counting breaks up to 15 minutes credits the 4:00–4:15 gap',{skip},async()=>{
 const {page,ctx,errors}=await open();await demo(page);
 await ev(page,()=>{$('ignoreBreaks').value=15;$('ignoreBreaks').dispatchEvent(new Event('change',{bubbles:true}));calculate()});
 await page.waitForFunction(()=>document.getElementById('total').textContent==='16 hours 3 minutes');
 assert.match(await ev(page,()=>result.rows[0].notes),/1 short break of up to 15 min counted as present/);
 assert.deepEqual(errors,[]);await ctx.close()});

test('changing a setting clears old results until you calculate again',{skip},async()=>{
 const {page,ctx}=await open();await demo(page);
 await ev(page,()=>{$('maxGap').value=7;$('maxGap').dispatchEvent(new Event('change',{bubbles:true}))});
 assert.equal(await ev(page,()=>result),null);assert.ok(await ev(page,()=>$('sheetCsv').disabled));await ctx.close()});

test('place step: preset, clear, quick picks without duplicates, feet stored as meters',{skip},async()=>{
 const {page,ctx,errors}=await open();
 await ev(page,()=>$('s2').classList.remove('collapsed'));
 assert.equal(await page.textContent('#placeTitle'),'Choose on map');
 await page.click('#kmPreset');assert.equal(await page.textContent('#placeTitle'),'Kolel Menachem');
 assert.ok(await ev(page,()=>$('placePicks').classList.contains('hidden')),'chosen preset is not listed again');
 assert.equal(await ev(page,()=>config().radius),18.9,'62 ft');
 await ev(page,()=>$('s2').classList.remove('collapsed'));await page.click('#clearPlace');assert.equal(await page.textContent('#placeTitle'),'Choose on map');
 await page.click('details.coords summary');await page.fill('#lat','40.7');await page.fill('#lon','-74');await page.fill('#radius','100');await page.press('#radius','Tab');
 assert.equal(await ev(page,()=>config().radius),30.48);assert.equal(await page.textContent('#placeTitle'),'Your pin');
 assert.equal(await ev(page,()=>config().maxAccuracy),99.97);
 assert.deepEqual(errors,[]);await ctx.close()});

test('saved settings from older versions load: meters → feet, old Kolel pin moved, dates start unchosen',{skip},async()=>{
 const old={lat:40.66876,lon:-73.94163,radius:21,maxAccuracy:100,maxGap:5,timezone:'America/New_York',days:[0,1,2,3,4,5],fridayMorningOnly:true,mode:'kollel',schedule:[{name:'Chassidus',enabled:true,start:'08:00',end:'09:00'},{name:'Nigla Aleph',enabled:true,start:'11:00',end:'14:00'},{name:'Nigla Beis',enabled:true,start:'15:30',end:'19:00'}]};
 const {page,ctx,errors}=await open({settings:old});
 assert.deepEqual(await ev(page,()=>[Number($('lat').value),Number($('radius').value),Number($('maxAccuracy').value),Number($('ignoreBreaks').value)]),[KM.lat,62,328,10]);
 assert.equal(await ev(page,()=>datesChosen),false,'dates are chosen fresh each visit');
 assert.deepEqual(errors,[]);await ctx.close()});

test('map: opens on Kolel Menachem; tiles and search are requested only after it is opened, never with history',{skip},async()=>{
 const {page,ctx,errors,outside}=await open({settings:{...KM,areaMode:'circle',days:[0,1,2,3,4,5],schedule:[{name:'A',enabled:true,start:'08:00',end:'09:00'}],timezone:'America/New_York',maxGap:5,maxAccuracy:100,mode:'kollel'}});
 await demo(page);assert.deepEqual(outside,[],'nothing before the map opens');
 await ev(page,()=>$('s2').classList.remove('collapsed'));await page.click('#mapBtn');await page.waitForSelector('#mapDialog[open]');
 await page.waitForTimeout(500);
 assert.ok(outside.length>0&&outside.every(u=>/^https:\/\/([abc]\.)?tile\.openstreetmap\.org\//.test(u)),'only OpenStreetMap tiles: '+outside.slice(0,3));
 await page.fill('#mapFindText','Kingston Ave');await page.press('#mapFindText','Enter');await page.waitForTimeout(300);
 const q=outside.find(u=>u.includes('nominatim'));assert.ok(q,'search sent on Go');
 assert.ok(!/Demo|visit|semantic/i.test(decodeURIComponent(q)),'search carries only the typed text and map view');
 // keyboard only: Enter on the map selects its centre, then Use this location
 await page.click('#mapRestart');await page.focus('#mapCanvas');await page.keyboard.press('ArrowUp');await page.keyboard.press('Enter');
 assert.equal(await ev(page,()=>$('mapApply').disabled),false);await page.focus('#mapApply');await page.keyboard.press('Enter');
 assert.equal(await ev(page,()=>$('mapDialog').open),false);assert.notEqual(await ev(page,()=>document.activeElement),null);
 assert.ok(await ev(page,()=>document.activeElement!==document.body),'focus returns to the page');
 assert.ok(await ev(page,()=>JSON.parse(localStorage.getItem('timeline-calculator-v1')).lat>40.6686),'saved right away');
 assert.deepEqual(errors,[]);await ctx.close()});

test('offline download is the clean app, without anything from this session',{skip},async()=>{
 const {page,ctx}=await open();await demo(page);await ev(page,()=>{$('formName').value='Private Name'});
 const f=await grab(page,'offline');assert.equal(f.name,'Timeline-Calculator.html');
 assert.ok(!f.text.includes('Private Name')&&!f.text.includes('7 visits, 0 GPS points')&&!f.text.includes('15.80'));
 assert.ok(f.text.includes('id="engine"'));await ctx.close()});

test('guide: Android/iPhone video switch and full screen button',{skip},async()=>{
 const {page,ctx,errors}=await open();await ev(page,()=>openGuide('g-file'));await page.waitForTimeout(300);
 assert.deepEqual(await ev(page,()=>[...document.querySelectorAll('#gVids video')].map(v=>v.hidden)),[false,true]);
 await page.click('.gTabs [data-vid=iphone]');
 assert.deepEqual(await ev(page,()=>[...document.querySelectorAll('#gVids video')].map(v=>v.hidden)),[true,false]);
 assert.ok(await page.isVisible('#gBig'));assert.deepEqual(errors,[]);await ctx.close()});

test('computer screen: results in two columns; phone: one column',{skip},async()=>{
 const d=await open({phone:false});await demo(d.page);
 assert.notEqual(await ev(d.page,()=>getComputedStyle($('resultsWrap')).display),'block');
 const [days,dl]=await ev(d.page,()=>[document.querySelector('.resDays').getBoundingClientRect().left,$('downloads').getBoundingClientRect().left]);
 assert.ok(dl>days+300,'downloads sit right of the days');await d.ctx.close();
 const m=await open();await demo(m.page);assert.equal(await ev(m.page,()=>getComputedStyle($('resultsWrap')).display),'block');await m.ctx.close()});

test('demo borrows the place, time zone and dates, and gives them back when removed',{skip},async()=>{
 const {page,ctx,errors}=await open({settings:{...KM,areaMode:'circle',timezone:'America/Chicago',schedule:[{name:'Day',enabled:true,start:'09:00',end:'17:00'}],days:[1,2,3,4,5],breaksPreset:1}});
 await demo(page);assert.equal(await ev(page,()=>$('timezone').value),'America/New_York');
 await ev(page,()=>$('clear').click());
 assert.deepEqual(await ev(page,()=>[Number($('lat').value),Number($('lon').value),$('timezone').value,$('from').value,datesChosen]),[KM.lat,KM.lon,'America/Chicago','',false]);
 const saved=await ev(page,()=>JSON.parse(localStorage.getItem('timeline-calculator-v1')));assert.equal(saved.lat,KM.lat);assert.equal(saved.timezone,'America/Chicago');
 assert.equal(await ev(page,()=>running),false);
 assert.deepEqual(errors,[]);await ctx.close()});

test('a result from settings changed mid-calculation is not shown',{skip},async()=>{
 const {page,ctx,errors}=await open();await page.click('#demo');await page.waitForFunction(()=>loaded);
 await ev(page,()=>{calculate();$('ignoreBreaks').value=15;$('ignoreBreaks').dispatchEvent(new Event('change'))});
 await page.waitForFunction(()=>!running);assert.equal(await ev(page,()=>result),null);
 await ev(page,()=>calculate());await page.waitForFunction(()=>result);assert.equal(await page.textContent('#total'),'16 hours 3 minutes');
 assert.deepEqual(errors,[]);await ctx.close()});

test('reset removes saved settings, the form name and the first-visit choice; breaks are capped at 60',{skip},async()=>{
 const {page,ctx,errors}=await open();
 await ev(page,()=>{$('ignoreBreaks').value=500;localStorage.setItem('timeline-calculator-form-v1','{"formName":"X"}')});
 assert.equal(await ev(page,()=>config().ignoreBreaks),60);
 await Promise.all([page.waitForNavigation(),ev(page,()=>$('reset').click())]);
 assert.deepEqual(await ev(page,()=>['timeline-calculator-v1','timeline-calculator-welcomed'].map(k=>localStorage.getItem(k))),[null,null]);
 assert.equal(await ev(page,()=>$('formName').value),'');
 assert.ok(await page.isVisible('#welcome'));
 assert.deepEqual(errors,[]);await ctx.close()});

test('each time block has its own days; Kolel counts Friday Chassidus only; old Friday switch converts',{skip},async()=>{
 const {page,ctx,errors}=await open();
 await ev(page,()=>{setMode('kollel',true);settingsChanged()});
 assert.deepEqual(await ev(page,()=>config().schedule.map(s=>s.days)),[[0,1,2,3,4,5],[0,1,2,3,4,5],[0,1,2,3,4]]);
 assert.deepEqual(await ev(page,()=>config().schedule[1].weekTimes),{5:{start:'11:00',end:'12:00'}});
 assert.match(await page.textContent('#sum3'),/Sun–Fri \(Fri: Chassidus, Nigla Aleph 11:00–12:00 only\)/);
 await ev(page,()=>{open[2]=true;updateUI()});await page.click('label[title=Friday]:has(#bday2_5)');
 assert.deepEqual(await ev(page,()=>config().schedule[2].days),[0,1,2,3,4,5]);
 // different hours on one day: add, then it is in the settings
 await page.click('#alts0 + .altAdd');await page.selectOption('#alts0 select','1');await page.fill('#alts0 .altEnd','08:30');await page.dispatchEvent('#alts0 .altEnd','change');
 assert.deepEqual(await ev(page,()=>config().schedule[0].weekTimes),{1:{start:'08:00',end:'08:30'}});
 const old={lat:40.67,lon:-73.94,radius:20,maxAccuracy:100,maxGap:5,timezone:'America/New_York',days:[1,2,3,4,5],fridayMorningOnly:true,schedule:[{name:'A',enabled:true,start:'08:00',end:'09:00'},{name:'B',enabled:true,start:'10:00',end:'11:00'}]};
 assert.deepEqual(await ev(page,o=>{apply(o);return config().schedule.map(s=>s.days)},old),[[1,2,3,4,5],[1,2,3,4]]);
 assert.deepEqual(errors,[]);await ctx.close()});

test('one-day schedule change (fast day): shorter seder, no afternoon seder, kept in settings and on the form',{skip},async()=>{
 const {page,ctx,errors}=await open();await page.click('#demo');await page.waitForFunction(()=>loaded);
 await ev(page,()=>{setMode('kollel',true);datesChosen=true;calculate()});await page.waitForFunction(()=>result);
 assert.equal(await ev(page,()=>result.rows[0].minutes),423);
 await page.click('.day');await page.click('#dayPlanSum');await page.fill('#dpEnd1','12:30');await page.check('#dpOff2');await page.click('#dayPlanApply');
 await page.waitForFunction(()=>result.rows[0].minutes===138);
 assert.match(await ev(page,()=>result.rows[0].notes),/^Schedule changed: Nigla Aleph 11:00–12:30, Nigla Beis no seder/);
 assert.ok(await page.isVisible('#dayPlanReset'));assert.equal(await ev(page,()=>result.rows[1].minutes>0),true,'other days untouched');
 assert.deepEqual(await ev(page,()=>config().dayChanges),{'2026-11-02':{1:{start:'11:00',end:'12:30'},2:{off:true}}});
 await page.fill('#dpStart0','08:30');await page.fill('#dpEnd0','11:30');await page.click('#dayPlanApply');
 assert.match(await page.textContent('#dayPlanError'),/overlap/);
 await page.click('#cancelEdit');await ev(page,()=>{$('formName').value='Test'});
 const [d]=await Promise.all([page.waitForEvent('download'),ev(page,()=>downloadHebrewForm())]);assert.ok(d.suggestedFilename().endsWith('.pdf'));
 await ev(page,()=>calculate());await page.waitForFunction(()=>result&&!running);assert.equal(await ev(page,()=>result.rows[0].minutes),138,'kept on recalculation');
 await page.click('.day');await page.click('#dayPlanReset');await page.waitForFunction(()=>result.rows[0].minutes===423);
 assert.deepEqual(await ev(page,()=>config().dayChanges),{});
 assert.deepEqual(errors,[]);await ctx.close()});

test('review: only uncertain days and unhandled holidays count; Asarah B’Teves is flagged and can be changed',{skip},async()=>{
 const {page,ctx,errors}=await open();
 const segs=[],v=(d,s,e)=>segs.push({startTime:`${d}T${s}:00-05:00`,endTime:`${d}T${e}:00-05:00`,visit:{topCandidate:{placeLocation:'geo:40.66863,-73.94208'}}});
 for(const d of ['2026-12-14','2026-12-16','2026-12-20']){v(d,'07:58','09:02');v(d,'10:55','14:05');if(d!=='2026-12-20')v(d,'15:28','19:01')}// 15th: no evidence
 await ev(page,()=>{setMode('kollel',true);useKM(true)});
 await page.setInputFiles('#file',{name:'Timeline.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({semanticSegments:segs}))});await page.waitForFunction(()=>loaded);
 await ev(page,()=>{customDates=true;datesChosen=true;$('from').value='2026-12-14';$('to').value='2026-12-20';calculate()});await page.waitForFunction(()=>result);
 assert.deepEqual(await ev(page,()=>result.rows.filter(needsReview).map(r=>r.date)),['2026-12-15','2026-12-17','2026-12-18','2026-12-20']);
 assert.match(await page.textContent('#holidays'),/Sun, Dec 20Asarah B’TevesChange schedule/);
 await page.click('.holRow');assert.ok(await ev(page,()=>$('dayPlan').open));assert.match(await page.textContent('#dpHoliday'),/fast day/);
 await page.fill('#dpEnd1','12:30');await page.check('#dpOff2');await page.click('#dayPlanApply');await page.waitForFunction(()=>/Schedule changed/.test(result.rows.at(-1).notes));
 await page.click('#cancelEdit');assert.equal(await page.textContent('#reviewCount'),'3');assert.match(await page.textContent('#holidays'),/✓ Schedule changed/);
 await ev(page,()=>{$('flagHolidays').checked=false;$('flagHolidays').dispatchEvent(new Event('change'));calculate()});await page.waitForFunction(()=>result);
 assert.ok(await ev(page,()=>$('holidays').classList.contains('hidden')),'setting off hides the flags');
 assert.deepEqual(errors,[]);await ctx.close()});
