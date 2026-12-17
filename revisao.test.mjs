import test from 'node:test'
import assert from 'node:assert/strict'
import {comparar,relatorio} from './revisao.mjs'
function mesh(id,x=0,item=id,idx=[0,1,2]){
 return {guid:String(id).padStart(22,'0'),item,ifcClass:'IFCWALL',ifcName:'Parede',place:'Térreo',
 matrix:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,0,0,1]},
 geometry:{attributes:{position:{count:3,getX:i=>+(i===1),getY:i=>+(i===2),getZ:()=>0}},
 index:{count:idx.length,getX:i=>idx[i]}}}
}
test('ordem de triângulos, malhas e expressID não altera o resultado',()=>{
 const [r]=comparar([mesh(1),mesh(1,2)],[mesh(1,2,78),mesh(1,0,78,[2,1,0])])
 assert.equal(r.estado,'Preservado')
})
test('geometria, classe, nome e pavimento',()=>{
 const [r]=comparar([mesh(1)],[{...mesh(1,.003),ifcClass:'IFCSLAB',ifcName:'A',place:'B'}])
 assert.equal(r.motivo,'Classe, Nome, Pavimento, Geometria ou posição')
 assert.equal(r.estado,'Modificado')
})
test('referência anterior removida e peça nova',()=>{
 const old=mesh(1), rows=comparar([old],[mesh(2)])
 assert.deepEqual(rows.map(r=>r.estado),['Adicionado','Removido'])
 assert.equal(rows[1].elemento.m,old)
})
test('IDs repetidos ou inválidos não geram adições ou remoções falsas',()=>{
 const rows=comparar([mesh(1),mesh(1,2,55)],[mesh(1),{...mesh(2),guid:null}])
 assert.equal(rows.length,4)
 assert.ok(rows.every(r=>r.estado==='Indeterminado'))
})
test('CSV protege fórmulas e aspas',()=>{
 const csv=relatorio(comparar([],[{...mesh(1),ifcName:'=A;"B"'}]))
 assert.ok(csv.includes(`"'=A;""B"""`))
})
