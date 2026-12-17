import * as T from 'three'
const $=id=>document.getElementById(id)
const canais={map:'Cor base',normalMap:'Normal (OpenGL)',roughnessMap:'Rugosidade',aoMap:'Oclusão · AO',displacementMap:'Altura',metalnessMap:'Metalicidade'}
const grupos=['Madeira','Mineral','Vidro','Metal','Pintura','Cerâmica','Outros']
const categorias={wood:0,stone:1,glass:2,metal:3,roof:3,plaster:4,brick:5,tile:5}
const texturas=new WeakMap()
export function canaisPBR(p,originais,previa){
 const out=p.files?.map?{}:{...originais}
 for(const [k,blob] of Object.entries(p.files||{})){
 if(!Object.hasOwn(canais,k))continue
 const t=texturas.get(blob)
 if(!t)continue
 if(k==='displacementMap'&&!previa){out.bumpMap=t;continue}
 out[k]=t
 }
 if(out.normalMap)out.bumpMap=null
 return out
}
async function decodificar(blob,k){
 if(texturas.has(blob))return
 const img=await createImageBitmap(blob,{colorSpaceConversion:'none'})
 try{
 const escala=Math.min(1,2048/Math.max(img.width,img.height))
 const cv=document.createElement('canvas')
 cv.width=Math.max(1,Math.round(img.width*escala));cv.height=Math.max(1,Math.round(img.height*escala))
 cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height)
 const t=new T.CanvasTexture(cv)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 if(k==='map')t.colorSpace=T.SRGBColorSpace
 texturas.set(blob,t)
 }finally{img.close()}
}
let db
function banco(){
 if(!db)db=new Promise((resolve,reject)=>{
 const r=indexedDB.open('estudio4d-acervo',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('materiais',{keyPath:'uid'})
 r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
 })
 return db
}
async function operar(metodo,arg){
 const b=await banco()
 return new Promise((ok,erro)=>{
 const tx=b.transaction('materiais',metodo==='getAll'?'readonly':'readwrite')
 const st=tx.objectStore('materiais'),r=metodo==='getAll'?st.getAll():st[metodo](arg)
 tx.oncomplete=()=>ok(r.result);tx.onabort=()=>erro(tx.error)
 })
}
export function biblioteca({ler,escolher,mini}){
 const cat=$('catalogo'),painel=cat.parentElement
 const opts=grupos.map(t=>'<option>'+t+'</option>').join('')
 painel.querySelector('h3').outerHTML=`<div class="filtroLab"><select id="filtrarLab" aria-label="Filtrar materiais"><option>Todos</option><option>Favoritos</option><option>Meus materiais</option>${opts}</select><button id="favLab" title="Favoritar amostra" aria-label="Favoritar amostra">☆</button></div>`
 cat.insertAdjacentHTML('afterend','<small id="vazioLab" hidden>Nenhum material neste filtro.</small>')
 const ajustes=document.querySelector('.labParams')
 ajustes.querySelector('h3').outerHTML=`<div class="labTabs"><button id="ajLab" aria-pressed="true">Ajustes</button><button id="mpLab" aria-pressed="false">Mapas PBR</button></div>`
 const campos=document.createElement('div')
 campos.id='ajustesLab'
 while($('ajLab').parentNode.nextElementSibling!==ajustes.querySelector('.labTarget'))campos.append($('ajLab').parentNode.nextElementSibling)
 ajustes.querySelector('.labTarget').before(campos)
 campos.insertAdjacentHTML('afterend',`<div id="mapasLab" hidden><small>PNG, JPG ou WebP · até 2K na prévia</small>
 ${Object.entries(canais).map(([k,t])=>'<div class="canalLab"><button id="load'+k+'">'+t+'</button><input type="file" hidden id="file'+k+'" accept="image/jpeg,image/png,image/webp"><button hidden aria-label="Remover '+t+'" id="del'+k+'">×</button></div>').join('')}
 <small>A altura desloca a superfície da prévia. Na obra, o relevo é visual e o mapa normal tem prioridade.</small></div>
 <details id="gravarLab"><summary>Salvar na biblioteca</summary><input id="nomeLab" maxlength="55" placeholder="Nome do acabamento" aria-label="Nome do acabamento"><select id="grupoLab" aria-label="Categoria">${opts}</select><button id="salvarLab">Salvar cópia local</button><button id="excluirLab" hidden>Excluir da biblioteca</button></details>
 <small id="avisoLab" role="status"></small>`)
 let fav=new Set(),versao=0
 try{fav=new Set(JSON.parse(localStorage.getItem('est4d-favoritos')||'[]'))}catch{}
 const aviso=t=>$('avisoLab').textContent=t
 function filtro(){
 const f=$('filtrarLab').value
 let vis=0
 for(const b of cat.children){
 const k=b.dataset.pbr
 b.hidden=!(f==='Todos'||(f==='Favoritos'&&fav.has(k))||(f==='Meus materiais'&&b.dataset.grupo)||f===(b.dataset.grupo||grupos[categorias[k]]))
 if(!b.hidden)vis++
 b.classList.toggle('favoritoLab',fav.has(k))
 }
 $('vazioLab').hidden=!!vis
 }
 $('filtrarLab').onchange=filtro
 function sincronizar(p){
 versao++
 aviso('')
 const key=p.uid||p.id
 for(const b of cat.children)b.setAttribute('aria-pressed',String(b.dataset.pbr===key))
 $('favLab').textContent=fav.has(key)?'★':'☆'
 $('favLab').setAttribute('aria-pressed',String(fav.has(key)))
 $('excluirLab').hidden=!p.uid
 $('nomeLab').value=p.nome
 $('grupoLab').value=p.grupo||grupos[categorias[p.id]]
 for(const [k,t] of Object.entries(canais)){
 const file=p.files?.[k],b=$('load'+k)
 b.textContent=(file?'✓ ':'')+t;b.title=file?.name||t
 $('del'+k).hidden=!file
 }
 }
 $('favLab').onclick=()=>{
 const p=ler(),k=p.uid||p.id
 if(fav.has(k))fav.delete(k);else fav.add(k)
 sincronizar(p);filtro()
 try{localStorage.setItem('est4d-favoritos',JSON.stringify([...fav]))}catch{aviso('Favorito válido nesta sessão.')}
 }
 for(const tab of ['ajLab','mpLab'])$(tab).onclick=()=>{
 const mapas=tab==='mpLab'
 campos.hidden=mapas;$('mapasLab').hidden=!mapas
 $('ajLab').setAttribute('aria-pressed',String(!mapas));$('mpLab').setAttribute('aria-pressed',String(mapas))
 }
 for(const k of Object.keys(canais)){
 const inp=$('file'+k)
 $('load'+k).onclick=()=>inp.click()
 inp.onchange=async()=>{
 const file=inp.files[0];inp.value=''
 if(!file)return
 const v=++versao
 aviso('Lendo textura…')
 try{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
 await decodificar(file,k)
 if(v!==versao)return
 const p=ler()
 escolher({...p,files:{...p.files,[k]:file},...(k==='map'?{cor:'#ffffff'}:k==='roughnessMap'?{rug:100}:k==='metalnessMap'?{met:100}:{})})
 aviso(file.name)
 }catch{if(v===versao)aviso('Imagem inválida. Use PNG, JPG ou WebP.')}
 }
 $('del'+k).onclick=()=>{const p=ler(),files={...p.files};delete files[k];escolher({...p,files})}
 }
 function incluir(p){
 const b=document.createElement('button'),img=document.createElement('img')
 b.dataset.pbr=p.uid;b.dataset.grupo=p.grupo;img.src=p.mini;img.alt='';b.append(img,p.nome)
 b.onclick=async()=>{
 const v=++versao
 try{
 for(const [k,f] of Object.entries(p.files||{}))await decodificar(f,k)
 if(v===versao)escolher(p)
 }catch{aviso('Falha ao abrir os mapas locais.')}
 }
 cat.prepend(b);filtro()
 }
 $('salvarLab').onclick=async()=>{
 const nome=$('nomeLab').value.trim()
 if(!nome){$('nomeLab').focus();aviso('Informe um nome.');return}
 const p={...ler(),nome,grupo:$('grupoLab').value,uid:crypto.randomUUID(),mini:mini()}
 $('salvarLab').disabled=true
 try{
 await operar('put',p)
 $('filtrarLab').value='Meus materiais';incluir(p);escolher(p)
 $('gravarLab').open=false;aviso('Salvo neste navegador.')
 }catch{aviso('Não foi possível salvar. Verifique o espaço e as permissões do navegador.')}
 finally{$('salvarLab').disabled=false}
 }
 $('excluirLab').onclick=async()=>{
 const p=ler()
 if(!p.uid||!confirm('Excluir “'+p.nome+'” da biblioteca local?'))return
 try{await operar('delete',p.uid)
 for(const b of [...cat.children])if(b.dataset.pbr===p.uid)b.remove()
 const copia={...p};delete copia.uid;escolher(copia);filtro();aviso('Cópia excluída.')
 }catch{aviso('Não foi possível excluir esta cópia.')}
 }
 operar('getAll').then(lista=>{for(const p of lista)incluir(p)}).catch(()=>aviso('Armazenamento local indisponível.'))
 filtro()
 return sincronizar
}

export {operar,decodificar}
