// Map loads only on explicit request. No Timeline points are displayed or transmitted.
// Network use: map tiles, and address search (Nominatim) only when the user taps Go.
let pickerMap=null,pickerLayers=null,draftPin=null,draftBounds=null,firstCorner=null,previewRect=null,lastEdited='pin';
const SELECTION_STYLE={color:'#173f38',weight:2,fillOpacity:.18,interactive:false};
const METERS_PER_DEGREE=6371000*Math.PI/180;
function mapMode(){return document.querySelector('input[name=mapShape]:checked').value}
function setMapMode(mode){document.querySelector(`input[name=mapShape][value="${mode}"]`).checked=true}
// The radius box shows feet; everything else works in meters.
function mapRadius(){const f=Number($('mapRadiusNumber').value);return f>0?f/3.28084:20}
// The slider is logarithmic (positions 0–1000): 4 m (13 ft) at the left, 20 m (66 ft) in the middle, 100 m (328 ft) at the right.
// Fine control for building-sized circles; larger radii can still be typed or dragged on the map.
const SLIDER_MIN=4,SLIDER_SPAN=25;
const radiusToSlider=r=>Math.round(Math.max(0,Math.min(1000,Math.log(r/SLIDER_MIN)/Math.log(SLIDER_SPAN)*1000)));
const sliderToRadius=p=>SLIDER_MIN*SLIDER_SPAN**(p/1000);
function setMapRadius(r){r=Math.max(1,Math.min(100000,r));$('mapRadiusNumber').value=Math.round(r*3.28084);$('mapRadius').value=radiusToSlider(r)}
function cleanPoint(p){return L.latLng(Math.max(-85,Math.min(85,p.lat)),((p.lng+180)%360+360)%360-180)}
function mapNote(text,error=false){$('mapMessage').textContent=text;$('mapMessage').classList.toggle('error',error)}
function metersText(m){const ft=m*3.28084;return ft>=5280?(ft/5280).toFixed(ft>=52800?0:1)+' mi':Math.round(ft)+' ft'}
function makeBounds(a,b){return {south:Math.min(a.lat,b.lat),north:Math.max(a.lat,b.lat),west:Math.min(a.lng,b.lng),east:Math.max(a.lng,b.lng)}}
function boundsOf(b){return L.latLngBounds([b.south,b.west],[b.north,b.east])}
function centerOf(b){return L.latLng((b.south+b.north)/2,(b.west+b.east)/2)}
function lngDegrees(meters,lat){return meters/(METERS_PER_DEGREE*Math.max(.01,Math.cos(lat*Math.PI/180)))}
function squareAround(p,meters){const dLat=meters/METERS_PER_DEGREE,dLng=lngDegrees(meters,p.lat);return makeBounds(cleanPoint(L.latLng(p.lat-dLat,p.lng-dLng)),cleanPoint(L.latLng(p.lat+dLat,p.lng+dLng)))}
function edgePoint(p,meters){return L.latLng(p.lat,p.lng+lngDegrees(meters,p.lat))}
// Large invisible touch area around a small visible dot, so handles are easy to grab on phones.
function mapHandle(point,kind,title,onDrag,onStart){const marker=L.marker(point,{draggable:true,title,alt:title,keyboard:false,autoPan:true,icon:L.divIcon({className:'map-handle '+kind,iconSize:[40,40],iconAnchor:[20,20]})}).addTo(pickerLayers);if(onStart)marker.on('dragstart',onStart);marker.on('drag',()=>onDrag(cleanPoint(marker.getLatLng()),marker));marker.on('dragend',paintSelection);return marker}
function describeSelection(){
// Short one-line hints for the full-screen mobile layout (set by the page before this file loads).
if(window.mapCompact){if(mapMode()==='rectangle'){if(draftBounds){const b=draftBounds,mid=centerOf(b);return `About ${metersText(pickerMap.distance([mid.lat,b.west],[mid.lat,b.east]))} × ${metersText(pickerMap.distance([b.south,mid.lng],[b.north,mid.lng]))} · drag corners to resize`}return firstCorner?'Now tap the opposite corner':'Tap one corner, then the opposite corner'}return draftPin?'Drag the pin to move · white dot to resize':'Tap your building to drop a pin'}
if(mapMode()==='rectangle'){if(draftBounds){const b=draftBounds,mid=centerOf(b);const w=pickerMap.distance([mid.lat,b.west],[mid.lat,b.east]),h=pickerMap.distance([b.south,mid.lng],[b.north,mid.lng]);return `Rectangle about ${metersText(w)} × ${metersText(h)}. Drag a corner dot to resize it, or the middle handle to move it.`}return firstCorner?'Now tap the opposite corner of the area.':'Tap one corner of the area, then the opposite corner.'}
if(draftPin)return `${metersText(mapRadius())} circle around ${draftPin.lat.toFixed(5)}, ${draftPin.lng.toFixed(5)}. Tap elsewhere or drag the pin to move it; drag the white edge dot to resize.`;
return 'Tap your building on the map to drop a pin.'}
function paintSelection(){
pickerLayers.clearLayers();previewRect=null;const rectangle=mapMode()==='rectangle';
$('mapRadiusRow').classList.toggle('hidden',rectangle||(!!window.mapCompact&&!draftPin));$('mapCanvas').classList.toggle('drawing',!rectangle||!draftBounds);
$('mapApply').disabled=rectangle?!draftBounds:!draftPin;$('mapZoomSelection').disabled=$('mapRestart').disabled=rectangle?!draftBounds&&!firstCorner:!draftPin;
if(rectangle&&draftBounds){
const shape=L.rectangle(boundsOf(draftBounds),SELECTION_STYLE).addTo(pickerLayers);
const corners=()=>{const b=draftBounds;return [[b.south,b.west],[b.south,b.east],[b.north,b.east],[b.north,b.west]].map(c=>L.latLng(c))};
const handles=[];let mover=null,start=null;
const sync=skip=>{shape.setBounds(boundsOf(draftBounds));corners().forEach((c,i)=>{if(handles[i]!==skip)handles[i].setLatLng(c)});if(mover!==skip)mover.setLatLng(centerOf(draftBounds));mapNote(describeSelection())};
corners().forEach((c,i)=>{const opposite=corners()[(i+2)%4];handles[i]=mapHandle(c,'corner','Drag to resize',(p,m)=>{draftBounds=makeBounds(p,opposite);lastEdited='rect';sync(m)})});
mover=mapHandle(centerOf(draftBounds),'mover','Drag to move the rectangle',(p,m)=>{const from=centerOf(start),dLat=p.lat-from.lat,dLng=p.lng-from.lng;draftBounds={south:start.south+dLat,north:start.north+dLat,west:start.west+dLng,east:start.east+dLng};lastEdited='rect';sync(m)},()=>{start={...draftBounds}});
}else if(rectangle&&firstCorner)L.circleMarker(firstCorner,{radius:7,color:'#fff',weight:3,fillColor:'#173f38',fillOpacity:1,interactive:false}).addTo(pickerLayers);
else if(!rectangle&&draftPin){
const circle=L.circle(draftPin,{...SELECTION_STYLE,radius:mapRadius()}).addTo(pickerLayers);let edge=null;
mapHandle(draftPin,'pin','Drag to move',p=>{draftPin=p;lastEdited='pin';circle.setLatLng(p);edge.setLatLng(edgePoint(p,mapRadius()));mapNote(describeSelection())});
edge=mapHandle(edgePoint(draftPin,mapRadius()),'edge','Drag to change the radius',p=>{setMapRadius(pickerMap.distance(draftPin,p));circle.setRadius(mapRadius());mapNote(describeSelection())});
}
mapNote(describeSelection())}
function zoomToSelection(){if(mapMode()==='rectangle'&&draftBounds)pickerMap.fitBounds(boundsOf(draftBounds),{padding:[40,40],maxZoom:19});else if(mapMode()==='circle'&&draftPin)pickerMap.fitBounds(draftPin.toBounds(mapRadius()*2),{padding:[40,40],maxZoom:19});else if(firstCorner)pickerMap.panTo(firstCorner)}
function goTo(p,note){p=cleanPoint(p);if(mapMode()==='rectangle'){draftBounds=squareAround(p,mapRadius());firstCorner=null;lastEdited='rect'}else{draftPin=p;lastEdited='pin'}paintSelection();zoomToSelection();mapNote(note+' '+describeSelection())}
$('openMap').onclick=()=>{
// file:// documents cannot supply the Referer required by the public street-tile service.
if(!/^https?:$/.test(location.protocol)&&!window.mapTilesWorkOffline){status('The map needs the website. Offline, paste coordinates or a Google Maps link under Enter coordinates instead.',true);return}
try{$('mapDialog').showModal();
if(!pickerMap){pickerMap=L.map('mapCanvas',{worldCopyJump:true,maxBounds:[[-85,-180],[85,180]],minZoom:2,maxZoom:19});
// A page may supply its own tile layers (window.mapTileLayers); the first is the default. Otherwise OpenStreetMap's standard tiles.
const OSM_ATTR='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>';
const tileLayers=(window.mapTileLayers||[{name:'Map',url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',attribution:OSM_ATTR}]).map(t=>L.tileLayer(t.url,{maxZoom:19,maxNativeZoom:t.maxNativeZoom||19,subdomains:t.subdomains||'abc',attribution:t.attribution,referrerPolicy:'strict-origin-when-cross-origin'}).on('tileerror',()=>$('mapTileNote').classList.remove('hidden')));
tileLayers[0].addTo(pickerMap);
// Optional Map / Satellite switch when more than one layer is configured.
const styleSwitch=$('mapStyle');if(styleSwitch&&tileLayers.length>1){styleSwitch.classList.remove('hidden');styleSwitch.replaceChildren(...tileLayers.map((layer,i)=>{const b=document.createElement('button');b.type='button';b.textContent=window.mapTileLayers[i].name;b.setAttribute('aria-pressed',String(i===0));b.onclick=()=>{for(const other of tileLayers)pickerMap.removeLayer(other);layer.addTo(pickerMap);styleSwitch.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};return b}))}
pickerLayers=L.layerGroup().addTo(pickerMap);
pickerMap.on('click',e=>{if(!$('mapResults').classList.contains('hidden')){hideResults();return}const p=cleanPoint(e.latlng);
if(mapMode()==='circle'){draftPin=p;lastEdited='pin';paintSelection();if(window.mapCompact&&pickerMap.getZoom()<16)pickerMap.setView(p,17);return}
if(draftBounds){mapNote('Drag the dots to adjust, or tap Reset to draw again.');return}
if(!firstCorner){firstCorner=p;paintSelection();return}
if(pickerMap.latLngToContainerPoint(firstCorner).distanceTo(e.containerPoint)<12)return;
draftBounds=makeBounds(firstCorner,p);firstCorner=null;lastEdited='rect';paintSelection()});
// Desktop preview: the rectangle follows the pointer after the first corner.
pickerMap.on('mousemove',e=>{if(mapMode()!=='rectangle'||!firstCorner||draftBounds)return;const b=boundsOf(makeBounds(firstCorner,cleanPoint(e.latlng)));if(previewRect)previewRect.setBounds(b);else previewRect=L.rectangle(b,{...SELECTION_STYLE,dashArray:'6 6',fillOpacity:.08}).addTo(pickerLayers)})}
const hasPin=$('lat').value.trim()!==''&&$('lon').value.trim()!=='';
draftPin=hasPin?cleanPoint(L.latLng(Number($('lat').value),Number($('lon').value))):null;
draftBounds=areaMode==='rectangle'&&selectionBounds?{...selectionBounds}:null;firstCorner=null;lastEdited=areaMode==='rectangle'?'rect':'pin';
$('mapTileNote').classList.add('hidden');setMapMode(areaMode);setMapRadius((Number($('radius').value)||66)/3.28084);$('mapFindText').value='';hideResults();
pickerMap.invalidateSize();
if(draftBounds||draftPin)pickerMap.setView(draftPin||centerOf(draftBounds),17);else{const v=window.mapDefaultView?.();if(v)pickerMap.setView(v.center,v.zoom);else pickerMap.setView([40.67,-73.94],12)}
paintSelection();requestAnimationFrame(()=>{pickerMap.invalidateSize();zoomToSelection()});
}catch(e){$('mapDialog').close();status('Map could not open: '+e.message,true)}};
for(const radio of document.querySelectorAll('input[name=mapShape]'))radio.onchange=()=>{
// Carry the current selection over to the other shape instead of starting from nothing.
if(mapMode()==='rectangle'){if(draftPin&&(!draftBounds||lastEdited==='pin'))draftBounds=squareAround(draftPin,mapRadius())}
else if(draftBounds&&(!draftPin||lastEdited==='rect')){draftPin=centerOf(draftBounds);const b=draftBounds;setMapRadius(Math.max(pickerMap.distance([draftPin.lat,b.west],[draftPin.lat,b.east]),pickerMap.distance([b.south,draftPin.lng],[b.north,draftPin.lng]))/2)}
firstCorner=null;paintSelection()};
$('mapRadius').oninput=()=>{setMapRadius(sliderToRadius(Number($('mapRadius').value)));paintSelection()};
$('mapRadiusNumber').oninput=()=>{$('mapRadius').value=radiusToSlider(mapRadius());paintSelection()};
$('mapRestart').onclick=()=>{if(mapMode()==='rectangle'){draftBounds=null;firstCorner=null}else draftPin=null;paintSelection()};
$('mapZoomSelection').onclick=zoomToSelection;
// Address search: OpenStreetMap Nominatim, only when the user taps Go (no search-as-you-type), at most one request
// per second, results cached for this page, favouring the area on screen. Only the typed words are sent.
const searchCache=new Map();let lastSearchAt=0,searchSeq=0;
function hideResults(){$('mapResults').classList.add('hidden');$('mapResults').replaceChildren()}
function showResults(items,q){const box=$('mapResults'),rows=[];
if(!items.length)rows.push(Object.assign(document.createElement('p'),{textContent:`No places found for “${q}”. Try a street and cross street, or add the city.`}));
for(const it of items){const b=document.createElement('button');b.type='button';b.setAttribute('role','option');const parts=it.display_name.split(', ');
const main=document.createElement('b');main.textContent=parts.slice(0,2).join(', ');const sub=document.createElement('small');sub.textContent=parts.slice(2,5).join(', ');b.append(main,sub);
b.onclick=()=>{hideResults();goTo(L.latLng(Number(it.lat),Number(it.lon)),'Moved to '+main.textContent+'.')};rows.push(b)}
const credit=document.createElement('div');credit.className='credit';credit.innerHTML='Search by <a href="https://nominatim.openstreetmap.org/" target="_blank" rel="noopener">Nominatim</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>';rows.push(credit);
box.replaceChildren(...rows);box.classList.remove('hidden');box.querySelector('button')?.focus({preventScroll:true})}
async function searchPlaces(q){const b=pickerMap.getBounds(),key=q.toLowerCase();if(searchCache.has(key))return searchCache.get(key);
const wait=1100-(Date.now()-lastSearchAt);if(wait>0)await new Promise(r=>setTimeout(r,wait));lastSearchAt=Date.now();
const url='https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q,format:'jsonv2',limit:'5',addressdetails:'0','accept-language':'en',viewbox:[b.getWest(),b.getNorth(),b.getEast(),b.getSouth()].map(x=>x.toFixed(4)).join(',')});
const res=await fetch(url,{headers:{Accept:'application/json'},referrerPolicy:'strict-origin-when-cross-origin',credentials:'omit'});if(!res.ok)throw Error(res.status===429?'Too many searches. Wait a moment and try again.':'Search is unavailable right now.');
const items=(await res.json()).filter(it=>isFinite(Number(it.lat))&&isFinite(Number(it.lon)));searchCache.set(key,items);return items}
$('mapFind').onsubmit=async e=>{e.preventDefault();const text=$('mapFindText').value.trim();hideResults();if(!text)return;
const c=Kollel.parseLocation(text);if(c){goTo(L.latLng(c.lat,c.lon),'Moved to the pasted coordinates.');return}
if(/^https?:\/\//i.test(text)){mapNote('That link has no coordinates. Paste a full Google Maps link (short maps.app.goo.gl links don\'t work) or search for the address.',true);return}
if(text.length<3){mapNote('Type at least 3 letters to search.',true);return}
const seq=++searchSeq;mapNote('Searching OpenStreetMap…');
try{const items=await searchPlaces(text);if(seq!==searchSeq||!$('mapDialog').open)return;mapNote(describeSelection());showResults(items,text)}
catch(err){if(seq===searchSeq)mapNote(err instanceof TypeError?'Search needs an internet connection.':err.message,true)}};
$('mapFindText').addEventListener('input',()=>{if(!$('mapFindText').value)hideResults()});
$('mapFindText').addEventListener('keydown',e=>{if(e.key==='Escape')hideResults()});
$('mapLocate').onclick=()=>{if(!navigator.geolocation){mapNote('This browser cannot provide your location. Pan the map or paste coordinates instead.',true);return}
mapNote('Finding your location on this device…');$('mapLocate').disabled=true;
navigator.geolocation.getCurrentPosition(pos=>{$('mapLocate').disabled=false;if($('mapDialog').open)goTo(L.latLng(pos.coords.latitude,pos.coords.longitude),`Located within about ${metersText(pos.coords.accuracy)}. Check that the selection covers your building.`)},
err=>{$('mapLocate').disabled=false;mapNote(err.code===1?'Location permission was denied. Pan the map or paste coordinates instead.':'Your location could not be found. Pan the map or paste coordinates instead.',true)},{enableHighAccuracy:true,timeout:15000,maximumAge:60000})};
$('mapCancel').onclick=$('mapClose').onclick=()=>{hideResults();$('mapDialog').close()};
$('mapApply').onclick=()=>{try{const mode=mapMode();let pin=draftPin;
if(mode==='rectangle'){Kollel.validateArea({areaMode:'rectangle',bounds:draftBounds});pin=centerOf(draftBounds)}else if(!pin)throw Error('Tap the map to select a location first.');
const radius=Number($('mapRadiusNumber').value);if(mode==='circle'&&!(radius>=3&&radius<=300000))throw Error('Enter a radius between 3 and 300,000 feet.');
areaMode=mode;selectionBounds=mode==='rectangle'?{...draftBounds}:null;$('lat').value=pin.lat.toFixed(7);$('lon').value=pin.lng.toFixed(7);if(mode==='circle')$('radius').value=radius;
refreshArea();invalidate();status(loaded?'Area selected. Calculate hours to use it.':'Area selected. Choose your Timeline file, then calculate hours.');$('mapDialog').close()}catch(e){mapNote(e.message,true)}};
