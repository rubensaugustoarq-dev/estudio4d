import {connectIFC} from './vistas-ifc'
import {getDocument} from 'pdfjs-dist/build/pdf.mjs'
import {WorkerMessageHandler} from 'pdfjs-dist/build/pdf.worker.mjs'
globalThis.pdfjsWorker={WorkerMessageHandler}
import {templates,fields,initial,palette,types} from './padrao'
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import {zipSync,strToU8} from 'fflate'
const $=k=>document.getElementById(k)
let state={meta:{...initial},pages:templates(),guide:true},page=0,idx=0,history=[],zoom=1,drag
const sheet=()=>state.pages[page],blocks=()=>sheet().blocks,active=()=>blocks()[idx],num=n=>String(n).padStart(2,'0')
const safe=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_').slice(0,75)||'Projeto'
const tell=(s,error=false)=>{$('notice').textContent=s;$('notice').style.color=error?'var(--c-orange)':'var(--c-green)'}
function backup(){history.push({state:structuredClone(state),page,idx});if(history.length>30)history.shift()}
const coords=['x','y','w','h']
function valid(b,others){
 return coords.every(k=>Number.isInteger(b[k])&&b[k]%5===0)&&b.w>=45&&b.h>=30&&b.x>=30&&b.y>=15&&b.x+b.w<=825&&b.y+b.h<=580&&(b.x+b.w<=650||b.y+b.h<=290)&&others.every(o=>o===b||b.x+b.w+5<=o.x||o.x+o.w+5<=b.x||b.y+b.h+5<=o.y||o.y+o.h+5<=b.y)
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const W=841,H=594,k=72/25.4,ink='#1b3131',green='#145c49',muted='#59716a'
const clean=s=>String(s).replace(/[^\x20-\x7e\xa0-\xff–—]/g,' ')
function wrap(value,max){
 const lines=[]
 for(const paragraph of String(value).split('\n')){
 let l=''
 for(let w of paragraph.split(/\s+/)){
 if(l&&l.length+w.length+1>max){lines.push(l);l=''}
 while(w.length>max){lines.push(w.slice(0,max));w=w.slice(max)}
 l+=(l?' ':'')+w
 }
 lines.push(l)
 }
 return lines
}
function metricFit(b){
 if(!b.metric||!b.generated||!b.img)return null
 const {sx,sy,legend}=b.metric
 if(![sx,sy].every(v=>Number.isFinite(v)&&v>0))return null
 const min=Math.max(sx*1000/(b.w-2),sy*1000/(b.h-15))
 const d=[5,10,20,25,30,40,50,60,75,100,125,150,200,250,300,400,500,750,1000,1500,2000].find(n=>n>=min)||Math.ceil(min/1000)*1000
 return {w:sx*1000/d,h:sy*1000/d,label:'1:'+d+' · '+legend}
}
function render(p,doc){
 const m=state.meta,sh=state.pages[p],a=[],errors=[]
 function rect(x,y,w,h,fill,stroke=ink,bw=.23){
 if(doc)doc.rect(x,y,w,h,fill,stroke,bw)
 else a.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(fill||'none')+'" stroke="'+stroke+'" stroke-width="'+bw+'"/>')
 }
 function text(x,y,value,size=3.4,color=ink,bold=false,max=500,align='left'){
 const s=clean(value),f=Math.min(size,max/Math.max(1,s.length*.58))
 if(doc)doc.text(x,y,s,f,color,bold,max,align)
 else a.push('<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+f+'" font-family="Arial" font-weight="'+(bold?700:400)+'" text-anchor="'+(align==='center'?'middle':align==='end'?'end':'start')+'">'+esc(s)+'</text>')
 }
 rect(25,10,806,574,'#ffffff',ink,.45)
 for(const x of [210,420,630]){rect(x,0,.12,10,ink);rect(x,584,.12,10,ink)}
 for(const y of [149,297,446]){rect(0,y,25,.12,ink);rect(831,y,10,.12,ink)}
 sh.blocks.forEach((b,i)=>{
 const {x,y,w,h,type,label,note,img}=b,col=palette[type],filled=img||note
 if(!doc)a.push('<g data-i="'+i+'">')
 if(!filled&&state.guide||!doc){
 rect(x,y,w,h,filled?'#ffffff':state.guide?col+'0c':'#ffffff',col,.3)
 }
 if(img){
 const fit=metricFit(b),iw=fit?.w??w-2,ih=fit?.h??h-15,ix=x+(w-iw)/2,iy=y+1+(h-15-ih)/2
 if(doc)doc.image(img,ix,iy,iw,ih,b)
 else a.push('<image x="'+ix+'" y="'+iy+'" width="'+iw+'" height="'+ih+'" href="'+esc(img)+'" preserveAspectRatio="xMidYMid meet"/>')
 }else if(note){
 const lines=wrap(note,Math.floor((w-10)/2.4))
 if(lines.length*6>h-18)errors.push(num(i+1))
 lines.slice(0,Math.floor((h-18)/6)).forEach((s,j)=>text(x+4,y+6+j*6,s,3.6,ink,false,w-8))
 }else if(state.guide){
 text(x+4,y+7,types[type].toUpperCase(),3.1,col,true,w-8)
 if(h>=55){
 text(x+w/2,y+h/2-4,label,6.5,col,true,w-10,'center')
 text(x+w/2,y+h/2+3,w+' × '+h+' mm',4.1,muted,false,w-8,'center')
 }
 }
 if(filled||state.guide){
 rect(x,y+h-12,w,.18,col,col,.1)
 rect(x,y+h-12,13,12,col,col,.1)
 text(x+6.5,y+h-4,num(i+1),4.2,'#ffffff',true,10,'center')
 text(x+16,y+h-5,label,3.7,ink,true,w-19)
 text(x+16,y+h-1.5,metricFit(b)?.label||b.scale||'Sem escala',2.6,muted,false,w-19)
 }
 if(!doc){
 if(idx===i){rect(x,y,w,h,null,'#eb752a',1);rect(x+w-6,y+h-6,6,6,'#eb752a','#ffffff',.4)}
 a.push('</g>')
 }
 })
 rect(655,297,176,287,'#ffffff',ink,.5)
 rect(819,297,12,287,'#e2eae6')
 rect(819,297,12,32,green)
 text(825,315,'A1',5,'#ffffff',true,10,'center')
 text(659,311,m.studio||'Escritório',7,ink,true,156)
 text(659,319,m.prefix,3.4,green,true,156)
 function field(x,y,w,h,name,value){
 rect(x,y,w,h,null,ink,.22)
 text(x+3,y+5,name.toUpperCase(),2.75,green,true,w-6)
 const lines=wrap(value||'',Math.max(7,Math.floor((w-6)/2.5)))
 const lim=Math.max(1,Math.floor((h-9)/5))
 if(lines.length>lim)errors.push(name)
 lines.slice(0,lim).forEach((s,i)=>text(x+3,y+11+5*i,s,4,ink,false,w-6))
 }
 field(655,324,164,30,'Projeto',m.project)
 field(655,354,164,40,'Conteúdo da prancha',sh.title)
 field(655,394,82,30,'Proprietário(a)',m.owner)
 field(737,394,82,30,'Autor do projeto',m.author)
 field(655,424,82,30,'Responsável técnico',m.responsible)
 field(737,424,82,30,'RRT / ART',m.reg)
 field(655,454,164,28,'Endereço do imóvel',m.address)
 field(655,482,98,49,'Observações',state.guide?'Diagrama de composição. Medidas dos módulos em milímetros.':'Conferir cotas e escalas antes da emissão.')
 rect(753,482,66,49,null)
 text(756,488,'FOLHA',3,green,true)
 text(786,504,'ARQ',10,ink,true,60,'center')
 text(786,524,num(p+1),16,green,true,55,'center')
 field(655,531,54,17,'Lote (m²)',m.lot);field(709,531,55,17,'Construída (m²)',m.area);field(764,531,55,17,'Gabarito',m.height)
 field(655,548,54,17,'Ocupação (%)',m.occ);field(709,548,55,17,'Permeável (%)',m.permeable);field(764,548,55,17,'Escalas','Indicadas')
 field(655,565,70,19,'Etapa',m.phase);field(725,565,53,19,'Data',m.date);field(778,565,41,19,'Revisão',m.rev)
 text(30,590,'ESTÚDIO 4D    /    '+(state.guide?'GUIA DE DIAGRAMAÇÃO':'ESTUDO PRELIMINAR')+'    /    A1   841 × 594 mm    /    SEM ESCALA DE IMPRESSÃO GARANTIDA',2.9,muted,true)
 if(!doc)$('paper').innerHTML=a.join('')
 return errors
}
async function makePDF(pages){
 const pdf=await PDFDocument.create()
 const fonts=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold].map(name=>pdf.embedFont(name)))
 const c=hex=>rgb(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
 for(const p of pages){
 const pg=pdf.addPage([W*k,H*k]),images=new Map()
 for(const b of state.pages[p].blocks)if(b.img){
 if(b.pdf){
 const source=await PDFDocument.load(b.pdf)
 const obj=await pdf.embedPage(source.getPage(0))
 images.set(b.img,{obj,vector:true})
 }else images.set(b.img,{obj:await (b.img.startsWith('data:image/png')?pdf.embedPng(b.img):pdf.embedJpg(b.img))})
 }
 const errors=render(p,{
 rect(x,y,w,h,fill,stroke,bw){pg.drawRectangle({x:x*k,y:(H-y-h)*k,width:w*k,height:h*k,color:fill?c(fill):undefined,opacity:fill?.length===9?.05:1,borderColor:c(stroke),borderWidth:bw*k})},
 text(x,y,s,f,color,bold,max,align){
 const font=fonts[+bold],size=Math.min(f*k,max*k/Math.max(.01,font.widthOfTextAtSize(s,1))),width=font.widthOfTextAtSize(s,size)
 pg.drawText(s,{x:x*k-(align==='center'?width/2:align==='end'?width:0),y:(H-y)*k,size,font,color:c(color)})
 },
 image(img,x,y,w,h,b){const {obj,vector}=images.get(img),factor=vector&&b.actual?1:Math.min(w*k/obj.width,h*k/obj.height),width=obj.width*factor,height=obj.height*factor
 if(width>w*k+.01||height>h*k+.01)throw Error('ARQ '+num(p+1)+' · '+b.label+' não cabe a 100%. Amplie o módulo ou reduza a margem do PDF de origem.')
 const params={x:(x+w/2)*k-width/2,y:(H-y-h/2)*k-height/2,width,height}
 if(vector)pg.drawPage(obj,params);else pg.drawImage(obj,params)}
 })
 if(errors.length)throw Error('ARQ '+num(p+1)+' · Texto excede o espaço em '+errors.join(', '))
 }
 return pdf.save()
}
function paint(){
 const errors=render(page)
 const n=blocks().filter(b=>b.img||b.note).length
 tell(errors.length?'Texto excedente em '+errors.join(', '):n+' de '+blocks().length+' espaços preenchidos · '+state.meta.prefix+' · '+state.meta.rev,!!errors.length)
}
function sync(){
 $('tabs').replaceChildren()
 state.pages.forEach((s,i)=>{
 const b=document.createElement('button')
 b.textContent='ARQ '+num(i+1)+'  ·  '+['Existente','Proposta','Elétrica','Esgoto','Água fria'][i]
 b.className=page===i?'active':'';b.onclick=()=>{page=i;idx=0;sync()};$('tabs').append(b)
 })
 $('current').textContent=sheet().title;$('title').value=sheet().title
 $('empty').checked=state.guide;$('block').hidden=!active();$('which').textContent=active()?'Módulo '+num(idx+1):'Sem módulos'
 $('swap').replaceChildren()
 if(active()){
 $('scale').disabled=!!metricFit(active());$('actual').disabled=!active().pdf;$('actual').checked=!!active().pdf&&!!active().actual
 for(const key of [...coords,'type','scale','label','note'])$(key).value=key==='scale'&&metricFit(active())?metricFit(active()).label:active()[key]
 blocks().forEach((b,i)=>{if(i!==idx)$('swap').add(new Option(num(i+1)+' · '+b.label,i))})
 }
 paint()
}
for(const [id,label] of Object.entries(fields)){
 const l=document.createElement('label');l.textContent=label
 const input=document.createElement('input');input.id='m_'+id;input.maxLength=90;l.append(input);$('panel').append(l)
}
$('meta').onclick=()=>{for(const key in fields)$('m_'+key).value=state.meta[key]||'';$('metadata').showModal()}
$('done').onclick=()=>{
 backup()
 for(const key in fields)state.meta[key]=$('m_'+key).value.trim()
 state.meta.prefix=safe(state.meta.prefix);state.meta.rev=safe(state.meta.rev||'R00')
 $('metadata').close();sync()
}
types.forEach((t,i)=>$('type').add(new Option(t,i)))
coords.forEach((key,i)=>{
 const l=document.createElement('label');l.textContent=['X · mm','Y · mm','Largura · mm','Altura · mm'][i]
 const input=document.createElement('input');input.id=key;input.type='number';input.step=5;l.append(input);$('coords').append(l)
 input.onchange=()=>{
 const next={...active(),[key]:Math.round(+input.value/5)*5}
 if(!valid(next,blocks().filter(o=>o!==active()))){sync();tell('Sem espaço nessa posição. Reserve 5 mm entre módulos.',true);return}
 backup();blocks()[idx]=next;sync()
 }
})
$('title').onchange=()=>{backup();sheet().title=$('title').value;sync()}
$('empty').onchange=()=>{state.guide=$('empty').checked;paint()}
for(const key of ['type','label','scale','note'])$(key).onchange=()=>{
 backup();active()[key]=key==='type'?+$(key).value:$(key).value
 if(key==='note'&&active().note){delete active().metric;delete active().img;delete active().pdf;delete active().generated}
 sync()
}

$('actual').onchange=()=>{backup();active().actual=$('actual').checked;paint();tell('A prévia é proporcional. O tamanho original será conferido ao gerar o PDF.')}
async function importView(file){
 if(!file||!active())return
 const b=active()
 try{
 let img,pdf
 if(/\.pdf$/i.test(file.name)){
 tell('Lendo vista em PDF…')
 const bytes=new Uint8Array(await file.arrayBuffer())
 const doc=await getDocument({data:bytes.slice(),isEvalSupported:false,useSystemFonts:true}).promise
 try{
 const n=doc.numPages===1?1:Number(prompt('Qual página inserir? 1 a '+doc.numPages,'1'))
 if(!Number.isInteger(n)||n<1||n>doc.numPages)return tell('Página não selecionada.')
 const pg=await doc.getPage(n),vp=pg.getViewport({scale:1})
 const scale=1800/Math.max(vp.width,vp.height),viewport=pg.getViewport({scale})
 const cv=document.createElement('canvas');cv.width=viewport.width;cv.height=viewport.height
 await pg.render({canvasContext:cv.getContext('2d'),viewport}).promise
 img=cv.toDataURL('image/png')
 if(!pg.rotate){
 const src=await PDFDocument.load(bytes),piece=await PDFDocument.create()
 const [part]=await piece.copyPages(src,[n-1]);piece.addPage(part)
 pdf=await piece.saveAsBase64()
 }
 }finally{await doc.destroy()}
 }else{
 img=await new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=fail;r.readAsDataURL(file)})
 if(!/^data:image\/(png|jpeg);base64,/.test(img))throw Error()
 }
 backup();delete b.generated;delete b.metric;b.img=img;b.actual=false;b.pdf=pdf;b.note='';sync()
 tell(pdf?'PDF incorporado · confira a escala antes de emitir.':'Imagem inserida proporcionalmente.')
 }catch(err){console.error(err);tell('Falha ao inserir. Use PDF sem senha, JPG ou PNG.',true)}
}
$('pic').onchange=e=>{importView(e.target.files[0]);e.target.value=''}
$('paper').ondragover=e=>e.preventDefault()
$('paper').ondrop=e=>{
 e.preventDefault();const g=e.target.closest('[data-i]')
 if(!g)return tell('Solte o arquivo sobre um módulo.',true)
 idx=Number(g.dataset.i);sync();importView(e.dataTransfer.files[0])
}
$('clear').onclick=()=>{backup();active().note='';delete active().img;delete active().pdf;delete active().generated;delete active().metric;sync()}
$('remove').onclick=()=>{backup();blocks().splice(idx,1);idx=0;sync()}
$('reset').onclick=()=>{backup();state.pages[page]=templates()[page];idx=0;sync()}
$('undo').onclick=()=>{if(history.length){({state,page,idx}=history.pop());sync()}}
$('exchange').onclick=()=>{
 const other=blocks()[+$('swap').value];if(!other)return
 backup();for(const key of ['type','label','scale','note','img','pdf','actual','generated','metric','slot'])[active()[key],other[key]]=[other[key],active()[key]]
 sync()
}
$('add').onclick=()=>{
 for(const [w,h] of [[130,70],[75,40],[45,30]])for(let y=15;y<=580-h;y+=5)for(let x=30;x<=825-w;x+=5){
 const b={x,y,w,h,label:'Novo módulo',type:0,note:'',scale:''}
 if(valid(b,blocks())){backup();idx=blocks().push(b)-1;sync();return}
 }
 tell('Reduza ou remova um módulo para abrir espaço.',true)
}
const svg=$('paper')
function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
svg.onpointerdown=e=>{
 const g=e.target.closest('[data-i]');if(!g)return
 idx=+g.dataset.i
 const p=point(e),b=active()
 drag={p,original:{...b},resize:p.x>b.x+b.w-9&&p.y>b.y+b.h-9}
 svg.setPointerCapture(e.pointerId);sync()
}
svg.onpointermove=e=>{
 if(!drag)return
 const p=point(e),b={...drag.original},[a,c]=drag.resize?['w','h']:['x','y']
 b[a]+=Math.round((p.x-drag.p.x)/5)*5;b[c]+=Math.round((p.y-drag.p.y)/5)*5
 if(!valid(b,blocks().filter(o=>o!==active())))return tell('Área ocupada ou fora da margem. Use Trocar para inverter as posições.',true)
 if(!drag.saved){backup();drag.saved=true}
 blocks()[idx]=b;paint()
}
svg.onpointercancel=svg.onpointerup=()=>{drag=null;sync()}
for(const id of ['minus','plus'])$(id).onclick=()=>{zoom=Math.max(1,Math.min(4,zoom+(id==='plus'?.5:-.5)));svg.style.width=zoom*100+'%'}
function download(data,name,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
const json=()=>JSON.stringify(state,null,2)
$('save').onclick=()=>download(json(),safe(state.meta.prefix)+'_Diagrama_'+safe(state.meta.rev)+'.json','application/json')
$('read').onchange=async e=>{
 try{
 const q=JSON.parse(await e.target.files[0].text())
 if(!Array.isArray(q.pages)||q.pages.length!==5||typeof q.guide!=='boolean'||!q.meta||!['prefix','rev'].every(k=>typeof q.meta[k]==='string')||!q.pages.every(s=>typeof s.title==='string'&&Array.isArray(s.blocks)&&s.blocks.every(b=>valid(b,s.blocks)&&Number.isInteger(b.type)&&types[b.type]&&['label','note','scale'].every(k=>typeof b[k]==='string')&&(!b.img||/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(b.img)))))throw Error()
 backup();state=q;page=idx=0;sync()
 }catch{tell('Modelo inválido ou módulos sobrepostos.',true)}finally{e.target.value=''}
}
for(const key of ['pdf','single','zip'])$(key).onclick=async()=>{
 const code=safe(state.meta.prefix),rev=safe(state.meta.rev),name=s=>code+'_'+s+'_'+rev,all=[0,1,2,3,4]
 const part=i=>name('ARQ_'+num(i+1))+'.pdf',full=name('Pranchas_ARQ_01a05')+'.pdf'
 try{
 document.body.inert=true;tell('Preparando arquivos…')
 if(key==='single')download(await makePDF([page]),part(page),'application/pdf')
 else if(key==='pdf')download(await makePDF(all),full,'application/pdf')
 else{
 const files={},base='Entrega_'+rev+'/',paper=base+'01_Pranchas_PDF/'
 const dirs=['02_Memorial_Descritivo','03_Orcamento','04_Relatorio_Fotografico','05_Apresentacao','06_Modelo_Revit','07_Documentos_Assinaturas','_Arquivos_editaveis']
 for(const d of dirs)files[base+d+'/']=new Uint8Array()
 files[paper+full]=await makePDF(all)
 for(const p of all)files[paper+part(p)]=await makePDF([p])
 files[base+'_Arquivos_editaveis/'+name('Diagrama')+'.json']=strToU8(json())
 const status=state.pages.map((s,i)=>'## ARQ '+num(i+1)+' — '+s.title+'\n'+s.blocks.map(b=>'- ['+(b.img||b.note?'x':' ')+'] '+b.label+' · '+[b.x,b.y,b.w,b.h].join(' / ')+' mm').join('\n')).join('\n\n')
 files[base+'LEIA-ME - Entrega '+rev+'.md']=strToU8('# '+code+' · '+rev+'\n\nEstudo de montagem. Guia de módulos '+(state.guide?'ligado':'desligado')+'. Itens marcados têm conteúdo, sem validação técnica. Coordenadas X / Y / largura / altura em mm.\n\n'+status+'\n\n## Complementos manuais\n'+dirs.slice(0,6).map(d=>'- [ ] '+d).join('\n')+'\n- [ ] Conferir revisões por documento, carimbo, cotas, aprovação e assinaturas antes do envio.')
 download(zipSync(files,{level:1}),'Entrega_'+code+'_'+rev+'.zip','application/zip')
 }
 tell('Arquivo gerado. Confira as folhas antes da entrega.')
 }catch(e){tell(e.message,true)}finally{document.body.inert=false}
}
sync()

connectIFC({state:()=>state,active,backup,sync,choose:p=>{page=p;idx=0;sync()}})
