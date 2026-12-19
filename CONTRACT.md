# 产品开发契约

当前选择为 `leafseamer.api.v1.product15`。共 221 项 HTTP／WS 操作声明，包含 217 项普通 HTTP 类型入口与 4 项专用 WS 升级入口。产品在原有操作上提供单步查询、人员恢复审阅与预留、恢复仅结算以及人员场景目录确认。服务的实际能力以已开放的处理器为准。

product9 为配对服务的 /internal/events 采用独立的服务端帧模型。source.event 的 payload 包含完整 origin 与 origin_digest，摘要按完整 Origin 的 JCS 字节计算。首次接收时由 Seamer 核验原件并创建本地年龄证据。公开事件投影继续使用原有格式。双方通过精确选择协商 product9。

product8新增内部只读 `POST /internal/subscriptions/{subscription_id}/snapshot-context`，请求绑定challenge、预期连接代际和原快照引用，响应给出固定Profile／Selector、owner、发布者启动标识与保守剩余租期。服务mTLS、当前配对、权限、owner、scope、运行域及释放前复核仍必需。租期沿原快照、授权、认证采集、运行与健康证明的最早截止，查询不延期；接收端扣除完整往返、两端量化和漂移误差，且不得超过原本地时钟样本期限。UTC展示值不证明租期，缺少合格单调域证据、切域或到期均停止应用。该查询不确认baseline、不产生采样或执行资格。product7精确选择不能混投，三方须同步采用product8；历史持久原件保持原样。

生成入口为 `scripts/build.mjs`；`sdk-inputs.json` 固定历史消费者与静态运行依赖，`sdk-contract.json` 固定完整契约基线清单。构建先核原件字节，再归并产品模型、路由、选择及类型；SchemaRef采用完整input／result文档的JCS摘要，RegistryRef采用已重绑Registry的JCS摘要，完整selection采用制品清单的JCS摘要。制品字节另以SHA-256核验，不混用三种摘要。

所有原有HTTP、WS、worker及面板根继续纳入生成和严格解码；worker IPC显式升级为 `ipc/0.16.0-reference-optional-draft.1`，面板通道仍为0.3，订阅仍为0.2。新旧选择与IPC版本不能混用，不静默回退；旧panel4文件保持原字节。构建期使用锁定的Schema和类型生成依赖，运行包不包含动态编译或外部npm依赖。

执行IPC按 `execution-capabilities.json` 协商。HELLO只宣告当前装配已实现的能力，HELLO_ACK选择两端交集及完整依赖，至少具备监督运行域、双向日志和终端关闭三项。两端对每条业务帧在严格解码之后、领域副作用之前调用 `assertDeviceExecutionFeatures`；未知、重复、缺依赖的能力或未协商路径均拒绝并关闭会话。握手成功仍为closed，不授予设备写权，不降低Guard、持久日志、授权、Ownership、许可单次消费或证据要求。

普通手动即时路径要求完整manual能力组；面板、自动化、取消、参考时间、协议重传与保护执行分别增加对应要求，业务正文中的来源、时间和屏障集合同样受检查。未选择相应能力时，OPEN中的运行／取消快照只能为空，参考时间快照默认仍须满足完整Schema；明确选择reference_time_absent且未选择任何reference能力时，OPEN必须保留字段并可置为null，ACK对应Ref也为null。该分支没有参考时间资格，TIME消息、需要UTC的Guard与定时请求仍在领域副作用前拒绝；不得伪造provider、State或时间代次。已选择reference能力时禁止null，后续启用必须换会话重新准入。`protection_execution` 是新版本的明确能力；ordinary开闸不隐含支持保护发送。能力交集固定于会话；变化必须结束原会话并以新的受监督运行重新准入。静态消息目录和能力清单不代表当前Controller或Worker已经实现这些能力，装配层不得直接宣告全部清单。

`initial_control_fence` 单独允许首个关闭屏障：FENCE及确认必须是零签发、空普通／传输／取消账本、gate revision 1、首次尝试且无前驱。确认还须无丢弃、在途和未决命令。它不包含OPEN、非空屏障、后继尝试或设备写权限；这些路径继续要求完整manual及对应能力。控制权、当前连接、原始账本和持久消息来源仍由装配层验证，能力标志不能代替来源证据。

增量闭环是首期实现的中间里程碑；面板、自动化、取消、参考时间及其他既定功能和最终验收范围保持不变。

product4将命令记录及其快照、面板投影的 `accepted_at` 显式扩为参考时间戳或null。无参考时间的即时命令保存null；Controller必须另行持久保存实际受理单调域、tick和原截止，查询不使用当前系统时间补填。完整记录中null只允许immediate排期，定时命令仍须可信参考时间。已有参考时间戳的格式保持不变，字段不得省略。历史product3选择不能混投；此变更不把认证时钟升级为参考时钟，也不改变最终参考时间功能范围。

注销使用当前Cookie、CSRF和精确Origin，无目标body，不要求auth.manage或近期认证。202的 `operation_ref` 绑定服务、数据库、操作身份和修订；`propagation` 保留RevocationRecord字段，固定目标上限4096，与会话账本一致。Controller将持久session撤销floor投影为该session操作的issuer_commit_revision，将同一不可变事务身份投影为audit_id。未取得目标receipt时只能返回accepted与空receipts，不构造applied或假receipt；查询／远端消费和完整审计API仍须实施。

SDK的 `logout()` 无自动重试，完成或失败后清除内存认证材料。202只证明本地受理，401或本地清理都不证明传播完成。Controller发送202前再次核对已提交注销事实与认证时钟；结果未知保持错误，不补造成功或替用户重发。

当前仍保持 `approved=false`、`runtime_ready=false`、`advertisable=false`。完整主体视图、服务身份、配对、权限收紧及其他DF01差集仍须按既定首期范围生成并实现；本开发选择不代表最终发行接受集、生产认证资格、浏览器或设备验收。

product5保留product4行为，为已配对服务的introspect响应增加必填的recent_authentication：active人员快照含签发方实际会话的近期认证区间及同一session修订；服务主体或inactive结果为null。该区间可以已经到期，普通读取不能据此推断当前仍有管理资格。接收方必须核对它与snapshot的会话身份一致，并以自己的认证时间上界检查expires_at；不能从token TTL重建近期认证。

introspect新增必填X-LeafSeamer-Pairing头，选择接收端本地配对记录。选择器、audience和challenge均不授予服务身份；只有当前TLS对端匹配已激活记录且具备auth.introspect用途才可核验。required_revision是签发方授权账本的整体修订下界，不能用主体、策略或会话修订替代；响应绑定原challenge。历史product4响应不带近期认证证明，不能作为product5解析或管理授权来源。快照新鲜度从接收方发起挑战的原始单调时刻计算，重传或收包不续期。


product6新增 queryBindingCandidate、approveDefinitionBindings、getBindingApproval、revokeBindingApproval、lookupBindingApproval。候选来自具名配对读取，批准请求只选择来源、精确注册和原审阅摘要，不能提交绑定正文或批准标志。批准与撤销要求真实人员、近期认证、双端auth.manage交集、定义范围，以及本Seamer发出的上下文和Origin／CSRF；同事务计入上下文额度，精确重放不重复计费。查询批准要求auth.read，查本人请求还须request.read。候选不是持续来源租约，批准仅用于definition_compile，不替代发布来源核验或RunGrant。

公共视图保留完整绑定bundle；approval_ref引用内部不可变批准原件，摘要不等于公共投影摘要。查原固定request_id、定义与原业务请求完整JCS摘要：批准请求为request_id、approval_id、definition_id、expected_bundle_digest；撤销为request_id、approval_id、expected_revision。上下文和来源定位器不进入此摘要；新上下文仍必须重新通过当前写权限检查，查原不要求旧写上下文有效。撤销后查原可返回第一版批准，不能据此判定当前有效。产品5选择不能混投，既有IPC版本与能力协商不变。


五项绑定批准响应采用契约固定的扫描预算：512KiB、深度48、131072值节点、65536对象成员、键4KiB、单字符串256KiB和1000毫秒解析期限；范围只覆盖这些响应，不改变请求或其它操作的默认预算。超限仍拒绝，不截断、不自动重试。产品适配器按固定操作元数据采用预算，旧适配器原件不变；认证身份、配对、来源句柄及已受理命令的原截止均不延长，响应解析后继续核当前授权。

设备模块采集通道独立新增显式 `device-module/4`，公共product6及设备执行IPC选择保持不变。v3仅接受原消息，v4增加采集启动、批次读取、精确确认与停止，通道版本从LOAD起固定。原单调采集区间、连续序号和批次正文不得在重读时重新生成；故障状态不能被后续active响应清除。模块确认仅用于释放有界缓存，不能解释为规范事件摄取、执行成功、完整保护或RunGrant。具体模块的基线和事件正文分别位于 `baseline` 与 `payload`，模块Schema和当前来源批准仍须独立核验。

product7采用C05第17／19节与DF03第20节的事件时间模型。SourceBindingRef以target区分device和data_source，后者仅允许sampled并绑定同一owner的来源、运行及观察绑定引用。Origin必须携带可空source_time_ref，整个Origin参与JCS摘要，旧正文不能在新选择下省略该字段。SourceTimeEvidence保存来源身份、完整QualifiedValue摘要、捕获语义、域及原区间；无参考UTC时reference_context_ref与utc_interval同时为null。时间原件摘要仅排除自身digest，Origin引用其固定摘要，不建立双向摘要循环。

AgeEvidence固定首次接收与求值时刻，trusted_utc、causal_capture、local_capture及unproven各自关闭其他分支字段。unproven年龄上下界为null并带原因，不补零。FirstObservation采用完整owner scope的AgeEvidenceRef。双方新增精确摘要查询的getSourceTimeEvidence及getEventAgeEvidence声明，复用配对mTLS、当前对象授权、no-store和选择检查，权限为events.internal.read；仅可由所属服务交付自己的原件，不授全局枚举。

product7的来源键、来源绑定及事件标识沿用程序生命周期的统一Id规则，保留真实设备与运行成员名称中的点号和冒号，长度限制为128。来源引用保持原身份，不通过重命名设备、成员或事件绕过校验；非法字符与超长标识继续拒绝。

`@leafseamer/sdk/event-time`提供静态结构、区间顺序、来源关联及摘要核验。通过这些检查不证明引用当前、采集资格可信、UTC相容或可触发；服务仍须解析实际平台／参考／捕获原件，执行漂移包络的年龄计算及撤销、连续性、同writer提交和消费前重核。SDK不从认证时钟、接收墙钟或自报年龄制造证据；当前新增内部读取声明不代表服务处理器已实现。执行IPC与模块IPC版本保持原选择，公共product6选择不能混投到product7。

product10 新增只读操作 `getExecutionStep(runId, executionId, stepId)`。Seamer 按所属定义核验 `run.read`，恢复执行另需人员身份。响应分别给出命令引用、终态、运行保护和结算状态，缺少证据的字段返回 null。精确选择要求各业务端同步采用。

## product14 人员确认场景目录

Controller 的 POST /api/v1/devices/{device_id}/scene-catalog/confirm 使用人员访问令牌、同源 CSRF、device.read 和 extension.manage。请求包含 request_id 与 expected_catalog_digest，摘要按读取结果的 data 对象规范化后计算 SHA-256。确认只绑定当前设备会话的完整待确认目录，成功返回已确认目录。同一会话重投相同请求返回同一结果。目录变化或确认冲突须重新读取，响应丢失时先查当前目录。确认不授予控制权、不开闸、不派发。product13 与 product14 按完整选择隔离。

## product15 人员准备本次切换

Controller 的 POST /api/v1/devices/{device_id}/scene-catalog/prepare-cut 只接受当前手动控制人员。近期认证、同源 CSRF、device.read、control.read、device.recover 和 device.command 均须有效。请求使用新 UUID、已确认目录 data 摘要和控制记录的 record_digest，服务按当前监督实例、评估器和资源重核。响应绑定同一请求与目录，含就绪控制记录及向下取整的剩余毫秒数。浏览器从发出请求前开始保守计时，过期或响应丢失不得自动再次准备。准备不提交命令。人员另行选择目标并提交切换，原命令仍逐笔核验。product14 与 product15 不混用。
