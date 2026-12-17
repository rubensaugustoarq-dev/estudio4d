import test from 'node:test'
import assert from 'node:assert/strict'
import {extrair,converter,resumir,detalhesCSV,resumoCSV} from './qto.mjs'
const area={tipo:'AREAUNIT',nome:'SQUARE_METRE',prefixo:'',si:true}
const q={id:51,nome:'NetArea',chave:'AreaValue',raw:2.5}
const p=(item,qtos)=>({item,source:0,ifcClass:'IFCWALL',ifcFile:'A.ifc',ifcName:'=1+2',guid:'abc',
 dados:{expressID:item,unidades:[area],materiais:['Tinta','Bloco','Tinta'],instancia:[{nome:'Qto',qtos}]}})
test('conta peças sem repetir malhas, campos referenciados e materiais',()=>{
 const a=p(1,[q,q]),lista=extrair([a,a,p(2,[])])
 const [r]=resumir(lista,'material')
 assert.equal(r.grupo,'Bloco + Tinta')
 assert.equal(r.qtd,2);assert.equal(r.pendentes,1)
 assert.equal([...r.somas.values()][0].total,2.5)
})
test('mantém áreas bruta e líquida separadas e aceita zero',()=>{
 const [r]=resumir(extrair([p(1,[q,{...q,id:52,nome:'GrossArea',raw:0}])]),'classe')
 assert.deepEqual([...r.somas.values()].map(x=>x.total),[2.5,0])
 assert.equal(r.pendentes,0)
})
test('converte prefixos elevados ao quadrado e ao cubo, prioriza unidade explícita',()=>{
 assert.equal(converter({...q,raw:2000000,unidade:{...area,prefixo:'MILLI'}},[area]).n,2)
 assert.equal(converter({raw:1000000,chave:'VolumeValue'},[{tipo:'VOLUMEUNIT',nome:'CUBIC_METRE',prefixo:'CENTI',si:true}]).n,1)
 assert.equal(converter({raw:130,chave:'LengthValue'},[{tipo:'LENGTHUNIT',nome:'METRE',prefixo:'CENTI',si:true}]).n,1.3)
})
test('recusa unidades desconhecidas, ambíguas ou de dimensão errada',()=>{
 for(const u of [[],[area,area],[{...area,si:false}],[{...area,tipo:'LENGTHUNIT'}]])assert.ok(converter(q,u).erro)
})
test('campos concorrentes não entram nas somas',()=>{
 const [r]=resumir(extrair([p(1,[q,{...q,id:52}])]),'classe')
 assert.equal(r.somas.size,0);assert.equal(r.pendentes,1)
})
test('CSV preserva vínculo e neutraliza fórmulas',()=>{
 const lista=extrair([p(12,[q])]),s=detalhesCSV(lista)
 assert.ok(s.includes('"abc"')&&s.includes("'=1+2")&&s.includes('SQUARE_METRE'))
 assert.ok(resumoCSV(resumir(lista,'classe'),'classe').includes('2,5;"m²"'))
})
