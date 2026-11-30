const $=s=>document.querySelector(s);
let S=JSON.parse(localStorage.getItem('s')||'null'), lastSkills=[];
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function save(s){S=s; s?localStorage.setItem('s',JSON.stringify(s)):localStorage.removeItem('s');}
function nav(){
  const r=S&&S.user.role;
  $('#nav').innerHTML='<a class="nav-link" href="#/">Jobs</a>'+(S?
    (r==='CANDIDATE'?'<a class="nav-link" href="#/resume">AI Resume</a>':'')+
    '<a class="nav-link" href="#/dashboard">Dashboard</a><a class="nav-link" href="#/" onclick="logout()">Logout ('+esc(S.user.name)+')</a>'
    :'<a class="nav-link" href="#/login">Login</a><a class="nav-link" href="#/register">Register</a>');
}
function logout(){save(null);route();}

const badges=s=>(s||'').split(',').filter(x=>x.trim()).map(x=>`<span class="badge bg-light text-dark border me-1">${esc(x.trim())}</span>`).join('');
const statusBadge=s=>`<span class="badge bg-${{APPLIED:'secondary',SHORTLISTED:'info',INTERVIEW:'warning',REJECTED:'danger',HIRED:'success'}[s]||'secondary'}">${esc(s)}</span>`;
const table=(h,rows)=>rows.length?`<div class="table-responsive card card-body"><table class="table mb-0"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="text-muted">Nothing here yet.</p>';
const jobCard=(j,m)=>`<div class="card job-card mb-3"><div class="card-body d-flex justify-content-between flex-wrap gap-2"><div>
  <h5 class="mb-1">${esc(j.title)} ${m!=null?`<span class="badge bg-success">${m}% match</span>`:''}</h5>
  <div class="text-muted">${esc(j.company)} • ${esc(j.location)} • ${esc(j.salary)}</div>
  <p class="my-2 small">${esc(j.description)}</p>${badges(j.skills)}</div>
  ${(!S||S.user.role==='CANDIDATE')?`<div><button class="btn btn-primary" onclick="apply(${j.id})">Apply</button></div>`:''}</div></div>`;

async function home(q){
  q=q||'';
  $('#app').innerHTML=`<div class="hero p-4 mb-4 rounded text-white"><h2>Find your next job with AI 🚀</h2>
  <div class="input-group mt-3"><input id="q" class="form-control" placeholder="Search title, skill or company" value="${esc(q)}" onkeydown="if(event.key==='Enter')home(this.value)">
  <button class="btn btn-warning" onclick="home($('#q').value)">Search</button></div></div><div id="list"></div>`;
  const jobs=await api('/jobs?q='+encodeURIComponent(q));
  $('#list').innerHTML=jobs.map(j=>jobCard(j)).join('')||'<p class="text-muted">No jobs found.</p>';
}
async function apply(id){
  if(!S){location.hash='#/login';return;}
  try{await api('/jobs/'+id+'/apply','POST');alert('Applied successfully ✅');}catch(e){alert(e.message);}
}

function loginPage(){
  $('#app').innerHTML=`<div class="col-md-5 mx-auto card card-body"><h4>Login</h4>
  <form onsubmit="return doLogin(event)"><input id="e" class="form-control mb-2" placeholder="Email" required>
  <input id="p" type="password" class="form-control mb-2" placeholder="Password" required><button class="btn btn-primary w-100">Login</button></form>
  <small class="mt-3 text-muted">Demo logins:<br>candidate@demo.com / demo123<br>recruiter@demo.com / demo123<br>admin@demo.com / admin123</small></div>`;
}
async function doLogin(ev){ev.preventDefault();try{save(await api('/login','POST',{email:$('#e').value,password:$('#p').value}));location.hash='#/dashboard';route();}catch(e){alert(e.message);}return false;}
function registerPage(){
  $('#app').innerHTML=`<div class="col-md-5 mx-auto card card-body"><h4>Register</h4>
  <form onsubmit="return doReg(event)"><input id="n" class="form-control mb-2" placeholder="Full name" required>
  <input id="e" type="email" class="form-control mb-2" placeholder="Email" required><input id="p" type="password" class="form-control mb-2" placeholder="Password (min 4)" required>
  <select id="r" class="form-select mb-2"><option value="CANDIDATE">I'm looking for a job</option><option value="RECRUITER">I'm hiring</option></select>
  <input id="s" class="form-control mb-2" placeholder="Skills (java, react, sql) - for candidates">
  <button class="btn btn-primary w-100">Create account</button></form></div>`;
}
async function doReg(ev){ev.preventDefault();try{save(await api('/register','POST',{name:$('#n').value,email:$('#e').value,password:$('#p').value,role:$('#r').value,skills:$('#s').value}));location.hash='#/dashboard';route();}catch(e){alert(e.message);}return false;}

async function dash(){const r=S.user.role; return r==='CANDIDATE'?dashCand():r==='RECRUITER'?dashRec():dashAdmin();}
async function dashCand(){
  const [me,rec,apps]=await Promise.all([api('/me'),api('/jobs/recommended'),api('/applications/mine')]);
  $('#app').innerHTML=`<h3>Welcome, ${esc(me.name)} 👋</h3>
  <div class="card card-body mb-4"><label class="fw-bold">My skills (comma separated)</label>
  <div class="input-group"><input id="sk" class="form-control" value="${esc(me.skills)}"><button class="btn btn-primary" onclick="saveSkills()">Save</button></div>
  <a href="#/resume" class="small mt-2">Or upload your resume for AI analysis →</a></div>
  <h4>🤖 AI Recommended Jobs</h4>${rec.map(x=>jobCard(x.job,x.match)).join('')||'<p class="text-muted">Add your skills to get recommendations.</p>'}
  <h4 class="mt-4">My Applications</h4>${table(['Job','Date','Status'],apps.map(a=>[esc(a.jobTitle),esc(a.appliedAt),statusBadge(a.status)]))}`;
}
async function saveSkills(){try{await api('/me/skills','PUT',{skills:$('#sk').value});dashCand();}catch(e){alert(e.message);}}

async function dashRec(){
  const apps=await api('/applications/recruiter');
  const sel=a=>`<select class="form-select form-select-sm" onchange="setStatus(${a.id},this.value)">${['APPLIED','SHORTLISTED','INTERVIEW','REJECTED','HIRED'].map(s=>`<option ${s===a.status?'selected':''}>${s}</option>`).join('')}</select>`;
  $('#app').innerHTML=`<h3>Recruiter Dashboard</h3>
  <form class="card card-body mb-4" onsubmit="return postJob(event)"><h5>Post a Job</h5><div class="row g-2">
  <div class="col-md-6"><input id="jt" class="form-control" placeholder="Job title" required></div>
  <div class="col-md-6"><input id="jc" class="form-control" placeholder="Company" required></div>
  <div class="col-md-4"><input id="jl" class="form-control" placeholder="Location"></div>
  <div class="col-md-4"><input id="js" class="form-control" placeholder="Salary"></div>
  <div class="col-md-4"><input id="jk" class="form-control" placeholder="Skills (java, spring boot)" required></div>
  <div class="col-12"><textarea id="jd" class="form-control" rows="3" placeholder="Description"></textarea></div></div>
  <button class="btn btn-primary mt-3">Post Job</button></form>
  <h4>Applicants</h4>${table(['Candidate','Job','Date','Status'],apps.map(a=>[esc(a.candidateName),esc(a.jobTitle),esc(a.appliedAt),sel(a)]))}`;
}
async function postJob(ev){ev.preventDefault();try{await api('/jobs','POST',{title:$('#jt').value,company:$('#jc').value,location:$('#jl').value,salary:$('#js').value,skills:$('#jk').value,description:$('#jd').value});alert('Job posted ✅');dashRec();}catch(e){alert(e.message);}return false;}
async function setStatus(id,s){try{await api('/applications/'+id+'/status?status='+s,'PUT');}catch(e){alert(e.message);}}

async function dashAdmin(){
  const d=await api('/admin/stats'); const c=(t,v)=>`<div class="col-6 col-md"><div class="card card-body text-center"><h2>${v}</h2><div class="text-muted">${t}</div></div></div>`;
  $('#app').innerHTML=`<h3>Admin Dashboard</h3><div class="row g-3 mb-4">${c('Users',d.users)+c('Candidates',d.candidates)+c('Recruiters',d.recruiters)+c('Jobs',d.jobs)+c('Applications',d.applications)}</div>
  <h4>All Users</h4>${table(['Name','Email','Role'],d.userList.map(u=>[esc(u.name),esc(u.email),esc(u.role)]))}`;
}

async function resumePage(){
  $('#app').innerHTML=`<div class="col-md-8 mx-auto"><h3>🤖 AI Resume Analyzer</h3><div class="card card-body mb-3">
  <p class="text-muted">Upload a .txt resume or paste the text. AI will detect skills, experience, strengths and weaknesses.</p>
  <div class="input-group"><input type="file" id="f" class="form-control" accept=".txt"><button class="btn btn-primary" onclick="analyze()">Analyze</button></div>
  <div class="text-center text-muted my-2">— or paste resume text —</div><textarea id="tx" class="form-control" rows="6" placeholder="Paste your resume text here..."></textarea></div><div id="res"></div></div>`;
}
async function analyze(){
  const f=$('#f').files[0], tx=$('#tx').value.trim(); if(!f&&!tx)return alert('Choose a .txt file or paste your resume text');
  const fd=new FormData(); if(f)fd.append('file',f); else fd.append('text',tx); $('#res').innerHTML='<div class="text-center">Analyzing...</div>';
  try{
    const r=await api('/resume/analyze','POST',fd,true); lastSkills=r.skills;
    $('#res').innerHTML=`<div class="card card-body"><h5>Resume Score: <span class="badge bg-${r.score>=70?'success':r.score>=40?'warning':'danger'}">${r.score}/100</span></h5>
    <div class="progress mb-3"><div class="progress-bar" style="width:${r.score}%"></div></div>
    <p><b>Experience:</b> ${r.years?r.years+' years':'not mentioned'}</p><p><b>Skills found:</b><br>${badges(r.skills.join(','))||'None detected'}</p>
    <p><b>💪 Strengths</b></p><ul>${r.strengths.map(x=>'<li>'+esc(x)+'</li>').join('')||'<li>-</li>'}</ul>
    <p><b>⚠️ Weaknesses</b></p><ul>${r.weaknesses.map(x=>'<li>'+esc(x)+'</li>').join('')||'<li>-</li>'}</ul>
    <button class="btn btn-success" onclick="useSkills()">Save these skills & get job recommendations</button></div>`;
  }catch(e){$('#res').innerHTML='<div class="alert alert-danger">'+esc(e.message)+'</div>';}
}
async function useSkills(){try{await api('/me/skills','PUT',{skills:lastSkills.join(', ')});location.hash='#/dashboard';}catch(e){alert(e.message);}}

function toggleChat(){$('#chat-box').classList.toggle('d-none'); if(!$('#msgs').children.length)addMsg('Hi! 👋 Ask me about jobs, resume tips or interview prep.','b');}
function addMsg(t,w){const d=document.createElement('span');d.className='m '+w;d.textContent=t;$('#msgs').appendChild(d);$('#msgs').scrollTop=1e9;}
async function sendChat(){const i=$('#ci'),m=i.value.trim();if(!m)return;i.value='';addMsg(m,'u');try{addMsg((await api('/chat','POST',{message:m})).reply,'b');}catch(e){addMsg(e.message,'b');}}

async function route(){
  nav(); const h=location.hash||'#/';
  try{
    if(h==='#/login')loginPage(); else if(h==='#/register')registerPage();
    else if(h==='#/resume'&&S&&S.user.role==='CANDIDATE')await resumePage();
    else if(h==='#/dashboard'&&S)await dash(); else await home();
  }catch(e){
    if(/Login required/.test(e.message)){save(null);location.hash='#/login';return;}
    $('#app').innerHTML='<div class="alert alert-danger">'+esc(e.message)+'</div>';
  }
}
addEventListener('hashchange',route); route();
