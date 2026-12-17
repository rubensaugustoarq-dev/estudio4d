import {zipSync,strToU8} from 'fflate'
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import {bcfXML} from './ocorrencias.mjs'

export function pacote(lista,minimo){
 const files={'bcf.version':strToU8('<Version VersionId="2.1"><DetailedVersion>2.1</DetailedVersion></Version>')}
 for(const q of lista){
   const {markup,view}=bcfXML(q,q.camera,minimo)
   const base=q.registro.id+'/'
   files[base+'markup.bcf']=strToU8(markup)
   files[base+'viewpoint.bcfv']=strToU8(view)
   if(q.foto)files[base+'snapshot.png']=[q.foto,{level:0}]
 }
 return zipSync(files)
}
export async function relatorio(lista,minimo){
 const doc=await PDFDocument.create()
 const normal=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold)
 const azul=rgb(.04,.18,.3),cinza=rgb(.25,.31,.38),verde=rgb(.02,.42,.39)
 const data=new Date().toLocaleDateString('pt-BR')
 const texto=s=>String(s??'').replace(/\s+/g,' ').replace(/[^\x20-\x7e\xa0-\xff]/g,'?')
 let pag,y
 function folha(numero){
   pag=doc.addPage([595,842])
   pag.drawRectangle({x:0,y:758,width:595,height:84,color:azul})
   pag.drawText('ESTÚDIO 4D   /   REVISÃO BIM     '+data,{x:40,y:812,size:10,font:bold,color:rgb(.7,.9,.91)})
   pag.drawText('Interferência '+numero+' de '+lista.length,{x:40,y:777,size:22,font:bold,color:rgb(1,1,1)})
   pag.drawText('Triagem geométrica. Confirme cada ocorrência com os projetistas.',{x:40,y:27,size:9,font:normal,color:cinza})
   pag.drawText(String(doc.getPageCount()),{x:530,y:27,size:9,font:bold,color:azul})
   y=728
 }
 for(const q of lista){
   folha(q.num)
   const o=q.registro
   function escrever(s,tamanho=11,forte=false,cor=azul){
     const font=forte?bold:normal
     let linha=''
     function emitir(){
       if(y<55)folha(q.num)
       pag.drawText(linha,{x:40,y,size:tamanho,font,color:cor});y-=tamanho+5;linha=''
     }
     for(const c of texto(s)){
       if(font.widthOfTextAtSize(linha+c,tamanho)>510)emitir()
       linha+=c
     }
     emitir()
   }
   escrever(o.estado+'   /   Gravidade: '+o.grau,14,true,verde)
   escrever('Responsável: '+(o.responsavel||'Não atribuído'))
   y-=8
   for(const [letra,a] of [['A',q.a],['B',q.b]]){
     escrever(letra+'   '+a.name,11,true)
     escrever('GlobalId: '+(a.guid||'Não informado')+'   /   '+(a.place||'Sem pavimento'),10,false,cinza)
     y-=7
   }
   escrever('Sobreposição mínima das caixas: '+q.mm.toLocaleString('pt-BR')+' mm   /   Filtro: '+minimo+' mm',10,true)
   escrever('Essa medida não representa a profundidade da colisão.',10,false,cinza)
   y-=10
   escrever('Observações',11,true,verde)
   escrever(o.nota||'Sem observações.')
   y-=10
   if(q.foto){
     const img=await doc.embedPng(q.foto),dim=img.scaleToFit(515,285)
     if(y-dim.height<52)folha(q.num)
     pag.drawImage(img,{x:40,y:y-dim.height,...dim})
   }else escrever('Sem captura associada.',10,false,cinza)
 }
 return doc.save()
}
