const medidas={
 LengthValue:['LENGTHUNIT','METRE',1,'m'],
 AreaValue:['AREAUNIT','SQUARE_METRE',2,'m²'],
 VolumeValue:['VOLUMEUNIT','CUBIC_METRE',3,'m³'],
 WeightValue:['MASSUNIT','GRAM',1,'kg'],
 CountValue:['','',0,'un.']
}
const prefixos=new Map([['',1],['MILLI',.001],['CENTI',.01],['DECI',.1],['KILO',1000],['MICRO',.000001]])
export function converter(q,unidades){
 const [tipo,nome,potencia,un]=medidas[q.chave]
 const n=Number(q.raw)
 if(!Number.isFinite(n)||!String(q.raw).trim()||n<0)return {erro:'Valor inválido'}
 if(!tipo)return q.unidade?{erro:'Conferir unidade de contagem'}:{n,un}
 const candidatas=q.unidade?[q.unidade]:unidades.filter(u=>u.tipo===tipo)
 if(candidatas.length!==1)return {erro:'Unidade ausente ou ambígua'}
 const u=candidatas[0],f=prefixos.get(u.prefixo)
 if(!u.si||u.tipo!==tipo||u.nome!==nome||!f)return {erro:'Unidade incompatível ou não suportada'}
 const v=(f<1?n/(1/f)**potencia:n*f**potencia)/(tipo==='MASSUNIT'?1000:1)
 return Number.isFinite(v)?{n:v,un}:{erro:'Valor inválido'}
}
export function extrair(parts){
 const itens=new Map()
 for(const o of parts){
   if(itens.has(o.item))continue
   const d=o.dados
   if(!d)continue
   const item={arquivo:(o.source+1)+' · '+o.ifcFile,classe:o.ifcClass,tipo:d.tipo||'Sem tipo',
     pavimento:o.place||'Sem pavimento',material:[...new Set(d.materiais)].sort().join(' + ')||'Sem material',
     guid:o.guid,id:d.expressID,nome:o.ifcName,medidas:[]}
   itens.set(o.item,item)
   const vistos=new Set(),campos=new Map()
   for(const g of d.instancia||[])for(const q of g.qtos||[]){
     if(!Object.hasOwn(medidas,q.chave)||vistos.has(q.id))continue
     vistos.add(q.id)
     const key=JSON.stringify([g.nome,q.nome,q.chave])
     const u=q.unidade?[q.unidade]:(d.unidades||[]).filter(x=>x.tipo===medidas[q.chave][0])
     const origem=u.map(x=>x.prefixo+x.nome).join(' / ')||(q.chave==='CountValue'?'un.':'Não declarada')
     const m={key,origem,grupo:g.nome,campo:q.nome,original:q.raw,...converter(q,d.unidades||[])}
     if(campos.has(key)){
       const outro=campos.get(key)
       outro.erro='Campo duplicado'
       delete outro.n
       m.erro='Campo duplicado';delete m.n
     }
     campos.set(key,m)
     item.medidas.push(m)
   }
 }
 return [...itens.values()]
}
export const colunas={classe:'Classe IFC',arquivo:'Arquivo',pavimento:'Pavimento',tipo:'Tipo',material:'Materiais'}
export function resumir(lista,por){
 const mapa=new Map()
 for(const item of lista){
   const chave=JSON.stringify([item.classe,item[por]])
   if(!mapa.has(chave))mapa.set(chave,{classe:item.classe,grupo:item[por],qtd:0,pendentes:0,somas:new Map()})
   const r=mapa.get(chave)
   r.qtd++
   if(!item.medidas.length||item.medidas.some(m=>m.erro))r.pendentes++
   for(const m of item.medidas){
     if(m.erro)continue
     if(!r.somas.has(m.key))r.somas.set(m.key,{grupo:m.grupo,campo:m.campo,un:m.un,total:0,qtd:0})
     const t=r.somas.get(m.key)
     t.total+=m.n;t.qtd++
   }
 }
 return [...mapa.values()].sort((a,b)=>a.classe.localeCompare(b.classe)||a.grupo.localeCompare(b.grupo,'pt-BR',{numeric:true}))
}
function csv(rows){
 const campo=v=>{
   if(typeof v==='number')return String(Number(v.toPrecision(14))).replace('.',',')
   const s=String(v??'')
   return '"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 }
 return '\ufeff'+rows.map(r=>r.map(campo).join(';')).join('\r\n')
}
export function resumoCSV(grupos,por){
 const rows=[['Classe IFC','Agrupamento','Grupo','Elementos','Com pendência','Conjunto','Campo','Com valor','Total','Unidade']]
 for(const g of grupos){
   const base=[g.classe,colunas[por],g.grupo]
   rows.push([...base,g.qtd,g.pendentes])
   for(const m of g.somas.values())rows.push([...base,'','',m.grupo,m.campo,m.qtd,m.total,m.un])
 }
 return csv(rows)
}
export function detalhesCSV(itens){
 const rows=[['Arquivo','Express ID','GlobalId','Classe IFC','Nome','Pavimento','Tipo','Materiais','Conjunto','Campo','Valor IFC','Unidade IFC','Valor convertido','Unidade','Situação']]
 for(const a of itens){
   const base=[a.arquivo,a.id,a.guid,a.classe,a.nome,a.pavimento,a.tipo,a.material]
   if(!a.medidas.length)rows.push([...base,'','','','','','','Sem quantitativos de instância suportados'])
   for(const m of a.medidas)rows.push([...base,m.grupo,m.campo,m.original,m.origem,m.n,m.un,m.erro||'OK'])
 }
 return csv(rows)
}
