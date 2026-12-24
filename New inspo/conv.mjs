import {LibreDwg,Dwg_File_Type} from '@mlightcad/libredwg-web'; import fs from 'fs';
const l=await LibreDwg.create('./node_modules/@mlightcad/libredwg-web/wasm/');
const d=l.dwg_read_data(fs.readFileSync('/tmp/in/plan.dwg').buffer,Dwg_File_Type.DWG);
const db=l.convert(d);
fs.writeFileSync('/tmp/dwg/db.json',JSON.stringify(db,(k,v)=>typeof v==='bigint'?Number(v):v));
const c={};for(const e of db.entities){const k=e.type+' | '+e.layer;c[k]=(c[k]||0)+1}
console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,70).join('\n'), '\nblocks',db.tables.BLOCK_RECORD.entries.length)
