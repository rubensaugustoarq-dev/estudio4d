import * as T from 'three'
const cache=new Map()
export const finishes={wood:['Carvalho','#b98151'],stone:['Concreto','#b5b7b5'],brick:['Tijolo','#ba694c'],slate:['Grafite','#405361'],plaster:['Reboco','#eee4cc'],clay:['Terracota','#b45c3e']}
export function finish(o,k){
 if(!Object.hasOwn(finishes,k))return
 if(!cache.has(k)){
 const cv=document.createElement('canvas');cv.width=cv.height=512
 const ctx=cv.getContext('2d');ctx.fillStyle=finishes[k][1];ctx.fillRect(0,0,512,512)
 let seed=103
 const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 if(k==='wood'){
 for(let i=0;i<650;i++){
 ctx.strokeStyle='rgba(70,26,5,'+rnd()*.22+')';ctx.beginPath()
 let y=rnd()*512
 for(let x=0;x<=512;x+=8)ctx.lineTo(x,y+3*Math.sin(y+x*.03)+rnd())
 ctx.stroke()
 }
 }
 if(k==='clay'||k==='brick'||k==='wood'||k==='slate'){
 const step=k==='wood'?64:k==='slate'?32:48
 for(let y=0;y<512;y+=step){
 ctx.fillStyle=k==='brick'?'#ddc9b5':'#132b3b55';ctx.fillRect(0,y,512,k==='brick'?4:2)
 if(k!=='slate')for(let x=(y/step%2)*56-112;x<512;x+=k==='wood'?384:112)ctx.fillRect(x,y,3,step)
 }
 }
 const image=ctx.getImageData(0,0,512,512)
 for(let i=0;i<image.data.length;i+=4){
 const noise=(rnd()-.5)*(k==='stone'?44:20)
 for(let j=0;j<3;j++)image.data[i+j]+=noise
 }
 ctx.putImageData(image,0,0)
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 cache.set(k,tex)
 }
 const m=o.material;m.map=cache.get(k);m.color.set(0xffffff);m.roughness=k==='slate'?.42:.84;m.metalness=k==='slate'?.45:0;m.needsUpdate=true
}
export function roofMesh(group,item){
 const [w,d,h]=item.v,{shape}=item.roof
 const x=w/2,z=d/2,hip=Math.min(x,z)*.65
 if(shape!=='flat')group.position.y-=item.roof.edge*item.roof.pitch/100
 const a=[-x,0,-z],b=[x,0,-z],c=[x,0,z],e=[-x,0,z]
 function facet(...p){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(p.flatMap(([u,y,v])=>[(u+x)/w,(v+z)/d]),2))
 geo.setIndex(p.length===4?[0,1,2,0,2,3]:[0,1,2]);geo.computeVertexNormals()
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide}))
 m.name='Cobertura · Água';m.step=5;group.add(m)
 }
 if(shape==='mono')facet(a,[x,h,-z],[x,h,z],e)
 else if(shape==='flat'){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial());m.position.y=h/2;m.name='Cobertura plana';m.step=5;group.add(m)
 }else{
 const r=shape==='hip'?hip:0,l=[0,h,-z+r],u=[0,h,z-r]
 facet(a,l,u,e);facet(l,b,c,u)
 if(r){facet(a,b,l);facet(e,u,c)}
 }
}
