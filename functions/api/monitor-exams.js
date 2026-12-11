import {json,requireSession} from "../_shared/auth.js";
import {ensureExamHistory} from "../_shared/exam-history.js";
import {ensureMonitorLinks} from "../_shared/exam-monitor.js";
import {evaluatorName} from "../_shared/portal.js";
export async function onRequestGet({request,env}){
 const a=await requireSession(request,env);if(a.response)return a.response;
 if(!a.session.modules.includes('provas'))return json({error:"Acesso exclusivo da monitoria."},403);
 const db=env.DB,user=a.session.user;await ensureExamHistory(db);await ensureMonitorLinks(db);
 const {results:exams}=await db.prepare("SELECT id,slug,title,description,total_points,active FROM exams ORDER BY created_at DESC").all();
 const name=await evaluatorName(db,user);
 for(const e of exams||[]){await db.prepare("INSERT INTO exam_monitor_links(token,exam_id,monitor_id,monitor_name,created_at) VALUES(?,?,?,?,?) ON CONFLICT(exam_id,monitor_id) DO UPDATE SET monitor_name=excluded.monitor_name").bind(crypto.randomUUID().replace(/-/g,""),e.id,user.id,name,new Date().toISOString()).run();}
 const {results:links}=await db.prepare("SELECT exam_id,token FROM exam_monitor_links WHERE monitor_id=?").bind(user.id).all();
 const {results}=await db.prepare("SELECT a.id,a.full_name,a.rg,a.score,a.total_points,a.correct_count,a.question_count,a.attempt_number,a.submitted_at,e.title AS exam_title,e.slug AS exam_slug FROM exam_monitor_attribution m JOIN exam_attempt_history a ON a.id=m.attempt_id JOIN exams e ON e.id=a.exam_id WHERE m.monitor_id=? AND a.archived_at IS NULL ORDER BY a.submitted_at DESC").bind(user.id).all();
 return json({exams:(exams||[]).map(e=>({...e,token:links.find(l=>l.exam_id===e.id)?.token})),results:results||[]});
}