import test from 'node:test'
import assert from 'node:assert/strict'
import {vinculos,preparar,validarProjeto} from './projeto.mjs'
const p=(id,step=1,item=id)=>({guid:String(id).padStart(22,'0'),step,item,ifcClass:'IFCWALL'})
const rows=vinculos([p(1,3),p(2,0)])
const projeto=()=>({formato:'estudio4d',versao:1,modelos:['A.ifc'],A:[0,1,10,0,0,0],B:[1,1,10,0,0,0],
 plan5:{date:'2026-12-17',active:true,values:Array.from({length:6},()=>['1','0'])},
 light:'day',route:'orbit',seconds:12,finished:false,elementos:structuredClone(rows)})
test('revisão com peças novas, reordenadas e etapa zero',()=>{
 const parts=[p(2),p(3,5),p(1)]
 assert.deepEqual(preparar(parts,rows),{steps:[0,5,3],coincidem:2,ausentes:0,mantidas:1})
 assert.equal(parts[0].step,1)
})
test('não confunde classes nem GlobalIds duplicados entre modelos',()=>{
 const parts=[p(1,2,'0-1'),p(1,1,'1-1'),{...p(2),ifcClass:'IFCDOOR'}]
 assert.equal(preparar(parts,rows).coincidem,0)
})
test('malhas do mesmo item, etapas conflitantes e GUID ausente',()=>{
 assert.equal(vinculos([p(1),p(1)]).length,1)
 assert.deepEqual(vinculos([p(1),p(1,3),{guid:'x'},{}]),[])
 assert.deepEqual(preparar([p(1),p(1)],rows).steps,[3,3])
})
test('cópia portátil e dados inválidos',()=>{
 assert.deepEqual(validarProjeto(JSON.parse(JSON.stringify(projeto()))),projeto())
 for(const alterar of [a=>a.A[2]=0,a=>a.plan5.date='2026-02-29',a=>a.versao=2,
 a=>a.elementos.push(rows[0]),a=>a.elementos[0][2]=7,a=>a.plan5.values[0][1]='-5',
 a=>a.route='erro',a=>a.seconds=100]){
   const a=projeto();alterar(a);assert.throws(()=>validarProjeto(a))
 }
})
