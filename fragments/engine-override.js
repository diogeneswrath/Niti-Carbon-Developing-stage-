/* Niti-Carbon 0.3.0 runtime. Existing UI and original handlers are retained. */
const APP_VERSION = '__APP_VERSION__';
(function(){
  const $ = id => document.getElementById(id);
  const escText = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statusLabel = s => ({TRIGGERED:'⚑ Triggered',UNRESOLVED:'◷ Unresolved',NOT_TRIGGERED:'✓ Not triggered',NOT_RUN:'— Not asked'}[s] || s);
  const facts = FACTS.facts || {};
  const rules = RULES || [];
  const requiredFacts = () => [...new Set(rules.flatMap(r => [...(r.applies_if?.all||[]),...(r.applies_if?.any||[]),...(r.also_ask||[])].map(c=>typeof c==='string'?c:c.fact)))];
  function saveProject(){
    if(typeof ids!=='undefined') ids.forEach(id=>{if($(id)) project[id]=$(id).value;});
    project.track = $('start-track')?.value || project.track || 'not_sure';
    project.activity = $('start-activity')?.value || project.activity || 'Mangrove restoration';
    project.site_conditions = [...document.querySelectorAll('[name="start-site-condition"]:checked')].map(x=>x.value);
    try{lsSet('nitiProject',JSON.stringify(project));}catch(e){}
    if($('save-msg')) $('save-msg').textContent='Project profile saved in this browser.';
    runScreen(); updateDash();
  }
  function selection(){return {track:project.track||'not_sure',site_conditions:Array.isArray(project.site_conditions)?project.site_conditions:[]};}
  function renderStartQuestions(){
    if(!Array.isArray(project.site_conditions))project.site_conditions=['not_sure'];
    const host=$('start-question-fields'); if(!host)return;
    const q=TRACKS.questions||[]; host.innerHTML='';
    q.forEach(item=>{
      const wrap=document.createElement('div');wrap.className='start-question';
      const label=document.createElement('label');label.textContent=item.label;wrap.appendChild(label);
      const help=document.createElement('div');help.className='help';help.textContent=item.help||'';wrap.appendChild(help);
      if(item.multi){
        item.options.forEach(opt=>{const l=document.createElement('label');l.className='checkline';const cb=document.createElement('input');cb.type='checkbox';cb.name='start-site-condition';cb.value=opt.value;cb.checked=(project.site_conditions||[]).includes(opt.value);cb.addEventListener('change',()=>{project.site_conditions=[...document.querySelectorAll('[name="start-site-condition"]:checked')].map(x=>x.value);persistProjectOnly();runScreen();updateDash();});l.append(cb,document.createTextNode(opt.label));wrap.appendChild(l);});
      }else{
        const sel=document.createElement('select');sel.id='start-'+item.id;sel.setAttribute('aria-label',item.label);
        item.options.forEach(opt=>{const o=document.createElement('option');o.value=opt.value;o.textContent=opt.label;sel.appendChild(o);});
        sel.value=project[item.id]||(item.id==='track'?'not_sure':item.options[0].value);
        sel.addEventListener('change',()=>{project[item.id]=sel.value;persistProjectOnly();renderStartQuestions();applyQuestionVisibility();runScreen();updateDash();});wrap.appendChild(sel);
      }
      host.appendChild(wrap);
    });
    const compliance=$('compliance-notice');if(compliance)compliance.hidden=project.track!=='compliance';
    const siteWrap=host.querySelector('.start-question:last-child');if(siteWrap)siteWrap.hidden=project.track==='compliance';
  }
  function persistProjectOnly(){
    if(typeof ids!=='undefined') ids.forEach(id=>{if($(id)) project[id]=$(id).value;});
    try{lsSet('nitiProject',JSON.stringify(project));}catch(e){}
  }
  function ruleRun(rule){const t=project.track||'not_sure',sites=project.site_conditions||[];if(t==='compliance')return false;if(rule.site_tag==='international_sale'&&!['offset_international','not_sure'].includes(t))return false;return !sites.length||sites.includes('not_sure')||sites.includes(rule.site_tag);}
  const fieldFacts=['land_status','forest_rights','gram_sabha','crz_location','crz_clearance','campa_overlap','campa_permission','carbon_export','article6_authorisation'];
  function applyQuestionVisibility(){
    const active=new Set(rules.filter(ruleRun).flatMap(r=>[...(r.applies_if?.all||[]),...(r.applies_if?.any||[]),...(r.also_ask||[])].map(c=>typeof c==='string'?c:c.fact)));
    fieldFacts.forEach(f=>{const el=$(f);if(!el)return;const box=el.closest('.field');if(box)box.classList.toggle('fact-hidden',!active.has(f));const d=facts[f];if(d){const lab=box?.querySelector('label');if(lab)lab.textContent=d.label;let help=box?.querySelector('.fact-help');if(!help){help=document.createElement('div');help.className='fact-help subtle';box?.appendChild(help);}if(help)help.textContent=d.help||'';if(el.tagName==='SELECT'&&d.options){const old=el.value;el.innerHTML='';d.options.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;el.appendChild(o);});el.value=d.options.includes(old)?old:'Unknown';}}
    });
  }
  function questionControl(f){const d=facts[f];if(!d)return '';const opts=(d.options||[]).map(v=>`<option value="${escText(v)}" ${String(project[f]||'Unknown')===v?'selected':''}>${escText(v)}</option>`).join('');return `<label class="rule-question"><span>${escText(d.label)}</span><select data-fact="${escText(f)}">${opts}</select></label>`;}
  function runScreen(){
    if(typeof project==='undefined')return;
    // Refresh project fields from live controls without discarding start answers.
    if(typeof ids!=='undefined')ids.forEach(id=>{if($(id))project[id]=$(id).value;});
    project.track=$('start-track')?.value||project.track||'not_sure';project.activity=$('start-activity')?.value||project.activity||'Mangrove restoration';
    project.site_conditions=[...document.querySelectorAll('[name="start-site-condition"]:checked')].map(x=>x.value);
    applyQuestionVisibility();
    const rows=FactGap.evaluate(rules,project,selection());window.screenRows=rows;
    const counts=FactGap.summaryCounts(rows);const missing=new Set();rows.forEach(r=>{if(r.status==='UNRESOLVED')r.missing_facts.forEach(f=>missing.add(f));if(r.status==='TRIGGERED')r.open_questions.forEach(f=>missing.add(f));});
    const summary=`${counts.TRIGGERED} triggered, ${counts.UNRESOLVED} unresolved, ${counts.NOT_TRIGGERED} not triggered. Answer ${missing.size} questions to resolve more.`;
    const host=$('screen-output');if(!host)return;
    const ordered=['TRIGGERED','UNRESOLVED'];let out=`<div class="card"><b>${escText(summary)}</b></div>`;
    ordered.forEach(status=>rows.filter(r=>r.status===status).forEach((r,i)=>{const qs=[...new Set([...(r.missing_facts||[]),...(r.open_questions||[])])];out+=`<article class="card rule-card ${r.status.toLowerCase()}"><div class="screen-meta">REGULATORY REVIEW · ${String(i+1).padStart(2,'0')}</div><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3>${escText(r.topic)}</h3><span class="status-chip status-${r.status.toLowerCase()}">${statusLabel(r.status)}</span></div>${r.risk?`<p><b>Risk:</b> ${escText(r.risk)}</p>`:''}<p><b>Why:</b> ${escText(r.why)}</p><p><b>What is needed:</b> ${escText(r.need||'Review the applicable evidence.')}</p><p><b>Source:</b> ${escText(typeof r.source==='string'?r.source:[r.source?.document,r.source?.reference].filter(Boolean).join(' · ')||'Source not specified')} <span class="tag">${escText(r.source?.status||'UNVERIFIED')}</span></p>${qs.length?`<p><b>Questions still open:</b></p>${qs.map(questionControl).join('')}`:''}</article>`;}));
    const nt=rows.filter(r=>r.status==='NOT_TRIGGERED');if(nt.length)out+=`<details class="card"><summary>Checked, nothing flagged (${nt.length})</summary>${nt.map(r=>`<article class="rule-card not_triggered"><h3>${escText(r.topic)} <span class="status-chip status-not_triggered">${statusLabel(r.status)}</span></h3><p>${escText(r.why)}</p><p><b>What is needed:</b> ${escText(r.need||'No further question generated by this rule.')}</p><p><b>Source:</b> ${escText(typeof r.source==='string'?r.source:[r.source?.document,r.source?.reference].filter(Boolean).join(' · ')||'Source not specified')} <span class="tag">${escText(r.source?.status||'UNVERIFIED')}</span></p></article>`).join('')}</details>`;
    const nr=rows.filter(r=>r.status==='NOT_RUN');if(nr.length)out+=`<details class="card"><summary>Not asked for this project (${nr.length})</summary>${nr.map(r=>`<article class="rule-card not_run"><h3>${escText(r.topic)} <span class="status-chip status-not_run">${statusLabel(r.status)}</span></h3><p>${escText(r.why)}</p></article>`).join('')}</details>`;
    host.innerHTML=out;
    host.querySelectorAll('select[data-fact]').forEach(sel=>sel.addEventListener('change',()=>{project[sel.dataset.fact]=sel.value;const el=$(sel.dataset.fact);if(el)el.value=sel.value;persistProjectOnly();runScreen();updateDash();}));
    updateDash();
  }
  function updateDash(){
    const p=project||{};if($('m-project'))$('m-project').textContent=p.project_name||'—';if($('m-area'))$('m-area').textContent=(p.area||'0')+' ha';
    if($('snap-name'))$('snap-name').textContent=p.project_name||'Not entered';if($('snap-type'))$('snap-type').textContent=p.project_type||'Mangrove restoration';if($('snap-location'))$('snap-location').textContent=[p.village,p.district,p.state].filter(Boolean).join(', ')||'Not entered';if($('snap-region'))$('snap-region').textContent=p.project_region||'Not selected';if($('snap-land'))$('snap-land').textContent=p.land_status||'Unknown';if($('m-evidence'))$('m-evidence').textContent=String((typeof evidence!=='undefined'&&evidence.length)||0);
    const rows=window.screenRows||[];const screened=!!(p.project_name&&rows.length);const counts=FactGap.summaryCounts(rows);
    if($('m-flags'))$('m-flags').textContent=screened?String(counts.TRIGGERED+counts.UNRESOLVED):'—';
    const riskRows=[['risk-high','TRIGGERED'],['risk-med','UNRESOLVED'],['risk-low','NOT TRIGGERED']];riskRows.forEach(([id,label])=>{const el=$(id);if(el){const row=el.closest('.listrow');const name=row?.querySelector('span');if(name)name.textContent=label;}});
    if($('risk-high'))$('risk-high').textContent=screened?counts.TRIGGERED:'—';if($('risk-med'))$('risk-med').textContent=screened?counts.UNRESOLVED:'—';if($('risk-low'))$('risk-low').textContent=screened?counts.NOT_TRIGGERED:'—';
    const oldMeter=$('screening-answered-meter');if(!oldMeter){const card=document.querySelector('.profile-progress');if(card){const meter=document.createElement('div');meter.id='screening-answered-meter';meter.className='screening-meter';meter.innerHTML='<div class="progress-head"><b>Screening questions answered</b><span id="screening-answered-value">—</span></div><div class="bar"><span id="screening-answered-bar"></span></div>';card.appendChild(meter);}}
    const flagCard=$('m-flags')?.closest('.card');if(flagCard)flagCard.style.display=screened?'':'none';const distCard=$('risk-high')?.closest('.card');if(distCard)distCard.style.display=screened?'':'none';const attentionTitle=[...document.querySelectorAll('.section-title')].find(x=>x.textContent.trim()==='Immediate attention');if(attentionTitle)attentionTitle.style.display=screened?'':'none';
    const no=$('attention-list');if(no){no.innerHTML=screened?rows.filter(r=>['TRIGGERED','UNRESOLVED'].includes(r.status)).map(r=>`<div class="listrow"><span>${escText(r.topic)}</span><span class="tag ${r.risk==='High'?'red':''}">${escText(r.risk||'')} · ${escText(r.status)}</span></div>`).join('')||'<div class="muted">No triggered or unresolved items.</div>':'<div class="no-screening">No screening yet. Save a project profile to begin. <button class="btn" type="button" onclick="go(\'intake\')">Project intake</button></div>';}
    const needed=rules.filter(ruleRun).flatMap(r=>[...(r.applies_if?.all||[]),...(r.applies_if?.any||[])].map(c=>c.fact));const unique=[...new Set(needed)];const answered=unique.filter(f=>!FactGap.isUnknown(p[f])).length;
    const basicChecks=[!!p.project_name,!!p.state,!!p.district,!!p.village,!!p.area&&Number(p.area)>0,!!p.land_status&&p.land_status!=='Unknown'];const basicDone=basicChecks.filter(Boolean).length;const basicPct=Math.round(basicDone/basicChecks.length*100);
    if($('m-completion'))$('m-completion').textContent=basicPct+'%';if($('completion-bar'))$('completion-bar').style.width=basicPct+'%';if($('completion-detail'))$('completion-detail').textContent=`${basicDone} of ${basicChecks.length} basic details completed`;
    const progressTitle=document.querySelector('.profile-progress h3');if(progressTitle)progressTitle.textContent='Basic details';
    if($('screening-answered-value'))$('screening-answered-value').textContent=screened?`${answered} of ${unique.length}`:'—';if($('screening-answered-bar'))$('screening-answered-bar').style.width=(unique.length?answered/unique.length*100:0)+'%';
  }
  function renderCoverage(){const host=$('coverage-table');if(!host)return;const state={built_unverified:'Built, sources unverified',draft_from_ledger:'Draft',not_built:'Not built'};host.innerHTML=`<div class="tablewrap"><table><thead><tr><th>Pack</th><th>State</th><th>Note</th></tr></thead><tbody>${(TRACKS.coverage||[]).map(x=>`<tr><td>${escText(x.title)}</td><td><span class="tag">${escText(state[x.state]||x.state)}</span></td><td>${escText(x.note||'')}</td></tr>`).join('')}</tbody></table></div>`;}
  function hydrate(){
    try{project=JSON.parse(lsGet('nitiProject')||'{}');evidence=JSON.parse(lsGet('nitiEvidence')||'[]');}catch(e){project={};evidence=[];}
    if(typeof ids!=='undefined')ids.forEach(id=>{if($(id)&&project[id]!==undefined)$(id).value=project[id];});
    ['reviewer','additionality','common','review-notes'].forEach(id=>{if(lsGet('niti_'+id)!==null&&$(id))$(id).value=lsGet('niti_'+id);});
    renderStartQuestions();applyQuestionVisibility();renderEvidence();updateDash();
  }
  function exportCSV(){const rows=window.screenRows||[];const headers=['Topic','Risk','Status','Issue-spotting rationale','Information / evidence needed','Legal / policy anchor to verify'];const data=[headers,...rows.map(r=>[r.topic,r.risk,r.status,r.why,r.need,r.source])];const csv=[['Niti-Carbon version',APP_VERSION],[],...data].map(row=>row.map(v=>'\"'+String(v??'').replace(/\"/g,'\"\"')+'\"').join(',')).join('\n');download('niti_carbon_statutory_screening.csv',csv,'text/csv');}
  function exportJSON(){const out={project_profile:project,statutory_screening:window.screenRows||[],evidence_register:evidence||[],human_review:{reviewer:$('reviewer')?.value||'',additionality:$('additionality')?.value||'',common_practice:$('common')?.value||'',notes:$('review-notes')?.value||''},metadata:{version:APP_VERSION,ai_mode:'Rule engine / manual evidence',legal_status:'Preliminary issue-spotting only',evidence_authenticity:'Not independently verified'}};download('niti_carbon_assessment.json',JSON.stringify(out,null,2),'application/json');}
  // Keep all original field IDs and browser storage keys.
  window.exportCSV=exportCSV;window.exportJSON=exportJSON;
  window.saveProject=saveProject;window.runScreen=runScreen;window.updateDash=updateDash;window.renderCoverage=renderCoverage;window.hydrate=hydrate;
  document.addEventListener('DOMContentLoaded',()=>{renderStartQuestions();applyQuestionVisibility();renderCoverage();});
  // Add help text to rule-controlled inputs and run the engine after original hydration.
  setTimeout(()=>{renderStartQuestions();applyQuestionVisibility();renderCoverage();if(typeof project!=='undefined'&&project.project_name)runScreen();if(typeof loadIndiaMap==='function')loadIndiaMap();setTimeout(()=>{const svg=$('india-map');if(svg&&!svg.querySelector('.state-shape')){const l=$('map-loading');if(l)l.textContent='Map unavailable. Choose a state from the list.';}},3000);},0);
})();
