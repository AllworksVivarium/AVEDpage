/* Structured entry remains serialized to the existing safe dossier text format. */
window.AVEDPersonnelForms=(()=>{
 const schemas={
  '基础信息':{headers:['项目','资料'],labels:['姓名','所属部门','职务','年龄','身高','惯用手']},
  '外貌描述':{headers:['项目','描述'],labels:['身高','体型','发色','瞳色','辨识特征','常用着装']},
  '工作职责':{headers:['事项','职责说明']},
  '专业技能':{headers:['技能','熟练程度','说明']},
  '个人履历':{headers:['时间','经历','记录']},
  '任职经历':{headers:['时间','单位／部门','岗位／事项']}
 };
 const templates={'性格特征':'## 工作方式\n\n## 沟通习惯\n\n## 面对压力\n','工作习惯':'## 日常习惯\n\n## 工作偏好\n\n## 随身物品\n','协作备注':'## 交接方式\n\n## 协作偏好\n\n## 注意事项\n','个人信息':'## 兴趣爱好\n\n## 其他记录\n'};
 function parse(m){
  const schema=schemas[m.title];if(!schema)return null;
  const lines=String(m.body||'').split('\n'),index=lines.findIndex((line,i)=>/^\s*\|/.test(line)&&/^\s*\|[\s:|\-]+\|\s*$/.test(lines[i+1]||'')),cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim());
  if(index>=0){let end=index+2;while(end<lines.length&&/^\s*\|/.test(lines[end]))end++;const headers=cells(lines[index]);if(headers.length>6||end-index>42)return null;return {headers,rows:lines.slice(index+2,end).map(cells),rest:[...lines.slice(0,index),...lines.slice(end)].join('\n').trim(),labels:false};}
  return {headers:schema.headers,rows:schema.labels?schema.labels.map(s=>[s,'']):Array.from({length:3},()=>schema.headers.map(()=>'')),rest:m.body||'',labels:!!schema.labels};
 }
 function row(headers,values,esc,button){return '<tr>'+headers.map((name,i)=>'<td><input data-table-cell maxlength="400" aria-label="'+esc(name)+'" value="'+esc(values[i]||'')+'"></td>').join('')+'<td>'+button('×','data-table-row-remove aria-label="移除行"')+'</td></tr>';}
 function markup(data,esc,button){return '<div class="personnel-structured-entry" data-entry-table data-table-headers="'+esc(JSON.stringify(data.headers))+'" data-empty-labels="'+data.labels+'"><div class="personnel-entry-scroll"><table><thead><tr>'+data.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'<th></th></tr></thead><tbody>'+data.rows.map(values=>row(data.headers,values,esc,button)).join('')+'</tbody></table></div>'+button('添加行','data-table-row-add')+'</div>';}
 function collect(module){
  const entry=module.querySelector('[data-entry-table]'),notes=module.querySelector('[data-field=body]').value;if(!entry)return notes;
  const clean=value=>String(value).replace(/[\r\n]+/g,' ').replace(/\|/g,'／').trim(),headers=JSON.parse(entry.dataset.tableHeaders),rows=[...entry.querySelectorAll('tbody tr')].map(tr=>[...tr.querySelectorAll('[data-table-cell]')].map(el=>clean(el.value))).filter(values=>(entry.dataset.emptyLabels==='true'?values.slice(1):values).some(Boolean));
  if(!rows.length)return notes;
  const line=values=>'| '+values.join(' | ')+' |';return [line(headers),line(headers.map(()=>'---')),...rows.map(line),...(notes.trim()?['',notes]:[])].join('\n');
 }
 function addRow(entry,esc,button){const headers=JSON.parse(entry.dataset.tableHeaders),body=entry.querySelector('tbody');if(body.children.length>=40)return;body.insertAdjacentHTML('beforeend',row(headers,[],esc,button));body.lastElementChild.querySelector('input')?.focus();}
 return {parse,markup,collect,addRow,templates};
})();
