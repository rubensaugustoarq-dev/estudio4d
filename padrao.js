export const titles=['Levantamento e situação existente','Proposta e banheiro acessível','Elétrica, iluminação e manutenção','Instalações de esgoto sanitário','Instalações de água fria']
export const types=['Planta','Vista ou corte','Detalhe ou 3D','Tabela','Notas','Imagem']
export const palette=['#17584b','#20577c','#684e83','#80602e','#475c66','#386d64']
export function templates(){
 return [
 [
 [0,30,15,150,350,'Implantação existente'],
 [0,185,15,145,255,'Planta de reforma'],
 [0,335,15,140,255,'Levantamento do térreo'],
 [1,480,15,170,90,'Elevação do muro e portão'],
 [2,480,110,170,160,'Acesso, portão e rampa'],
 [4,185,275,145,90,'Legenda de intervenção'],
 [1,335,275,140,90,'Corte B–B'],
 [1,480,275,170,90,'Fachada posterior'],
 [1,30,370,300,100,'Fachada lateral esquerda'],
 [1,335,370,315,100,'Fachada frontal'],
 [1,30,475,300,105,'Fachada lateral direita'],
 [1,335,475,315,105,'Corte A–A'],
 [4,655,15,170,50,'Notas gerais'],
 [3,655,70,170,50,'Áreas existentes'],
 [3,655,125,170,50,'Portas e janelas'],
 [3,655,180,170,40,'Ambientes e perímetros'],
 [5,655,225,170,65,'Localização do imóvel']
 ],
 [
 [0,30,15,150,360,'Planta de cobertura'],
 [1,185,15,210,130,'Vista 1 · Bacia e lavatório'],
 [1,400,15,210,130,'Vista 2 · Porta'],
 [1,615,15,210,130,'Vista 3 · Chuveiro'],
 [0,185,150,210,210,'Banheiro acessível'],
 [2,400,150,210,140,'Isométrica do banheiro'],
 [1,615,150,210,140,'Vista 4 · Parede de frente'],
 [4,185,365,210,50,'Notas de acessibilidade'],
 [3,185,420,210,50,'Quadro de áreas'],
 [3,185,475,210,50,'Tabela de portas'],
 [3,185,530,210,50,'Tabela de janelas'],
 [2,400,295,250,225,'Isométrica da proposta'],
 [4,400,525,250,55,'Materiais e especificações']
 ],
 [
 [0,30,15,205,565,'Pontos elétricos propostos'],
 [1,240,15,200,140,'Vista da parede de TV'],
 [3,240,160,200,100,'Pintura interna'],
 [3,240,265,200,80,'Serviços em portas'],
 [3,240,350,200,80,'Recuperações e reparos'],
 [3,240,435,200,65,'Quadro de iluminação'],
 [4,240,505,200,75,'Legenda e notas elétricas'],
 [0,445,15,205,275,'Cobertura · Manutenção'],
 [0,445,295,205,285,'Forro e iluminação'],
 [4,655,15,170,105,'Notas de manutenção'],
 [2,655,125,170,165,'Detalhe de intervenção']
 ],
 [
 [4,30,15,620,40,'Revisão · Destino do esgoto e premissas'],
 [3,30,60,245,100,'Tubulações e conexões'],
 [3,30,165,245,55,'Caixas e dispositivos'],
 [4,30,225,245,45,'Legenda e critérios'],
 [0,30,275,245,305,'Esgoto sanitário proposto'],
 [2,280,60,370,230,'Isométrico geral de esgoto'],
 [2,280,295,370,285,'Banheiro e caixas · Detalhe isométrico'],
 [4,655,15,170,110,'Notas de compatibilização'],
 [2,655,130,170,160,'Ligação e ponto de saída']
 ],
 [
 [3,30,15,245,120,'Tubulações e conexões'],
 [3,30,140,245,60,'Reservação e registros'],
 [4,30,205,245,55,'Legenda e notas'],
 [0,30,265,245,315,'Planta de água fria'],
 [2,280,15,370,275,'Isométrico de água fria'],
 [2,280,295,370,285,'Detalhe complementar'],
 [4,655,15,170,110,'Condições da instalação'],
 [2,655,130,170,160,'Reservatório e alimentação']
 ]
 ].map((rows,i)=>({title:titles[i],blocks:rows.map(([type,x,y,w,h,label],j)=>({slot:(i+1)+"."+(j+1),type,x,y,w,h,label,scale:'',note:''}))}))
}
export const fields={prefix:'Código do projeto',rev:'Revisão',project:'Projeto',owner:'Proprietário(a)',address:'Endereço do imóvel',author:'Autor do projeto',responsible:'Responsável técnico',reg:'RRT / ART',date:'Data',phase:'Etapa',lot:'Área do lote (m²)',area:'Área construída (m²)',height:'Gabarito',occ:'Ocupação (%)',permeable:'Permeabilidade (%)',studio:'Escritório'}
export const initial={prefix:'ATHIS_2026_OS00_Projeto',rev:'R00',project:'Reforma · Levantamento e proposta',phase:'Estudo preliminar',studio:'Estúdio 4D'}
