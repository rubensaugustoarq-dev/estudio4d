const normalizar=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
export function indexar(parts,disciplinas){
 const unicos=new Map()
 for(const o of parts){
   if(unicos.has(o.item))continue
   const caminho=[disciplinas.get(o.source)||'Sem disciplina',o.ifcFile,
     o.place||'Sem pavimento',o.ifcClass,o.dados?.tipo||'Sem tipo']
   const busca=normalizar([...caminho.slice(0,4),o.dados?.tipo,o.ifcName,o.guid,o.dados?.tag,'#'+o.dados?.expressID].join(' '))
   unicos.set(o.item,{id:o.item,fonte:o.source,caminho,busca})
 }
 return [...unicos.values()]
}
export function pesquisar(lista,termo){
 const palavras=normalizar(termo).match(/"[^"]+"|\S+/g)?.map(p=>p.replace(/^"|"$/g,''))||[]
 return palavras.length?lista.filter(x=>palavras.every(p=>p.length===1?x.busca.split(/\s+/).includes(p):x.busca.includes(p))):lista
}
export function agrupar(lista,nivel){
 const mapa=new Map()
 for(const item of lista){
   const nome=item.caminho[nivel],key=nivel===1?item.fonte:nome
   if(!mapa.has(key))mapa.set(key,{nome,itens:[]})
   mapa.get(key).itens.push(item)
 }
 return [...mapa.values()].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR',{numeric:true}))
}
export function aplicar(ocultos,todos,grupo,acao){
 if(!grupo.length)return
 if(acao==='isolar'){
   ocultos.clear()
   for(const x of todos)ocultos.add(x.id)
 }
 for(const x of grupo){
   if(acao==='ocultar')ocultos.add(x.id)
   else ocultos.delete(x.id)
 }
}
