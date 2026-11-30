/* Browser-only "backend": same API as the Spring Boot version, data stored in localStorage */
const today=()=>new Date().toISOString().slice(0,10);
const SKILLS=["java","spring boot","spring","hibernate","mysql","sql","react","javascript","html","css","bootstrap","python","django","node.js","aws","docker","kubernetes","git","rest api","machine learning","data analysis","excel","communication","leadership","testing","kotlin","angular","c++","linux","typescript","mongodb","postgresql","jenkins"];
const detect=t=>{t=" "+t.toLowerCase().replace(/[^a-z0-9+#. ]/g," ").replace(/\.(\s|$)/g," ")+" ";return SKILLS.filter(s=>t.includes(" "+s+" ")||t.includes(" "+s+"s "));};
const splitSk=s=>new Set((s||"").toLowerCase().split(",").map(x=>x.trim()).filter(Boolean));
function aiAnalyze(text){
  const l=text.toLowerCase(),sk=detect(text);let years=0,m;const re=/(\d{1,2})\+?\s*(?:years|yrs|year)/g;
  while((m=re.exec(l)))years=Math.max(years,+m[1]);
  const proj=l.includes("project"),cert=l.includes("certif"),st=[],wk=[];
  if(sk.length>=6)st.push("Wide technical skill set ("+sk.length+" skills detected)");else if(sk.length>=3)st.push("Good core skills detected");
  if(years>=3)st.push(years+"+ years of experience");if(proj)st.push("Hands-on project experience");if(cert)st.push("Certifications mentioned");
  if(sk.length<4)wk.push("Add more relevant skills");if(!years)wk.push("Mention your years of experience clearly (e.g. '2 years')");
  if(!proj)wk.push("Add project descriptions");if(!cert)wk.push("Add certifications or courses");if(l.length<400)wk.push("Resume looks very short");
  return {skills:sk,years,strengths:st,weaknesses:wk,score:Math.min(100,sk.length*8+Math.min(years,10)*3+(proj?10:0)+(cert?10:0))};
}
function aiRecommend(us,jobs){
  const mine=splitSk(us),out=[];
  for(const j of jobs){const req=[...splitSk(j.skills)];if(!req.length)continue;const hit=req.filter(x=>mine.has(x)).length;if(!hit)continue;out.push({job:j,match:Math.round(100*hit/req.length)});}
  return out.sort((a,b)=>b.match-a.match).slice(0,10);
}
function aiChat(msg,n){
  const m=msg.toLowerCase();
  if(/\b(hi|hello|hey|vanakkam)\b/.test(m))return "Hi! 👋 I'm your AI career assistant. Ask me about jobs, resume tips, interview prep or skills to learn.";
  if(m.includes("resume")||m.includes("cv"))return "Resume tips: keep it 1-2 pages, list skills and years of experience, add 2-3 projects with results, and include certifications. Try the 'AI Resume' analyzer!";
  if(m.includes("interview"))return "Interview prep: revise core concepts of your skills, practise STAR-method answers, prepare 2 project explanations and questions for the interviewer.";
  if(m.includes("salary")||m.includes("pay"))return "Salary depends on skills, experience and city. Check the salary range on each job card and negotiate based on your skill match.";
  if(m.includes("learn")||m.includes("skill")||m.includes("roadmap"))return "Popular combo: Java + Spring Boot + MySQL + React + Git. Add Docker/AWS for higher-paying roles. Build 2-3 real projects.";
  if(/java|react|python|job|apply/.test(m))return "We have "+n+" jobs open. Use the search box on the Jobs page (try a skill name) or save your skills in the Dashboard for AI recommendations.";
  return "I can help with job search, resume tips, interview prep and skill roadmaps. Ask me something like 'How to prepare for a Java interview?'";
}
function seed(){
  const d={seq:1,users:[],jobs:[],apps:[]};
  const u=(name,email,password,role,skills)=>{const x={id:d.seq++,name,email,password,role,skills};d.users.push(x);return x;};
  u("Admin","admin@demo.com","admin123","ADMIN","");
  const rec=u("Recruiter Ravi","recruiter@demo.com","demo123","RECRUITER","");
  u("Candidate Kumar","candidate@demo.com","demo123","CANDIDATE","java, spring boot, mysql");
  const j=(title,company,location,salary,skills,description)=>d.jobs.push({id:d.seq++,title,company,location,salary,skills,description,recruiterId:rec.id,postedAt:today()});
  j("Java Backend Developer","TechNova","Chennai","₹6-10 LPA","java, spring boot, mysql, rest api","Build REST APIs using Spring Boot and MySQL.");
  j("React Frontend Developer","PixelWorks","Bangalore","₹7-12 LPA","react, javascript, html, css, bootstrap","Create responsive UIs with React and Bootstrap.");
  j("Full Stack Developer","CodeCraft","Coimbatore","₹8-14 LPA","java, spring boot, react, mysql, git","Work on both Spring Boot backend and React frontend.");
  j("Python Data Analyst","DataHive","Hyderabad","₹5-9 LPA","python, sql, excel, data analysis","Analyse data and build dashboards.");
  j("DevOps Engineer","CloudNine","Pune","₹9-15 LPA","aws, docker, kubernetes, linux, git","Manage CI/CD and cloud infrastructure.");
  j("Software Tester","QualityFirst","Madurai","₹4-7 LPA","testing, sql, java, communication","Manual and automation testing.");
  return d;
}
const db=()=>{let d=JSON.parse(localStorage.getItem('jp_db')||'null');if(!d){d=seed();sv(d);}return d;};
const sv=d=>localStorage.setItem('jp_db',JSON.stringify(d));
const safe=u=>({id:u.id,name:u.name,email:u.email,role:u.role,skills:u.skills});
function auth(d,...roles){
  const u=S&&d.users.find(x=>String(x.id)===S.token);
  if(!u)throw new Error('Login required');
  if(roles.length&&!roles.includes(u.role))throw new Error('Not allowed');
  return u;
}
async function api(p,m='GET',b,isForm){
  const [pt,qs]=p.split('?'),qp=new URLSearchParams(qs||''),d=db(),k=m+' '+pt;let x;
  if(k==='POST /register'){
    const email=(b.email||'').trim().toLowerCase();
    if(!email||(b.password||'').length<4)throw new Error('Valid email and password (min 4 chars) required');
    if(d.users.find(u=>u.email===email))throw new Error('Email already registered');
    const u={id:d.seq++,name:b.name||'User',email,password:b.password,role:b.role==='RECRUITER'?'RECRUITER':'CANDIDATE',skills:b.skills||''};
    d.users.push(u);sv(d);return {token:String(u.id),user:safe(u)};
  }
  if(k==='POST /login'){
    const u=d.users.find(u=>u.email===(b.email||'').trim().toLowerCase());
    if(!u||u.password!==b.password)throw new Error('Invalid email or password');
    return {token:String(u.id),user:safe(u)};
  }
  if(k==='GET /me')return safe(auth(d));
  if(k==='PUT /me/skills'){const u=auth(d);u.skills=b.skills||'';sv(d);return safe(u);}
  if(k==='GET /jobs'){const q=(qp.get('q')||'').trim().toLowerCase();
    return d.jobs.filter(j=>!q||(j.title+' '+j.company+' '+j.skills).toLowerCase().includes(q)).sort((a,b)=>b.id-a.id);}
  if(k==='POST /jobs'){const u=auth(d,'RECRUITER','ADMIN');const j={...b,id:d.seq++,recruiterId:u.id,postedAt:today()};d.jobs.push(j);sv(d);return j;}
  if(k==='GET /jobs/recommended'){const u=auth(d,'CANDIDATE');return aiRecommend(u.skills,d.jobs);}
  if((x=pt.match(/^\/jobs\/(\d+)\/apply$/))&&m==='POST'){
    const u=auth(d,'CANDIDATE'),id=+x[1],j=d.jobs.find(j=>j.id===id);
    if(!j)throw new Error('Job not found');
    if(d.apps.find(a=>a.jobId===id&&a.candidateId===u.id))throw new Error('You already applied to this job');
    const a={id:d.seq++,jobId:id,jobTitle:j.title,candidateId:u.id,candidateName:u.name,status:'APPLIED',appliedAt:today()};
    d.apps.push(a);sv(d);return a;
  }
  if(k==='GET /applications/mine'){const u=auth(d,'CANDIDATE');return d.apps.filter(a=>a.candidateId===u.id);}
  if(k==='GET /applications/recruiter'){const u=auth(d,'RECRUITER');const ids=d.jobs.filter(j=>j.recruiterId===u.id).map(j=>j.id);return d.apps.filter(a=>ids.includes(a.jobId));}
  if((x=pt.match(/^\/applications\/(\d+)\/status$/))&&m==='PUT'){
    const u=auth(d,'RECRUITER'),a=d.apps.find(a=>a.id===+x[1]);if(!a)throw new Error('Not found');
    const j=d.jobs.find(j=>j.id===a.jobId);if(!j||j.recruiterId!==u.id)throw new Error('Not your job');
    a.status=qp.get('status');sv(d);return a;
  }
  if(k==='POST /resume/analyze'){
    auth(d,'CANDIDATE');const f=b.get('file');const text=f?await f.text():(b.get('text')||'');
    if(!text.trim())throw new Error('Could not read text from the file');return aiAnalyze(text);
  }
  if(k==='POST /chat')return {reply:aiChat(b.message||'',d.jobs.length)};
  if(k==='GET /admin/stats'){auth(d,'ADMIN');const c=r=>d.users.filter(u=>u.role===r).length;
    return {users:d.users.length,candidates:c('CANDIDATE'),recruiters:c('RECRUITER'),jobs:d.jobs.length,applications:d.apps.length,userList:d.users.map(safe)};}
  throw new Error('Unknown API: '+k);
}
