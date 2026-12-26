import { createHash } from 'node:crypto'
const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex')
export function createRenderManifest(input={}){
  const fps=Number(input.fps),durationSec=Number(input.durationSec),segmentFrames=Math.floor(Number(input.segmentFrames||Math.max(120,Math.round(fps*5)))),totalFrames=Math.ceil(durationSec*fps)
  if(!Number.isFinite(fps)||fps<=0||fps>240)throw new RangeError('fps must be within (0, 240]')
  if(!Number.isFinite(durationSec)||durationSec<=0||durationSec>86400)throw new RangeError('durationSec must be within (0, 24h]')
  if(!Number.isInteger(segmentFrames)||segmentFrames<1||segmentFrames>fps*600)throw new RangeError('segmentFrames must be a positive integer no greater than 10 minutes')
  const segments=[];for(let start=0,index=0;start<totalFrames;start+=segmentFrames,index++){const end=Math.min(totalFrames,start+segmentFrames);segments.push({id:`seg-${String(index+1).padStart(4,'0')}`,startFrame:start,endFrame:end,frameCount:end-start,status:'pending',inputHash:null,outputHash:null,doneMarker:null})}
  const manifest={schemaVersion:1,rendererId:input.rendererId||'unassigned',fps,durationSec,totalFrames,segmentFrames,projectHash:hash(input.project||{}),segments,createdAt:input.createdAt||null};manifest.manifestHash=hash({...manifest,manifestHash:undefined});return manifest
}
export function verifySegmentCompletion(manifest,segmentId,receipt={}){
  const segment=manifest?.segments?.find(x=>x.id===segmentId);if(!segment)return {ok:false,reason:'segment-not-found'}
  if(receipt.startFrame!==segment.startFrame||receipt.endFrame!==segment.endFrame)return {ok:false,reason:'frame-range-mismatch'}
  if(typeof receipt.inputHash!=='string'||receipt.inputHash.length!==64||typeof receipt.outputHash!=='string'||receipt.outputHash.length!==64)return {ok:false,reason:'missing-or-invalid-hash'}
  if(receipt.projectHash!==manifest.projectHash)return {ok:false,reason:'project-hash-mismatch'}
  if(receipt.status!=='completed')return {ok:false,reason:'segment-not-completed'}
  return {ok:true,segment:{...segment,status:'completed',inputHash:receipt.inputHash,outputHash:receipt.outputHash,doneMarker:{version:1,verified:true,completedAt:receipt.completedAt||null}}}
}
export function summarizeRenderProgress(manifest){const rows=Array.isArray(manifest?.segments)?manifest.segments:[],completed=rows.filter(x=>x.status==='completed'&&x.doneMarker?.verified).length;return {total:rows.length,completed,pending:rows.length-completed,progress:rows.length?completed/rows.length:0,resumable:rows.filter(x=>x.status!=='completed'||!x.doneMarker?.verified).map(x=>x.id)}}
