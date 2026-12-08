import 'server-only';
import {z} from 'zod';
import {createSupabaseServerClient} from '@/server/supabase/server';
import {privateCoreOrigin} from '@/server/python-core';
import {configuredSameOrigin} from '@/server/request-origin';
import {boundedText} from '@/server/ai/python-offline';
import {workflowCommand,scheduleCommand,workflowRun,workflowSchedule,cancelStatus} from '@/lib/workflows';

export function workflowsAvailable(){
  return process.env.THINKFRAME_WORKFLOWS_ENABLED==='true' && process.env.THINKFRAME_RUST_TOOLS_ENABLED==='true';
}
export function schedulesAvailable(){
  return workflowsAvailable() && process.env.THINKFRAME_WORKFLOW_SCHEDULES_ENABLED==='true';
}
function fail(status:number){
  return Response.json({error:'Workflow operation was not confirmed. Refresh history before retrying.'},{
    status:[400,401,403,404,409,413,422,429,502,503].includes(status)?status:503,
    headers:{'Cache-Control':'no-store'}
  });
}
export async function workflowProxy(request:Request,schedules:boolean){
  if(schedules?!schedulesAvailable():!workflowsAvailable()) return fail(404);
  if(!configuredSameOrigin(request,process.env.NEXT_PUBLIC_APP_URL)) return fail(403);
  if(request.headers.get('content-type')?.split(';',1)[0].trim().toLowerCase()!=='application/json') return fail(400);
  let command;
  try{
    const raw:unknown=JSON.parse(await boundedText(request,65536));
    const parsed=(schedules?scheduleCommand:workflowCommand).safeParse(raw);
    if(!parsed.success)return fail(400);
    command=parsed.data;
  }catch{return fail(400);}
  try{
    const supabase=await createSupabaseServerClient();
    const {data:{user},error}=await supabase.auth.getUser();
    if(error||!user?.email_confirmed_at)return fail(401);
    const {data:{session},error:sessionError}=await supabase.auth.getSession();
    if(sessionError||!session||session.user.id!==user.id)return fail(401);
    const response=await fetch(new URL(schedules?'/v1/workflow-schedules':'/v1/workflows',privateCoreOrigin(process.env.PYTHON_CORE_URL??'')),{
      method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
      body:JSON.stringify(command),cache:'no-store',redirect:'error',signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)])
    });
    if(!response.ok){await response.body?.cancel();return fail(response.status);}
    if(response.status!==200)return fail(502);
    const raw:unknown=JSON.parse(await boundedText(response,2*1024*1024));
    let data:unknown;
    const bound=(row:{workspace_id:string;actor_id:string})=>row.workspace_id===command.workspace_id.toLowerCase()&&row.actor_id===user.id;
    if(command.operation==='list'){
      const rows=(schedules?z.array(workflowSchedule).max(20):z.array(workflowRun).max(10)).parse(raw);
      if(!rows.every(bound)||new Set(rows.map(row=>row.id)).size!==rows.length)return fail(502);
      data=rows;
    }else if(command.operation==='cancel'){
      data=cancelStatus.parse(raw);
    }else{
      const row=(schedules&&command.operation!=='trigger'?workflowSchedule:workflowRun).parse(raw);
      if(!bound(row)||(command.operation!=='trigger'&&row.id!==command.id.toLowerCase()))return fail(502);
      data=row;
    }
    return Response.json({data},{headers:{'Cache-Control':'no-store'}});
  }catch{return fail(503);}
}
