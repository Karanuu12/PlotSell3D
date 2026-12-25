import * as esbuild from 'esbuild'; import fs from 'fs';
const r=await esbuild.build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife'});
// Esri API key: .env (gitignored) or the process environment. Never hard-code it.
const env={};
try{for(const l of fs.readFileSync('.env','utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);if(m)env[m[1]]=m[2].replace(/^['"]|['"]$/g,'')}}catch{}
const KEY=process.env.ESRI_API_KEY||env.ESRI_API_KEY||'';
if(KEY)console.log('⚠ Esri API key injected into dist/index.html — do not commit a keyed build.');
const font=(f,w)=>`@font-face{font-family:${f==='manrope'?'Manrope':'Fraunces'};font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
const fontDeva=w=>`@font-face{font-family:'Noto Sans Devanagari';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
const css=[['manrope',500],['manrope',600],['manrope',700],['fraunces',600],['fraunces',700]].map(a=>font(...a)).join('')+[500,700].map(fontDeva).join('')+fs.readFileSync('src/style.css','utf8');
// ABC Developers pamphlet (-click to open from the prototype banner). Optional file.
const pamphUri=fs.existsSync('src/pamphlet.jpg')?`data:image/jpeg;base64,${fs.readFileSync('src/pamphlet.jpg').toString('base64')}`:'';
const ico=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const html=`<!DOCTYPE html><html lang="mr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Akkalkot Gramin plots | ABC Developers — Prototype</title><style>${css}</style></head><body>
<canvas id="c" aria-label="3D view of the plot layout"></canvas><div id="list" hidden></div><div id="labels"></div>
<header><button id="brand"><b>ABC</b><span>Developers</span></button><button id="langBtn" aria-label="Switch language">EN</button><div class="seg"><button id="tPlots" aria-pressed="true" data-i18n="plots">Plots</button><button id="tNear" aria-pressed="false" data-i18n="nearby">Nearby</button></div></header>
<button id="proto" data-i18n="protoBar">Prototype demo by ABC Developers</button>
<div id="pamph" hidden role="dialog" aria-modal="true"><button id="pamphClose" data-i18n-aria="close" aria-label="Close">✕</button><img id="pamphImg" alt=""></div>
<div id="intro"><h1>Akkalkot<br>Gramin</h1><p id="sum"></p></div><div id="cap" aria-live="polite"></div>
<div id="bottom"><div id="chips"><button data-f="all" aria-pressed="true" data-i18n="all">All</button><button data-f="avail" aria-pressed="false" data-i18n="available">Available</button><button data-f="rec" aria-pressed="false" data-i18n="recommended">Recommended</button><button data-f="saved" aria-pressed="false" data-i18n="saved">Saved</button></div>
<nav id="bar"><button id="bHomes" aria-pressed="false">${ico('M4 11l8-7 8 7v9H4zM10 20v-6h4v6')}<span data-i18n="homes">Homes</span></button><button id="bEve" aria-pressed="false">${ico('M20 14A8 8 0 1110 4a7 7 0 0010 10z')}<span data-i18n="evening">Evening</span></button><button id="bTour" aria-pressed="false">${ico('M8 5l11 7-11 7z')}<span data-i18n="tour">Tour</span></button><button id="bAll">${ico('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5')}<span data-i18n="allplots">All plots</span></button></nav></div>
<section id="nearby" hidden></section><section class="sheet" id="sheet" aria-live="polite"></section><div id="toast" role="status"></div>
<p id="credit" hidden></p>
<aside id="align" hidden aria-label="Imagery alignment">
<div class="ahd"><b>Align mode</b><button id="amin" aria-label="Minimise align panel">–</button></div>
<label>East – west <input id="ax" type="range" min="-600" max="600" step="0.5"><output id="axv"></output></label>
<label>North – south <input id="az" type="range" min="-600" max="600" step="0.5"><output id="azv"></output></label>
<label>Rotation <input id="ar" type="range" min="-45" max="45" step="0.1"><output id="arv"></output></label>
<label>Scale <input id="as" type="range" min="0.8" max="1.25" step="0.001"><output id="asv"></output></label>
<div class="row"><button id="azout" aria-label="Zoom camera out">−</button><button id="azin" aria-label="Zoom camera in">+</button><button id="atop">Top</button><button id="ahome">Fit</button></div>
<div class="row"><button id="areset">Reset</button><button id="acopy" class="pri">Copy config</button></div>
<p class="ahint">Drag to move · pinch to scale · twist to rotate · two-finger drag moves the camera.</p>
<p class="ahint">URL: <code>?align&amp;x=0&amp;z=0&amp;rot=0&amp;scale=1</code> (rot in degrees).</p>
</aside>
<button id="aopen" hidden>Align</button>
<div id="load" style="position:fixed;inset:0;z-index:9;display:grid;place-items:center;background:#f6f2ea" class="serif" data-i18n="loading">Preparing your layout…</div>
<script>window.__ESRI_KEY__=${JSON.stringify(KEY)};window.__PAMPH__=${JSON.stringify(pamphUri)};</script><script>${r.outputFiles[0].text.replace(/<\/script/g,'<\\/script')}</script></body></html>`;
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',html);console.log((html.length/1024|0)+' KB');
