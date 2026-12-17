import {metadata,preflight} from './intake'
import * as T from 'three'
import {propriedades} from './propriedades.mjs'
import {IFCRELASSOCIATESMATERIAL,IFCRELDEFINESBYTYPE,IFCRELDEFINESBYPROPERTIES,IfcAPI} from 'web-ifc'
import wasm from './node_modules/web-ifc/web-ifc.wasm'
import {MeshBVH} from 'three-mesh-bvh'
let api
export async function readIFC(files,detalhar=true){
 const schemas=[]
 for(const f of files)schemas.push(await preflight(f))
 if(!api){
 const a=new IfcAPI()
 const url=URL.createObjectURL(new Blob([await (await fetch(wasm)).arrayBuffer()],{type:'application/wasm'}))
 await a.Init(()=>url,true);api=a
 }
 const root=new T.Group(),guids=new Set()
 root.reports=[]
 for(const [i,f] of files.entries()){
 const id=api.OpenModel(new Uint8Array(await f.arrayBuffer()),{COORDINATE_TO_ORIGIN:false})
 if(id<0)throw Error(f.name)
 const before=root.children.length
 try{
 const {info,spaces,unidades}=metadata(api,id,f,schemas[i])
 const seen=new Set(),elementos=new Map()
 let bad=0,dups=0
 api.StreamAllMeshes(id,m=>{
 const line=api.GetLine(id,m.expressID)
 const type=api.GetNameFromTypeCode(line.type).toUpperCase()
 if(/^IFC(SPACE|SPATIALZONE|OPENINGELEMENT|OPENINGSTANDARDCASE)$/.test(type))return
 for(let j=0;j<m.geometries.size();j++){
 const p=m.geometries.get(j),g=api.GetGeometry(id,p.geometryExpressID)
 const v=api.GetVertexArray(g.GetVertexData(),g.GetVertexDataSize())
 const xyz=new Float32Array(v.length/2)
 for(let k=0;k<v.length;k+=6)xyz.set(v.subarray(k,k+3),k/2)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.setIndex(new T.BufferAttribute(api.GetIndexArray(g.GetIndexData(),g.GetIndexDataSize()).slice(),1))
 g.delete()
 if(!geo.index.count)continue
 geo.computeVertexNormals()
 const c=p.color,o=new T.Mesh(geo,new T.MeshStandardMaterial({color:new T.Color(c.x,c.y,c.z),side:T.DoubleSide}))
 o.applyMatrix4(new T.Matrix4().fromArray(p.flatTransformation))
 if(detalhar){
   if(!elementos.has(m.expressID))elementos.set(m.expressID,{
     expressID:m.expressID,tipo:line.ObjectType?.value,tag:line.Tag?.value,
     altura:line.OverallHeight?.value,largura:line.OverallWidth?.value,
     unidade:info.unidade,unidades,instancia:[],grupos:[],materiais:[]
   })
   o.dados=elementos.get(m.expressID)
 }
 o.ifcName=line.Name?.value||'';o.ifcFile=f.name
 o.ifcClass=type;o.source=i;o.item=i+'-'+m.expressID
 o.name=f.name+' · '+type+' #'+m.expressID+' '+(line.Name?.value||'')
 o.guid=line.GlobalId?.value
 o.place=spaces.get(m.expressID)||''
 if(!seen.has(m.expressID)){
 seen.add(m.expressID)
 info.classes[type]=(info.classes[type]||0)+1
 if(!/^[0-3][a-zA-Z0-9_$]{21}$/.test(o.guid||''))bad++
 else if(guids.has(o.guid))dups++
 else guids.add(o.guid)
 }
 o.step=/FOOTING|SLAB/.test(type)?1:/BEAM|COLUMN/.test(type)?2:/WALL/.test(type)?3:/DOOR|WINDOW/.test(type)?4:/ROOF/.test(type)?5:0
 root.add(o)
 }
 })
 if(detalhar)try{
   propriedades(api,id,{IFCRELASSOCIATESMATERIAL,IFCRELDEFINESBYTYPE,IFCRELDEFINESBYPROPERTIES},elementos)
 }catch(err){info.avisos.push('Leitura parcial das propriedades IFC.');console.warn(err)}
 info.elementos=seen.size
 info.malhas=root.children.length-before
 if(bad)info.avisos.push(bad+' identificadores ausentes ou fora do padrão.')
 if(dups)info.avisos.push(dups+' GlobalId repetidos no conjunto.')
 root.reports.push(info)
 if(before===root.children.length)throw Error('Sem geometria '+f.name)
 }finally{api.CloseModel(id)}
 }
 return root
}
function tree(o){return o.bvh??=new MeshBVH(o.geometry,{indirect:true})}
function inside(a,b,m){
 const p=new T.Vector3().fromBufferAttribute(b.geometry.attributes.position,0).applyMatrix4(m)
 const hits=tree(a).raycast(new T.Ray(p,new T.Vector3(.721,.356,.91).normalize()),T.DoubleSide)
 return hits.length%2===1
}
export function detect(parts,cross,regras){
 const sorted=parts.map(o=>({o,b:new T.Box3().setFromObject(o)})).sort((a,b)=>a.b.min.x-b.b.min.x)
 const pairs=new Map()
 for(let i=0;i<sorted.length;i++){
 const {o:a,b:box}=sorted[i]
 for(let j=i+1;j<sorted.length&&sorted[j].b.min.x<box.max.x;j++){
 const {o:b,b:bb}=sorted[j]
 if(a.item===b.item||cross&&a.source===b.source||!regras.permite(a,b))continue
 const key=[a.item,b.item].sort().join('/')
 if(pairs.has(key))continue
 const overlap=box.clone().intersect(bb),size=overlap.getSize(new T.Vector3())
 const mm=regras.mm(size)
 if(Math.min(...size.toArray())<1e-7||mm+1e-6<regras.minimo)continue
 const m=a.matrixWorld.clone().invert().multiply(b.matrixWorld)
 tree(b)
 if(tree(a).intersectsGeometry(b.geometry,m)||inside(a,b,m)||inside(b,a,m.clone().invert()))
 pairs.set(key,{a,b,mm,center:overlap.getCenter(new T.Vector3()),size:size.length()})
 }
 }
 return [...pairs.values()]
}
