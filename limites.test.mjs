import {test} from 'node:test'
import assert from 'node:assert/strict'
import {limites,contem,ajustar,completo,inverter} from './limites.mjs'
const box={min:{x:-5,y:0,z:-3},max:{x:5,y:4,z:3}}
test('seis planos e sentido local dos eixos',()=>{
 const b=limites(box,{X:[100,700],Y:[250,600],Z:[250,750]})
 assert.deepEqual(b.min,{x:-4,y:1,z:-0.6000000000000001})
 assert.deepEqual(b.max,{x:2,y:3,z:1.5})
 assert.ok(contem(b,{x:-4,y:3,z:1.5}))
 for(const [k,values] of Object.entries({x:[-4.1,2.1],y:[.9,3.1],z:[-.7,1.6]}))
  for(const v of values)assert.ok(!contem(b,{x:0,y:2,z:0,[k]:v}))
})
test('inversão conserva posição do plano e evita ambiguidade',()=>{
 assert.deepEqual(inverter([0,420]),[420,1000])
 assert.deepEqual(inverter([420,1000]),[0,420])
 assert.equal(inverter([300,600]),null)
 assert.equal(inverter([0,1000]),null)
})
test('limites nunca cruzam',()=>{
 assert.deepEqual(ajustar([100,500],0,990),[499,500])
 assert.deepEqual(ajustar([100,500],1,0),[100,101])
})
test('sem recorte mantém faces nos extremos',()=>{
 assert.ok(contem(null,box.min))
 assert.ok(contem(limites(box,completo()),box.max))
})
