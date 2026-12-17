import {IFCRELASSOCIATESMATERIAL,IFCRELDEFINESBYTYPE,IFCMATERIAL} from 'web-ifc'

// Um índice por arquivo. Os IDs STEP só são únicos dentro do próprio modelo.
export function indiceAcabamentos(api,id,avisos){
 const tipos=new Map(),diretos=new Map(),cache=new Map()
 let incompleto=false
 function ler(n){
 try{return api.GetLine(id,n)}catch{incompleto=true;return null}
 }
 function relacoes(codigo,fn){
 try{
 const v=api.GetLineIDsWithType(id,codigo)
 for(let i=0;i<v.size();i++){
 const r=ler(v.get(i))
 if(r)for(const o of r.RelatedObjects||[])fn(o.value,r)
 }
 }catch{incompleto=true}
 }
 const refs=['ForLayerSet','MaterialLayers','Material','Materials','MaterialConstituents','ForProfileSet','MaterialProfiles']
 function resolver(n,visitados=new Set()){
 if(!n||visitados.has(n)||visitados.size>8)return []
 if(cache.has(n))return cache.get(n)
 const r=ler(n)
 if(!r)return []
 visitados.add(n)
 const nomes=new Set()
 if(r.type===IFCMATERIAL){
 const nome=String(r.Name?.value||'').trim()
 if(nome)nomes.add(nome)
 }else for(const k of refs){
 for(const h of [].concat(r[k]||[]))for(const nome of resolver(h?.value,visitados))nomes.add(nome)
 }
 visitados.delete(n)
 const a=[...nomes];cache.set(n,a);return a
 }
 relacoes(IFCRELDEFINESBYTYPE,(n,r)=>tipos.set(n,r.RelatingType?.value))
 relacoes(IFCRELASSOCIATESMATERIAL,(n,r)=>{
 const nomes=resolver(r.RelatingMaterial?.value)
 if(nomes.length)diretos.set(n,[...new Set([...(diretos.get(n)||[]),...nomes])])
 })
 if(incompleto)avisos.push('Algumas relações de materiais não puderam ser lidas.')
 return n=>({nomes:diretos.get(n)||diretos.get(tipos.get(n))||[],origem:diretos.has(n)?'Elemento':diretos.has(tipos.get(n))?'Tipo':'Sem material'})
}
