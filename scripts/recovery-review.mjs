export function addRecoveryReview(apis, graph) {
  function install(models, prefix) {
    const ref = name => ({$ref: prefix + name});
    const object = properties => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
    const list = items => ({type: 'array', items, maxItems: 4096});
    const id = ref('lifecycle__Id'), digest = ref('lifecycle__Digest');
    const reason = {enum: ['previous_success','no_previous_write','effect_unresolved','scheduled_occurrence_not_replayed']};
    const item = models.lifecycle__RecoveryPlanItem;
    item.properties.disposition.enum.push('stop');
    item.properties.reason = reason;
    item.allOf = [...(item.allOf ?? []), {if: {properties: {disposition: {const: 'stop'}}, required: ['disposition']}, then: {required: ['reason']}}];
    models.recoveryReview__View = object({
      review_digest: digest, run_id: id, execution_ref: ref('executionStep__ExecutionRef'), run_revision: ref('lifecycle__Revision'),
      slot_revision: ref('lifecycle__Revision'), arm_generation: ref('lifecycle__Revision'), artifact_ref: ref('lifecycle__ArtifactRef'),
      mode: {enum: ['blocked','execute','reconcile_commit']},
      blockers: list({enum: ['protection','resources','target_coverage','publication','pause_latches','source_continuity','step_stopped']}),
      steps: list(object({step_id: id, decision: {enum: ['retain_success','execute_new','stop']}, reason,
        previous_command_ref: {anyOf: [ref('lifecycle__CommandRef'), {type: 'null'}]},
        parameters_digest: digest, evidence_digests: list(digest)}))
    });
    models.recoveryReview__Confirm = object({context:ref('lifecycle__Context'),execution_id:id,expected_revision:ref('lifecycle__Revision'),review_digest:digest});
    models.recoveryReview__Reservation = object({run_id:id,operation_id:id,prior_execution_id:id,new_execution_id:id,
      committed_run_revision:ref('lifecycle__Revision'),committed_slot_revision:ref('lifecycle__Revision'),context_id:id,
      request_digest:digest,state:{const:'reserved'}});
    models.recoveryReview__Lookup = object({result:{anyOf:[ref('recoveryReview__Reservation'),{type:'null'}]}});
    const revision=ref('lifecycle__Revision');
    const business={anyOf:[object({state_id:id,revision}),{type:'null'}]};
    models.settlement__ReviewRequest=object({execution_id:id,expected_revision:revision,context_id:id});
    models.settlement__Review=object({run_id:id,execution_id:id,run_revision:revision,review_digest:digest,
      business_state_before:business,business_state_after:business,
      steps:list(object({step_id:id,decision:{enum:['retain_success','execute_new']},evidence_digest:digest,
        release_digest:{anyOf:[digest,{type:'null'}]}}))});
    models.settlement__Receipt=object({run_id:id,execution_id:id,run_revision:revision,business_state:business,commit_digest:digest});
    models.settlement__Lookup=object({result:{anyOf:[ref('settlement__Receipt'),{type:'null'}]}});
  }
  install(graph.$defs, '#/$defs/');
  for (const api of Object.values(apis)) install(api.components.schemas, '#/components/schemas/');
  const path = '/api/v1/runs/{run_id}/executions/{execution_id}';
  const operation = structuredClone(apis.seamer.paths[path].get);
  operation.operationId = 'getRecoveryReview';
  operation.summary = '人员查看暂停执行的恢复计划和阻断原因';
  operation.security = [{lifecycle__humanSession: []}];
  operation['x-subject-kinds'] = ['human'];
  operation['x-composition-source'] = {document: 'recovery-review', source_version: 'recovery-review/1'};
  delete operation['x-source-contract-parameters'];
  operation.parameters.push({name: 'expected_run_revision', in: 'query', required: true, schema: {$ref:'#/components/schemas/lifecycle__Revision'}});
  operation.responses['200'].content['application/json'].schema = {$ref:'#/components/schemas/recoveryReview__View'};
  apis.seamer.paths[path + '/recovery-review'] = {get: operation};
  const resume=apis.seamer.paths['/api/v1/runs/{run_id}/resume'].post;
  const schema=name=>({$ref:'#/components/schemas/'+name});
  resume.summary='确认已审阅的恢复计划并预留新执行';
  resume.requestBody.content['application/json'].schema=schema('recoveryReview__Confirm');
  resume.responses['202'].content['application/json'].schema=schema('recoveryReview__Reservation');
  const lookup=structuredClone(resume);
  lookup.operationId='lookupReviewedRecovery';
  lookup.summary='按原请求上下文及幂等键查询恢复预留';
  lookup.security=[{lifecycle__humanSession:[]}];
  lookup['x-permission']='request.read';
  lookup.requestBody.content['application/json'].schema=schema('lifecycle__Context');
  lookup.responses['200']=lookup.responses['202'];
  delete lookup.responses['202'];
  lookup.responses['200'].description='恢复请求查询结果';
  lookup.responses['200'].content['application/json'].schema=schema('recoveryReview__Lookup');
  apis.seamer.paths['/api/v1/runs/{run_id}/recovery-reservations/lookup']={post:lookup};
  const settlePath='/api/v1/runs/{run_id}/settlement';
  function endpoint(template,operationId,summary,input,output,permission){
    const op=structuredClone(template);
    op.operationId=operationId;op.summary=summary;op['x-permission']=permission;
    op.requestBody.content['application/json'].schema=schema(input);
    op.responses['200']=structuredClone(lookup.responses['200']);
    op.responses['200'].description=summary;
    op.responses['200'].content['application/json'].schema=schema(output);
    delete op.responses['202'];
    return {post:op};
  }
  apis.seamer.paths[settlePath+'/review']=endpoint(lookup,'reviewRecoverySettlement','重新核对原执行的成功和释放证据',
    'settlement__ReviewRequest','settlement__Review','run.resume');
  apis.seamer.paths[settlePath]=endpoint(resume,'settleRecoveryExecution','确认原执行的业务状态结算',
    'recoveryReview__Confirm','settlement__Receipt','run.resume');
  apis.seamer.paths[settlePath+'/lookup']=endpoint(lookup,'lookupRecoverySettlement','查回原执行的结算回执',
    'lifecycle__Context','settlement__Lookup','request.read');
  return ['recoveryReview__View','recoveryReview__Confirm','recoveryReview__Reservation','recoveryReview__Lookup','settlement__ReviewRequest','settlement__Review','settlement__Receipt','settlement__Lookup'];
}
