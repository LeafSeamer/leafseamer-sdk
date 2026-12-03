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
      run_id: id, execution_ref: ref('executionStep__ExecutionRef'), run_revision: ref('lifecycle__Revision'),
      slot_revision: ref('lifecycle__Revision'), arm_generation: ref('lifecycle__Revision'), artifact_ref: ref('lifecycle__ArtifactRef'),
      mode: {enum: ['blocked','execute','reconcile_commit']},
      blockers: list({enum: ['protection','resources','target_coverage','publication','pause_latches','source_continuity','step_stopped']}),
      steps: list(object({step_id: id, decision: {enum: ['retain_success','execute_new','stop']}, reason,
        previous_command_ref: {anyOf: [ref('lifecycle__CommandRef'), {type: 'null'}]},
        parameters_digest: digest, evidence_digests: list(digest)}))
    });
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
  return ['recoveryReview__View'];
}
