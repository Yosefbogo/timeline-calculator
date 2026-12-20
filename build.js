const fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
// Function replacers: a string replacement would expand `$'`, `$&` etc. found in the embedded source.
const embed=template=>template.replace('/*APP_CSS*/',()=>read('app.css')).replace('/*APP_JS*/',()=>read('app.js')).replace('/*ENGINE*/',()=>read('core.js')).replace('/*MAP_CSS*/',()=>read('vendor/leaflet.css')).replace('/*MAP_JS*/',()=>read('vendor/leaflet.js')).replace('/*MAP_CONTROLS*/',()=>read('map-controls.js')).replace('/*HEBREW*/',()=>read('hebrew.js'));
fs.writeFileSync(__dirname+'/index.html',embed(read('index.template.html')));
fs.copyFileSync(__dirname+'/index.html',__dirname+'/Timeline-Calculator.html');
console.log('Built index.html and Timeline-Calculator.html');
