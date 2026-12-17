import {unidadeQto} from './intake'
// Lê apenas os vínculos necessários antes de CloseModel. Blocos comuns são compartilhados.
export function propriedades(api,id,codigos,elementos){
 const ler=n=>api.GetLine(id,n)
 function relacoes(code,fn){
   const v=api.GetLineIDsWithType(id,code)
   for(let i=0;i<v.size();i++) fn(ler(v.get(i)))
 }
 const materiais=new Map(),tipos=new Map(),grupos=new Map()
 const adicionar=(map,n,v)=>{if(!map.has(n))map.set(n,[]);map.get(n).push(v)}
 const valor=x=>x?.value??x
 const nome=x=>x?.Name?.value
 function unidade(ref){
   if(!ref?.value)return ''
   const u=ler(ref.value)
   return [u?.Prefix?.value,u?.Name?.value].filter(Boolean).join('')
 }
 function grupo(ref){
   const n=ref.value
   if(grupos.has(n))return grupos.get(n)
   const p=ler(n),campos=[],qtos=[]
   for(const a of p?.HasProperties||p?.Quantities||[]){
     const x=ler(a.value)
     if(!x)continue
     const chave=['NominalValue','LengthValue','AreaValue','VolumeValue','CountValue','WeightValue','TimeValue','NumberValue'].find(k=>x[k]!=null)
     const raw=chave?valor(x[chave]):(x.EnumerationValues||x.ListValues)?.map(valor).join(', ')
     if(raw==null||typeof raw==='object')continue
     if(p.Quantities&&chave)qtos.push({id:a.value,nome:nome(x)||chave,chave,raw,
       unidade:x.Unit?.value?unidadeQto(ler(x.Unit.value)):null})
     campos.push([nome(x)||chave,String(raw),unidade(x.Unit)])
   }
   const result={nome:nome(p)||'Propriedades IFC',campos,qtos}
   grupos.set(n,result)
   return result
 }
 function material(ref,seen=new Set()){
   const n=ref?.value
   if(!n||seen.has(n)||seen.size>=256)return []
   seen.add(n)
   const m=ler(n)
   const filhos=m?.Materials||m?.MaterialLayers||m?.MaterialProfiles||m?.MaterialConstituents||
      [m?.ForLayerSet,m?.ForProfileSet,m?.Material].filter(Boolean)
   return filhos.length?filhos.flatMap(x=>material(x,seen)):[nome(m)].filter(Boolean)
 }
 relacoes(codigos.IFCRELASSOCIATESMATERIAL,r=>{
   if(!r?.RelatingMaterial)return
   const lista=material(r.RelatingMaterial)
   for(const o of r.RelatedObjects||[])adicionar(materiais,o.value,lista)
 })
 relacoes(codigos.IFCRELDEFINESBYTYPE,r=>{
   const n=r?.RelatingType?.value
   if(!n)return
   for(const ref of r.RelatedObjects||[]){
     const d=elementos.get(ref.value)
     if(!d)continue
     if(!tipos.has(n)){
       const t=ler(n)
       tipos.set(n,{nome:nome(t)||t?.ElementType?.value,grupos:(t?.HasPropertySets||[]).map(grupo)})
     }
     const t=tipos.get(n)
     d.tipo=t.nome||d.tipo
     d.grupos.push(...t.grupos)
     d.materiais.push(...(materiais.get(n)||[]).flat())
   }
 })
 for(const [n,d] of elementos)d.materiais.push(...(materiais.get(n)||[]).flat())
 relacoes(codigos.IFCRELDEFINESBYPROPERTIES,r=>{
   const p=r?.RelatingPropertyDefinition
   if(!p)return
   for(const ref of r.RelatedObjects||[]){
     const d=elementos.get(ref.value)
     if(d){
       const blocos=(Array.isArray(p)?p:[p]).map(grupo)
       d.grupos.push(...blocos)
       d.instancia.push(...blocos.filter(g=>g.qtos.length))
     }
   }
 })
}
