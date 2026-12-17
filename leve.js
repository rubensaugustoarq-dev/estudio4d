// Desenho leve: junta as malhas do modelo em um bloco por etapa (poucas chamadas à placa de vídeo)
// e desenha o modo Sketch: cor chapada em três tons, com traço nas arestas.
import * as T from 'three'
export function leve(r,s,cam,sun){
 const grupo=new T.Group(),destaque=new T.Group(),cenaS=new T.Scene(),cenaD=new T.Scene(),cenaQ=new T.Scene(),camQ=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const real=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
 const fantasma=new T.MeshBasicMaterial({color:0x8ba1ab,transparent:true,opacity:.12,depthWrite:false})
 const cores=[0xe24d39,0x1375cc].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.85}))
 const coresLuz=[0xe24d39,0x1375cc].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,transparent:true,opacity:.82}))
 const chapado=new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{cMin:{value:new T.Vector3(-1e12,-1e12,-1e12)},cMax:{value:new T.Vector3(1e12,1e12,1e12)},luz:{value:new T.Vector3()},tom:{value:new T.Color()}},
 vertexShader:`in vec4 color;out vec3 vC;out vec3 vW;out float vZ;
 void main(){vC=color.rgb;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`layout(location=0) out vec4 cor;layout(location=1) out vec4 forma;
 in vec3 vC;in vec3 vW;in float vZ;uniform vec3 luz;uniform vec3 tom;uniform vec3 cMin;uniform vec3 cMax;
 void main(){
 vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));float d=dot(n,luz);
 if(any(lessThan(vW,cMin))||any(greaterThan(vW,cMax)))discard;
 float k=d>.5?1.04:d>.05?.86:.68;
 vec3 c=pow(vC,vec3(1./2.2));float m=dot(c,vec3(.3,.59,.11));
 c=mix(vec3(m),c,1.3)*k;
 c=mix(c,c*vec3(.86,.9,1.06),step(d,.05))*tom;
 cor=vec4(clamp(c,0.,1.),1.);forma=vec4(n,vZ);}`})
 const traco=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tc:{value:null},tf:{value:null},px:{value:new T.Vector2()},foco:{value:0}},
 vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 u;uniform sampler2D tc,tf;uniform vec2 px;uniform float foco;
 vec3 ponto(vec2 u){
 vec4 c=texture2D(tc,u),f=texture2D(tf,u);
 vec3 papel=mix(vec3(.985,.975,.95),vec3(.86,.92,.97),smoothstep(.15,1.,u.y));
 vec4 a=texture2D(tf,u+vec2(px.x,0.)),b=texture2D(tf,u-vec2(px.x,0.)),d=texture2D(tf,u+vec2(0.,px.y)),e=texture2D(tf,u-vec2(0.,px.y));
 float z=min(f.w,min(min(a.w,b.w),min(d.w,e.w)));
 float prof=max(abs(a.w+b.w-2.*f.w),abs(d.w+e.w-2.*f.w))/max(z,.01);
 float quina=max(1.-dot(a.xyz,b.xyz),1.-dot(d.xyz,e.xyz));
 float linha=max(smoothstep(.006,.02,prof),smoothstep(.25,.6,quina)*.8*step(.001,z));
 vec3 cor=mix(papel,c.rgb,c.a);
 cor=mix(cor,papel,foco*.82);
 return mix(cor,vec3(.13,.14,.2),linha*mix(.85,.28,foco));}
 // o alvo tem o dobro da tela: a média de quatro pontos suaviza as bordas
 void main(){vec2 h=px*.5;gl_FragColor=vec4((ponto(u+vec2(-h.x,-h.y))+ponto(u+vec2(h.x,-h.y))+ponto(u+vec2(-h.x,h.y))+ponto(u+vec2(h.x,h.y)))*.25,1.);}`})
 cenaQ.add(new T.Mesh(new T.PlaneGeometry(2,2),traco))
 let feito='',alvo,blocos=[],ligado=false,sketch=false,foco=false
 const limparDestaque=()=>{feito='';destaque.clear()}
 function limpar(){for(const m of blocos)m.geometry.dispose();blocos=[];grupo.clear();limparDestaque();foco=false}
 function montar(parts){
 limpar()
 const porEtapa=new Map()
 for(const o of parts){const k=o.step||0;porEtapa.has(k)?porEtapa.get(k).push(o):porEtapa.set(k,[o])}
 const p=new T.Vector3(),c=new T.Color()
 for(const [etapa,lista] of porEtapa){
 let nv=0,ni=0
 for(const o of lista){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 const pos=new Float32Array(nv*3),cor=new Uint16Array(nv*4),idx=new Uint32Array(ni)
 let v=0,i=0
 for(const o of lista){
 const g=o.geometry,q=g.attributes.position,m=o.matrixWorld,mat=o.insBase?o.material:(o.original||o.material)
 c.copy((Array.isArray(mat)?mat[0]:mat).color||c.set(0xcccccc))
 const R=c.r*65535,G=c.g*65535,B=c.b*65535
 for(let k=0;k<q.count;k++){
 p.fromBufferAttribute(q,k).applyMatrix4(m).toArray(pos,(v+k)*3)
 const j=(v+k)*4;cor[j]=R;cor[j+1]=G;cor[j+2]=B;cor[j+3]=65535
 }
 if(g.index){const a=g.index.array;for(let k=0;k<a.length;k++)idx[i++]=a[k]+v}
 else for(let k=0;k<q.count;k++)idx[i++]=k+v
 v+=q.count
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(cor,4,true));g.setIndex(new T.BufferAttribute(idx,1))
 const m=new T.Mesh(g,real);m.castShadow=m.receiveShadow=true;m.etapa=etapa;blocos.push(m);grupo.add(m)
 }
 }
 function focar(parts,a,b){
 foco=true;if(feito===a+b+sketch)return
 limparDestaque();feito=a+b+sketch
 for(const o of parts){
 const n=o.item===a?0:o.item===b?1:-1
 if(n<0)continue
 const m=new T.Mesh(o.geometry,(sketch?cores:coresLuz)[n]);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);destaque.add(m)
 }
 }
 function desenhar(){
 for(const m of blocos)m.material=sketch?chapado:foco?fantasma:real
 if(!sketch){if(grupo.parent!==s)s.add(grupo);if(destaque.parent!==s)s.add(destaque);r.render(s,cam);return}
 if(grupo.parent!==cenaS)cenaS.add(grupo);if(destaque.parent!==cenaD)cenaD.add(destaque)
 const t=r.getDrawingBufferSize(new T.Vector2());if(t.y<=1080)t.multiplyScalar(2)
 if(!alvo||alvo.width!==t.x||alvo.height!==t.y){
 alvo?.dispose();alvo=new T.WebGLRenderTarget(t.x,t.y,{count:2})
 alvo.textures[1].type=T.HalfFloatType
 for(const x of alvo.textures){x.minFilter=x.magFilter=T.NearestFilter;x.generateMipmaps=false}
 }
 chapado.uniforms.luz.value.copy(sun.position).normalize();chapado.uniforms.tom.value.copy(sun.color).lerp(new T.Color(1,1,1),.6)
 const fundo=r.getClearColor(new T.Color()),alfa=r.getClearAlpha()
 r.setRenderTarget(alvo);r.setClearColor(0,0);r.clear();r.render(cenaS,cam)
 r.setRenderTarget(null);r.setClearColor(fundo,alfa)
 Object.assign(traco.uniforms.tc,{value:alvo.textures[0]});traco.uniforms.tf.value=alvo.textures[1]
 traco.uniforms.px.value.set(1/t.x,1/t.y);traco.uniforms.foco.value=foco?1:0
 r.render(cenaQ,camQ)
 if(foco){const auto=r.autoClear;r.autoClear=false;r.clearDepth();r.render(cenaD,cam);r.autoClear=auto}
 }
 return {limpar,montar,focar,desenhar,
 cortar(box){
   for(const k of ['x','y','z']){
     chapado.uniforms.cMin.value[k]=Math.max(-1e12,box?.min[k]??-1e12)
     chapado.uniforms.cMax.value[k]=Math.min(1e12,box?.max[k]??1e12)
   }
 },
 get ligado(){return ligado},set ligado(v){ligado=v;if(!v){grupo.removeFromParent();destaque.removeFromParent()}},
 get sketch(){return sketch},set sketch(v){sketch=v},
 etapa(n){for(const m of blocos)m.visible=m.etapa<=n},
 tudo(){for(const m of blocos)m.visible=true},
 semFoco(){foco=false;limparDestaque()}}
}
