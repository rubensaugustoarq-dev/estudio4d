// No site, permite instalar e usar sem internet. Aberto direto do computador, não faz nada.
if(location.protocol.startsWith('http')){
 const l=document.createElement('link');l.rel='manifest';l.href='manifest.json';document.head.append(l)
 navigator.serviceWorker?.register('sw.js').catch(()=>{})
}
// Abrir pasta: botão ou arrastar e soltar. Acha os IFCs (inclusive em subpastas) e entrega para a importação normal.
// Recentes: guarda neste navegador o nome da pasta, dos arquivos e o acesso para reabrir. Nunca guarda o modelo.
(()=>{
 const $=id=>document.getElementById(id),input=$('file'),dir=$('pasta'),solte=$('solte'),box=$('qualPasta')
 const msg=t=>$('status').textContent=t
 const ocupado=()=>document.body.classList.contains('busy')
 const modelo=n=>/\.(ifc|glb)$/i.test(n)
 const ordem=(a,b)=>a.localeCompare(b,'pt-BR',{numeric:true})
 const mb=files=>(files.reduce((n,f)=>n+f.size,0)/1048576).toFixed(1).replace('.',',')+' MB'
 const quantos=n=>n+(n===1?' arquivo':' arquivos')

 // ---------- recentes ----------
 const MAX=8
 const banco=new Promise((ok,erro)=>{
  const r=indexedDB.open('estudio4d',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('recentes',{keyPath:'id'})
  r.onsuccess=()=>ok(r.result);r.onerror=()=>erro(r.error)
 })
 banco.catch(()=>{})
 const usar=async(modo,fn)=>{
  const t=(await banco).transaction('recentes',modo),r=fn(t.objectStore('recentes'))
  return new Promise((ok,erro)=>{t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>erro(t.error)})
 }
 const listar=async()=>(await usar('readonly',s=>s.getAll())).sort((a,b)=>b.quando-a.quando)

 async function guardar(files,origem){
  const nomes=files.map(f=>f.name),caminho=origem?.caminho||''
  const item={id:[caminho,...nomes].join('|'),caminho,nomes,mb:mb(files),quando:Date.now(),pasta:origem?.pasta??null,raizes:origem?.raizes||[]}
  try{await usar('readwrite',s=>s.put(item))}
  catch{item.raizes=[];await usar('readwrite',s=>s.put(item))} // sem acesso gravável, fica só o registro
  for(const x of (await listar()).slice(MAX))await usar('readwrite',s=>s.delete(x.id))
 }

 async function mostrar(){
  let itens=[];try{itens=await listar()}catch(err){console.warn('Recentes indisponíveis',err)}
  $('recentes').hidden=!itens.length
  $('listaRecentes').replaceChildren(...itens.map(x=>{
   const linha=document.createElement('div'),b=document.createElement('button'),t=document.createElement('b'),s=document.createElement('small'),q=document.createElement('small'),tirar=document.createElement('button')
   t.textContent=x.caminho||(x.nomes.length===1?x.nomes[0]:quantos(x.nomes.length)+' soltos')
   s.textContent=!x.caminho&&x.nomes.length===1?'Arquivo avulso':x.nomes.join(', ')
   q.textContent=new Date(x.quando).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})+' · '+quantos(x.nomes.length)+' · '+x.mb
   b.title=(x.caminho?x.caminho+'\n':'')+x.nomes.join('\n');b.append(t,s,q);b.onclick=()=>reabrir(x)
   tirar.textContent='×';tirar.className='tirar';tirar.title='Tirar da lista. O arquivo não é apagado.';tirar.setAttribute('aria-label','Tirar da lista: '+t.textContent)
   tirar.onclick=async()=>{await usar('readwrite',s=>s.delete(x.id));mostrar()}
   linha.append(b,tirar);return linha
  }))
 }

 async function reabrir(x){
  if(ocupado())return
  if(!x.raizes.length){msg('Escolha de novo: '+(x.caminho||x.nomes.join(', ')));return x.caminho?escolherPasta():escolherArquivos()}
  try{
   for(const h of x.raizes)if(await h.requestPermission({mode:'read'})!=='granted')return msg('Sem permissão para ler. Clique de novo e escolha Permitir.')
   msg('Procurando IFCs…')
   const itens=[];for(const h of x.raizes)await percorrer(h,'',itens)
   const mesma=x.pasta===null?itens:itens.filter(i=>i.pasta===x.pasta)
   if(x.pasta===null&&itens.length)return importar(escolher(itens).map(i=>i.file),{caminho:x.caminho,pasta:null,raizes:x.raizes})
   receber(mesma.length?mesma:itens,x.raizes)
  }catch(err){
   console.warn(err)
   msg(err.name==='NotFoundError'?'Não achei mais “'+(x.caminho||x.nomes[0])+'”. Foi movido, renomeado ou apagado. Use Abrir pasta para localizar.':'Não consegui reabrir. '+err.message)
  }
 }
 $('limparRecentes').onclick=async()=>{await usar('readwrite',s=>s.clear());mostrar()}

 // Registra só o que abriu de verdade. A importação limpa o campo ao terminar.
 let origem=null
 input.addEventListener('change',async()=>{
  const files=[...input.files],o=origem;origem=null
  if(!files.length)return
  while(input.files.length)await new Promise(r=>setTimeout(r,200))
  if(/^Falha/.test($('status').textContent))return
  try{await guardar(files,o)}catch(err){console.warn('Recentes indisponíveis',err)}
  mostrar()
 })

 // ---------- abrir ----------
 function importar(files,o){
  const dt=new DataTransfer()
  for(const f of files)dt.items.add(f)
  origem=o
  input.files=dt.files
  input.dispatchEvent(new Event('change',{bubbles:true}))
 }
 function escolher(itens){
  const ifc=itens.filter(x=>/\.ifc$/i.test(x.file.name)),lista=ifc.length?ifc:itens.filter(x=>/\.glb$/i.test(x.file.name))
  return lista.sort((a,b)=>ordem(a.file.name,b.file.name))
 }

 // itens: [{file, pasta}]; raizes: acessos guardados para reabrir depois
 function receber(itens,raizes=[]){
  const lista=escolher(itens)
  if(!lista.length)return msg('Nenhum IFC ou GLB encontrado. Confira a pasta.')
  const grupos=new Map()
  for(const x of lista)grupos.set(x.pasta,[...(grupos.get(x.pasta)||[]),x.file])
  if(grupos.size===1)return importar(lista.map(x=>x.file),{caminho:lista[0].pasta,pasta:lista[0].pasta,raizes})
  // Mais de uma pasta com modelos: pode haver versões antigas, então a pessoa escolhe.
  $('pastas').replaceChildren()
  const botao=(titulo,files,o)=>{
   const b=document.createElement('button'),t=document.createElement('b'),s=document.createElement('small')
   t.textContent=titulo
   s.textContent=quantos(files.length)+' · '+mb(files)+' · '+files.map(f=>f.name).join(', ')
   b.append(t,s);b.onclick=()=>{box.close();importar(files,o)};$('pastas').append(b)
  }
  for(const [p,files] of [...grupos].sort((a,b)=>ordem(a[0],b[0])))botao(p||'Arquivos soltos',files,{caminho:p,pasta:p,raizes})
  botao('Abrir todas juntas',lista.map(x=>x.file),{caminho:[...new Set(lista.map(x=>x.pasta.split(' / ')[0]).filter(Boolean))].join(' + '),pasta:null,raizes})
  box.showModal()
 }

 // getAsFileSystemHandle e não webkitGetAsEntry: o segundo falha (EncodingError) com a página aberta por file://
 async function percorrer(h,pasta,itens){
  if(h.kind==='file'){if(modelo(h.name))itens.push({file:await h.getFile(),pasta});return}
  const p=pasta?pasta+' / '+h.name:h.name
  for await(const x of h.values())await percorrer(x,p,itens)
 }
 async function ler(raizes){
  msg('Procurando IFCs…')
  try{const itens=[];for(const h of raizes)await percorrer(h,'',itens);receber(itens,raizes)}
  catch(err){console.error(err);msg('Não consegui ler a pasta. '+err.message)}
 }

 // Os seletores novos devolvem um acesso que dá para guardar. Sem eles, vale o campo de arquivo comum.
 async function escolherPasta(){
  if(!window.showDirectoryPicker)return dir.click()
  let h;try{h=await showDirectoryPicker({id:'modelos',mode:'read'})}catch(err){return err.name==='AbortError'?undefined:dir.click()}
  ler([h])
 }
 async function escolherArquivos(){
  if(!window.showOpenFilePicker)return input.click()
  let l;try{l=await showOpenFilePicker({id:'modelos',multiple:true,types:[{description:'IFC ou GLB',accept:{'application/octet-stream':['.ifc','.glb']}}]})}catch(err){return err.name==='AbortError'?undefined:input.click()}
  ler(l)
 }
 $('abrirPasta').onclick=escolherPasta
 input.closest('label').addEventListener('click',e=>{
  if(e.target===input||!window.showOpenFilePicker)return
  e.preventDefault();escolherArquivos()
 })
 dir.onchange=()=>{
  const itens=[...dir.files].filter(f=>modelo(f.name)).map(file=>({file,pasta:file.webkitRelativePath.split('/').slice(0,-1).join(' / ')}))
  dir.value='';receber(itens)
 }

 const temArquivo=e=>[...(e.dataTransfer?.types||[])].includes('Files')
 addEventListener('dragover',e=>{
  if(!temArquivo(e))return
  e.preventDefault();e.dataTransfer.dropEffect=ocupado()?'none':'copy';solte.hidden=ocupado()
 })
 addEventListener('dragleave',e=>{if(!e.relatedTarget)solte.hidden=true})
 addEventListener('drop',async e=>{
  if(!temArquivo(e))return
  e.preventDefault();solte.hidden=true
  if(ocupado())return
  const lista=[...e.dataTransfer.items].filter(i=>i.kind==='file')
  if(!lista[0]?.getAsFileSystemHandle)return msg('Este navegador não lê pasta arrastada. Use o botão Abrir pasta.')
  const pedidos=lista.map(i=>i.getAsFileSystemHandle()) // antes de qualquer await
  let raizes;try{raizes=(await Promise.all(pedidos)).filter(Boolean)}catch(err){console.error(err);return msg('Não consegui ler a pasta. '+err.message)}
  ler(raizes)
 })
 mostrar()
})()
