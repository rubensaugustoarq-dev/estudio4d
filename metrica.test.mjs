import test from 'node:test'
import assert from 'node:assert/strict'
import {deslocamento,superficie,formatar} from './metrica.mjs'
const p=(x,y,z=0)=>({x:2*x+10,y:2*z+3,z:-2*y+7})
const medir=ps=>superficie(ps.map(a=>p(...a)),2)
test('retira escala e translação e devolve Z vertical',()=>{
 assert.deepEqual(deslocamento(p(1,1,5),p(4,-3,-7),2),{x:3,y:-4,z:-12,horizontal:5,vertical:12,total:13})
 assert.throws(()=>deslocamento(p(0,0),p(1,1),0))
})
test('área plana côncava nos dois sentidos',()=>{
 const q=[[0,0],[3,0],[3,1],[1,1],[1,2],[0,2]]
 for(const lista of [q,[...q].reverse()]){
   const r=medir(lista)
   assert.ok(Math.abs(r.area-4)<1e-9)
   assert.equal(r.perimetro,10)
 }
})
test('área inclinada e parede vertical',()=>{
 assert.ok(Math.abs(medir([[0,0],[2,0],[2,3,4],[0,3,4]]).area-10)<1e-9)
 assert.ok(Math.abs(medir([[0,0],[2,0],[2,0,3],[0,0,3]]).area-6)<1e-9)
})
test('recusa contornos degenerados, cruzados ou fora de plano',()=>{
 for(const q of [[[0,0],[1,1],[2,2]],[[0,0],[1,1],[1,0],[0,1]],[[0,0],[1,0],[1,1,.01],[0,1]],[[0,0],[1,0],[1,0],[1,1]]])
  assert.throws(()=>medir(q))
})
test('conversão de comprimento e área em português',()=>{
 assert.equal(formatar(1.25,'m'),'1,25 m')
 assert.equal(formatar(.5,'mm'),'500 mm')
 assert.equal(formatar(.5,'cm',true),'5.000 cm²')
 assert.equal(formatar(1,'mm',true),'1.000.000 mm²')
})
