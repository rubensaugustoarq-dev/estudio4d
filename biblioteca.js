import {finish,roofMesh} from './acabamentos'
import {wallParts} from './modular'
import {editor,validItems} from './editor'
import * as T from 'three'
import {buildPart} from './componentes'
import {budget,examples,expand} from './custos'
import catalog from './catalogo.json'
export function library(load,mode,download,msg){
 const $=id=>document.getElementById(id)
 const dlg=$('library'),pick=$('pick'),list=$('assembly')
 let items=[]
 const fields=['widthBR','depthBR','heightBR','posX','posY','posZ','angle']
 function fill(){
 const part=catalog.find(x=>x.id===pick.value)
 part.cm.forEach((x,i)=>$(fields[i]).value=x)
 $('origin').href=part.source
 }
 const category=$('categoryBR')
 category.add(new Option('Todas as famílias',''))
 for(const name of new Set(catalog.map(o=>o.category)))category.add(new Option(name,name))
 category.onchange=()=>{
 pick.replaceChildren()
 catalog.filter(o=>!category.value||o.category===category.value).forEach(x=>pick.add(new Option(x.id+' · '+x.name,x.id)))
 fill()
 }
 category.onchange()
 examples.forEach(([name],i)=>$('kitBR').add(new Option(name,i)))
 let prior=[]
 $('clearBR').onclick=()=>{if(items.length){prior=items;items=[];$('undoBR').disabled=false;refresh()}}
 $('undoBR').onclick=()=>{[items,prior]=[prior,items];refresh()}
 $('insertBR').onclick=()=>{items.push(...expand(+$('kitBR').value));refresh()}
 pick.onchange=fill;fill()
 function refresh(){
 budget(items,download)
 list.replaceChildren()
 items.forEach(({id,v},i)=>{
 const row=document.createElement('div'),del=document.createElement('button')
 row.textContent=catalog.find(c=>c.id===id).name+' · '+v.slice(0,3).join(' × ')+' cm · ('+v.slice(3,6).join(', ')+') '
 del.textContent='Remover';del.onclick=()=>{items.splice(i,1);refresh()}
 const edit=document.createElement('button');edit.textContent='Copiar medidas'
 edit.onclick=()=>{category.value='';category.onchange();pick.value=id;fill();fields.forEach((k,j)=>$(k).value=v[j]);$('widthBR').focus()}
 row.append(edit,del);list.append(row)
 })
 $('renderBR').disabled=$('saveBR').disabled=!items.length
 }
 $('libraryBR').onclick=()=>{refresh();dlg.showModal()}
 $('addBR').onclick=()=>{
 if(!fields.every(k=>$(k).reportValidity()))return
 items.push({id:pick.value,v:fields.map(k=>Number($(k).value))});refresh()
 }
 $('saveBR').onclick=()=>download(new Blob([JSON.stringify(items,null,2)]),'montagem-br.json')
 $('openBR').onchange=async e=>{
 try{
 const arr=JSON.parse(await e.target.files[0].text())
 if(!validItems(arr)||arr.length>1000||!arr.every(a=>catalog.some(c=>c.id===a.id)&&Array.isArray(a.v)&&a.v.length===7&&a.v.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<1e6&&(i>=3||x>0))))throw Error()
 for(const o of arr)if(o.cost&&!['base','code','uf','date','price'].every(k=>typeof o.cost[k]==='string'))throw Error()
 items=arr;refresh()
 }catch{alert('Use um JSON de montagem da biblioteca.')}finally{e.target.value=''}
 }
 $('exampleBR').onclick=()=>{
 items.push({id:'BR18',v:[300,14,280,0,0,0,0]},{id:'BR19',v:[300,14,280,300,0,0,0]},{id:'BR30',v:[600,1000,30,150,-30,510,0]})
 refresh()
 }
 const show=()=>{
 const root=build(items)
 load(root,'Estudo modular |'+JSON.stringify(items.map(({id,v,holes})=>({id,v,holes}))));mode(false)
 msg('Estudo modular · medidas em cm. Use o Editor 3D para continuar.')
 }
 $('renderBR').onclick=()=>{show();dlg.close()}
 editor(()=>items,next=>{items=next},build,show,download)
}
export function build(items){
 const root=new T.Group()
 items.forEach((item,index)=>{
 const {id,v}=item
 const [w,d,h,x,y,z,angle]=v,n=Number(id.slice(2)),group=new T.Group(),name=catalog[n-1].name
 group.position.set(x,y,z);group.rotation.y=angle*Math.PI/180;root.add(group);group.userData={index,family:n,dims:v}
 const gray=0xa7b0b3,cream=0xe3d8c3,wood=0xa66237,steel=0x294253
 function box(label,X,Y,Z,W,H,D,color=gray,step=2){
 const o=new T.Mesh(new T.BoxGeometry(W,H,D),new T.MeshStandardMaterial({color}))
 o.name=name+' · '+label;o.step=step;o.position.set(X,Y+H/2,Z);group.add(o);return o
 }
 function frame(a,b,bottom,door,double=false){
 const t=Math.min(a,b)*.055
 for(const side of [-1,1])box('Marco',side*(a-t)/2,bottom,0,t,b,d*.8,steel,4)
 box('Travessa',0,bottom+b-t,0,a-2*t,t,d*.8,steel,4)
 if(!door)box('Base',0,bottom,0,a-2*t,t,d*.8,steel,4)
 box(door?'Folha':'Vidro',0,bottom+(door?0:t),0,a-2*t,b-t*(door?1:2),d*.25,door?wood:0x81b7c8,4)
 if(double||!door)box('Montante',0,bottom,0,t,b,d*.55,steel,4)
 }
 if(n===3&&item.base){box('Base',0,0,0,w,h,d,gray,1);return}
 if(n===11&&item.holes?.length){wallParts(item,box);return}
 if(n===48&&item.roof){roofMesh(group,item);return}
 if(n>30){buildPart(group,catalog[n-1],w,h,d);return}
 if(n===5){
 for(const side of [-1,1])box('Pilar',side*w*.465,0,0,w*.07,h*.88,d)
 box('Viga',0,h*.88,0,w,h*.12,d)
 }else if(n>=7&&n<=10){
 const u=n>=9
 for(const side of [-1,1])box('Face',0,u?h*.2:0,side*d*.42,w,u?h*.8:h,d*.16,gray,3)
 if(u)box('Fundo',0,0,0,w,h*.2,d,gray,3)
 else for(const a of (n===7?[-.46,0,.46]:[-.46,.46]))box('Septo',w*a,0,0,w*.08,h,d*.68,gray,3)
 }else if(n>=14&&n<=17)frame(w,h,0,n===14||n===17,n===17)
 else if(n>=18&&n<=21){
 const door=n===19||n===21,a=w*(door?.3:.4),b=h*(door?.75:.4),base=door?0:h*.35,th=n===21?d*.045:d
 const front=n===21?d/2-th/2:0
 for(const side of [-1,1])box('Alvenaria',side*(w+a)/4,0,front,(w-a)/2,h,th,cream,3)
 box('Verga',0,base+b,front,a,h*.06,th,gray,3)
 box('Fechamento',0,base+b+h*.06,front,a,h*.19,th,cream,3)
 if(!door){
 box('Peitoril',0,0,front,a,base-h*.06,th,cream,3)
 box('Contraverga',0,base-h*.06,front,a,h*.06,th,gray,3)
 }
 const start=group.children.length
 frame(a,b,base,door)
 for(const o of group.children.slice(start)){o.scale.z=th/d;o.position.z=front}
 if(n===21){
 for(const side of [-1,1])box('Lateral',side*(w-th)/2,0,0,th,h,d-2*th,cream,3)
 box('Fundo',0,0,-front,w,h,th,cream,3)
 box('Laje',0,0,0,w,h*.025,d,gray,1)
 }
 if(n===20)for(let i=0;i<7;i++)box('Brise',w*(-.47+i*.035),0,d*.61,w*.02,h,d*.22,wood,6)
 }else if(n===23||n===24){
 box('Base',0,0,0,w,h*.7,d,0xe2a931,6)
 for(let i=0;i<5;i++)for(let j=0;j<(n===23?1:5);j++)box('Relevo',w*(j*.2-(n===23?0:.4)),h*.7,d*(i*.2-.4),w*(n===23?.92:.1),h*.3,d*.1,0xffc340,6)
 }else if(n===26||n===30){
 const road=n===30?d*.60:d
 box('Pista',0,0,0,w,h*.7,road,0x545d67,1)
 for(let i=-1;i<=1;i++)box('Faixa',w*i*.33,h*.7,0,w*.17,h*.02,d*.015,0xffda77,6)
 if(n===30)for(const side of [-1,1]){
 box('Guia',0,0,side*d*.31,w,h,d*.02,gray,1)
 box('Calçada',0,0,side*d*.41,w,h,d*.18,cream,1)
 }
 }else if(n===29){for(let i=0;i<12;i++)box('Barra',w*((i+.5)/12-.5),0,0,w/24,h,d,steel,6)}
 else if(n===28){for(let i=0;i<8;i++)box('Canal',0,0,d*((i+.5)/8-.5),w,h*(.6+.4*Math.abs(i-3.5)/3.5),d/8)}
 else box('Corpo',0,0,0,w,h,d,n===11?cream:gray,n===11||n===12||n===13?3:n===1||n===2?2:1)
 })
 root.children.forEach((g,i)=>{
 const item=items[i]
 g.userData.cost=item.cost
 g.traverse(o=>{
 if(!o.isMesh)return
 if(o.userData.opening!==undefined){if(o.name.includes('Porta'))finish(o,'wood');return}
 const k=item.finish||({11:'plaster',14:'wood',48:'slate',3:'stone',33:'stone'})[g.userData.family]
 if(k)finish(o,k)
 })
 })
 return root
}
