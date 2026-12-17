import {IFCSIUNIT,IFCPROJECT,IFCMAPCONVERSION,IFCBUILDINGSTOREY,IFCRELCONTAINEDINSPATIALSTRUCTURE} from 'web-ifc'
export function unidadeQto(u){
 return {tipo:u?.UnitType?.value,nome:u?.Name?.value,prefixo:u?.Prefix?.value||'',si:u?.type===IFCSIUNIT}
}
export async function preflight(f){
 const fail=why=>{throw Error(f.name+' — '+why)}
 if(!f.size)fail('Arquivo vazio.')
 const head=(await f.slice(0,1048576).text()).replace(/\/\*[\s\S]*?\*\//g,'').trim()
 if(!/^ISO-10303-21\s*;\s*HEADER\s*;/i.test(head))fail('Esperado IFC STEP. Extraia arquivos ZIP antes de importar.')
 const schema=head.match(/FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'\s*\)\s*\)\s*;/i)?.[1]?.toUpperCase()
 if(!['IFC2X3','IFC4','IFC4X3','IFC4X3_ADD1','IFC4X3_ADD2'].includes(schema))fail('Esquema não habilitado ou ausente: '+(schema||'indefinido'))
 if(!/ENDSEC\s*;\s*DATA\s*;/i.test(head)||!/END-ISO-10303-21\s*;/i.test(await f.slice(-65536).text()))fail('Seção DATA ou término STEP ausente. Verifique se o arquivo está completo.')
 return schema
}
export function metadata(api,id,f,schema){
 const ids=code=>{const v=api.GetLineIDsWithType(id,code);return Array.from({length:v.size()},(_,i)=>v.get(i))}
 const line=n=>api.GetLine(id,n)
 const projects=ids(IFCPROJECT)
 if(projects.length!==1)throw Error(f.name+' — esperado um IfcProject, encontrados '+projects.length)
 const project=line(projects[0]),warnings=[]
 const assignment=project.UnitsInContext?.value
 const todas=(assignment?line(assignment)?.Units||[]:[]).map(x=>line(x.value))
 const unidades=todas.map(unidadeQto)
 const lengths=todas.filter(u=>u?.UnitType?.value==='LENGTHUNIT')
 const u=lengths[0],unit=(u?.Prefix?.value||'')+(u?.Name?.value||'')
 if(lengths.length!==1||!unit)warnings.push('Unidade de comprimento ausente ou ambígua.')
 else if(!['METRE','MILLIMETRE','CENTIMETRE'].includes(unit))warnings.push('Confirme a escala desta unidade no modelo de origem.')
 if(!schema.startsWith('IFC2')&&ids(IFCMAPCONVERSION).length)warnings.push('IfcMapConversion presente. O aplicativo não reprojeta coordenadas.')
 const floors=ids(IFCBUILDINGSTOREY).map(n=>line(n)?.Name?.value||'#'+n)
 const factor={METRE:1,MILLIMETRE:.001,CENTIMETRE:.01}[unit]
 const niveis=ids(IFCBUILDINGSTOREY).map((n,i)=>({nome:floors[i],cota:factor&&Number.isFinite(line(n)?.Elevation?.value)?line(n).Elevation.value*factor:null}))
 const spaces=new Map()
 for(const n of ids(IFCRELCONTAINEDINSPATIALSTRUCTURE)){
 const rel=line(n),ref=rel?.RelatingStructure?.value
 if(!ref)continue
 const place=line(ref)?.Name?.value||'#'+ref
 for(const item of rel.RelatedElements||[])spaces.set(item.value,place)
 }
 const info={arquivo:f.name,esquema:schema,projeto:project.Name?.value||'Sem nome',unidade:unit||'Não identificada',pavimentos:floors,niveis,elementos:0,malhas:0,classes:{},avisos:warnings}
 return {info,spaces,unidades}
}
