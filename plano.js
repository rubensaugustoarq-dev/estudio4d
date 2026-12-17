// Cópia portátil do cronograma. Funciona também na versão já compilada.
;(() => {
  function validar(p, nomes) {
    if (p?.formato !== 'estudio4d-plano' || p.versao !== 1 ||
        typeof p.vinculado !== 'boolean' || !Array.isArray(p.etapas) ||
        p.etapas.length !== nomes.length || !nomes.length)
      throw Error('Formato ou versão incompatível.')
    const data = p.inicio
    if (typeof data !== 'string' || !/^[1-9]\d{3}-\d\d-\d\d$/.test(data) ||
        !Number.isFinite(Date.parse(data)) || new Date(data).toISOString().slice(0,10) !== data)
      throw Error('Confira a data de início.')
    p.etapas.forEach((e,i) => {
      if (e?.nome !== nomes[i]) throw Error('As etapas não correspondem ao modelo aberto.')
      if (!Number.isInteger(e.dias) || e.dias < 1 || e.dias > 3650)
        throw Error('Confira os dias de ' + e.nome + '.')
      if (e.custo !== null && (typeof e.custo !== 'string' ||
          !/^\d{1,13}(\.\d{1,2})?$/.test(e.custo)))
        throw Error('Confira o custo de ' + e.nome + ' (até duas casas decimais).')
    })
    return p
  }

  function instalar(doc) {
    const id = k => doc.getElementById(k)
    const dialog = id('planning')
    if (!dialog) return
    const linhas = [...id('tasks').children].map(row => {
      const [dias,custo] = row.querySelectorAll('input')
      return {nome:row.querySelector('b').textContent,dias,custo}
    })
    const nomes = linhas.map(r=>r.nome)
    const data = id('firstDay'), vinculo = id('timed')
    dialog.insertAdjacentHTML('beforeend',
      '<div class="line"><button type="button" id="salvar5d">Salvar plano 5D</button>' +
      '<button type="button" id="abrir5d">Carregar plano 5D</button>' +
      '<input hidden id="arquivo5d" type="file" accept=".json,application/json"></div>' +
      '<p id="aviso5d" role="status">A cópia inclui prazos, custos e vínculo com o vídeo. Guarde o modelo separadamente.</p>')
    const aviso = texto => id('aviso5d').textContent = texto
    const arquivo = id('arquivo5d')
    id('salvar5d').onclick = () => {
      if (!dialog.querySelectorAll('input:invalid').length) {
        try {
          const plano = validar({
            formato:'estudio4d-plano',versao:1,inicio:data.value,vinculado:vinculo.checked,
            etapas:linhas.map(r=>({nome:r.nome,dias:Number(r.dias.value),custo:r.custo.value || null}))
          },nomes)
          const link = doc.createElement('a')
          const url = URL.createObjectURL(new Blob([JSON.stringify(plano,null,2)],{type:'application/json'}))
          link.href = url
          link.download = 'Plano-5D-' + plano.inicio + '.json'
          link.click()
          setTimeout(()=>URL.revokeObjectURL(url),30000)
          aviso('Download solicitado. Guarde o JSON com os arquivos da obra.')
        } catch (err) { aviso(err.message) }
      } else dialog.querySelector('input:invalid').reportValidity()
    }
    id('abrir5d').onclick = () => arquivo.click()
    arquivo.oninput = event => event.stopPropagation()
    arquivo.onchange = async event => {
      event.stopPropagation()
      const file = arquivo.files[0]
      arquivo.value = ''
      if (!file) return
      try {
        if (file.size > 65536) throw Error('Arquivo muito grande para um plano 5D.')
        const plano = validar(JSON.parse(await file.text()),nomes)
        if (!dialog.open || !confirm('Substituir o cronograma atual pelo plano de ' +
          plano.inicio.split('-').reverse().join('/') + ' com ' +
          plano.etapas.reduce((n,e)=>n+e.dias,0) + ' dias? Os custos atuais serão substituídos.')) return
        data.value = plano.inicio
        vinculo.checked = plano.vinculado
        linhas.forEach((r,i) => {
          r.dias.value = plano.etapas[i].dias
          r.custo.value = plano.etapas[i].custo ?? ''
        })
        data.dispatchEvent(new Event('input',{bubbles:true}))
        data.dispatchEvent(new Event('change',{bubbles:true}))
        aviso('Plano carregado. Confira o total e as datas antes de concluir.')
      } catch (err) { aviso(err instanceof SyntaxError ? 'Arquivo JSON inválido.' : err.message) }
    }
  }
  if (typeof module !== 'undefined') module.exports = {validar,instalar}
  if (typeof document !== 'undefined') instalar(document)
})()
