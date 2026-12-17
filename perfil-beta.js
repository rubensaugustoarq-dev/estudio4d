import * as T from 'three'
const name=o=>o.name.split(' #').slice(1).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const details=new WeakMap()
function bounds(o){
 if(!details.has(o))details.set(o,new T.Box3().setFromObject(o))
 return details.get(o)
}
export function isBeta(root){
 return root.reports[0].esquema==='IFC4X3_ADD2'&&root.children.some(o=>o.item==='0-923011'&&o.ifcClass==='IFCWALL')&&root.children.some(o=>o.item==='0-1407318')
}
export function betaList(root,kind,role){
 const site=root.children.filter(o=>bounds(o).max.x<20)
 if(['doors','door','window'].includes(kind))return site
 return site.filter(o=>{
 const b=bounds(o),n=name(o),c=o.ifcClass
 if(kind==='power')return /ra_tomada|ra_interruptor/.test(n)
 if(kind==='light')return c==='IFCLIGHTFIXTURE'
 if(kind.startsWith('pipe'))return role==='sewer'?/h404|pvcrigido|s201_caixa/.test(n):/h206|pvcsoldavel|agua fria|h707|h702|caixa d.agua/.test(n)
 if(kind==='site')return !/IFCPIPE|IFCFOOTING/.test(c)&&!n.includes('asfalto')&&b.min.z<7.2
 if(c==='IFCMEMBER'||c==='IFCGEOGRAPHICELEMENT'||/muro 15cm|cerca de madeira|rpc -|texto do modelo|intertravado|asfalto/.test(n)||b.min.z>1||b.max.z< -13||b.min.z>=-.05&&b.max.z>3)return false
 if(/IFCPIPE|IFCVALVE|IFCFOOTING/.test(c)||/caixadeinspecao|tomada|interruptor/.test(n))return false
 if(['plan','a','b','iso'].includes(kind)&&/IFCLIGHTFIXTURE|IFCCOVERING/.test(c))return false
 if(kind==='iso'&&/telhado|caixa d.agua|torneira boia|tampa caixa/.test(n))return false
 return true
 })
}
export function overlay(ctx,list,points,camera,w,h,kind){
 const v=new T.Vector3()
 for(const o of list){
 if(!['IFCWALL','IFCWINDOW','IFCDOOR'].includes(o.ifcClass))continue
 const b=bounds(o)
 if(b.min.y>1.2||b.max.y<1.2)continue
 const p=b.min.clone().project(camera),q=b.max.clone().project(camera)
 ctx.fillStyle=o.ifcClass==='IFCWALL'?'#56727c32':'#789a9925'
 ctx.fillRect((p.x+1)*w/2,(1-p.y)*h/2,(q.x-p.x)*w/2,(p.y-q.y)*h/2)
 }
 if(kind!=='light'&&kind!=='power')return
 const seen=new Set()
 for(const o of points){
 if(seen.has(o.item))continue
 seen.add(o.item);bounds(o).getCenter(v).project(camera)
 const x=(v.x+1)*w/2,y=(1-v.y)*h/2,r=Math.max(10,h/93)
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#a33e18';ctx.stroke()
 ctx.font='bold '+r*1.3+'px Arial';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#973408';ctx.fillText(kind==='light'?'L':name(o).includes('tomada')?'T':'I',x,y)
 }
}
