// Hebrew calendar UI and the monthly attendance form, downloaded as a PDF.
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
// ---- Monthly form as a PDF ----
// Each Hebrew month is drawn on a canvas (one landscape Letter page) and packed into a PDF
// file right here in the browser. No library, no upload.
const PW=792,PH=612,SC=3,FONT="Arial,'Noto Sans Hebrew','Segoe UI',sans-serif";
function drawFormPage(m,rows,blocks,f,tz,demo){
const cv=document.createElement('canvas');cv.width=PW*SC;cv.height=PH*SC;const g=cv.getContext('2d');g.scale(SC,SC);
g.fillStyle='#fff';g.fillRect(0,0,PW,PH);g.fillStyle='#000';g.strokeStyle='#000';g.textBaseline='middle';
const font=(pt,b)=>g.font=`${b?'bold ':''}${pt}px ${FONT}`;
const text=(t,x,y,{align='center',dir='rtl',pt=9,bold=false,maxW}={})=>{font(pt,bold);g.direction=dir;g.textAlign=align;maxW?g.fillText(t,x,y,maxW):g.fillText(t,x,y);return g.measureText(t).width};
const line=(x1,y1,x2,y2,w=.75)=>{g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
const X0=20,X1=PW-20,W=X1-X0;
// header
let y=34;text('בס״ד',X1-4,y,{align:'right',pt:11});
const lab=text('חודש',X1-60,y,{align:'right',pt:11}),mt=`${m.monthHe} ${m.yearText}`;font(11);const mw=g.measureText(mt).width+20,mx=X1-60-lab-8;
text(mt,mx-mw/2,y,{pt:11});line(mx-mw,y+8,mx,y+8);
text(f.formTitle||'',PW/2,30,{pt:14,bold:true,maxW:300});if(f.formSubtitle)text(f.formSubtitle,PW/2,48,{pt:11,maxW:300});
const nl=text('שם',X0+190,y,{align:'right',pt:11});line(X0+4,y+8,X0+184-nl,y+8);if(f.formName)text(f.formName,(X0+184-nl+X0+4)/2,y,{pt:11,maxW:170-nl});
// columns, right to left
const pct=[3.2,3.2],entry=7.3,reason=(100-6.4)/Math.max(1,blocks.length)-2*entry;for(const b of blocks)pct.push(entry,entry,reason);
const xs=[X1];for(const v of pct)xs.push(xs.at(-1)-W*v/100);
const T=66,H1=24,H2=15,RH=12.6,B=T+H1+H2,bottom=B+30*RH;
g.fillStyle='#d9d9d9';g.fillRect(X0,T,W,H1+H2);
for(let d=1;d<=30;d++)if(d%2&&m.days[d-1]){g.fillRect(xs[2],B+(d-1)*RH,xs[0]-xs[2],RH);g.fillRect(X0,B+(d-1)*RH,xs[2]-X0,RH)}
g.fillStyle='#000';
// vertical day headers (read bottom to top)
for(const [k,t] of [[0,'בחודש'],[1,'בשבוע']]){g.save();g.translate((xs[k]+xs[k+1])/2,T+(H1+H2)/2);g.rotate(-Math.PI/2);text(t,0,0,{pt:9});g.restore()}
blocks.forEach((b,j)=>{const r=xs[2+j*3],l=xs[5+j*3],c=(r+l)/2,name=(SEDER_HE[b.name.trim().toLowerCase()]||b.name)+' ',range=`${h12(b.start)}-${h12(b.end)}`;
font(11,true);const wn=g.measureText(name).width,wr=g.measureText(range).width,tot=wn+wr;
text(name,c+tot/2,T+H1/2,{align:'right',pt:11,bold:true});text(range,c-tot/2,T+H1/2,{align:'left',dir:'ltr',pt:11,bold:true});
['כניסה','יציאה','הסיבה'].forEach((t,k)=>text(t,(xs[2+j*3+k]+xs[3+j*3+k])/2,T+H1+H2/2,{pt:9.5}))});
// body
for(let d=1;d<=30;d++){const info=m.days[d-1],row=info&&rows.get(info.key),cy=B+(d-.5)*RH;
text(Kollel.gematria(d),xs[0]-4,cy,{align:'right',pt:9});if(info)text(WEEKDAY_HE[new Date(info.key+'T12:00Z').getUTCDay()],(xs[1]+xs[2])/2,cy,{pt:9});
blocks.forEach((b,j)=>{const s=row?.sessions[b.i];if(!s)return;const k=2+j*3;
text(shortTime(s.start,tz),(xs[k]+xs[k+1])/2,cy,{dir:'ltr',pt:9});text(shortTime(s.end,tz),(xs[k+1]+xs[k+2])/2,cy,{dir:'ltr',pt:9});
const gaps=s.intervals.slice(1).map((v,i)=>`${shortTime(s.intervals[i].end,tz)}–${shortTime(v.start,tz)}`);
if(gaps.length){const r=xs[k+2]-3,l=xs[k+3]+3;g.save();g.beginPath();g.rect(l,cy-RH/2,r-l,RH);g.clip();const w=text('הפסקה',r,cy,{align:'right',pt:7.5});text(gaps.join(', '),r-w-3,cy,{align:'right',dir:'ltr',pt:7.5});g.restore()}})}
// grid
for(let i=1;i<30;i++)line(X0,B+i*RH,X1,B+i*RH)
line(xs[2],T+H1,X0,T+H1);line(X0,B,X1,B);
xs.forEach((x,i)=>{if(i===0||i===xs.length-1)return;const groupEdge=i===2||(i>2&&(i-2)%3===0);line(x,groupEdge?T:(i<2?T:T+H1),x,bottom,groupEdge?2:.75)});
g.lineWidth=2;g.strokeRect(X0,T,W,bottom-T);
// footer
const fy=bottom+20;const fl=text('למדתי החודש:',X1-22,fy-3,{align:'right',pt:11});line(X0+22,fy+2,X1-28-fl,fy+2);line(X0+22,fy+22,X1-22,fy+22);line(X0+22,fy+42,X1-22,fy+42);
const sy=PH-26;for(const [cx,t] of [[X1-W*.25,'חתימת ראש הכולל'],[X0+W*.25,'חתימת חבר הכולל']]){line(cx-95,sy-9,cx+95,sy-9);text(t,cx,sy,{pt:11})}
if(demo){g.save();g.translate(PW/2,PH/2);g.rotate(-.21);g.fillStyle='rgba(0,0,0,.13)';text('DEMO · FICTIONAL DATA',0,0,{dir:'ltr',pt:48});g.restore()}
return cv}
async function canvasImage(cv){
// Lossless grayscale, deflate-compressed, where the browser supports it; otherwise high-quality JPEG.
if(typeof CompressionStream==='function'){const {data}=cv.getContext('2d').getImageData(0,0,cv.width,cv.height),gray=new Uint8Array(cv.width*cv.height);
for(let i=0,j=0;j<gray.length;i+=4,j++)gray[j]=(data[i]*77+data[i+1]*150+data[i+2]*29)>>8;
const bytes=new Uint8Array(await new Response(new Blob([gray]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
return {bytes,dict:`/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode`}}
const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));return {bytes:new Uint8Array(await blob.arrayBuffer()),dict:`/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`}}
function buildPdf(images,w,h){
const enc=new TextEncoder(),parts=[],offsets=[];let size=0;const put=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);size+=b.length};
const n=images.length,kids=images.map((_,i)=>`${3+i*3} 0 R`).join(' ');
put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');const obj=(id,body)=>{offsets[id]=size;put(`${id} 0 obj\n`);for(const b of [].concat(body))put(b);put('\nendobj\n')};
obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
images.forEach((im,i)=>{const p=3+i*3,c=`q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
obj(p,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${p+2} 0 R >> >> /Contents ${p+1} 0 R >>`);
obj(p+1,[`<< /Length ${c.length} >>\nstream\n`,c,'\nendstream']);
obj(p+2,[`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} ${im.dict} /Length ${im.bytes.length} >>\nstream\n`,im.bytes,'\nendstream'])});
const count=3+n*3,xref=size;put(`xref\n0 ${count}\n0000000000 65535 f \n`);for(let id=1;id<count;id++)put(String(offsets[id]).padStart(10,'0')+' 00000 n \n');
put(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(parts,{type:'application/pdf'})}
let pdfBusy=false;
async function downloadHebrewForm(){if(pdfBusy)return;try{if(!result)throw Error('Calculate hours first.');if(!Kollel.hebrewSupported())throw Error('This browser does not support the Hebrew calendar. Try an up-to-date Chrome, Safari, Edge or Firefox.');
pdfBusy=true;status('Making your PDF…');const res=result,cfg=activeConfig,f=formSettings(),rows=new Map(res.rows.map(r=>[r.date,r]));
const blocks=cfg.schedule.map((s,i)=>({...s,i})).filter(s=>s.enabled),images=[];
for(const m of Kollel.hebrewMonthsBetween(res.from,res.to)){const cv=drawFormPage(m,rows,blocks,f,cfg.timezone,isDemo);images.push(await canvasImage(cv));cv.width=cv.height=0}
const blob=buildPdf(images,PW*SC,PH*SC),url=URL.createObjectURL(blob),a=Object.assign(document.createElement('a'),{href:url,download:`monthly-form-${res.from}-to-${res.to}${isDemo?'-demo':''}.pdf`});
document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);status(`PDF downloaded: ${images.length} page${images.length===1?'':'s'}.`)}
catch(e){status(e.message,true)}finally{pdfBusy=false}}
if($('printForm'))$('printForm').onclick=downloadHebrewForm;
