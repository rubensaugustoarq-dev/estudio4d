// web-ifc entrega metros em Y-up. O contêiner de exibição só aplica
// translação e escala uniforme. Relatamos deslocamentos no referencial Z-up.
export function deslocamento(a,b,escala){
 if(!Number.isFinite(escala)||escala<=0)throw Error('Escala inválida.')
 const x=(b.x-a.x)/escala,y=(a.z-b.z)/escala,z=(b.y-a.y)/escala
 return {x,y,z,horizontal:Math.hypot(x,y),vertical:Math.abs(z),total:Math.hypot(x,y,z)}
}
const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const prod=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const norma=a=>Math.hypot(...a)
const lado=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function cruza(a,b,c,d){
 const sinal=x=>Math.abs(x)<1e-12?0:Math.sign(x)
 if([0,1].some(i=>Math.max(a[i],b[i])+1e-10<Math.min(c[i],d[i]) ||
    Math.max(c[i],d[i])+1e-10<Math.min(a[i],b[i])))return false
 return sinal(lado(a,b,c))*sinal(lado(a,b,d))<=0 && sinal(lado(c,d,a))*sinal(lado(c,d,b))<=0
}
export function superficie(pontos,escala){
 const n=pontos.length
 if(n<3)throw Error('Marque pelo menos três pontos.')
 const p=pontos.map(b=>{
   const {x,y,z}=deslocamento(pontos[0],b,escala)
   return [x,y,z]
 })
 const vetor=p.reduce((a,b)=>norma(a)>norma(b)?a:b)
 const normal=p.map(b=>cruz(vetor,b)).reduce((a,b)=>norma(a)>norma(b)?a:b)
 const mod=norma(normal)
 if(mod<1e-10)throw Error('Os pontos não formam uma área.')
 if(p.some(v=>Math.abs(prod(v,normal))/mod>0.001))throw Error('Pontos fora do mesmo plano (tolerância de 1 mm).')
 const u=vetor.map(x=>x/norma(vetor)),v=cruz(normal.map(x=>x/mod),u)
 const q=p.map(a=>[prod(a,u),prod(a,v)])
 let soma=0,perimetro=0
 for(let i=0;i<n;i++){
   const a=q[i],b=q[(i+1)%n],c=q[(i+2)%n]
   if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-7)throw Error('Pontos repetidos.')
   if(Math.abs(lado(a,b,c))<1e-12 && (a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1])>0)
     throw Error('Há arestas sobrepostas.')
   for(let j=i+2;j<n;j++){
     if(i===0&&j===n-1)continue
     if(cruza(a,b,q[j],q[(j+1)%n]))throw Error('O contorno se cruza. Confira a ordem dos pontos.')
   }
   soma+=a[0]*b[1]-a[1]*b[0]
   perimetro+=deslocamento(pontos[i],pontos[(i+1)%n],escala).total
 }
 return {area:Math.abs(soma)/2,perimetro}
}
export function formatar(valor,unidade,area=false){
 const fator={m:1,cm:100,mm:1000}[unidade]
 const n=valor*fator**(area?2:1)
 const casas=area?6:3
 return Number(n.toFixed(casas)).toLocaleString('pt-BR',{maximumFractionDigits:casas})+' '+unidade+(area?'²':'')
}
