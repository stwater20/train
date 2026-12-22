// In-memory stand-in for the SQLite KV binding. Mimic serialization, including
// ArrayBuffers, so reads don't mutate persisted accounting objects by reference.
import {TdxGate} from '../workers/rail-live/tdx.js';
export function withGate(env={},store=new Map()){
  const kv={get:k=>structuredClone(store.get(k)),put:(k,v)=>store.set(k,structuredClone(v)),delete:k=>store.delete(k)};
  const gate=new TdxGate({storage:{kv}},env);
  return {...env,TDX_GATE:{idFromName:name=>name,get:()=>({fetch:url=>gate.fetch(new Request(url))})}};
}
