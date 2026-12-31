import { assertValidToolDefinitions } from '../core/spec-engine.js'
/**
 * Task, Worker & Production Board registrar (21 tools) (phase31 index.js split).
 * Preserves exact tool names, schemas, descriptions, and handlers.
 */
export function registerTaskAndWorkerTools({ arr, makeTool, obj, replayTaskEvents, store, str, summarizeProductionBoard, summarizeProductionTask, workers }) {
  return assertValidToolDefinitions('task-and-worker-tools', [
    makeTool('creative_task_create','创建可恢复的创作任务；每个步骤可声明副作用、风险等级、审批策略和所需能力。',{title:str,goal:str,steps:arr,id:str},['title','goal'],a=>store.createTask(a)),
    makeTool('creative_worker_list','查看由宿主显式创建的 Worker 运行状态、当前任务和运行指标；不会自动创建或启动 Worker。',{},[],async()=>({workers:[...workers.values()].map(worker=>worker.status)})),
    makeTool('creative_worker_run_once','让一个已显式注册的 Worker 执行一次任务领取与处理；遵循任务审批和执行授权。',{workerId:str},['workerId'],async a=>{const worker=workers.get(a.workerId);if(!worker)return {ok:false,error:'worker not registered'};return {ok:true,result:await worker.runOnce(),status:worker.status}}),
    makeTool('creative_worker_start','启动一个已显式注册的 Worker 后台轮询；不会创建 Worker 或授予额外权限。',{workerId:str},['workerId'],async a=>{const worker=workers.get(a.workerId);if(!worker)return {ok:false,error:'worker not registered'};worker.start();return {ok:true,started:true,status:worker.status}}),
    makeTool('creative_worker_stop','停止一个已显式注册的 Worker，并等待当前任务安全释放。',{workerId:str},['workerId'],async a=>{const worker=workers.get(a.workerId);if(!worker)return {ok:false,error:'worker not registered'};await worker.stop();return {ok:true,stopped:true,status:worker.status}}),
    makeTool('creative_task_approval_list','列出等待人工审批的步骤及其风险、副作用与能力范围。',{},[],()=>store.listPendingApprovals()),
    makeTool('creative_task_approval_page','分页读取专用审批待办索引，适合大量待审核步骤。',{limit:{type:'integer',minimum:1,maximum:100},cursor:{type:'integer',minimum:0}},[],a=>store.listPendingApprovalsPage(a)),
    makeTool('creative_task_approval_decide','批准或拒绝一个待审批步骤；批准后任务重新进入队列，授权只覆盖当前步骤定义。',{id:str,stepId:str,decision:{type:'string',enum:['approved','rejected']},reviewer:str,note:str},['id','stepId','decision'],a=>store.decideStepApproval(a.id,a.stepId,a.decision,a.reviewer||'operator',a.note||'')),
    makeTool('creative_task_list','列出持久化任务与状态（兼容完整列表）。',{},[],async()=>{const tasks=await store.listTasks();return {ok:true,count:tasks.length,tasks}}),
    makeTool('creative_production_board','生成 AI 视频制作总览：任务进度、当前阶段、审批阻塞、失败步骤和各制作阶段统计。',{status:str,limit:{type:'integer',minimum:1,maximum:100},cursor:{type:'integer',minimum:0}},[],async a=>{const page=await store.listTasksPage({status:a.status||null,limit:a.limit||50,cursor:a.cursor||0});const records=await Promise.all((page.items||[]).map(item=>store.getTask(item.id)));return {...summarizeProductionBoard(records.filter(Boolean)),page:{total:page.total,limit:page.limit,cursor:page.cursor,nextCursor:page.nextCursor,hasMore:page.hasMore}}}),
    makeTool('creative_production_board_task','查看单个视频制作任务的阶段进度、活跃步骤、审批阻塞、失败记录和最近事件。',{id:str},['id'],async a=>{const task=await store.getTask(a.id);return task?{ok:true,board:summarizeProductionTask(task)}:{ok:false,error:'task not found'}}),
    makeTool('creative_task_page','按页读取任务摘要，可按状态筛选；避免每次返回全部任务。',{status:str,limit:{type:'integer',minimum:1,maximum:100},cursor:{type:'integer',minimum:0}},[],a=>store.listTasksPage(a)),
    makeTool('creative_task_events','从事件游标增量读取单个任务事件；适合长任务状态追踪。',{id:str,after:{type:'integer',minimum:0},limit:{type:'integer',minimum:1,maximum:200}},['id'],a=>store.readTaskEvents(a.id,{after:a.after,limit:a.limit})),
    makeTool('creative_task_replay','按事件序列回放任务执行历史，支持游标续读；保留事件截断信息，不伪造缺失事件。',{id:str,after:{type:'integer',minimum:0},limit:{type:'integer',minimum:1,maximum:200}},['id'],a=>replayTaskEvents(store,a.id,{after:a.after,limit:a.limit})),
    makeTool('creative_task_claim','Worker 原子领取最早的 queued 任务，或接管租约已过期的 running 任务。',{workerId:str,leaseMs:{type:'number'}},['workerId'],a=>store.claimNextTask(a.workerId,a.leaseMs)),
    makeTool('creative_task_heartbeat','续租当前 Worker 持有的任务。',{id:str,workerId:str,leaseMs:{type:'number'}},['id','workerId'],a=>store.heartbeatTask(a.id,a.workerId,a.leaseMs)),
    makeTool('creative_task_release','Worker 主动释放任务并将其暂停。',{id:str,workerId:str,note:str},['id','workerId'],a=>store.releaseTask(a.id,a.workerId,a.note)),
    makeTool('creative_task_get','读取任务、步骤、事件和检查点。',{id:str},['id'],a=>store.getTask(a.id)),
    makeTool('creative_task_transition','更新任务状态。合法状态迁移会被强制校验。',{id:str,status:str,note:str,workerId:str},['id','status'],a=>store.transition(a.id,a.status,a.note||'',a.workerId||null)),
    makeTool('creative_task_step_update','更新任务步骤状态，记录开始、完成、失败或跳过。',{id:str,stepId:str,status:str,output:obj,error:str,workerId:str},['id','stepId','status'],a=>store.updateStep(a.id,a.stepId,a.status,{output:a.output,error:a.error},a.workerId||null)),
    makeTool('creative_task_checkpoint','为 running 任务的指定步骤写入原子检查点。',{id:str,stepId:str,data:obj,workerId:str},['id','stepId','data'],a=>store.checkpoint(a.id,a.stepId,a.data,a.workerId||null)),
  ], { requireExecute: false, requireDescription: false })
}
