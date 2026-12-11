import {json,requireSession} from "../_shared/auth.js";
export async function onRequestGet({request,env}){
 const a=await requireSession(request,env);if(a.response)return a.response;
 if(!a.session.modules.includes('provas'))return json({error:"Acesso exclusivo da monitoria."},403);
 const {results}=await env.DB.prepare("SELECT slug,title,description,total_points,active FROM exams ORDER BY created_at DESC").all();
 return json({exams:results||[]});
}