export const estados=['Aberta','Em análise','Resolvida']
export const graus=['Não classificada','Baixa','Média','Alta','Crítica']
export const par=(a,b)=>[Math.min(a,b),Math.max(a,b)].join(':')
export function filtro(incluidos,mm,escala){
 if(!Number.isFinite(mm)||mm<0||!(escala>0))throw Error('Confira a tolerância.')
 return {
   permite:(a,b)=>incluidos.has(par(a.source,b.source)),
   mm:size=>Math.min(size.x,size.y,size.z)*1000/escala,
   minimo:mm
 }
}
export function chave(q){
 return JSON.stringify([q.a,q.b].map(o=>JSON.stringify([o.item,o.guid,o.ifcClass])).sort())
}
export function dados(q){
 const o=q.registro
 return [q.num,q.a.ifcFile,q.a.name,q.a.guid,q.b.ifcFile,q.b.name,q.b.guid,
   Number(q.mm.toFixed(4)),o.grau,o.estado,o.responsavel,o.nota]
}
export function csv(lista,minimo){
 const campo=x=>{
   if(typeof x==='number')return String(x).replace('.',',')
   const s=String(x??'')
   return '"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'
 }
 return '\ufeff'+[['Nº','Arquivo A','Elemento A','GUID A','Arquivo B','Elemento B','GUID B','Sobreposição mínima das caixas (mm)','Gravidade','Estado','Responsável','Nota','Filtro (mm)'],
   ...lista.map(q=>[...dados(q),minimo])].map(row=>row.map(campo).join(';')).join('\r\n')
}
export function xml(x){
 return String(x??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
const xyz=(tag,v)=>'<'+tag+'><X>'+v.x+'</X><Y>'+(-v.z)+'</Y><Z>'+v.y+'</Z></'+tag+'>'
const tag=(k,v)=>v?'<'+k+'>'+xml(v)+'</'+k+'>':''
export function bcfXML(q,cam,minimo){
 const o=q.registro,vid=o.vista
 const titulo='Interferência '+q.num+' · '+q.a.ifcClass+' / '+q.b.ifcClass
 const desc=[q.a.name,q.b.name,'Sobreposição mínima das caixas: '+q.mm.toFixed(2)+' mm. Filtro: '+minimo+' mm.',o.nota].join('\n')
 const status=['Open','In Progress','Closed'][estados.indexOf(o.estado)]
 const markup='<Markup><Topic Guid="'+o.id+'" TopicType="Issue" TopicStatus="'+status+'">'+tag('Title',titulo)+
   tag('Priority',o.grau)+tag('CreationDate',o.data)+tag('CreationAuthor','Estúdio 4D')+tag('AssignedTo',o.responsavel)+tag('Description',desc)+
   '</Topic><Viewpoints Guid="'+vid+'"><Viewpoint>viewpoint.bcfv</Viewpoint>'+(q.foto?'<Snapshot>snapshot.png</Snapshot>':'')+'</Viewpoints></Markup>'
 const ids=[...new Set([q.a.guid,q.b.guid].filter(g=>/^[0-3][0-9A-Za-z_$]{21}$/.test(g||'')))]
 const selecao=ids.length?'<Selection>'+ids.map(g=>'<Component IfcGuid="'+g+'"/>').join('')+'</Selection>':''
 const view='<VisualizationInfo Guid="'+vid+'"><Components>'+selecao+'<Visibility DefaultVisibility="true"/></Components><PerspectiveCamera>'+
   xyz('CameraViewPoint',cam.pos)+xyz('CameraDirection',cam.dir)+xyz('CameraUpVector',cam.up)+
   '<FieldOfView>' +Math.max(45,Math.min(60,cam.fov))+'</FieldOfView></PerspectiveCamera></VisualizationInfo>'
 return {markup,view}
}
