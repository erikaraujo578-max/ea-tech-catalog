'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
function walk(dir){if(!fs.existsSync(dir))return[];return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=path.join(dir,e.name);return e.isDirectory()?walk(p):e.isFile()&&e.name.endsWith('.json')?[p]:[];});}
const items=[],counts={animeTitles:0,mangaTitles:0,episodes:0,playableEpisodes:0,chapters:0,readyChapters:0,pages:0};
for(const [folder,type] of [['catalog/anime','anime'],['catalog/manga','manga']])for(const file of walk(path.join(ROOT,folder))){
  try{const d=JSON.parse(fs.readFileSync(file,'utf8'));if(!d||d.type!==type||!d.title)continue;
    if(type==='anime'){counts.animeTitles++;counts.episodes+=(d.episodes||[]).length;counts.playableEpisodes+=(d.episodes||[]).filter(e=>(e.players||[]).length>0).length;}
    else{counts.mangaTitles++;counts.chapters+=(d.chapters||[]).length;counts.readyChapters+=(d.chapters||[]).filter(c=>(c.images||[]).length>0).length;counts.pages+=(d.chapters||[]).reduce((n,c)=>n+(c.images||[]).length,0);}
    items.push({slug:d.slug,catalog_path:path.relative(ROOT,file).split(path.sep).join('/'),type,title:String(d.title),cover:String(d.cover||''),synopsis:String(d.synopsis||'').slice(0,280),count:type==='anime'?(d.episodes||[]).length:(d.chapters||[]).length,audio:String(d.audio||''),updated_at:String(d.updated_at||'')});
  }catch(e){console.error('JSON inválido',file,e.message);}
}
items.sort((a,b)=>a.title.localeCompare(b.title,'pt-BR',{sensitivity:'base'}));
const generated_at=new Date().toISOString();
const manifest={schema_version:2,generated_at,catalog_contract:'direct-media-only-v2',counts,policy:'Somente URLs diretas HLS/MP4 e imagens. Páginas de origem e identificadores de provedores não são publicados.'};
fs.writeFileSync(path.join(ROOT,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(ROOT,'catalog-index.json'),JSON.stringify({schema_version:2,generated_at,total:items.length,counts,items}));
console.log(JSON.stringify({total:items.length,counts,bytes:fs.statSync(path.join(ROOT,'catalog-index.json')).size}));
