// One bounded baseline per SSE connection. Reconnecting always starts with a full snapshot.
export const encodeStateFields=data=>new Map(Object.entries(data).map(([key,value])=>[key,JSON.stringify(value)]));
export function createStateDelta(){
 let previous=null;
 return (data,commonFields)=>{
  // Shared fields are serialized once per room broadcast, not once per viewer.
  const encoded=new Map(Object.entries(data).map(([key,value])=>[key,commonFields?.has(key)?commonFields.get(key):JSON.stringify(value)]));
  const fields=[];
  if(previous)fields.push('"_delta":true');
  for(const [key,value] of encoded)if(value!==undefined&&(!previous||previous.get(key)!==value))fields.push(JSON.stringify(key)+':'+value);
  // Explicit nulls clear fields that disappear; omitted keys mean unchanged.
  if(previous)for(const key of previous.keys())if(!encoded.has(key)||encoded.get(key)===undefined)fields.push(JSON.stringify(key)+':null');
  previous=encoded;
  return '{'+fields.join(',')+'}';
 };
}
