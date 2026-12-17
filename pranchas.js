import * as T from 'three'
const $=id=>document.getElementById(id)
export function drawings(read,download){
 document.body.insertAdjacentHTML('beforeend',`<dialog id="sheet"><div class="line"><strong>Pranchas</strong><select id="projection"><option value="plan">Planta cotada</option><option value="living">Planta humanizada</option><option value="front">Corte longitudinal · X</option><option value="side">Corte transversal · Z</option></select><label>Posição <input type="range" id="slice" min="1" max="99" value="50"></label><button id="printSheet" class="primary">Salvar PNG</button><button onclick="this.closest('dialog').close()">Fechar</button></div><canvas width="1600" height="1000" id="pageBR"></canvas><small id="sheetInfo"></small></dialog>`)
 const cv=$('pageBR'),g=cv.getContext('2d'),proj=$('projection')
 let furniture=[],drag
 function draw(){
 const {floor,root,items}=read(),mode=proj.value,plan=['plan','living'].includes(mode),living=mode==='living',side=mode==='side'
 const objects=root.children.filter((o,i)=>!plan||(items[i].level??0)===floor&&!['BR48','BR03'].includes(items[i].id))
 root.updateMatrixWorld(true)
 const box=new T.Box3()
 objects.forEach(o=>box.expandByObject(o))
 g.fillStyle='#fafaf7';g.fillRect(0,0,1600,1000)
 function text(s,x,y,size=22,color='#203f49'){
 g.fillStyle=color;g.font='500 '+size+'px Segoe UI';g.textAlign='center';g.fillText(s,x,y)
 }
 if(box.isEmpty()){text('Sem peças neste nível',800,500);return}
 const axis=plan?'y':side?'x':'z',u=side?'z':'x',v=plan?'z':'y'
 const cut=plan?floor+Number($('slice').value)*2.4:box.min[axis]+(box.max[axis]-box.min[axis])*$('slice').value/100
 const W=box.max[u]-box.min[u],H=box.max[v]-box.min[v],k=Math.min(1170/W,660/H)
 const L=800-W*k/2,R=1600-L,U=485-H*k/2,B=970-U
 const xy=p=>[L+(p[u]-box.min[u])*k,plan?U+(p[v]-box.min[v])*k:B-(p[v]-box.min[v])*k]
 function line(x,y,a,b,c='#829c9e',s=2){
 g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=s;g.stroke()
 }
 function rect(x,y,w,h,color,r=0){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()
 }
 text(proj.selectedOptions[0].textContent,800,55,34)
 text((plan?'Piso '+floor+' cm   /   Plano de corte Y':('Plano de corte '+axis.toUpperCase()))+' = '+(cut/100).toFixed(2)+' m',800,91)
 if(living){
 rect(L,U,W*k,H*k,'#eadbc4')
 for(let y=U;y<B;y+=Math.max(9,16*k))line(L,y,R,y,'#d6c7b3',1)
 if(!furniture.length)furniture=[[.27,.38],[.72,.61],[.28,.73],[.88,.2]]
 furniture.forEach(([a,b],i)=>{
 g.save();g.translate(L+a*W*k,U+b*H*k);g.scale(Math.min(1.4,k),Math.min(1.4,k))
 if(i===0){
 rect(-110,-95,220,190,'#d0b691',8);rect(-94,-77,188,72,'#55777a',12)
 for(let j=-1;j<=1;j++)rect(j*58-27,-63,54,50,'#88a9a3',7)
 rect(-50,14,100,48,'#fff8e8',12)
 }else if(i===1){
 for(const a of [-1,1])for(const b of [-1,1])rect(38*a-17,b*49-15,34,30,'#486269',9)
 rect(-80,-38,160,76,'#b87d51',18)
 for(const a of [-1,1])for(const b of [-1,1])rect(a*37-13,b*19-13,26,26,'#f6eee3',13)
 }else{
 for(let j=0;j<7;j++){g.rotate(Math.PI*2/7);rect(-9,0,18,34,j%2?'#60865b':'#395f49',9)}
 }
 g.restore()
 })
 }
 let count=0
 for(const obj of objects)obj.traverse(o=>{
 if(!o.isMesh)return
 const geo=o.geometry,attr=geo.attributes.position
 const vs=Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld))
 const point=i=>vs[geo.index?geo.index.getX(i):i]
 const tint=o.name.includes('Janela')?'#2d9dc1':o.name.includes('Porta')?'#ab6239':'#193542'
 if(geo.type==='BoxGeometry'){
 const pts=[]
 for(let i=0;i<geo.index.count;i+=3)hit(i,pts)
 if(!pts.length)return
 const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length
 pts.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx))
 g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fillStyle=tint;g.fill();count++
 }else for(let i=0;i<(geo.index?.count??attr.count);i+=3){
 const pts=[];hit(i,pts);if(pts.length>=2){line(...pts[0],...pts[1],tint,3);count++}
 }
 function hit(i,out){
 for(let j=0;j<3;j++){
 const a=point(i+j),b=point(i+(j+1)%3)
 if((a[axis]>cut)!==(b[axis]>cut))out.push(xy(a.clone().lerp(b,(cut-a[axis])/(b[axis]-a[axis]))))
 }
 }
 })
 function dim(a,b,y,val){
 line(a,y,b,y);for(const x of [a,b])line(x-6,y+8,x+6,y-8)
 text((val/100).toFixed(2)+' m', (a+b)/2,y-8)
 }
 dim(L,R,B+70,W)
 g.save();g.translate(L-55,B);g.rotate(-Math.PI/2);dim(0,H*k,0,H);g.restore()
 if(!plan)for(const level of new Set(items.map(i=>i.level??0))){
 const y=B-(level-box.min.y)*k;line(R+5,y,R+50,y);text((level/100).toFixed(2)+' m',R+99,y+6,18)
 }
 if(!count)text('Sem interseções nesta posição',800,480)
 text('ESTÚDIO 4D     /     ESTUDO PRELIMINAR     •     COTAS DE ENVOLTÓRIA     •     SEM ESCALA',800,953,18)
 $('sheetInfo').textContent=living?'Piso ilustrativo retangular. Arraste os móveis e as plantas para reposicionar.':'Ajuste a posição do corte. As cotas representam os limites totais do conjunto.'
 cv.layout={L,U,w:W*k,h:H*k}
 }
 const loc=e=>{const r=cv.getBoundingClientRect(),b=cv.layout;return [((e.clientX-r.left)*1600/r.width-b.L)/b.w,((e.clientY-r.top)*1000/r.height-b.U)/b.h]}
 cv.onpointerdown=e=>{if(proj.value!=='living'||!cv.layout)return;const [x,y]=loc(e);drag=furniture.findIndex(([a,b])=>Math.hypot(a-x,b-y)<.16);cv.setPointerCapture(e.pointerId)}
 cv.onpointermove=e=>{if(drag>=0){furniture[drag]=loc(e);draw()}}
 cv.onpointerup=cv.onpointercancel=()=>drag=undefined
 $('slice').oninput=draw;proj.onchange=draw
 $('sheetOpen').onclick=()=>{furniture=[];draw();$('sheet').showModal()}
 $('printSheet').onclick=()=>cv.toBlob(b=>download(b,proj.value+'.png'))
}
