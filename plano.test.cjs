const {test} = require('node:test')
const assert = require('node:assert/strict')
const {validar,instalar} = require('./plano.js')
const nomes = ['Base','Estrutura','Paredes','Esquadrias','Cobertura','Acabamento']
const exemplo = () => ({formato:'estudio4d-plano',versao:1,inicio:'2028-02-29',vinculado:true,
  etapas:nomes.map((nome,i)=>({nome,dias:i+1,custo:[null,'0','150.25'][i]??(i?'20':null)}))})
test('preserva valores pendentes, zero e centavos',()=>{
  const p = exemplo()
  assert.deepEqual(validar(JSON.parse(JSON.stringify(p)),nomes),p)
})
for (const [nome,mudar] of Object.entries({
  data:p=>p.inicio='2027-02-29',versao:p=>p.versao=2,ordem:p=>p.etapas.reverse(),
  parcial:p=>p.etapas.pop(),negativo:p=>p.etapas[0].custo='-1',
  fracao:p=>p.etapas[1].dias=1.2,limite:p=>p.etapas[0].dias=3651,
  custo:p=>p.etapas[2].custo='0.001',vinculo:p=>p.vinculado='false'
})) test('recusa '+nome,()=>{const p=exemplo();mudar(p);assert.throws(()=>validar(p,nomes))})
test('cancelamento e erro preservam dados, confirmação dispara recálculo e salvamento',async t=>{
  const eventos=[]
  const campos=nomes.map(()=>[{value:'5'},{value:'80'}])
  const ui={planning:{open:true,insertAdjacentHTML(){}},firstDay:{value:'2026-01-01',dispatchEvent:e=>eventos.push(e.type)},
    tasks:{children:nomes.map((textContent,i)=>({querySelectorAll:()=>campos[i],querySelector:()=>({textContent})}))},
    timed:{},arquivo5d:{},salvar5d:{},abrir5d:{},aviso5d:{}}
  instalar({getElementById:k=>ui[k]})
  t.after(()=>{delete global.confirm})
  async function abrir(texto,ok){
    global.confirm=()=>ok
    ui.arquivo5d.files=[{size:texto.length,text:async()=>texto}]
    await ui.arquivo5d.onchange({stopPropagation(){}})
  }
  const json=JSON.stringify(exemplo())
  await abrir(json,false)
  await abrir('{',true)
  assert.equal(ui.firstDay.value,'2026-01-01')
  assert.equal(campos[0][1].value,'80')
  assert.deepEqual(eventos,[])
  await abrir(json,true)
  assert.equal(ui.timed.checked,true)
  assert.equal(campos[0][1].value,'')
  assert.equal(campos[1][1].value,'0')
  assert.equal(campos[2][1].value,'150.25')
  assert.deepEqual(eventos,['input','change'])
})
test('download contém plano reutilizável e sem geometria',async t=>{
  const p=exemplo()
  const link={click(){this.clicked=true}}
  const ui={planning:{insertAdjacentHTML(){},querySelectorAll:()=>[]},firstDay:{value:p.inicio},
    tasks:{children:p.etapas.map(e=>({querySelectorAll:()=>[{value:String(e.dias)},{value:e.custo??''}],querySelector:()=>({textContent:e.nome})}))},
    timed:{checked:true},arquivo5d:{},salvar5d:{},abrir5d:{},aviso5d:{}}
  instalar({getElementById:k=>ui[k],createElement:()=>link})
  t.mock.method(global,'setTimeout',()=>{})
  ui.salvar5d.onclick()
  assert.ok(link.clicked)
  assert.equal(link.download,'Plano-5D-2028-02-29.json')
  const arquivo=require('node:buffer').resolveObjectURL(link.href)
  assert.deepEqual(validar(JSON.parse(await arquivo.text()),nomes),p)
  URL.revokeObjectURL(link.href)
})
