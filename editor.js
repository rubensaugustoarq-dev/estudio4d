import {assistant} from './assistente'
import {drawings} from './pranchas'
import {finishes} from './acabamentos'
import sample from './sobrado.json'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import layout from './editor.html'
import catalog from './catalogo.json'
import {ifc} from './exportar'
const $=id=>document.getElementById(id),tip=text=>$('tip').textContent=text
const info=id=>catalog.find(p=>p.id===id)
const numeric=v=>Number.isFinite(v)&&Math.abs(v)<1e6
const fits=(a,w,h)=>a.every((o,i)=>['door','window'].includes(o.kind)&&[o.x,o.width,o.height,o.sill].every(numeric)&&o.width>=20&&o.height>=20&&(o.kind==='door'?o.sill===0:o.sill>=12)&&Math.abs(o.x)+o.width/2<=w/2-5&&o.sill+o.height+12<=h&&a.slice(0,i).every(b=>Math.abs(o.x-b.x)>=(o.width+b.width)/2+5))
export function validItems(arr){
 return Array.isArray(arr)&&arr.length<=1000&&arr.every(o=>o&&info(o.id)&&Array.isArray(o.v)&&o.v.length===7&&o.v.every((v,i)=>numeric(v)&&(i>=3||v>0))&&(o.level==null||numeric(o.level))&&(!o.holes||Array.isArray(o.holes)&&fits(o.holes,o.v[0],o.v[2]))&&(!o.cost||['base','code','uf','date','price'].every(k=>typeof o.cost[k]==='string')))
}
export function editor(get,set,build,show,download){
 document.body.insertAdjacentHTML('beforeend',layout)
 for(const [id,[name]] of Object.entries(finishes))$('finishEdit').add(new Option(name,id))
 $('coat').onclick=()=>{if(selected<0)return tip('Selecione uma peça primeiro.');commit();get()[selected].finish=$('finishEdit').value;refresh()}
 $('roofOptions').onclick=()=>$('roofBox').showModal()
 $('makeRoof').onclick=()=>{$('roofBox').close();$('roofEdit').click()}
 const dlg=$('studio'),view=$('draft'),board=$('board')
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100000),ray=new T.Raycaster()
 let renderer,controls,root,selected=-1,measureStart=null,dimension=null,tool='move',floor=0,floors=[0],drag=null,history=[],future=[],hover,marker,plan=true
 const plane=new T.Plane(new T.Vector3(0,1,0),0),grid=new T.GridHelper(10000,200,0x9a9aa2,0xdcdce1)
 scene.background=new T.Color(0xe7eeee)
 const sun=new T.DirectionalLight(0xfff5e5,2);sun.position.set(4,9,6)
 scene.add(grid,sun,new T.HemisphereLight(0xffffff,0xc0cdda,2))
 const state=()=>structuredClone({items:get(),floor,floors})
 drawings(()=>({floor,root,items:get()}),download)
 assistant(state,(w,d)=>{
 const box=new T.Box3().setFromObject(root)
 const x=box.isEmpty()?0:box.max.x+50+w/2
 commit()
 for(const side of [-1,1]){
 get().push({id:'BR11',level:floor,v:[w,14,280,x,floor,side*(d-14)/2,0]})
 get().push({id:'BR11',level:floor,v:[d-28,14,280,x+side*(w-14)/2,floor,0,90]})
 }
 selected=-1;plan=true;refresh();fit();setTool('move')
 })
 function commit(){history.push(state());if(history.length>50)history.shift();future=[]}
 function restore(from,to){
 if(!from.length)return
 to.push(state());const st=from.pop();set(st.items);floor=st.floor;floors=st.floors;selected=-1;refresh()
 }
 $('undoEdit').onclick=()=>restore(history,future)
 $('redoEdit').onclick=()=>restore(future,history)
 const paint=()=>{if(dlg.open&&renderer){const e=document.documentElement.dataset.tema==='escuro';scene.background.set(e?0x161618:0xf5f5f7);grid.material.color.set(e?0x4a4a50:0xffffff);renderer.render(scene,camera)}}
 function resize(){
 if(!dlg.open||!renderer)return
 const w=Math.max(1,board.clientWidth),h=Math.max(1,board.clientHeight)
 renderer.setSize(w,h,false)
 Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
 camera.updateProjectionMatrix();paint()
 }
 new ResizeObserver(resize).observe(board)
 function fit(){
 const box=new T.Box3().setFromObject(root),p=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
 const span=Math.max(900,size.length()*1.38)
 if(plan)p.y=floor
 camera.up.set(0,1,0);camera.position.copy(p).add(plan?new T.Vector3(0,20000,.01):new T.Vector3(9500,14500,13000))
 camera.zoom=Math.min(board.clientWidth,board.clientHeight)/span
 controls.target.copy(p);controls.enableRotate=!plan;controls.update();camera.updateProjectionMatrix();paint()
 }
 function dropObject(o){
 if(!o)return
 scene.remove(o);o.traverse(c=>{c.geometry?.dispose();c.material?.dispose()})
 }
 function select(i){
 selected=i;dropObject(marker);marker=null
 const item=get()[i]
 for(const k of ['applyEdit','removeEdit','popHole'])$(k).disabled=!item
 $('popHole').disabled=!item?.holes?.length
 $('selectedEdit').textContent=item?info(item.id).name+' · cm':'Medidas · cm'
 $('finishEdit').value=item?.finish||''
 const vals=item?[...item.v.slice(0,3),item.v[6],item.v[4]-floor]:[]
 ;['ew','ed','eh','er','ey'].forEach((k,j)=>$(k).value=vals[j]??'')
 if(item){marker=new T.BoxHelper(root.children[i],0xf96b19);scene.add(marker)}
 paint()
 }
 function refresh(){
 dropObject(root);root=build(get());scene.add(root)
 root.children.forEach((o,i)=>{
 const lvl=get()[i].level??0
 o.visible=!plan||lvl<=floor
 if(plan&&(lvl!==floor||[3,48].includes(o.userData.family)))o.traverse(m=>{if(m.material){m.material.opacity=.19;m.material.transparent=true;m.material.depthWrite=false}})
 })
 grid.visible=plan;grid.position.y=plan?floor-.3:-.3;plane.constant=-floor
 $('floorList').replaceChildren(...floors.map((v,i)=>new Option('P'+i+' · '+v+' cm',v)))
 $('floorList').value=floor
 $('stats').textContent=get().length+' peças'
 $('undoEdit').disabled=!history.length;$('redoEdit').disabled=!future.length
 $('ifcEdit').disabled=$('present').disabled=!get().length
 select(get()[selected]?selected:-1)
 }
 function setTool(v){
 measureStart=null;dropObject(dimension);dimension=null;paint();tool=v
 document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===v))
 tip(({measure:'Clique em dois pontos do plano do pavimento. Desative o encaixe para medir livremente.',move:'Arraste uma peça para mover. Botão direito desloca a vista. Role para ampliar.',wall:'Arraste do início até o fim da parede. Com encaixe ativo, o traço é ortogonal.',door:'Clique na parede para abrir uma porta de 90 × 210 cm.',window:'Clique na parede para abrir uma janela de 120 × 110 cm, peitoril de 100 cm.'})[v])
 }
 document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool))
 $('editorBR').onclick=()=>{
 dlg.showModal()
 if(!renderer){
 renderer=new T.WebGLRenderer({canvas:view,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 controls=new OrbitControls(camera,view);controls.addEventListener('change',paint)
 }
 for(const o of get())if(!floors.includes(o.level??0))floors.push(o.level)
 floors.sort((a,b)=>a-b);history=[];future=[];selected=-1
 resize();refresh();fit();setTool('move')
 }
 $('plan').onclick=()=>{plan=true;refresh();fit()}
 $('iso').onclick=()=>{plan=false;refresh();fit()}
 $('fitEdit').onclick=fit
 $('exitEdit').onclick=()=>dlg.close()
 $('present').onclick=()=>{dlg.close();show()}
 $('saveEdit').onclick=()=>download(new Blob([JSON.stringify(state(),null,2)]),'projeto-4d.json')
 $('openEdit').onchange=async e=>{
 try{
 const raw=JSON.parse(await e.target.files[0].text()),st=Array.isArray(raw)?{items:raw,floor:0,floors:[0]}:raw
 if(!validItems(st.items)||!Array.isArray(st.floors)||!st.floors.every(numeric)||!st.floors.includes(st.floor))throw Error()
 commit();set(st.items);floors=[...new Set([...st.floors,...st.items.map(o=>o.level??0)])].sort((a,b)=>a-b);floor=st.floor;selected=-1;refresh();fit()
 }catch{tip('Não foi possível abrir o projeto JSON.')}finally{e.target.value=''}
 }
 $('ifcEdit').onclick=()=>{download(new Blob([ifc(root,get())],{type:'application/octet-stream'}),'montagem.ifc');tip('IFC4 geométrico gerado em metros. Confira no visualizador BIM.')}
 $('floorList').onchange=e=>{floor=+e.target.value;selected=-1;refresh();fit()}
 for(const id of ['up','repeat'])$(id).onclick=()=>{
 const step=+$('lift').value
 if(!(step>=100&&step<=2000))return tip('Escolha uma altura entre 100 e 2000 cm.')
 const next=floor+step
 if(floors.includes(next))return tip('Já existe um andar nessa cota.')
 const copies=id==='repeat'?structuredClone(get().filter(o=>(o.level??0)===floor&&o.id!=='BR48'&&!o.autoSlab)):[]
 if(copies.length+get().length>1000)return tip('Limite de 1000 peças.')
 commit()
 for(const o of copies){o.level=next;o.v[4]+=step;get().push(o)}
 floors.push(next);floors.sort((a,b)=>a-b);floor=next;selected=-1;refresh();fit()
 }
 $('removeEdit').onclick=()=>{commit();get().splice(selected,1);selected=-1;refresh()}
 $('popHole').onclick=()=>{commit();get()[selected].holes.pop();refresh()}
 $('applyEdit').onclick=()=>{
 const o=get()[selected],[w,d,h,a,y]=['ew','ed','eh','er','ey'].map(k=>+$(k).value)
 const v=[w,d,h,o.v[3],floor+y,o.v[5],a]
 if(!validItems([{...o,v}]))return tip('Dimensões inválidas ou sem espaço para os vãos.')
 commit();if(o.v.slice(0,3).some((x,i)=>x!==v[i]))delete o.cost
 o.v=v;refresh()
 }
 const palette=$('palette')
 for(const name of new Set(catalog.map(p=>p.category)))$('groupSel').add(new Option(name,name))
 $('groupSel').onchange=()=>{
 palette.replaceChildren()
 for(const part of catalog.filter(o=>o.category===$('groupSel').value)){
 const b=document.createElement('button');b.draggable=true;b.textContent='⠿  '+part.name;b.dataset.id=part.id
 b.ondragstart=e=>e.dataTransfer.setData('text/plain',part.id)
 b.onclick=()=>{setTool('move');tool=part.id;tip('Clique no plano para inserir '+part.name)}
 palette.append(b)
 }
 }
 $('groupSel').onchange()
 function cast(e){
 const rect=view.getBoundingClientRect()
 ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
 return ray.ray.intersectPlane(plane,new T.Vector3())
 }
 function snap(p,skip=-1){
 if(!$('magnet').checked)return p
 p.x=Math.round(p.x/10)*10;p.z=Math.round(p.z/10)*10
 let dist=18
 const orig=p.clone()
 get().forEach((o,i)=>{
 if(i===skip||o.id!=='BR11'||(o.level??0)!==floor)return
 const [w,,,x,,z,a]=o.v
 for(const dir of [-1,1]){
 const v=new T.Vector3(x+dir*w/2*Math.cos(a*Math.PI/180),floor,z-dir*w/2*Math.sin(a*Math.PI/180))
 if(orig.distanceTo(v)<dist){dist=orig.distanceTo(v);p.copy(v)}
 }
 })
 return p
 }
 function join(o,skip){
 if(!$('magnet').checked)return
 const bounds=v=>{
 const [w,d,,x,,z,a]=v,c=Math.abs(Math.cos(a*Math.PI/180)),s=Math.abs(Math.sin(a*Math.PI/180))
 return [x,z,(w*c+d*s)/2,(w*s+d*c)/2]
 }
 const b=bounds(o.v),delta=[13,13]
 get().forEach((other,i)=>{
 if(i===skip||(other.level??0)!==floor)return
 const t=bounds(other.v)
 for(const k of [0,1]){
 if(Math.abs(b[1-k]-t[1-k])>b[3-k]+t[3-k]+12)continue
 for(const dir of [-1,1]){
 const gap=t[k]+dir*(b[k+2]+t[k+2])-b[k]
 if(Math.abs(gap)<Math.abs(delta[k]))delta[k]=gap
 }
 }
 })
 delta.forEach((v,k)=>{if(Math.abs(v)<=12)o.v[k?5:3]+=v})
 }
 function add(o){
 if(get().length>=1000)return tip('Limite de 1000 peças.')
 commit();o.level=floor;selected=get().push(o)-1;refresh()
 }
 function insert(id,p){
 if(!info(id)||!p)return
 snap(p)
 const o={id,v:[...info(id).cm,p.x,floor,p.z,0]}
 join(o,-1);add(o);setTool('move')
 }
 view.ondragover=e=>e.preventDefault()
 view.ondrop=e=>{e.preventDefault();insert(e.dataTransfer.getData('text/plain'),cast(e))}
 $('sample').onclick=()=>{
 commit();set(structuredClone(sample.items));floors=[0,300];floor=0;selected=-1;plan=false;refresh();fit();setTool('move');tip('Exemplo com dois pisos. Desfazer recupera sua montagem anterior.')
 }
 for(const key of ['roofEdit','slabEdit'])$(key).onclick=()=>{
 const box=new T.Box3()
 root.children.forEach((g,i)=>{const o=get()[i];if((o.level??0)===floor&&(key==='roofEdit'&&o.autoSlab||['BR11','BR18','BR19','BR20','BR21','BR02','BR05','BR40'].includes(o.id)))box.expandByObject(g)})
 if(box.isEmpty())return tip('Desenhe paredes ou posicione pilares neste pavimento.')
 const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3())
 if(key==='slabEdit'){
 const thickness=floor+Number($('lift').value)-box.max.y
 if(thickness<=0||thickness>100)return tip('A altura do pavimento deve superar o topo das paredes em até 100 cm para preencher a diferença com laje.')
 const slab={id:'BR03',level:floor,autoSlab:true,v:[size.x,size.z,thickness,c.x,box.max.y,c.z,0]}
 const idx=get().findIndex(o=>o.autoSlab&&o.level===floor)
 if(idx===-1)add(slab)
 else{commit();get()[idx]=slab;selected=idx;refresh()}
 tip('Laje de fechamento ilustrativa · '+thickness.toFixed(1)+' cm. Confira a altura do pavimento.');return
 }
 const edge=+$('edgeSize').value,pitch=+$('pitch').value,angle=+$('direction').value,shape=$('roofType').value
 if(!(edge>=0&&edge<=300&&pitch>=1&&pitch<=180))return tip('Confira inclinação e beiral.')
 const width=(angle?size.z:size.x)+2*edge,depth=(angle?size.x:size.z)+2*edge
 const v=[width,depth,shape==='flat'?14:width*pitch/(shape==='mono'?100:200),c.x,box.max.y,c.z,angle]
 const roof={id:'BR48',autoRoof:true,v,level:floor,finish:$('roofFinish').value,roof:{shape,pitch,edge}}
 const i=get().findIndex(o=>o.autoRoof&&o.level===floor)
 if(i<0)add(roof)
 else{commit();get()[i]=roof;selected=i;refresh()}
 plan=false;setTool('move');refresh();fit();tip('Cobertura atualizada. Gere novamente após alterar a planta.')
 }
 function endPoint(p){
 snap(p)
 if($('magnet').checked){const k=Math.abs(p.x-drag.p.x)>Math.abs(p.z-drag.p.z)?'z':'x';p[k]=drag.p[k]}
 return p
 }
 view.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 const p=cast(e);if(!p)return
 if(tool==='measure'){
 e.stopImmediatePropagation();snap(p)
 if(!measureStart){measureStart=p;dropObject(dimension);dimension=null;tip('Marque o segundo ponto.');return}
 dimension=new T.Line(new T.BufferGeometry().setFromPoints([measureStart,p]),new T.LineBasicMaterial({color:0xe04d23,depthTest:false}))
 dimension.renderOrder=100;scene.add(dimension);paint()
 tip('Distância no plano · '+(p.distanceTo(measureStart)/100).toFixed(3)+' m   |   ΔX '+Math.abs(p.x-measureStart.x).toFixed(1)+' cm   |   ΔZ '+Math.abs(p.z-measureStart.z).toFixed(1)+' cm')
 measureStart=null;return
 }
 const hits=ray.intersectObjects(root.children.filter(g=>(get()[g.userData.index].level??0)===floor),true)
 const hit=tool==='move'?(plan?hits.find(h=>![3,48].includes(h.object.parent.userData.family))||hits[0]:hits[0]):hits.find(h=>h.object.parent.userData.family===11)
 const i=hit?.object.parent.userData.index??-1
 if(tool==='move'&&i<0){select(-1);return}
 e.stopImmediatePropagation()
 if(info(tool))return insert(tool,p)
 if(tool==='wall')drag={p:snap(p)}
 else if(tool==='move'){select(i);drag={p,i,orig:[...get()[i].v]}}
 else{
 if(i<0)return tip('Escolha uma parede desenhada no editor.')
 const g=root.children[i],o=get()[i],x=g.worldToLocal(hit.point.clone()).x
 const hole={kind:tool,x:$('magnet').checked?Math.round(x/10)*10:x,width:tool==='door'?90:120,height:tool==='door'?210:110,sill:tool==='door'?0:100}
 const holes=[...(o.holes||[]),hole]
 if(!fits(holes,o.v[0],o.v[2]))return tip('Vão sem espaço ou sobreposto. Clique mais longe da borda e de outros vãos.')
 commit();o.holes=holes;selected=i;refresh();tip('Vão inserido com verga'+(hole.sill?' e contraverga.':'.'));return
 }
 view.setPointerCapture(e.pointerId)
 },true)
 view.onpointermove=e=>{
 if(!drag)return
 const p=cast(e);if(!p)return
 if(drag.orig){
 const v=drag.orig,q=snap(new T.Vector3(v[3]+p.x-drag.p.x,floor,v[5]+p.z-drag.p.z),drag.i)
 const o={v:[...v]};o.v[3]=q.x;o.v[5]=q.z;join(o,drag.i)
 drag.next=o.v;root.children[drag.i].position.set(o.v[3],v[4],o.v[5]);marker?.update()
 }else{
 endPoint(p);dropObject(hover)
 hover=new T.Line(new T.BufferGeometry().setFromPoints([drag.p,p]),new T.LineBasicMaterial({color:0xf36b20,depthTest:false}))
 hover.renderOrder=10;scene.add(hover);tip('Parede · '+Math.round(p.distanceTo(drag.p))+' cm')
 }
 paint()
 }
 view.onpointerup=e=>{
 if(!drag)return
 const t=drag,p=cast(e)
 if(t.orig){if(t.next){commit();get()[t.i].v=t.next}refresh()}
 else if(p){
 endPoint(p);const dx=p.x-t.p.x,dz=p.z-t.p.z,len=Math.hypot(dx,dz)
 if(len>=20)add({id:'BR11',v:[len,14,280,(p.x+t.p.x)/2,floor,(p.z+t.p.z)/2,-Math.atan2(dz,dx)*180/Math.PI]})
 else tip('Arraste pelo menos 20 cm.')
 }
 drag=null;dropObject(hover);hover=null;paint()
 }
 view.onpointercancel=()=>{drag=null;dropObject(hover);hover=null;refresh()}
}
