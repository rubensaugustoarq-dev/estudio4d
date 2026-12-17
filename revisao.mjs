export const cores={Adicionado:'#11975b',Removido:'#de3545',Modificado:'#f28b19',Preservado:'#a0acb9',Indeterminado:'#9252ce'}

// Assinatura de triângulos em coordenadas IFC, antes do ajuste de cena.
// Quantização de 1 mm. Ordem e orientação dos triângulos não afetam a soma.
export function assinatura(m){
  const pos=m.geometry.attributes.position, idx=m.geometry.index
  const e=m.matrix.elements, hashes=new Uint32Array(pos.count)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    let h=2166136261
    for(let j=0;j<3;j++){
      const n=Math.round(1000*(e[j]*x+e[4+j]*y+e[8+j]*z+e[12+j]))
      if(!Number.isSafeInteger(n)) throw Error('Coordenadas inválidas.')
      h=Math.imul(h^n,16777619)
      h=Math.imul(h^Math.floor(n/4294967296),16777619)
    }
    hashes[i]=h
  }
  let soma=0,outra=0
  const at=i=>hashes[idx?idx.getX(i):i], count=idx?idx.count:pos.count
  for(let i=0;i<count;i+=3){
    let a=at(i),b=at(i+1),c=at(i+2)
    if(a>b)[a,b]=[b,a]
    if(b>c)[b,c]=[c,b]
    if(a>b)[a,b]=[b,a]
    const h=Math.imul(Math.imul(a,16777619)^b,16777619)^c
    soma=(soma+h)|0
    outra=(outra+Math.imul(h^(h>>>16),h|1))|0
  }
  return count+'/'+soma+'/'+outra
}
function agrupar(parts){
  const itens=new Map(),ids=new Map()
  for(const m of parts){
    if(!itens.has(m.item)){
      const item={m,malhas:[]}
      itens.set(m.item,item)
      if(/^[0-3][a-zA-Z0-9_$]{21}$/.test(m.guid||''))
        ids.set(m.guid,ids.has(m.guid)?null:item)
    }
    itens.get(m.item).malhas.push(m)
  }
  return {itens,ids}
}
const forma=o=>o.malhas.map(assinatura).sort().join('|')
export function comparar(antes,depois){
  const a=agrupar(antes),b=agrupar(depois),rows=[]
  function add(estado,old,now,motivo){
    rows.push({estado,old,now,motivo,elemento:now||old})
  }
  for(const item of b.itens.values()){
    const {guid}=item.m, prev=a.ids.get(guid)
    if(!b.ids.get(guid)||prev===null) add('Indeterminado',null,item,'GlobalId inválido ou repetido')
    else if(!prev) add('Adicionado',null,item,'Só na atual')
    else{
      const motivos=[]
      if(prev.m.ifcClass!==item.m.ifcClass) motivos.push('Classe')
      if(prev.m.ifcName!==item.m.ifcName) motivos.push('Nome')
      if(prev.m.place!==item.m.place) motivos.push('Pavimento')
      if(forma(prev)!==forma(item)) motivos.push('Geometria ou posição')
      add(motivos.length?'Modificado':'Preservado',prev,item,motivos.join(', ')||'Sem alteração detectada')
    }
  }
  for(const item of a.itens.values()){
    const {guid}=item.m
    if(!a.ids.get(guid)||b.ids.get(guid)===null) add('Indeterminado',item,null,'GlobalId inválido ou repetido')
    else if(!b.ids.has(guid)) add('Removido',item,null,'Só na anterior')
  }
  return rows
}
export function relatorio(rows){
  const campo=v=>{
    const s=String(v??'')
    return '"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
  }
  const desc=x=>[x?.m.ifcFile,x?.m.ifcClass,x?.m.ifcName,x?.m.place]
  return '\ufeff'+[['Estado','GlobalId','Motivo','Arquivo anterior','Classe anterior','Nome anterior','Pavimento anterior','Arquivo atual','Classe atual','Nome atual','Pavimento atual'],
    ...rows.map(r=>[r.estado,r.elemento.m.guid,r.motivo,...desc(r.old),...desc(r.now)])]
    .map(row=>row.map(campo).join(';')).join('\r\n')
}
