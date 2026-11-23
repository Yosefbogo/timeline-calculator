const fs=require('node:fs');
fs.writeFileSync(__dirname+'/index.html',fs.readFileSync(__dirname+'/index.template.html','utf8').replace('/*ENGINE*/',fs.readFileSync(__dirname+'/core.js','utf8')).replace('/*MAP_CSS*/',fs.readFileSync(__dirname+'/vendor/leaflet.css','utf8')).replace('/*MAP_JS*/',()=>fs.readFileSync(__dirname+'/vendor/leaflet.js','utf8')).replace('/*MAP_CONTROLS*/',()=>fs.readFileSync(__dirname+'/map-controls.js','utf8')));
fs.copyFileSync(__dirname+'/index.html',__dirname+'/Timeline-Calculator.html');
console.log('Built index.html and Timeline-Calculator.html');

