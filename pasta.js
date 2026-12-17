// No site, permite instalar e usar sem internet. Aberto direto do computador, não faz nada.
if(location.protocol.startsWith('http')){
 const l=document.createElement('link');l.rel='manifest';l.href='manifest.json';document.head.append(l)
 navigator.serviceWorker?.register('sw.js').catch(()=>{})
}
// Abrir pasta: botão ou arrastar e soltar. Acha os IFCs (inclusive em subpastas) e entrega para a importação normal.
(()=>{
 const $=id=>document.getElementById(id),input=$('file'),dir=$('pasta'),solte=$('solte'),box=$('qualPasta')
 const msg=t=>$('status').textContent=t
 const ocupado=()=>document.body.classList.contains('busy')
 const modelo=n=>/\.(ifc|glb)$/i.test(n)

 function importar(files){
  const dt=new DataTransfer()
  for(const f of files)dt.items.add(f)
  input.files=dt.files
  input.dispatchEvent(new Event('change',{bubbles:true}))
 }

 // itens: [{file, pasta}]
 function receber(itens){
  const ifc=itens.filter(x=>/\.ifc$/i.test(x.file.name)),usar=ifc.length?ifc:itens.filter(x=>/\.glb$/i.test(x.file.name))
  if(!usar.length)return msg('Nenhum IFC ou GLB encontrado. Confira a pasta.')
  usar.sort((a,b)=>a.file.name.localeCompare(b.file.name,'pt-BR',{numeric:true}))
  const grupos=new Map()
  for(const x of usar)grupos.set(x.pasta,[...(grupos.get(x.pasta)||[]),x.file])
  if(grupos.size===1)return importar(usar.map(x=>x.file))
  // Mais de uma pasta com modelos: pode haver versões antigas, então a pessoa escolhe.
  const lista=$('pastas');lista.replaceChildren()
  const botao=(titulo,files)=>{
   const b=document.createElement('button'),t=document.createElement('b'),s=document.createElement('small')
   const mb=files.reduce((n,f)=>n+f.size,0)/1048576
   t.textContent=titulo
   s.textContent=files.length+(files.length===1?' arquivo · ':' arquivos · ')+mb.toFixed(1).replace('.',',')+' MB · '+files.map(f=>f.name).join(', ')
   b.append(t,s);b.onclick=()=>{box.close();importar(files)};lista.append(b)
  }
  for(const [p,files] of [...grupos].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR',{numeric:true})))botao(p||'Arquivos soltos',files)
  botao('Abrir todas juntas',usar.map(x=>x.file))
  box.showModal()
 }

 $('abrirPasta').onclick=()=>dir.click()
 dir.onchange=()=>{
  const itens=[...dir.files].filter(f=>modelo(f.name)).map(file=>({file,pasta:file.webkitRelativePath.split('/').slice(0,-1).join(' / ')}))
  dir.value='';receber(itens)
 }

 // getAsFileSystemHandle e não webkitGetAsEntry: o segundo falha (EncodingError) com a página aberta por file://
 async function percorrer(h,pasta,itens){
  if(h.kind==='file'){if(modelo(h.name))itens.push({file:await h.getFile(),pasta});return}
  const p=pasta?pasta+' / '+h.name:h.name
  for await(const x of h.values())await percorrer(x,p,itens)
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
  msg('Procurando IFCs…')
  try{const itens=[];for(const h of await Promise.all(pedidos))if(h)await percorrer(h,'',itens);receber(itens)}
  catch(err){console.error(err);msg('Não consegui ler a pasta. '+err.message)}
 })
})()
