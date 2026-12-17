import {test} from 'node:test'
import assert from 'node:assert/strict'
import {indexar,pesquisar,agrupar,aplicar} from './arvore.mjs'
const pecas=[0,1,2].map(i=>({source:i%2,ifcFile:'Modelo.ifc',item:i%2+'-'+i,place:'Térreo',ifcClass:'IFCWALL',ifcName:'Divisória',dados:{tipo:'Bloco '+i,expressID:i},guid:'XYZ'+i}))
const lista=indexar([...pecas,pecas[0]],new Map([[0,'Arquitetura'],[1,'Estrutura']]))
test('identidade por elemento mesmo com várias malhas e nomes iguais',()=>{
 assert.equal(lista.length,3)
 assert.equal(agrupar(lista,1).length,2)
 assert.equal(agrupar(lista,0)[0].itens.length,2)
 assert.equal(agrupar(lista,2).length,1)
 assert.equal(agrupar(lista,4).length,3)
})
test('busca cruza disciplina, pavimento, nome, tipo e identificadores',()=>{
 assert.equal(pesquisar(lista,'terreo ESTRUTURA divisoria').length,1)
 assert.equal(pesquisar(lista,'xyz1 #1')[0].id,'1-1')
 assert.equal(pesquisar(lista,'Arquitetura xyz1').length,0)
})
test('ações por grupo, seleção vazia e restauração parcial',()=>{
 const h=new Set()
 aplicar(h,lista,pesquisar(lista,'estrutura'),'ocultar')
 assert.deepEqual([...h],['1-1'])
 aplicar(h,lista,[],'isolar')
 assert.equal(h.size,1)
 aplicar(h,lista,pesquisar(lista,'xyz1'),'isolar')
 assert.deepEqual([...h],['0-0','0-2'])
 aplicar(h,lista,pesquisar(lista,'xyz2'),'mostrar')
 assert.deepEqual([...h],['0-0'])
})
test('tipo A não corresponde a Sem tipo ou Tipo B com Arquitetura',()=>{
 const lista=indexar(['Tipo A',null,'Tipo B'].map((tipo,i)=>({...pecas[i],dados:{tipo}})),new Map([[0,'Arquitetura'],[1,'Arquitetura']]))
 assert.equal(pesquisar(lista,'arquitetura tipo A').length,1)
 assert.equal(pesquisar(lista,'arquitetura "tipo a"').length,1)
})
