import catalog from './catalogo.json'
const $=id=>document.getElementById(id)
const part=id=>catalog.find(c=>c.id===id)
const spec=a=>[a.id,...a.v.slice(0,3)].join('/')
const money=x=>x.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export const examples=[
 ['Pórtico sobre estacas',[[35,-170,0],[35,170,0],[5,0,360,0,0,365,30,300],[34,0,325,0,0,200,18,35]]],
 ['Galpão aberto',[[2,-280,0,-180],[2,280,0,-180],[2,-280,0,180],[2,280,0,180],[39,0,300,-180],[39,0,300,180],[48,0,370]]],
 ['Rede de estudo',[[49,-120,0],[51,0,0],[49,120,0],[53,234,0],[52,278,0]]],
 ['Parede equipada',[[11,0,0],[56,-90,125,13],[57,70,35,8.5],[58,95,120,8.5],[59,0,280],[55,-90,207.5,9,0,145,3,3]]],
 ['Via e drenagem',[[61,0,0],[27,-250,10,207.5],[27,-150,10,207.5],[62,-50,-35,230],[22,150,30,290],[65,90,40,255],[66,240,40,240]]],
 ['Canteiro',[[70,-280,0,-100],[72,370,0,-100],[69,-20,0,155],[71,-270,0,195],[68,200,0,220],[67,60,0,220],[67,345,0,220]]]
]
export function expand(index){
 return examples[index][1].map(([n,x,y,z=0,a=0,...dims])=>({id:'BR'+String(n).padStart(2,'0'),v:[...(dims.length?dims:catalog[n-1].cm),x,y,z,a]}))
}
export function budget(items,download){
 const map=new Map()
 for(const item of items){const k=spec(item);if(!map.has(k))map.set(k,[]);map.get(k).push(item)}
 const grid=$('prices');grid.replaceChildren()
 const rows=[]
 function update(){
 let sum=0,missing=0
 for(const r of rows){
 const cost=r.group[0].cost
 const value=cost.price===''||!Number.isFinite(+cost.price)||+cost.price<0?null:Math.round(+cost.price*100)*r.group.length/100
 if(value===null)missing++;else sum+=value
 r.value=value;r.out.textContent=value===null?'Pendente':money(value)
 }
 $('sumBR').textContent='Subtotal informado '+money(sum)+' · '+missing+' grupos sem preço'
 }
 for(const [key,group] of map){
 const cost=group.find(o=>o.cost)?.cost||{base:'Própria',code:'',uf:'',date:'',price:''}
 group.forEach(o=>o.cost=cost)
 const div=document.createElement('div'),label=document.createElement('strong'),out=document.createElement('b')
 label.textContent=group.length+' × '+part(group[0].id).name+' · '+key
 div.append(label)
 for(const [k,title,type] of [['base','Fonte','select'],['code','Código','text'],['uf','UF','text'],['date','Mês','month'],['price','R$ / peça','number']]){
 const field=document.createElement('label'),input=document.createElement(type==='select'?'select':'input')
 if(type==='select')for(const val of ['Própria','SINAPI','SICRO'])input.add(new Option(val,val))
 else input.type=type
 if(k==='price'){input.min=0;input.step=.01}
 input.value=cost[k]||'';field.textContent=title
 input.oninput=()=>{cost[k]=input.value;update()}
 field.append(input);div.append(field)
 }
 div.append(out);grid.append(div);rows.push({group,out,value:null})
 }
 update()
 $('csvBR').disabled=!items.length
 $('csvBR').onclick=()=>{
 const data=[['ID','Nome','L cm','P cm','A cm','Peças','Fonte','Código','UF','Mês','Preço por peça','Subtotal']]
 for(const {group,value} of rows){
 const {id,v,cost}=group[0]
 data.push([id,part(id).name,...v.slice(0,3),group.length,cost.base,cost.code,cost.uf,cost.date,cost.price.replace('.',','),value===null?'':value.toFixed(2).replace('.',',')])
 }
 const quote=v=>'"'+String(v).replace(/^\s*[=+@-]/,s=>"'"+s).replaceAll('"','""')+'"'
 download(new Blob(['\ufeff'+data.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv'}),'orcamento-br.csv')
 }
}


