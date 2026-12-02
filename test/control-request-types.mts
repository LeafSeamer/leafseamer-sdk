import {prepareControlChange,createBrowserSessionClient,type ControlChangeInput} from '../dist/index.mjs';
declare const context: ControlChangeInput['context'];
const scope={authority_service_id:'controller',database_instance_id:'database'};
const body={context_id:'context',idempotency_key:'control',expected_control:{epoch:'epoch',version:'0'},reason:'操作'};
const client=createBrowserSessionClient({baseUrl:'https://controller.invalid'});
const prepared=await prepareControlChange({operation:'acquireControl',device_id:'device',scope,context,body:{...body,force:false}});
if(prepared.operation==='acquireControl')await client.acquireControl(prepared.device_id,prepared.body);
else await client.releaseControl(prepared.device_id,prepared.body);
await client.lookupControlRequest(prepared.identity);
await client.getControlOperation('operation');
// @ts-expect-error 释放不接受强制接管参数。
await prepareControlChange({operation:'releaseControl',device_id:'device',scope,context,body:{...body,force:true}});
// @ts-expect-error 邀请必须包含目标和有效期。
await prepareControlChange({operation:'offerTransfer',device_id:'device',scope,context,body});
const invite=await prepareControlChange({operation:'offerTransfer',device_id:'device',scope,context,body:{...body,target_principal:{issuer_id:'issuer',issuer_epoch:'epoch',principal_id:'recipient'},offer_ttl_ms:30000}});
await client.offerTransfer(invite.device_id,invite.body);
const accepted=await prepareControlChange({operation:'acceptTransfer',device_id:'device',transfer_id:'offer',scope,context,body});
await client.acceptTransfer(accepted.device_id,accepted.transfer_id,accepted.body);
await client.getTransfer(accepted.device_id,accepted.transfer_id);
// @ts-expect-error 接受必须绑定邀请标识。
await prepareControlChange({operation:'acceptTransfer',device_id:'device',scope,context,body});
