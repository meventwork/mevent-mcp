import test from 'node:test';import assert from 'node:assert/strict';import {dispatch} from '../src/server.mjs';const req=(method,params)=>({jsonrpc:'2.0',id:1,method,params});
test('negotiates initialize',async()=>assert.equal((await dispatch(req('initialize',{protocolVersion:'2025-06-18'}))).result.protocolVersion,'2025-06-18'));
test('lists two read-only tools',async()=>assert.equal((await dispatch(req('tools/list'))).result.tools.length,2));
test('unknown tools rejected',async()=>assert.equal((await dispatch(req('tools/call',{name:'transfer'}))).error.code,-32602));
test('health forwards to API',async()=>{const r=await dispatch(req('tools/call',{name:'mevent_health'}),async()=>Response.json({liveChain:false}));assert.equal(r.result.isError,false);assert.equal(JSON.parse(r.result.content[0].text).liveChain,false)});
test('no response to notification',async()=>assert.equal(await dispatch({jsonrpc:'2.0',method:'notifications/initialized'}),null));