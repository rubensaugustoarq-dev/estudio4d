import * as T from 'three'
export function garden(){
 const site=new T.Group()
 const cube=new T.BoxGeometry(),leaf=new T.DodecahedronGeometry(1),mats={}
 function add(x,y,z,w,h,d,color,g=cube){
 const o=new T.Mesh(g,mats[color]??=new T.MeshStandardMaterial({color,flatShading:true}))
 o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;site.add(o);return o
 }
 add(0,-.12,0,100,.2,100,0xa5b488)
 add(0,-.025,0,12,.04,10,0xd8c4a4)
 add(0,-.024,8,80,.04,4,0x707983)
 add(0,0,5,4,.02,2,0xc7bba5)
 for(let i=-9;i<=9;i++)add(i*2,.004,8,1,.01,.065,0xf3e9ce)
 for(const [x,z,k] of [[-7,2,1],[-8,-4,1.25],[6,-6,1.1],[1,-8,.9],[-4,-9,1.2],[9,1,.85],[9,-2,1.2],[-10,5,.9]]){
 add(x,1*k,z,.19,2*k,.19,0x795b45)
 for(let i=0;i<10;i++){
 const t=i*2.4,r=i<7?.72:.29
 add(x+k*r*Math.cos(t),k*(2.35+i*.14),z+k*r*Math.sin(t),k*.76,k*.86,k*.74,[0x557553,0x758c52,0x466448,0x81975d][i%4],leaf).rotation.y=t
 }
 }
 for(let i=0;i<24;i++){
 const x=-6+i*.5
 add(x,.22,-5.6,.35,.32,.35,i%2?0x637f46:0x899b62,leaf)
 }
 for(let j=0;j<3;j++){
 const group=new T.Group()
 for(let i=0;i<=12;i++){
 let x=i-6
 group.add(add(x,.45,0,.029,.9,.029,0x636f73),add(x,.06,0,.22,.12,.32,0xef862a))
 }
 for(let i=1;i<=5;i++)group.add(add(0,i*.18,0,12,.013,.013,0x788181))
 group.position.set(j===0?0:j===1?-6:6,0,j===0?-5:-1);if(j)group.rotation.y=1.571
 site.add(group)
 }
 for(let i=0;i<6;i++)add(-3.8,.08+i*.14,3.8,2,.12,.55,0xb57e45)
 for(let x of [-2.3,2.3]){
 add(x,.04,4.6,.35,.08,.35,0x333b40)
 add(x,.25,4.6,1,1,1,0xe67624,new T.ConeGeometry(.16,.46,10))
 add(x,.25,4.6,1,1,1,0xffffff,new T.CylinderGeometry(.065,.094,.08,10))
 }
 for(const [x,z] of [[-1.5,3.55],[3.45,2.7]]){
 for(const side of [-1,1]){
 add(x+side*.077,.21,z,.108,.42,.14,0x283743)
 add(x+side*.178,.53,z,.08,.31,.105,0x29374a).rotation.z=side*.18
 }
 add(x,.55,z,.285,.34,.18,0xffae14)
 add(x,.52,z,.29,.045,.19,0xf7efb7)
 add(x,.81,z,.112,.135,.11,0x995f3d,leaf)
 add(x,.91,z,.14,.092,.14,0xffcc15,leaf)
 add(x,.88,z,.28,.03,.31,0xffcc15)
 }
 return site
}
