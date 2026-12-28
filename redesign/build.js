// Builds redesign/index.html from the same sources as the main app, plus ui.css and ui.js. Run: node redesign/build.js
const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const must=(s,a,b)=>{if(!s.includes(a))throw Error('Missing in source: '+a);return s.split(a).join(b)};
let html=read('index.template.html').replace('/*APP_CSS*/',()=>read('app.css')+read('redesign/ui.css')).replace('/*APP_JS*/',()=>read('app.js')+read('redesign/ui.js')).replace('/*ENGINE*/',()=>read('core.js')).replace('/*MAP_CSS*/',()=>read('vendor/leaflet.css')).replace('/*MAP_JS*/',()=>read('vendor/leaflet.js')).replace('/*MAP_CONTROLS*/',()=>read('map-controls.js')).replace('/*HEBREW*/',()=>read('hebrew.js'));
// its own saved settings, so testing here never changes the main app's
html=must(html,'timeline-calculator-','timeline-redesign-');
html=must(html,'if(!seen&&','if(false&&');// the start screen replaces the welcome pop-up
html=must(html,'media/','../media/');
html=must(html,'<head>',`<head><meta name="robots" content="noindex"><script>try{for(const k of ['v1','form-v1'])if(!localStorage.getItem('timeline-redesign-'+k)){const v=localStorage.getItem('timeline-'+'calculator-'+k);if(v)localStorage.setItem('timeline-redesign-'+k,v)}}catch{}</script>`);
fs.writeFileSync(path.join(__dirname,'index.html'),html);console.log('Built redesign/index.html');
