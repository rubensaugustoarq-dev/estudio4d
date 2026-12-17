# Estúdio 4D

Abre modelos IFC direto no navegador: visualização 3D, sequência ilustrativa da obra, revisão de interferências, editor 3D, biblioteca de peças e pranchas.

**Privacidade:** este repositório tem só o programa. Os IFCs são lidos no seu computador e não são enviados para lugar nenhum.

## Usar
1. Abra o site no Chrome ou Edge.
2. Para usar como aplicativo, clique em **Instalar** na barra de endereço. Depois da primeira abertura, funciona sem internet.
3. Clique em **Abrir pasta** e escolha a pasta dos IFCs, ou arraste a pasta para a tela. Os IFCs de subpastas também entram. Se houver modelos em mais de uma pasta, o aplicativo pergunta qual abrir.

A verificação de interferências é uma triagem geométrica. Confirme cada ocorrência com o projetista.

## Desenvolver
O código está nos arquivos `.js`. Com Node instalado, rode `npm ci` e `npm run build` para gerar `studio.js` e `Diagrama-ATHIS.html`. O `pasta.js` e o `sw.js` são usados direto, sem compilar. Ao publicar uma versão nova, aumente o número em `CACHE`, no `sw.js`.

Não coloque IFCs, ajustes nem dados de clientes neste repositório.

## Bibliotecas
Three.js, three-mesh-bvh, web-ifc, pdf-lib, PDF.js e fflate. As licenças estão nos arquivos `*-LICENSE`.
