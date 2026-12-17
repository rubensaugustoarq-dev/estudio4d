const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const intents=[
 ['summary','Resumo do projeto','resumo inventário projeto quantas peças paredes quantidade elementos liste componentes números informações contagem pavimentos'],
 ['room','Criar ambiente','crie ambiente sala quarto cômodo retangular espaço garagem galpão construir modulo edícula desenhar casa'],
 ['roofOptions','Configurar cobertura','telhado cobertura beiral inclinação águas cumeeira telhas telha'],
 ['repeat','Duplicar andar','duplicar copiar repetir replicar andar novo pavimento piso segundo superior'],
 ['slabEdit','Gerar laje','laje fechamento entrepiso concreto teto'],
 ['living','Planta humanizada','humanizada humanizar mobiliada mobiliário móveis decoração mobiliar'],
 ['plan','Planta cotada','planta cotas cotada dimensões desenho técnico prancha planta baixa'],
 ['front','Corte longitudinal','corte longitudinal frente frontal seção longitudinal'],
 ['side','Corte transversal','corte transversal lateral seção transversal'],
 ['iso','Visualizar em 3D','3d perspectiva girar vista isométrica'],
 ['measure','Medir distância','medir distância medida régua metragem comprimento'],
 ['window','Inserir janela','janelas janela esquadria iluminação abertura janela'],
 ['door','Inserir porta','porta portas passagem entrada acesso vão porta'],
 ['wall','Desenhar parede','parede alvenaria vedação muro construir parede desenhar parede']
]
function features(text){
 const map=new Map()
 for(const word of norm(text).match(/[a-z0-9]+/g)||[]){
 if(word.length<3&&word!=='3d')continue
 map.set(word,3)
 for(let j=0;j<word.length-2;j++)map.set('_'+word.slice(j,j+3),1)
 }
 return map
}
const training=intents.map(([key,label,text])=>({key,label,vector:features(label+' '+text)}))
const weight=new Map()
for(const {vector} of training)for(const k of vector.keys())weight.set(k,(weight.get(k)||0)+1)
function dot(a,b){
 let result=0
 for(const [k,v] of a)result+=v*(b.get(k)||0)*Math.log(1+training.length/(weight.get(k)||1))**2
 return result
}
export function assistant(snapshot,room){
 const $=id=>document.getElementById(id)
 document.body.insertAdjacentHTML('beforeend',`<dialog id="helper"><h2>Assistente de projeto</h2><p>Classificador local de comandos · sem envio de dados</p><form id="askLocal"><input id="phrase" placeholder="Crie uma sala de 5 x 4 m" required><button class="primary">Analisar</button></form><div class=line id=prompts></div><p id="answer"></p><button id="execute" hidden class=primary>Aplicar</button> <button onclick="this.closest('dialog').close()">Fechar</button></dialog>`)
 $('aiOpen').onclick=()=>{$('helper').showModal();$('phrase').focus()}
 for(const text of ['Resumo do projeto','Sala de 5 x 4 m','Planta humanizada','Corte lateral','Telhado de quatro águas','Duplicar andar']){
 const b=document.createElement('button');b.textContent=text;b.onclick=()=>{$('phrase').value=text;$('askLocal').requestSubmit()};$('prompts').append(b)
 }
 $('phrase').oninput=()=>$('execute').hidden=true
 $('askLocal').onsubmit=e=>{
 e.preventDefault()
 const text=norm($('phrase').value),q=features(text)
 const [top]=training.map(t=>({...t,score:dot(t.vector,q)/Math.sqrt(dot(t.vector,t.vector)*dot(q,q)||1)})).sort((a,b)=>b.score-a.score)
 const out=$('answer'),btn=$('execute'),{items,floor,floors}=snapshot()
 btn.hidden=true
 if(top.score<.12)return out.textContent='Não identifiquei o pedido. Experimente uma sugestão acima.'
 const k=top.key
 if(k==='summary'){
 const holes=items.flatMap(o=>o.holes||[])
 return out.textContent=items.length+' peças em '+floors.length+' níveis. '+items.filter(o=>o.id==='BR11').length+' painéis BR11, '+holes.length+' vãos desenhados e '+items.filter(o=>o.id==='BR48').length+' coberturas BR48.'
 }
 const dims=text.match(/(\d+(?:[.,]\d+)?)\s*(cm|m)?\s*(?:x|por|×)\s*(\d+(?:[.,]\d+)?)\s*(cm|m)?/)
 let w,d
 if(k==='room'){
 if(!dims)return out.textContent='Informe os dois lados. Exemplo: sala de 5 x 4 m.'
 const cm=(v,u)=>Number(v.replace(',','.'))*(u==='cm'?1:100)
 w=cm(dims[1],dims[2]||dims[4]);d=cm(dims[3],dims[4]||dims[2])
 if(Math.min(w,d)<100||Math.max(w,d)>5000||items.length>996)return out.textContent='Use lados de 1 a 50 m e reserve espaço para quatro peças.'
 }
 out.textContent=k==='room'?'Adicionar quatro paredes de '+w+' × '+d+' cm no nível '+floor+' cm, à direita da montagem.':top.label+' · nível '+floor+' cm'
 btn.hidden=false
 btn.onclick=()=>{
 $('helper').close()
 if(k==='room')room(w,d)
 else if(['plan','living','front','side'].includes(k)){
 $('projection').value=k;$('sheetOpen').click()
 }else if(['wall','window','door','measure'].includes(k))document.querySelector('[data-tool="'+k+'"]').click()
 else{
 if(k==='roofOptions')$('roofType').value=/quatro|4/.test(text)?'hip':/uma|1/.test(text)?'mono':/plan/.test(text)?'flat':'gable'
 $(k).click()
 }
 }
 }
}
