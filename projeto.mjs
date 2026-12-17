const guid = s => typeof s==='string' && /^[0-3][a-zA-Z0-9_$]{21}$/.test(s)
const etapa = n => Number.isInteger(n) && n>=0 && n<=6
const pose = a => Array.isArray(a) && a.length===6 && a.every(x=>Number.isFinite(x)&&Math.abs(x)<1e6) && a[2]>0
export const limite = 32*1024*1024

// Um elemento pode gerar várias malhas. GlobalIds repetidos entre elementos
// distintos ou com etapas divergentes ficam fora da transferência.
export function indice(parts){
  const map=new Map()
  for(const o of parts){
    if(!guid(o.guid)) continue
    const first=map.get(o.guid)
    if(first===undefined) map.set(o.guid,o)
    else if(first && (first.item!==o.item || first.step!==o.step || first.ifcClass!==o.ifcClass))
      map.set(o.guid,null)
  }
  return map
}
export function vinculos(parts){
  const rows=[]
  for(const [id,o] of indice(parts))
    if(o && etapa(o.step)) rows.push([id,o.ifcClass,o.step])
  return rows
}
function checar(ok){
  if(!ok) throw Error('Arquivo .e4d incompatível ou dados inválidos.')
}
export function validarProjeto(p){
  checar(p?.formato==='estudio4d' && p.versao===1 && Array.isArray(p.modelos) &&
    p.modelos.length>0 && p.modelos.every(x=>typeof x==='string' && x.length<=512 && /\.ifc$/i.test(x)))
  checar(pose(p.A) && pose(p.B) && typeof p.finished==='boolean' &&
    ['day','warm','soft'].includes(p.light) && ['custom','orbit','reveal','hero'].includes(p.route) &&
    Number.isInteger(p.seconds) && p.seconds>=3 && p.seconds<=90)
  const q=p.plan5
  checar(typeof q?.date==='string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(q.date) &&
    Number.isFinite(Date.parse(q.date)) && new Date(q.date).toISOString().slice(0,10)===q.date &&
    typeof q.active==='boolean' && Array.isArray(q.values) && q.values.length===6)
  for(const v of q.values) checar(Array.isArray(v) && v.length===2 &&
    typeof v[0]==='string' && /^\d{1,4}$/.test(v[0]) && +v[0]>=1 && +v[0]<=3650 &&
    typeof v[1]==='string' && (v[1]==='' || /^\d{1,13}(\.\d{1,2})?$/.test(v[1])))
  checar(Array.isArray(p.elementos) && p.elementos.length>0)
  const seen=new Set()
  for(const row of p.elementos){
    checar(Array.isArray(row) && row.length===3 && guid(row[0]) && !seen.has(row[0]) &&
      typeof row[1]==='string' && /^IFC[A-Z0-9_]+$/.test(row[1]) && etapa(row[2]))
    seen.add(row[0])
  }
  return p
}
export function preparar(parts,rows){
  const atual=indice(parts), passos=new Map()
  for(const [id,tipo,k] of rows){
    if(atual.get(id)?.ifcClass===tipo && etapa(k)) passos.set(id,k)
  }
  const steps=parts.map(o=>passos.get(o.guid) ?? o.step)
  return {steps,coincidem:passos.size,ausentes:rows.length-passos.size,
    mantidas:parts.reduce((n,o)=>n+Number(!passos.has(o.guid)),0)}
}
