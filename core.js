/* Kollel Hours — dependency-free parsing and attendance engine. MIT License. */
(function(root){
'use strict';
const HEADERS=['Day','Chassidus Start','Chassidus End','Nigla Aleph Start','Nigla Aleph End','Nigla Beis Start','Nigla Beis End','Chassidus Actual Arrive','Chassidus Actual Leave','Nigla Aleph Actual Arrive','Nigla Aleph Actual Leave','Nigla Beis Actual Arrive','Nigla Beis Actual Leave','Notes'];
const ms=v=>{if(v==null)return NaN;return /^\d+$/.test(String(v))?Number(v):Date.parse(v)};
function coord(v){if(!v)return null;if(typeof v==='string'){const n=v.match(/[-+]?\d+(?:\.\d+)?/g);return n&&n.length>=2?valid(+n[0],+n[1]):null}if(v.latitudeE7!=null)return valid(v.latitudeE7/1e7,v.longitudeE7/1e7);if(v.latE7!=null)return valid(v.latE7/1e7,v.lngE7/1e7);return valid(Number(v.latitude??v.lat),Number(v.longitude??v.lng??v.lon))}
function valid(lat,lon){return Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:null}
function parseLocation(text){
// Reads coordinates people copy from map apps: "40.67, -73.94", geo: URIs, DMS ("40°40'12.0\"N 73°56'24.0\"W") and Google Maps URLs.
let s=String(text??'').trim();if(!s)return null;try{s=decodeURIComponent(s)}catch{}
const num='([-+]?\\d+(?:\\.\\d+)?)';let m;
if((m=s.match(new RegExp('!3d'+num+'!4d'+num))))return valid(+m[1],+m[2]);
if((m=s.match(new RegExp('[?&](?:q|query|ll|sll|center|destination|daddr)=(?:loc:)?\\s*'+num+'\\s*,\\s*'+num,'i'))))return valid(+m[1],+m[2]);
if((m=s.match(new RegExp('@'+num+','+num))))return valid(+m[1],+m[2]);
const dms=[...s.matchAll(/(\d+(?:\.\d+)?)\s*°\s*(?:(\d+(?:\.\d+)?)\s*['′]\s*)?(?:(\d+(?:\.\d+)?)\s*(?:"|″|'')\s*)?([NSEW])/gi)];
if(dms.length===2){const v={};for(const [,d,mi,se,h] of dms){const x=(+d+(+mi||0)/60+(+se||0)/3600)*(/[SW]/i.test(h)?-1:1);v[/[NS]/i.test(h)?'lat':'lon']=x}return v.lat!=null&&v.lon!=null?valid(v.lat,v.lon):null}
if((m=s.replace(/^geo:/i,'').match(new RegExp('^\\(?\\s*'+num+'\\s*°?\\s*(?:,|\\s)\\s*'+num+'\\s*°?\\s*\\)?(?:[;?].*)?$'))))return valid(+m[1],+m[2]);
return null}
// Hebrew calendar via the browser's built-in Intl calendar (no data files). Dates are civil (daytime) dates.
const HEBREW_MONTHS={Tishri:'תשרי',Heshvan:'חשון',Kislev:'כסלו',Tevet:'טבת',Shevat:'שבט','Adar I':'אדר א׳',Adar:'אדר','Adar II':'אדר ב׳',Nisan:'ניסן',Iyar:'אייר',Sivan:'סיון',Tamuz:'תמוז',Av:'אב',Elul:'אלול'};
let hebrewFormat=null;
function hebrewSupported(){try{return new Intl.DateTimeFormat('en-u-ca-hebrew').resolvedOptions().calendar==='hebrew'}catch{return false}}
function gematria(n){const letters=[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']];n=n%1000;let out='';while(n>0){if(n===15||n===16){out+=n===15?'טו':'טז';break}const [v,l]=letters.find(([v])=>v<=n);out+=l;n-=v}return out.length===1?out+'׳':out.slice(0,-1)+'״'+out.slice(-1)}
const addDays=(key,n)=>new Date(Date.parse(key+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
function hebrewDate(key){hebrewFormat??=new Intl.DateTimeFormat('en-u-ca-hebrew',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});const p=Object.fromEntries(hebrewFormat.formatToParts(new Date(key+'T12:00:00Z')).map(x=>[x.type,x.value]));const day=+p.day,year=+p.year,monthHe=HEBREW_MONTHS[p.month]||p.month;return {day,month:p.month,monthHe,year,dayText:gematria(day),yearText:'ה׳'+gematria(year),text:`${gematria(day)} ${monthHe}`}}
function hebrewMonth(key){const h=hebrewDate(key),first=addDays(key,1-h.day),days=[];for(let k=first;;k=addDays(k,1)){const d=hebrewDate(k);if(d.month!==h.month||d.year!==h.year)break;days.push({key:k,day:d.day})}return {month:h.month,monthHe:h.monthHe,year:h.year,yearText:h.yearText,label:`${h.monthHe} ${h.yearText}`,start:first,end:days.at(-1).key,days}}
function hebrewMonthsBetween(from,to){const out=[];for(let k=from;k<=to;){const m=hebrewMonth(k);out.push(m);k=addDays(m.end,1)}return out}
function distance(a,b){const r=Math.PI/180,dlat=(b.lat-a.lat)*r,dlon=(b.lon-a.lon)*r;const x=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlon/2)**2;return 6371000*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
function normalize(data){const visits=[],points=[],places=new Map();let recognized=0;
function point(p,t,accuracy){const c=coord(p),time=ms(t);if(c&&Number.isFinite(time)){points.push({...c,t:time,accuracy:Number(accuracy)||0});recognized++}}
function visit(v,s,e){const loc=v.topCandidate?.placeLocation??v.topCandidate?.location??v.location??v.placeLocation;const c=coord(loc?.latLng??loc);const start=ms(s??v.duration?.startTimestamp??v.duration?.startTimestampMs),end=ms(e??v.duration?.endTimestamp??v.duration?.endTimestampMs);if(c&&Number.isFinite(start)&&end>start){const name=v.topCandidate?.semanticType??v.location?.name??v.location?.address??'Timeline place';visits.push({...c,start,end,name});const key=c.lat.toFixed(4)+','+c.lon.toFixed(4);const old=places.get(key);places.set(key,{...c,name,count:(old?.count||0)+1});recognized++}}
const arrays=Array.isArray(data)?[data]:[data?.semanticSegments,data?.timelineObjects,data?.locations,data?.rawSignals].filter(Array.isArray);
const records=(function*(){for(const array of arrays)yield* array})();
if(!arrays.length)throw Error('Unrecognized JSON layout. Supported: semanticSegments, timelineObjects, locations, rawSignals, and Timeline record arrays.');
for(const item of records){if(!item||typeof item!=='object')continue;const s=item.startTime??item.startTimestamp,e=item.endTime??item.endTimestamp;if(item.visit)visit(item.visit,s,e);if(item.placeVisit)visit(item.placeVisit);if(item.latitudeE7!=null||item.latitude!=null)point(item,item.timestamp??item.timestampMs??item.time,item.accuracy);
const p=item.position;if(p)point(p.LatLng??p.latLng??p.point??p,item.time??p.timestamp??p.time,p.accuracyMeters??p.accuracy);
for(const q of item.timelinePath??[]){let t=q.time??q.timestamp;if(t==null&&q.durationMinutesOffsetFromStartTime!=null)t=ms(s)+Number(q.durationMinutesOffsetFromStartTime)*60000;point(q.point??q.latLng??q,t,q.accuracyMeters)}
const a=item.activitySegment;if(a){for(const q of a.simplifiedRawPath?.points??[])point(q,q.timestampMs??q.timestamp,q.accuracyMeters);}
}
points.sort((a,b)=>a.t-b.t);visits.sort((a,b)=>a.start-b.start);
if(!recognized)throw Error('This file contains no supported timed coordinates or visits. Nothing was counted.');
return {visits,points,places:[...places.values()].sort((a,b)=>b.count-a.count),recognized};}
function union(xs){const out=[];for(const x of xs.filter(x=>x.end>x.start).sort((a,b)=>a.start-b.start)){const last=out.at(-1);if(last&&x.start<=last.end){last.end=Math.max(last.end,x.end);last.sources=[...new Set([...last.sources,...x.sources])]}else out.push({...x,sources:[...x.sources]})}return out}
const intersect=(a,b)=>({start:Math.max(a.start,b.start),end:Math.min(a.end,b.end)});
function parts(t,tz){return Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(t).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]))}
function dateKey(t,tz){const p=parts(t,tz);return `${p.year}-${p.month}-${p.day}`}
function localTime(date,time,tz){const [y,m,d]=date.split('-').map(Number),[h,min]=time.split(':').map(Number);const target=Date.UTC(y,m-1,d,h,min);let t=target;for(let i=0;i<4;i++){const p=parts(t,tz),shown=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);const delta=target-shown;t+=delta;if(!delta)break}return t}
function timeText(t,tz){return new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'}).format(t)}
function containsLocation(point,c){
if(c.areaMode==='rectangle'){const b=c.bounds;return point.lat>=b.south&&point.lat<=b.north&&point.lon>=b.west&&point.lon<=b.east}
return distance(point,{lat:+c.lat,lon:+c.lon})<=c.radius;
}
function validateArea(c){if(c.areaMode!=='rectangle')return;const b=c.bounds;if(!b||!['south','north','west','east'].every(k=>Number.isFinite(b[k]))||!valid(b.south,b.west)||!valid(b.north,b.east)||b.south>=b.north||b.west>=b.east||b.east-b.west>=180)throw Error('Select a valid rectangle with two opposite corners. Rectangles crossing the date line are not supported.');}
function analyze(data,c){validateArea(c);if(!valid(+c.lat,+c.lon))throw Error('Enter a valid kollel latitude and longitude.');if(!(c.radius>0&&c.maxGap>0))throw Error('Radius and GPS gap must be positive.');parts(Date.now(),c.timezone);const enabled=c.schedule.filter(s=>s.enabled);for(const s of enabled)if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.end)||s.start>=s.end)throw Error('Use valid same-day seder times.');for(let i=0;i<enabled.length;i++)for(let j=i+1;j<enabled.length;j++)if(enabled[i].start<enabled[j].end&&enabled[i].end>enabled[j].start)throw Error('Seder schedules must not overlap.');const center={lat:+c.lat,lon:+c.lon},spans=[];
for(const v of data.visits)if(containsLocation(v,c))spans.push({...v,sources:['Timeline visit']});
let prev=null;for(const p of data.points){if(p.accuracy>c.maxAccuracy){prev=null;continue}const near=containsLocation(p,c);if(prev&&near&&prev.near&&p.t>prev.t&&p.t-prev.t<=c.maxGap*60000)spans.push({start:prev.t,end:p.t,sources:['GPS estimate']});prev={...p,near}}
const stays=union(spans);let min=Infinity,max=-Infinity;for(const v of data.visits){min=Math.min(min,v.start);max=Math.max(max,v.end)}for(const p of data.points){min=Math.min(min,p.t);max=Math.max(max,p.t)}
const from=c.from||dateKey(min,c.timezone),to=c.to||dateKey(max,c.timezone);if(from>to)throw Error('Start date must come before end date.');const begin=Date.parse(from+'T12:00:00Z'),finish=Date.parse(to+'T12:00:00Z');if(!Number.isFinite(begin)||!Number.isFinite(finish)||(finish-begin)/86400000>3660)throw Error('Select a date range of at most 10 years.');const rows=[];
for(let day=begin;day<=finish;day+=86400000){const date=new Date(day).toISOString().slice(0,10),weekday=new Date(day).getUTCDay();if(!c.days.includes(weekday))continue;const sessions=[],notes=new Set();for(let i=0;i<c.schedule.length;i++){if(weekday===5&&i>0&&c.fridayMorningOnly){sessions.push(null);continue}const sch=c.schedule[i];if(!sch.enabled){sessions.push(null);continue}if(!/^\d\d:\d\d$/.test(sch.start)||sch.start>=sch.end)throw Error('Each enabled seder must end after it starts on the same day.');const win={start:localTime(date,sch.start,c.timezone),end:localTime(date,sch.end,c.timezone)};const matching=stays.filter(v=>v.start<win.end&&v.end>win.start);if(!matching.length){sessions.push(null);continue}const clips=matching.map(v=>intersect(v,win));const minutes=clips.reduce((n,v)=>n+(v.end-v.start)/60000,0);const session={start:clips[0].start,end:clips.at(-1).end,actualStart:matching[0].start,actualEnd:matching.at(-1).end,minutes,intervals:clips};sessions.push(session);if(matching.length>1)notes.add(`${sch.name}: ${matching.length} separate stays; gaps excluded`);if(matching.some(v=>v.sources.includes('GPS estimate')))notes.add('GPS-derived times: review');if(matching.some(v=>v.sources.includes('Timeline visit')))notes.add('Timeline visit used; internal GPS gaps are not independently verified');}
if(sessions.every(s=>!s))notes.add('No matching location evidence in scheduled hours; review');rows.push({date,sessions,minutes:sessions.reduce((n,s)=>n+(s?.minutes||0),0),notes:[...notes].join('; ')});}
return {rows,stays:stays.length,from,to};}
function csv(rows,tz,detail=false,names=['Chassidus','Nigla Aleph','Nigla Beis']){const escape=x=>{let s=String(x??'');if(/^[=+@\-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const lines=[detail?['Date','Seder','Credited start','Credited end','Minutes','Notes']:["Day",...names.flatMap(n=>[n+' Start',n+' End']),...names.flatMap(n=>[n+' Actual Arrive',n+' Actual Leave']),'Notes']];for(const row of rows){const day=new Date(row.date+'T12:00:00Z');if(detail){row.sessions.forEach((s,i)=>s?.intervals.forEach(v=>lines.push([row.date,names[i],timeText(v.start,tz),timeText(v.end,tz),((v.end-v.start)/60000).toFixed(2),row.notes])));continue}const credited=row.sessions.flatMap(s=>s?[timeText(s.start,tz),timeText(s.end,tz)]:['','']);const actual=row.sessions.flatMap(s=>s?[timeText(s.actualStart,tz),timeText(s.actualEnd,tz)]:['','']);lines.push([new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'UTC'}).format(day)+' '+`${day.getUTCMonth()+1}/${day.getUTCDate()}/${day.getUTCFullYear()}`,...credited,...actual,row.notes])}// Times use a plain space before AM/PM (Intl may emit U+202F). The UTF-8 byte-order mark is added only when the
// file really has non-ASCII text (e.g. Hebrew block names): apps that ignore it show it as "ï»¿" in the first cell.
const text=lines.map(r=>r.map(escape).join(',')).join('\r\n').replace(/[\u202f\u00a0]/g,' ');return (/[^\x00-\x7f]/.test(text)?'\ufeff':'')+text}
const api={hebrewSupported,gematria,hebrewDate,hebrewMonth,hebrewMonthsBetween,parseLocation,containsLocation,validateArea,HEADERS,coord,distance,normalize,union,parts,dateKey,localTime,timeText,analyze,csv};if(typeof module!=='undefined')module.exports=api;else root.Kollel=api;
})(globalThis);

