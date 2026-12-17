import * as T from 'three'
import catalog from './catalogo.json'
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(22)),(x,i)=>'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$'[x%(i?64:4)]).join('')
const str=v=>"'"+String(v).normalize('NFD').replace(/[^ -~]/g,'').replaceAll("'","''")+"'"
const real=n=>Number(n).toFixed(7)
export function ifc(root,items){
 const lines=[]
 function put(data){lines.push('#'+(lines.length+1)+'='+data+';');return '#'+lines.length}
 function axis(z){
 const p=put('IFCCARTESIANPOINT((0.,0.,'+real(z)+'))')
 return put('IFCAXIS2PLACEMENT3D('+p+',$,$)')
 }
 const origin=axis(0),ctx=put('IFCGEOMETRICREPRESENTATIONCONTEXT($,\'Model\',3,0.00001,'+origin+',$)')
 const unit=put('IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)'),units=put('IFCUNITASSIGNMENT(('+unit+'))')
 const base=name=>str(uid())+',$,'+str(name)+',$,$,'
 const project=put('IFCPROJECT('+base('Estudio 4D')+'$,$,('+ctx+'),'+units+')')
 const place=put('IFCLOCALPLACEMENT($,'+origin+')')
 const building=put('IFCBUILDING('+base('Estudo modular')+place+',$,$,.ELEMENT.,$,$,$)')
 const link=(a,b)=>put('IFCRELAGGREGATES('+str(uid())+',$,$,$,'+a+',('+b+'))')
 link(project,building)
 const floors=new Map()
 root.updateMatrixWorld(true)
 for(const [i,g] of root.children.entries()){
 const item=items[i],level=item.level??0,z=level/100,n=g.userData.family
 if(!floors.has(level)){
 const local=put('IFCLOCALPLACEMENT('+place+','+axis(z)+')')
 const storey=put('IFCBUILDINGSTOREY('+base('Nivel '+level+' cm')+local+',$,$,.ELEMENT.,'+real(z)+')')
 floors.set(level,{local,storey,els:[]})
 }
 const floor=floors.get(level)
 const sets=new Map()
 g.traverse(o=>{
 if(!o.isMesh)return
 const geo=o.geometry,points=[],faces=[],v=new T.Vector3(),att=geo.attributes.position
 for(let j=0;j<att.count;j++){
 v.fromBufferAttribute(att,j).applyMatrix4(o.matrixWorld)
 points.push('('+[v.x/100,-v.z/100,v.y/100-z].map(real).join(',')+')')
 }
 const at=k=>1+(geo.index?geo.index.getX(k):k)
 for(let j=0;j<(geo.index?.count??att.count);j+=3)faces.push('('+[at(j),at(j+1),at(j+2)].join(',')+')')
 const coords=put('IFCCARTESIANPOINTLIST3D(('+points.join(',')+'))')
 const shape=put('IFCTRIANGULATEDFACESET('+coords+',$,$,('+faces.join(',')+'),$)')
 const key=o.userData.opening??'main'
 if(!sets.has(key))sets.set(key,[])
 sets.get(key).push(shape)
 })
 for(const [key,shapes] of sets){
 const rep=put('IFCSHAPEREPRESENTATION('+ctx+",'Body','Tessellation',("+shapes.join(',')+'))')
 const def=put('IFCPRODUCTDEFINITIONSHAPE($,$,('+rep+'))')
 const hole=key==='main'?null:item.holes[key]
 let cls=hole?(hole.kind==='door'?'DOOR':'WINDOW'):({1:'BEAM',2:'COLUMN',3:'SLAB',4:'FOOTING',6:'SLAB',11:'WALL',12:'BEAM',13:'BEAM',14:'DOOR',15:'WINDOW',16:'WINDOW',17:'DOOR',31:'PILE',32:'PILE',33:'FOOTING',34:'BEAM',40:'COLUMN',41:'BEAM',42:'SLAB',48:'ROOF'})[n]||'BUILDINGELEMENTPROXY'
 const name=hole?cls:catalog[n-1].name
 let tail='.NOTDEFINED.'
 if(cls==='WINDOW'||cls==='DOOR')tail=real((hole?.height??item.v[2])/100)+','+real((hole?.width??item.v[0])/100)+',.NOTDEFINED.,.NOTDEFINED.,$'
 if(cls==='PILE')tail+=',$'
 const local=put('IFCLOCALPLACEMENT('+floor.local+','+origin+')')
 floor.els.push(put('IFC'+cls+'('+base(name)+local+','+def+','+str(item.id+'-'+(i+1)+'-'+key)+','+tail+')'))
 }
 }
 link(building,[...floors.values()].map(o=>o.storey).join(','))
 for(const f of floors.values())put('IFCRELCONTAINEDINSPATIALSTRUCTURE('+str(uid())+',$,$,$,('+f.els.join(',')+'),'+f.storey+')')
 return "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('Estudo modular'),'2;1');\nFILE_NAME('montagem.ifc','"+new Date().toISOString().slice(0,19)+"',('Estudio'),('Estudio'),'Estudio 4D','Estudio 4D','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n"+lines.join('\n')+"\nENDSEC;\nEND-ISO-10303-21;\n"
}
