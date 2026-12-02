export function addExecutionStep(apis, graph) {
  function install(models, prefix) {
    const ref = name => ({$ref: prefix + name});
    const nullable = value => ({anyOf: [value, {type: 'null'}]});
    const object = properties => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
    const terminal = models.command__V__S1_State.properties;
    const command = ref('lifecycle__CommandRef');
    const execution = structuredClone(models.lifecycle__CommandRef);
    execution.properties.kind = {const: 'execution'};
    Object.assign(models, {
      executionStep__ExecutionRef: execution,
      executionStep__View: object({
        run_id: ref('lifecycle__Id'), execution_ref: ref('executionStep__ExecutionRef'), step_id: ref('lifecycle__Id'),
        protection: nullable(ref('lifecycle__Id')), completion_recorded: {type: 'boolean'},
        reconciliation_required: nullable({type: 'boolean'}), recovery_decision: nullable(ref('lifecycle__Id')),
        submission_state: nullable({enum: ['planned','attempt_recorded','indeterminate','accepted','rejected']}),
        command_ref: nullable(command), terminal: nullable(object({
          record_ref: command, outcome: {enum: terminal.outcome.enum.filter(value => value !== 'pending')},
          effect_status: terminal.effect_status, resource_status: terminal.resource_status, reason_code: terminal.reason_code
        }))
      })
    });
  }
  install(graph.$defs, '#/$defs/');
  for (const api of Object.values(apis)) install(api.components.schemas, '#/components/schemas/');
  const path = '/api/v1/runs/{run_id}/executions/{execution_id}';
  const operation = structuredClone(apis.seamer.paths[path].get);
  operation.operationId = 'getExecutionStep';
  operation.summary = '读取运行所属执行的单步命令和终态';
  operation.parameters.push({...structuredClone(operation.parameters.find(parameter => parameter.name === 'execution_id')), name: 'step_id'});
  operation.responses['200'].content['application/json'].schema = {$ref: '#/components/schemas/executionStep__View'};
  operation['x-composition-source'] = {document: 'execution-step', source_version: 'execution-step/1'};
  delete operation['x-source-contract-parameters'];
  apis.seamer.paths[path + '/steps/{step_id}'] = {get: operation};
  return ['executionStep__ExecutionRef','executionStep__View'];
}
