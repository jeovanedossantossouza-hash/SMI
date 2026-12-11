import { json, requireSession } from "../../../_shared/auth.js";
import { ensureExamHistory } from "../../../_shared/exam-history.js";
import {ensureMonitorLinks,findMonitorLink} from "../../../_shared/exam-monitor.js";

export async function onRequestPost({ request, env, params }) {
  const auth = await requireSession(request, env);
  if (auth.response) return auth.response;
  const exam = await env.DB.prepare("SELECT id,questions_json,total_points,active,allow_retry FROM exams WHERE slug=?").bind(params.slug).first();
  if (!exam || !exam.active) return json({ error: "Esta prova não está disponível." }, 404);
  let data;
  try { data = await request.json(); } catch { return json({ error: "Respostas inválidas." }, 400); }
  const fullName = String(data.full_name || "").trim().slice(0,140);
  const rg = String(data.rg || "").trim().slice(0,40);
  if (fullName.length < 3 || rg.length < 3) return json({ error: "Informe seu nome completo e RG/matrícula." }, 400);
  const questions = JSON.parse(exam.questions_json);
  const answers = data.answers && typeof data.answers === "object" ? data.answers : {};
  if(Object.keys(answers).length!==questions.length || questions.some((q,i)=>!Number.isInteger(answers[String(i+1)])||answers[String(i+1)]<0||answers[String(i+1)]>=q.options.length))return json({error:"Responda todas as questões com alternativas válidas."},400);
  await ensureExamHistory(env.DB);
  await ensureMonitorLinks(env.DB);
  const token=String(data.monitor_token||"");
  const link=token?await findMonitorLink(env.DB,exam.id,token):null;
  if(token&&!link)return json({error:"Link individual inválido para esta prova."},400);
  let score=0, correct=0;
  questions.forEach((q,i)=>{ if(Number(answers[String(i+1)])===q.correct){score+=q.points;correct++;} });
  const now=new Date().toISOString(), id=crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO exam_profiles (discord_id,discord_name,full_name,rg,created_at,updated_at)
    VALUES (?,?,?,?,?,?) ON CONFLICT(discord_id) DO UPDATE SET discord_name=excluded.discord_name,full_name=excluded.full_name,rg=excluded.rg,updated_at=excluded.updated_at`)
    .bind(auth.session.user.id,auth.session.user.name,fullName,rg,now,now).run();
  const insert=env.DB.prepare(`INSERT INTO exam_attempt_history (id,exam_id,discord_id,discord_name,full_name,rg,answers_json,score,total_points,correct_count,question_count,submitted_at,questions_snapshot,attempt_number)
  SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,COALESCE((SELECT MAX(attempt_number) FROM exam_attempt_history WHERE exam_id=?2 AND discord_id=?3),0)+1
  WHERE (SELECT COUNT(*) FROM exam_attempt_history WHERE exam_id=?2 AND discord_id=?3 AND archived_at IS NULL)<COALESCE((SELECT max_attempts FROM exam_attempt_limits WHERE exam_id=?2 AND discord_id=?3),1)
  AND EXISTS(SELECT 1 FROM exams WHERE id=?2 AND active=1)`).bind(id,exam.id,auth.session.user.id,auth.session.user.name,fullName,rg,JSON.stringify(answers),score,exam.total_points,correct,questions.length,now,exam.questions_json);
  const statements=[insert];
  if(link)statements.push(env.DB.prepare("INSERT INTO exam_monitor_attribution(attempt_id,token,monitor_id,monitor_name,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM exam_attempt_history WHERE id=?)").bind(id,link.token,link.monitor_id,link.monitor_name,now,id));
  const [result]=await env.DB.batch(statements);
  if(!result.meta?.changes)return json({error:"Não há tentativas disponíveis ou a prova foi desativada."},409);
  return json({ result:{ score,total_points:exam.total_points,correct_count:correct,question_count:questions.length,submitted_at:now } },201);
}
