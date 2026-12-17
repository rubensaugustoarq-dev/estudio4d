import * as T from 'three'
const architectural=/^IFC(WALL|WALLSTANDARDCASE|DOOR|DOORSTANDARDCASE|WINDOW|WINDOWSTANDARDCASE|SLAB|COLUMN|STAIR|STAIRFLIGHT|SANITARYTERMINAL|FLOWTERMINAL|FURNITURE|FURNISHINGELEMENT)$/
export function contextMeshes(source,rotation){
 const list=[]
 for(const o of source){
 if(!architectural.test(o.ifcClass)||/telhado|roof|caixa d.água|caixa de água|tampa caixa|torneira boia|caixadeinspe/i.test(o.name))continue
 const m=new T.Mesh(o.geometry,o.material)
 m.matrixAutoUpdate=false;m.matrix.makeRotationY(-rotation).multiply(o.matrixWorld);m.updateMatrixWorld(true)
 m.ifcClass=o.ifcClass
 list.push(m)
 }
 return list
}
export function underlay(ctx,renderer,camera,w,h,meshes,iso,level,beta){
 const scene=new T.Scene(),planes=renderer.clippingPlanes
 const mat=[0xa5a5a5,0xeaeaea,0xf6f6f6,0xcccccc].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}))
 const edge=new T.LineBasicMaterial({color:0x777777})
 const cutHeight=level+(iso?.35:0)
 renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),cutHeight),new T.Plane(new T.Vector3(0,1,0),-level+1.55)]
 for(const m of meshes){
 const wall=/WALL|COLUMN/.test(m.ifcClass),slab=/SLAB/.test(m.ifcClass)
 m.material=mat[wall?0:slab?2:/DOOR|WINDOW/.test(m.ifcClass)?3:1]
 if((m.geometry.index?.count??0)<60000){
 m.geometry.userData.edges??=new T.EdgesGeometry(m.geometry,30)
 m.add(new T.LineSegments(m.geometry.userData.edges,edge))
 }
 scene.add(m)
 }
 renderer.render(scene,camera)
 ctx.save();ctx.globalAlpha=iso?.61:.82;ctx.drawImage(renderer.domElement,0,0);ctx.restore()
 renderer.clippingPlanes=planes
 for(const m of mat)m.dispose()
 edge.dispose()
 if(!beta||iso)return
 const toXY=(x,z)=>{const p=new T.Vector3(x,0,z).project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2]}
 const px=Math.abs(toXY(1,0)[0]-toXY(0,0)[0])
 ctx.save()
 ctx.textAlign='center';ctx.textBaseline='middle'
 for(const [name,x,z,size] of [['SALA',1.42,-4.28,.23],['QUARTO',4.4,-4.28,.23],['COZINHA',3.70,-6.79,.215],['BANHEIRO',.80,-7.1,.197],['VARANDA',2.9,-11.48,.23]]){
 const [a,b]=toXY(x,z),f=Math.max(14,size*px)
 ctx.font='600 '+f+'px Arial'
 const width=ctx.measureText(name).width
 ctx.fillStyle='rgba(255,255,255,.90)'
 ctx.fillRect(a-width/2-f*.21,b-f*.69,width+f*.42,f*1.38)
 ctx.fillStyle='#454545';ctx.fillText(name,a,b)
 }
 ctx.restore()
}
