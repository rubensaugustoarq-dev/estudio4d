import test from 'node:test'
import assert from 'node:assert/strict'
import {chave,filtro,par,bcfXML,csv} from './ocorrencias.mjs'
const a={name:'=A;"B"',item:'0-3',guid:'0000000000000000000001',source:0,ifcClass:'IFCWALL'}
const b={...a,item:'1-4',guid:'0000000000000000000002',source:1}
const q={a,b,num:1,mm:2.5,registro:{id:'4af570ae-2fbe-429b-a2ba-17447df8b56d',vista:'78210f55-ff43-4a91-93e8-83b6acb859ff',data:'2026-12-17T18:00:00Z',grau:'Alta',estado:'Em análise',nota:'A < B & C',responsavel:'Equipe'}}
test('matriz simétrica, exclui internos e arquivos fora do par',()=>{
 const r=filtro(new Set([par(1,0)]),10,2)
 assert.ok(r.permite(a,b)&&r.permite(b,a))
 assert.ok(!r.permite(a,a)&&!r.permite(a,{source:3}))
 assert.equal(r.mm({x:.02,y:.1,z:.4}),10)
 assert.throws(()=>filtro(new Set(),-1,2))
})
test('mesma ocorrência independe da ordem A e B',()=>{
 assert.equal(chave(q),chave({a:b,b:a}))
 assert.notEqual(chave(q),chave({a,b:{...b,item:'2-4'}}))
})
test('CSV protege fórmulas, aspas e casas decimais',()=>{
 const c=csv([q],1)
 assert.ok(c.includes("'=A;")&&c.includes('2,5')&&c.includes('""B""'))
})
test('BCF seleciona dois GUIDs, escapa XML e converte eixos',()=>{
 const p={x:1,y:2,z:3}
 const {markup,view}=bcfXML(q,{pos:p,dir:p,up:p,fov:40},0)
 assert.ok(markup.includes('A &lt; B &amp; C')&&!markup.includes('Snapshot'))
 assert.equal(view.match(/IfcGuid=/g).length,2)
 assert.ok(view.includes('<Y>-3</Y><Z>2</Z>')&&view.includes('<FieldOfView>45</FieldOfView>'))
})
