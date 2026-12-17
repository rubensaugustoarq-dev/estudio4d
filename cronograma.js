const $=k=>document.getElementById(k)
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const fmt=d=>new Date(d).toISOString().slice(0,10)
const day=86400000
export function schedule(phases,download,seek){
 document.body.insertAdjacentHTML('beforeend',`<dialog id="planning"><div class="line"><strong>Planejamento 5D</strong><label>Início <input id="firstDay" type="date"></label><button id="outPlan">Baixar CSV</button><button id="planDone" class="primary">Concluir</button></div><p>Distribua o custo de cada etapa em dias corridos consecutivos. O vídeo segue a duração de cada etapa.</p><div id="tasks"></div><h3 id="totals"></h3><p id="sumNote"></p><div class="line"><button id="fromBR">Usar preços da montagem</button><label><input type="checkbox" id="timed"> Vincular à reprodução</label></div></dialog>`)
 const start=$('firstDay'),tasks=$('tasks'),timed=$('timed')
 const rows=phases.slice(1).map((name,i)=>{
 const r=document.createElement('div')
 r.innerHTML='<b>'+name+'</b><label>Dias <input type="number" min="1" max="3650" value="5"></label><label>R$ <input type="number" min="0" step=".01" placeholder="Pendente"></label><small></small><div><i></i></div>'
 tasks.append(r)
 const [days,cost]=r.querySelectorAll('input')
 return {days,cost,label:r.querySelector('small'),bar:r.querySelector('i'),name}
 })
 let root,total=30
 function update(){
 total=rows.reduce((s,r)=>s+(r.n=Math.min(3650,Math.max(1,Math.round(+r.days.value||1)))),0)
 const epoch=Date.parse(start.value)||Date.now()
 let offset=0,sum=0
 for(const r of rows){
 r.at=offset;r.amount=Math.max(0,+r.cost.value);sum+=r.amount
 r.label.textContent=fmt(epoch+offset*day)+' → '+fmt(epoch+(offset+r.n-1)*day)
 r.bar.style.cssText='margin-left:'+100*offset/total+'%;width:'+100*r.n/total+'%'
 offset+=r.n
 }
 $('totals').textContent=total+' dias · '+money(sum)+' informados · '+rows.filter(r=>!r.cost.value).length+' etapas sem preço'
 seek()
 }
 function reset(obj){
 root=obj;start.value=fmt(Date.now());timed.checked=false
 rows.forEach(r=>{r.days.value=5;r.cost.value=''})
 $('sumNote').textContent='Informe valores planejados. O acumulado usa distribuição linear dentro de cada etapa.'
 total=30
 }
 $('planning').oninput=update
 $('openPlan').onclick=()=>{update();$('planning').showModal()}
 $('planDone').onclick=()=>{if([...$('planning').querySelectorAll('input')].every(e=>e.reportValidity()))$('planning').close()}
 $('fromBR').onclick=()=>{
 const totals=rows.map(()=>null);let missing=0
 for(const g of root.children){
 const p=g.userData.cost?.price,stage=g.children.find(o=>o.step)?.step
 if(!stage||!p||!Number.isFinite(+p)||+p<0){missing++;continue}
 totals[stage-1]=(totals[stage-1]||0)+Number(p)
 }
 if(totals.some(n=>n!==null))rows.forEach((r,i)=>r.cost.value=totals[i]?.toFixed(2)??'')
 $('sumNote').textContent=missing+' grupos sem preço ou etapa. Cada peça com preço entra uma vez na primeira fase atribuída à sua geometria.'
 update()
 }
 $('outPlan').onclick=()=>{
 let sum=0
 const csv=['Etapa;Dias;Período;Custo informado;Acumulado informado',...rows.map(r=>[r.name,r.n,r.label.textContent,r.cost.value.replace('.',','),(sum+=r.amount).toFixed(2).replace('.',',')].join(';'))]
 download(new Blob(['\ufeff'+csv.join('\r\n')]),'cronograma-5d.csv')
 }
 return {reset,serialize:()=>({date:start.value,active:timed.checked,values:rows.map(r=>[r.days.value,r.cost.value])}),
 read:data=>{if(data?.values?.length===6){start.value=data.date;timed.checked=!!data.active;rows.forEach((r,i)=>[r.days.value,r.cost.value]=data.values[i]);update()}},
 frame(t){
 const elapsed=t*total,idx=timed.checked?rows.findIndex(r=>elapsed<r.at+r.n):-1
 const n=timed.checked?(idx<0?6:idx+1):Math.min(6,1+Math.floor(t*6))
 $('ledger').textContent=timed.checked?'Dia '+Math.min(total,Math.floor(elapsed)+1)+' / '+total+'  ·  '+money(rows.reduce((s,r)=>s+r.amount*Math.max(0,Math.min(1,(elapsed-r.at)/r.n)),0))+' previstos':''
 return n
 }}
}
