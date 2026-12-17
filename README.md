# Estúdio 4D

Abre modelos IFC direto no navegador: visualização 3D, sequência ilustrativa da obra, revisão de interferências, planejamento 5D e pranchas.

**Privacidade:** este repositório tem só o programa. Os IFCs são lidos no seu computador e não são enviados para lugar nenhum.

## Usar
1. Abra o site no Chrome ou Edge.
2. Para usar como aplicativo, clique em **Instalar** na barra de endereço. Depois da primeira abertura, funciona sem internet.
3. Clique em **Abrir pasta** e escolha a pasta dos IFCs, ou arraste a pasta para a tela. Os IFCs de subpastas também entram. Se houver modelos em mais de uma pasta, o aplicativo pergunta qual abrir.
4. A tela inicial mostra os oito últimos modelos abertos. Clique em um para reabrir. A lista fica só no seu navegador.
5. Em projeto pesado, troque **Realista** por **Sketch (leve)** no topo. Etapas, prazos e custos são salvos sozinhos no navegador.

A verificação de interferências é uma triagem geométrica. Confirme cada ocorrência com o projetista.

## Cópia do planejamento 5D
Em Planejamento 5D, use **Salvar plano 5D** para baixar o JSON. Em outro computador ou revisão, abra o modelo, escolha **Carregar plano 5D** e confirme a troca. O arquivo contém início, dias e custos das seis etapas e vínculo com a reprodução. Não inclui geometria, câmera nem atribuições de peças. Guarde a cópia junto ao projeto, fora do repositório.

## Projeto IFC portátil (.e4d)
Após compilar esta versão, abra os IFCs, entre em **Modelo 4D** e clique em **Salvar .e4d**. Guarde o arquivo junto com os IFCs. Para transferir os ajustes, abra a revisão de destino e use **Aplicar .e4d**. Confira a contagem antes de confirmar e faça uma cópia do destino primeiro.

O arquivo JSON (até 32 MiB) inclui nomes dos IFCs, cronograma, preços, vistas inicial e final, luz, percurso, duração e etapas por GlobalId e classe IFC. Não contém geometria, resultados da revisão ou pranchas. Mantenha-o fora do repositório. GLB e demonstração usam apenas a cópia 5D. IDs inválidos, repetidos entre elementos ou com etapas divergentes são ignorados. A correspondência não verifica mudanças na geometria. Os ajustes antigos salvos por posição ainda usam a recuperação anterior até a próxima alteração.

## Revisões IFC
Abra primeiro a revisão atual. Em **Revisão BIM**, selecione **Selecionar revisão anterior** e escolha todos os IFCs equivalentes da mesma origem. Filtre a cena pelas categorias. O CSV inclui todas as categorias, mesmo as ocultas.

A comparação reúne as malhas de cada elemento e vincula GlobalIds únicos. Repetidos ou inválidos são contados separadamente por revisão. Verifica classe, nome, pavimento e assinatura dos triângulos com vértices arredondados em milímetros. Alterações de triangulação ou origem podem aparecer como mudança. Não verifica todos os parâmetros IFC. IDs recriados podem aparecer como remoção e adição. A vista usa as peças atuais e sobrepõe as removidas da versão anterior. Confira as diferenças com o projetista.

## Inspetor IFC
Em **Revisão BIM**, clique em uma peça visível para consultar classe, arquivo, GlobalId, etapa e dados disponíveis no IFC. Arraste para orbitar. Use **Isolar**, **Ocultar** ou **Mostrar tudo** para ajustar a cena. A visibilidade é temporária e não restringe a verificação de interferências. Saia do foco de uma interferência com o comando de vista inicial antes de selecionar.

O inspetor lê propriedades simples, listas, quantitativos, tipo e associações de materiais. Usa valores exportados sem estimar área ou volume. Quando não houver unidade explícita no campo, confira a unidade da grandeza no projeto original. Não edita o IFC.

## Árvore de modelos
Em **Revisão BIM**, expanda um arquivo, pavimento ou local, classe IFC e tipo. Se desejar, defina a disciplina de cada arquivo para agrupá-los. O agrupamento é manual e vale para o conjunto aberto na sessão. A busca combina palavras sem exigir acentos, incluindo nome, GlobalId, identificação e #ExpressID. Digitar não altera a cena. Use **Isolar resultados** ou o menu de cada grupo para isolar, ocultar ou exibir somente as correspondências. **Mostrar tudo** remove os filtros de visibilidade.

As contagens mostram elementos liberados pelo filtro sobre o total encontrado, independentemente do avanço da obra. Cada elemento é contado uma vez por arquivo mesmo com várias malhas. Pausar em uma etapa anterior pode deixar peças fora da cena. Mudar de módulo ou verificar interferências limpa a visibilidade temporária. Os filtros não alteram o plano, a comparação ou o IFC.

## Medição 3D
Na Revisão BIM, use **Distância** para marcar dois pontos ou **Área plana** para marcar o contorno em ordem. O polígono fecha automaticamente e aceita novos pontos. Arraste para orbitar. A captura busca vértices do triângulo atingido a até 14 pixels do clique. Aproxime a vista ou desative a captura para usar um ponto livre na superfície. Use **Desfazer ponto**, **Limpar** ou **Esc** para sair.

Os deslocamentos são locais, com Z vertical, sem reprojeção geográfica. A medida usa a malha fornecida em metros pelo web-ifc e desfaz a escala de exibição. Áreas precisam de pontos coplanares (tolerância de 1 mm), sem cruzamentos ou furos. A precisão depende da geometria e da seleção. Confira unidades e uma dimensão conhecida do modelo antes de usar os valores. Cotas são temporárias, sobrepostas à tela e não integram imagens, vídeos ou arquivos .e4d.

## Caixa de corte
Em Revisão BIM, abra **Caixa de corte**. Use **Horizontal a 50%** para remover a metade superior ou ajuste os seis limites. X e Y são horizontais e Z é vertical. Os valores partem do mínimo local do conjunto, sem referência ao nível do pavimento ou à altitude. Cada passo equivale a 0,1% da extensão do eixo. Com apenas um limite alterado no eixo, **Inverter** mantém o plano na mesma posição e troca o lado visível. **Restaurar** remove os cortes sem desfazer os filtros da árvore.

A ferramenta recorta a superfície sem criar tampas nem novos vértices. Para medir nas faces expostas, clique sobre a malha remanescente. Ajustar o corte limpa as cotas. A visualização é temporária e termina ao sair do módulo, iniciar reprodução, abrir outro modelo ou verificar interferências. O comparador de revisões e a verificação geométrica usam os modelos completos.

## Quantitativos IFC
Na Revisão BIM, escolha **Quantitativos IFC**. Filtre por classe ou termo e agrupe por arquivo, tipo, pavimento ou conjunto de materiais. O levantamento considera todos os elementos com malhas importadas, inclusive os ocultos. A contagem é por arquivo e Express ID. Verifique arquivos sobrepostos. A mesma peça composta não é rateada entre camadas.

Os totais separam classe, conjunto e campo de quantidade. Não some campos brutos com líquidos. Medidas de instância em unidades SI reconhecidas são convertidas para m, m², m³ e kg. Contagens simples ficam em unidades. Não há estimativas geométricas ou propagação de medidas de tipo. Pendências incluem peças sem quantidades suportadas, conflitos e unidades não identificadas. Confira a cobertura de cada campo e os avisos de importação.

**Resumo CSV** contém uma linha de contagem por grupo e linhas de medidas. **Elementos CSV** contém uma linha por campo com arquivo, Express ID, GlobalId e valores originais. Filtrar a janela afeta ambas as exportações. Os CSV usam UTF-8, separador ponto e vírgula e vírgula decimal.

## Central de compatibilização
Em **Revisão BIM**, defina as disciplinas na árvore e escolha os pares de arquivos na matriz. Desmarque **Só entre arquivos** para incluir análises internas. O filtro em mm descarta candidatos quando a menor dimensão da interseção das caixas alinhadas aos eixos fica abaixo do limite. Não é profundidade de penetração, distância livre nem verificação normativa. A confirmação usa as malhas. A lista mostra a primeira interseção encontrada por par de elementos.

Selecione a ocorrência, classifique manualmente a gravidade e registre estado, responsável e observações. O navegador guarda os registros por conjunto de nomes, tamanhos e ordem dos arquivos, IDs das peças, classes e GlobalIds. Não é controle de revisões. Revalide os registros se trocar os arquivos. Em **Capturar vista**, a imagem PNG da cena atual fica na sessão e acompanha o PDF e BCF. Exporte antes de fechar ou trocar os modelos. CSV, PDF e BCF abrangem a última verificação exibida, incluindo ocorrências resolvidas. Confira o conteúdo antes de compartilhar.

BCF XML 2.1 usa coordenadas do modelo em metros, Z vertical e campo de visão ajustado à faixa de 45 a 60 graus. Para peças com GlobalId inválido, a seleção BCF pode estar incompleta. O enquadramento pode diferir entre visualizadores.

## Desenvolver
Teste com `npm test`. O navegador carrega `plano.js` diretamente, sem compilação.
O código está nos arquivos `.js`. Com Node instalado, rode `npm ci` e `npm run build` para gerar `studio.js` e `Diagrama-ATHIS.html`. O `pasta.js` e o `sw.js` são usados direto, sem compilar. Ao publicar uma versão nova, aumente o número em `CACHE`, no `sw.js`.

Não coloque IFCs, ajustes nem dados de clientes neste repositório.

## Bibliotecas
Three.js, three-mesh-bvh, web-ifc, pdf-lib, PDF.js e fflate. As licenças estão nos arquivos `*-LICENSE`.
