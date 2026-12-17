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

## Desenvolver
Teste com `node --test plano.test.cjs`. O navegador carrega `plano.js` diretamente, sem compilação.
O código está nos arquivos `.js`. Com Node instalado, rode `npm ci` e `npm run build` para gerar `studio.js` e `Diagrama-ATHIS.html`. O `pasta.js` e o `sw.js` são usados direto, sem compilar. Ao publicar uma versão nova, aumente o número em `CACHE`, no `sw.js`.

Não coloque IFCs, ajustes nem dados de clientes neste repositório.

## Bibliotecas
Three.js, three-mesh-bvh, web-ifc, pdf-lib, PDF.js e fflate. As licenças estão nos arquivos `*-LICENSE`.
