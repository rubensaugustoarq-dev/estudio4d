import * as T from 'three'
export function buildPart(g,part,w,h,d){
 const n=Number(part.id.slice(2)),gray=0x9caab1,dark=0x283f4a,metal=0x55778b,orange=0xf49821,white=0xe9f0f1,blue=0x2886af,red=0xd24434,black=0x20282d
 g.scale.set(w,h,d)
 function mesh(geo,x,y,z,c,label){
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,side:T.DoubleSide}))
 o.position.set(x,y,z);o.step=part.fase;o.name=part.name+' · '+label;g.add(o);return o
 }
 function b(x,y,z,a,l,t,c=gray,label='Corpo'){return mesh(new T.BoxGeometry(a,l,t),x,y,z,c,label)}
 function cyl(x,y,z,r,l,c=gray,axis='y',top=r){
 const o=mesh(new T.CylinderGeometry(top,r,l,32),x,y,z,c,'Cilindro')
 if(axis==='x'){o.rotation.z=Math.PI/2;o.scale.x=d/w}
 if(axis==='z'){o.rotation.x=Math.PI/2;o.scale.z=w/h}
 return o
 }
 function bar(x,y,u,v,t=.05,c=metal,z=0,depth=1){
 const o=b((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),t,depth,c,'Barra')
 o.rotation.z=Math.atan2(v-y,u-x)
 }
 const sides=[-1,1]
 function channel(){b(0,.06,0,1,.12,1,metal);for(const s of sides)b(0,.56,s*.45,1,.88,.1,metal)}
 function wheels(xs){for(const x of xs)for(const s of sides){cyl(x,.165,s*.4,.072,.2,black,'z');cyl(x,.165,s*.4,.035,.205,gray,'z')}}
 switch(n){
 case 31:cyl(0,.5,0,.5,1);break
 case 32:case 33:case 34:b(0,.5,0,1,1,1);break
 case 35:b(0,.915,0,1,.17,1);for(const s of sides){const p=cyl(s*.28,.415,0,.115,.83);p.scale.z=w/d}break
 case 36:b(0,.16,0,1,.32,1);b(0,.46,0,.68,.28,.68);b(0,.8,0,.32,.4,.32);break
 case 37:case 38:case 45:
 for(const s of sides)b(0,.5+s*.45,0,1,.1,1,metal,'Mesa')
 b(0,.5,n===38?-.45:0,1,.8,.1,metal,'Alma');break
 case 39:
 for(const y of [.055,.945])b(0,y,0,1,.11,1,metal,'Banzo')
 for(let i=0;i<8;i++)bar(-.49+i*.1225,i%2?.9:.1,-.49+(i+1)*.1225,i%2?.1:.9,.018)
 break
 case 40:b(0,.5,0,.42,1,1);b(0,.81,0,1,.09,1);break
 case 41:b(0,.43,0,1,.86,.3);b(0,.93,0,1,.14,1);break
 case 42:{
 const shape=new T.Shape();shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(.5,1);shape.lineTo(-.5,1);shape.closePath()
 for(let i=0;i<6;i++){const p=new T.Path();p.absellipse((i-2.5)/6,.5,.063,.37,0,Math.PI*2,true);shape.holes.push(p)}
 mesh(new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}),0,0,-.5,gray,'Seção alveolar');break}
 case 43:for(let i=0;i<10;i++){b(i*.1-.45,.08,0,.1,.16,1,metal);b(i*.1-.45,.58,0,.022,.84,1,metal)}break
 case 44:b(0,.04,0,1,.08,1,metal)
 for(const s of sides){bar(.49*s,.06,0,.96,.023);bar(0,.08,.245*s,.5,.018)}b(0,.5,0,.02,.92,1,metal);break
 case 46:channel();break
 case 47:for(const s of sides)b(0,.5,s*.245,1,.035,.99,metal).rotation.x=s*1.09;break
 case 48:for(const s of sides){bar(s*.49,.04,0,.96,.035,metal);for(let i=0;i<9;i++)bar(s*.49,.06,0,.98,.016,gray,i*.12-.48,.012)}break
 case 49:case 55:cyl(0,.5,0,.5,1,n===49?blue:orange,'x');break
 case 50:case 51:{
 const r=d/(2*h)
 cyl(0,r,0,.5,1,blue,'x')
 const o=cyl(n===50?.5-d/(2*w):0,.5,0,.5,1,blue);o.scale.x=d/w;break}
 case 52:case 60:
 b(0,.07,0,1,.14,1)
 for(const s of sides){b(s*.44,.57,0,.12,.86,1);b(0,.57,s*.44,.76,.86,.12)}
 if(n===60)b(0,.98,0,1,.04,1,metal);break
 case 53:cyl(0,.24,0,.34,1,metal,'x');b(0,.54,0,.22,.75,.4,metal);b(.16,.94,0,.65,.12,.22,red);break
 case 54:cyl(0,.45,0,.4,.9,blue,'y',.49);cyl(0,.95,0,.5,.1,dark);break
 case 56:b(0,.5,-.05,1,1,.9,white);for(let i=0;i<3;i++)for(let j=0;j<6;j++)b((j-2.5)*.135,.24+i*.26,.45,.115,.16,.1,dark);break
 case 57:case 58:b(0,.5,-.1,1,1,.8,white)
 if(n===57)for(const x of [-.2,0,.2])cyl(x,x?.45:.58,.4,.055,.2,black,'z')
 else b(0,.5,.4,.52,.45,.2,gray);break
 case 59:b(0,.65,0,1,.7,1,metal);b(0,.15,0,.95,.3,.86,white);break
 case 61:b(0,.21,0,1,.42,1,0xa78763);b(0,.62,0,1,.4,1,gray);b(0,.91,0,1,.18,1,dark);break
 case 62:b(0,.4,0,1,.8,1);b(0,.83,0,.98,.06,.95,black);for(let i=0;i<10;i++)b(i*.1-.45,.93,0,.045,.14,1,metal);break
 case 63:{
 const o=mesh(new T.LatheGeometry([new T.Vector2(.39,-.5),new T.Vector2(.5,-.5),new T.Vector2(.5,.5),new T.Vector2(.39,.5),new T.Vector2(.39,-.5)],40),0,.5,0,gray,'Anel');o.rotation.z=Math.PI/2;break}
 case 64:cyl(0,.19,0,.5,.38,dark);cyl(0,.55,0,.26,.36,gray);cyl(0,.865,0,.245,.27,0x668755);break
 case 65:b(0,.39,0,.08,.78,.4,metal)
 for(const [radius,z,color] of [[.5,.15,white],[.457,.28,red]]){
 const o=mesh(new T.CylinderGeometry(radius,radius,.12,8),0,.88,z,color,'Placa');o.rotation.x=Math.PI/2;o.scale.z=w/h}
 break
 case 66:cyl(0,.5,0,.5,1,orange);cyl(0,.8,0,.502,.12,white);break
 case 67:b(0,.04,0,1,.08,1,dark);cyl(0,.54,0,.43,.92,orange,'y',.07);cyl(0,.58,0,.266,.14,white,'y',.214);break
 case 68:for(const s of sides)b(s*.42,.5,0,.075,1,.6,metal)
 for(let i=0;i<8;i++)b((i-3.5)/8,.64,0,.125,.38,1,i%2?orange:white);break
 case 69:for(const s of sides){b(s*.16,.22,0,.23,.44,.51,dark);b(s*.417,.57,0,.143,.35,.4,metal)}
 b(0,.61,0,.68,.37,.66,orange);b(0,.6,0,.7,.044,.68,white);cyl(0,.87,0,.21,.15,0x996348);cyl(0,.962,0,.28,.076,orange);break
 case 70:wheels([-.36,-.16,.33]);b(0,.37,0,.97,.15,.85,dark);b(-.17,.69,0,.64,.5,1,orange);b(.33,.715,0,.3,.57,.97,white);b(.33,.81,0,.31,.21,.98,blue)
 for(let i=0;i<6;i++)b(-.45+i*.11,.69,0,.018,.43,1.02,0xcd6e12);break
 case 71:wheels([-.23]);b(0,.32,0,.94,.08,.7,dark);b(.37,.17,0,.06,.33,.5,metal)
 cyl(0,.66,0,.46,.52,orange,'y',.29).rotation.z=-.44;break
 case 72:b(-.23,.12,0,.54,.24,1,black);b(-.23,.35,0,.5,.24,.93,orange);b(-.18,.61,0,.23,.28,.68,blue);bar(-.09,.42,.15,.97,.078,orange,0,.25);bar(.15,.97,.4,.25,.055,orange,0,.18);b(.4,.13,0,.19,.25,.54,dark);break
 default:throw Error('Componente desconhecido')
 }
}
