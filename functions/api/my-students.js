import {json,requireSession} from "../_shared/auth.js";
import {ensureExamHistory} from "../_shared/exam-history.js";
export async function onRequestGet({request,env}){
 const a=await requireSession(request,env);if(a.response)return a.response;
 if(!a.session.modules.includes('discentes')&&!a.session.modules.includes('provas'))return json({error:"Acesso exclusivo da monitoria."},403);
 const db=env.DB;await ensureExamHistory(db);
 const {results}=await db.prepare(`SELECT e.id,e.agp_name,e.rg,e.cpd_certified,e.professional_posture,e.teamwork,e.proactivity,e.practical_modulation,e.technical_knowledge,e.average,e.verdict,e.observations,e.created_at,e.updated_at,
 (SELECT COUNT(*) FROM exam_attempt_history a JOIN exams x ON x.id=a.exam_id WHERE x.slug='prova-integracao-2026-01' AND a.archived_at IS NULL AND lower(trim(a.rg))=lower(trim(e.rg)) AND lower(trim(a.full_name))=lower(trim(e.agp_name))) AS exam_count,
 (SELECT a.score FROM exam_attempt_history a JOIN exams x ON x.id=a.exam_id WHERE x.slug='prova-integracao-2026-01' AND a.archived_at IS NULL AND lower(trim(a.rg))=lower(trim(e.rg)) AND lower(trim(a.full_name))=lower(trim(e.agp_name)) ORDER BY a.submitted_at DESC,a.attempt_number DESC LIMIT 1) AS exam_score,
 (SELECT a.total_points FROM exam_attempt_history a JOIN exams x ON x.id=a.exam_id WHERE x.slug='prova-integracao-2026-01' AND a.archived_at IS NULL AND lower(trim(a.rg))=lower(trim(e.rg)) AND lower(trim(a.full_name))=lower(trim(e.agp_name)) ORDER BY a.submitted_at DESC,a.attempt_number DESC LIMIT 1) AS exam_total
 FROM evaluations e WHERE e.created_by_id=? AND e.deleted_at IS NULL ORDER BY e.updated_at DESC`).bind(a.session.user.id).all();
 return json({students:(results||[]).map(x=>{if(!a.session.modules.includes('discentes'))return {id:x.id,agp_name:x.agp_name,rg:x.rg,exam_count:x.exam_count,exam_score:x.exam_score,exam_total:x.exam_total};if(!a.session.modules.includes('provas'))return {...x,exam_count:0,exam_score:null,exam_total:null};return x;})});
}