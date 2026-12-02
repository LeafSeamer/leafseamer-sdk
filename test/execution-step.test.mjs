import assert from 'node:assert/strict';
import test from 'node:test';
import {createHttpAdapter} from '../dist/http.mjs';
import {contractSelection} from '../dist/index.mjs';

test('逐步查询固定选择与运行路径，分别校验执行引用、命令终态和空证据',async()=>{
 const adapter=createHttpAdapter(contractSelection);
 const headers=[['x-leafseamer-contract',contractSelection.contract_id],['x-leafseamer-contract-digest',contractSelection.contract_digest]];
 const path='/api/v1/runs/run/executions/execution/steps/step';
 const request=adapter.prepareRequest('seamer','GET',path,headers);
 assert.equal(request.operation_id,'getExecutionStep');
 assert.deepEqual({...request.parameters.path},{run_id:'run',execution_id:'execution',step_id:'step'});
 assert.throws(()=>adapter.prepareRequest('seamer','GET',path,[['x-leafseamer-contract','leafseamer.api.v1.product9'],
  ['x-leafseamer-contract-digest','sha256:cef9830f5f8491dc056015f8bb18e6b0d97262957e344695e93df5af8bf298a5']]));
 const response=adapter.prepareResponse(request,'200',[...headers,['content-type','application/json']]);
 const decode=value=>adapter.decodeResponse(Buffer.from(JSON.stringify(value)),response);
 const ref={kind:'execution',scope:{authority_service_id:'seamer',database_instance_id:'database'},object_id:'execution',revision:'1',digest:'sha256:'+'a'.repeat(64)};
 const waiting={run_id:'run',step_id:'step',execution_ref:ref,protection:null,recovery_decision:null,
  completion_recorded:false,reconciliation_required:null,submission_state:null,command_ref:null,terminal:null};
 assert.deepEqual((await decode(waiting)).value,waiting);
 const command={...ref,kind:'command',scope:{authority_service_id:'controller',database_instance_id:'controller-db'},object_id:'command'};
 const terminal={record_ref:{...command,revision:'2'},outcome:'succeeded',effect_status:'verified',resource_status:'clear',reason_code:null};
 const settled={...waiting,submission_state:'accepted',command_ref:command,terminal};
 assert.deepEqual((await decode(settled)).value,settled);
 await assert.rejects(decode({...settled,terminal:{...terminal,outcome:'pending'}}));
 await assert.rejects(decode({...settled,request:{}}));
});
