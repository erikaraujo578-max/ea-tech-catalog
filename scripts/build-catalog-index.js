const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const folders = [
  ['anime/animefire', 'anime', 'animefire'],
  ['anime/animesdigital', 'anime', 'animesdigital'],
  ['manga/mangas', 'manga', 'mangas']
];
function walk(dir, rel='') {
  const out=[];
  for (const ent of fs.readdirSync(dir,{withFileTypes:true})) {
    const p=path.join(dir,ent.name), r=rel ? rel+'/'+ent.name : ent.name;
    if(ent.isDirectory()) out.push(...walk(p,r));
    else if(ent.isFile() && ent.name.toLowerCase().endsWith('.json')) out.push(r);
  }
  return out;
}
const items=[];
const groupStats={};
for(const [folder,type,provider] of folders) {
  const base=path.join(ROOT,folder);
  if(!fs.existsSync(base)) continue;
  let groupFiles=0,groupBytes=0;
  for(const rel of walk(base)) {
    const catalogPath=folder+'/'+rel;
    try {
      const d=JSON.parse(fs.readFileSync(path.join(ROOT,catalogPath),'utf8'));
      const episodes=Array.isArray(d.episodios_disponiveis)?d.episodios_disponiveis:[];
      const chapters=Array.isArray(d.chapters)?d.chapters:[];
      const slug='gh:'+catalogPath.slice(0,-5);
      groupFiles++;groupBytes+=fs.statSync(path.join(ROOT,catalogPath)).size;
      items.push({
        slug, catalog_path:catalogPath, type, provider,
        title:String(d.titulo||d.title||d.nome||path.basename(rel,'.json')).trim(),
        cover:String(d.capa||d.cover_url||d.cover||''),
        synopsis:String(d.sinopse||d.synopsis||''),
        url_original:String(d.url_original||d.url||''),
        count:type==='anime'?episodes.length:chapters.length,
        audio:String(d.audio||''),
        updated_at:String(d.scraped_at||d.updated_at||d.last_episode_at||'')
      });
    } catch(e) {
      console.error('JSON inválido:',catalogPath,e.message);
    }
  }
  groupStats[folder]={files:groupFiles,bytes:groupBytes};
}
items.sort((a,b)=>a.title.localeCompare(b.title,'pt-BR',{sensitivity:'base'}));
const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'manifest.json'),'utf8'));
manifest.generated_at=new Date().toISOString();
manifest.source='EA-TECH GitHub catalog index';
manifest.records=groupStats;
manifest.total_json_files=items.length;
fs.writeFileSync(path.join(ROOT,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const output={schema_version:1,generated_at:new Date().toISOString(),manifest_generated_at:manifest.generated_at,total:items.length,counts:{animefire:items.filter(x=>x.provider==='animefire').length,animesdigital:items.filter(x=>x.provider==='animesdigital').length,manga:items.filter(x=>x.type==='manga').length},items};
const dest=path.join(ROOT,'catalog-index.json');
fs.writeFileSync(dest,JSON.stringify(output));
console.log(JSON.stringify({file:dest,total:items.length,counts:output.counts,bytes:fs.statSync(dest).size}));

