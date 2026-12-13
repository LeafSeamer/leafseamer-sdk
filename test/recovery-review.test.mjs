import test from 'node:test';
import assert from 'node:assert/strict';
import {createHttpAdapter} from '../dist/http.mjs';
import {contractSelection} from '../dist/index.mjs';

test('人员恢复查看要求运行修订，校验逐步原因并拒绝 product11 选择',async()=>{
 const adapter=createHttpAdapter(contractSelection);
 const path='/api/v1/runs/run/executions/exec/recovery-review';
 const headers=[['x-leafseamer-contract',contractSelection.contract_id],['x-leafseamer-contract-digest',contractSelection.contract_digest]];
 assert.throws(()=>adapter.prepareRequest('seamer','GET',path,headers));
 const url=path+'?expected_run_revision=7';
 assert.throws(()=>adapter.prepareRequest('seamer','GET',url,[['x-leafseamer-contract','leafseamer.api.v1.product11'],
  ['x-leafseamer-contract-digest','sha256:95f7254a002da880ea60381054e5d3870bb8cc6898f74764987877dafc25be37']]));
 const request=adapter.prepareRequest('seamer','GET',url,headers);
 assert.equal(request.operation_id,'getRecoveryReview');
 const response=adapter.prepareResponse(request,'200',[...headers,['content-type','application/json']]);
 const decode=value=>adapter.decodeResponse(Buffer.from(JSON.stringify(value)),response);
 const ref={kind:'execution',scope:{authority_service_id:'seamer',database_instance_id:'db'},object_id:'exec',revision:'1',digest:'sha256:'+'a'.repeat(64)};
 const step={step_id:'step',decision:'stop',reason:'effect_unresolved',previous_command_ref:null,parameters_digest:ref.digest,evidence_digests:[]};
 const view={review_digest:ref.digest,run_id:'run',execution_ref:ref,run_revision:'7',slot_revision:'2',arm_generation:'1',artifact_ref:{...ref,kind:'artifact'},
  mode:'blocked',blockers:['step_stopped'],steps:[step]};
 assert.deepEqual((await decode(view)).value,view);
 for(const change of [{reason:null},{reason:'unknown'},{decision:'send'},{raw_parameters:{}}])
  await assert.rejects(decode({...view,steps:[{...step,...change}]}));
});

test('仅结算操作返回原执行回执并拒绝product12 选择',async()=>{
 const adapter=createHttpAdapter(contractSelection);
 const path='/api/v1/runs/run/settlement';
 const headers=[['x-leafseamer-contract',contractSelection.contract_id],['x-leafseamer-contract-digest',contractSelection.contract_digest],
  ['content-type','application/json']];
 const hash='sha256:'+'a'.repeat(64);
 assert.throws(()=>adapter.prepareRequest('seamer','POST',path,[
  ['x-leafseamer-contract','leafseamer.api.v1.product12'], ...headers.slice(1)]));
 for(const [suffix,id] of [['/review','reviewRecoverySettlement'],['','settleRecoveryExecution'],['/lookup','lookupRecoverySettlement']]){
  const route=adapter.prepareRequest('seamer','POST',path+suffix,headers);
  assert.equal(route.operation_id,id);
 }
 const request=adapter.prepareRequest('seamer','POST',path,headers);
 const response=adapter.prepareResponse(request,'200',headers);
 const receipt={run_id:'run',execution_id:'original',run_revision:'10',business_state:{state_id:'live',revision:'2'},commit_digest:hash};
 const read=body=>adapter.decodeResponse(Buffer.from(JSON.stringify(body)),response);
 assert.deepEqual((await read(receipt)).value,receipt);
 await assert.rejects(read({...receipt,new_execution_id:'new'}));
});
