import * as T from 'three'
export function wallParts(item,box){
 const [w,d,h]=item.v
 let start=-w/2,opening
 function piece(name,x,y,a,b,c=0xe4d8c1,t=d,step=3){
 if(a>.001&&b>.001){const o=box(name,x,y,0,a,b,t,c,step);if(step===4)o.userData.opening=opening}
 }
 for(const entry of [...item.holes].sort((p,q)=>p.x-q.x)){
 const {kind,x,width:a,height:b,sill:y}=entry;opening=item.holes.indexOf(entry)
 const left=x-a/2,right=x+a/2
 piece('Parede',(start+left)/2,0,left-start,h)
 piece('Alvenaria',x,y+b+12,a,h-y-b-12)
 piece('Verga',x,y+b,a,12,0x839599)
 if(y){piece('Peitoril',x,0,a,y-12);piece('Contraverga',x,y-12,a,12,0x839599)}
 const door=kind==='door',steel=0x253d46
 for(const dir of [-1,1])piece('Marco',x+dir*(a/2-2),y,4,b,steel,d*.8,4)
 piece('Travessa',x,y+b-4,a-8,4,steel,d*.8,4)
 piece(door?'Porta':'Janela',x,y,a-8,b-4,door?0xae7041:0x73b9d3,d*.28,4)
 if(!door){piece('Montante',x,y,4,b-4,steel,d*.6,4);piece('Marco inferior',x,y,a-8,4,steel,d*.75,4)}
 start=right
 }
 piece('Parede',(start+w/2)/2,0,w/2-start,h)
}
export function motion(root,t){
 for(const g of root.children){
 const n=g.userData.family
 if(![69,70,71,72].includes(n))continue
 const wave=Math.sin(t*Math.PI*2),stride=Math.sin(t*Math.PI*16)
 const [w,d,h,x,y,z,angle]=g.userData.dims
 const a=angle*Math.PI/180,travel=wave*w*(n===69?1.6:n===70?.34:0)
 g.position.set(x+travel*Math.cos(a),y,z-travel*Math.sin(a))
 const p=g.children
 if(n===69){
 for(let i=0;i<4;i++){p[i].rotation.x=stride*[.28,-.42,-.28,.42][i];p[i].position.z=stride*[.08,-.08,-.08,.08][i]}
 }else if(n===70){
 const tip=.22*(1-Math.cos(t*4*Math.PI))
 for(const o of [p[13],...p.slice(16)]){
 if(!o)continue
 o.userData.init??=o.position.clone()
 const v=o.userData.init,dx=(v.x+.49)*w,dy=(v.y-.44)*h
 o.position.set(-.49+(dx*Math.cos(tip)-dy*Math.sin(tip))/w,.44+(dx*Math.sin(tip)+dy*Math.cos(tip))/h,v.z)
 o.rotation.z=Math.atan2(w*Math.sin(tip),h*Math.cos(tip))
 }
 }else if(n===71){
 p.at(-1).rotation.y=t*Math.PI*10
 p.at(-1).rotation.z=-.44+.14*wave
 }else{
 const a=.15+.10*wave,b=.97-.12*(1-Math.cos(t*2*Math.PI)),q=.4+.055*wave,r=.25+.065*wave
 for(const [o,x0,y0,x1,y1] of [[p[3],-.09,.42,a,b],[p[4],a,b,q,r]]){
 o.userData.len??=o.geometry.parameters.width
 o.position.set((x0+x1)/2,(y0+y1)/2,0);o.scale.x=Math.hypot(x1-x0,y1-y0)/o.userData.len;o.rotation.z=Math.atan2(y1-y0,x1-x0)
 }
 p[5].position.set(q,r-.12,0);p[5].rotation.z=wave*.4
 }
 }
}
