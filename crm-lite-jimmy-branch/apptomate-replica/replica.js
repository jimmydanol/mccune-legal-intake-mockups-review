(function(){
  "use strict";

  const app=document.getElementById("app");
  const modalRoot=document.getElementById("modal-root");
  const toast=document.getElementById("toast");
  const replicaBar=document.querySelector(".replica-bar");
  new ResizeObserver(()=>document.documentElement.style.setProperty("--replica-bar-height",`${replicaBar.getBoundingClientRect().height}px`)).observe(replicaBar);

  const steps=["Personal Info","Income","Assets","Debts","Expenses","Financial affairs","Counseling class","Documents"];
  const state={
    view:"crm",
    crmPage:"dashboard",
    selectedLead:null,
    detailTab:"Dashboard",
    leadSearch:"",
    leadStage:"All",
    leadPage:0,
    contactSearch:"",
    contactPage:0,
    modal:false,
    contactTab:"new",
    joint:false,
    step:0,
    maritalStatus:"",
    spouseIncomeAttempted:false,
    attorneyNote:"",
    customExpenses:[],
    nextExpenseId:0,
    answers:{},
    uploads:new Set(),
    expandedUploads:new Set()
  };

  const crmPageSize=3;
  const demoLeads=[
    {name:"Jordan Sample",email:"jordan@example.test",phone:"(303) 555-0101",stage:"New Lead",created:"Aug 26, 2026"},
    {name:"Taylor Sample",email:"taylor@example.test",phone:"(720) 555-0102",stage:"Intake Sent",created:"Aug 25, 2026"},
    {name:"Morgan Example",email:"morgan@example.test",phone:"(970) 555-0103",stage:"Intake Sent",created:"Aug 24, 2026"},
    {name:"Casey Demo",email:"casey@example.test",phone:"(303) 555-0104",stage:"Intake Submitted",created:"Aug 23, 2026"},
    {name:"Riley Example",email:"riley@example.test",phone:"(719) 555-0105",stage:"Ready for Petition Prep",created:"Aug 22, 2026"},
    {name:"Avery Sample",email:"avery@example.test",phone:"(720) 555-0106",stage:"New Lead",created:"Aug 21, 2026"}
  ];
  const demoContacts=[
    {name:"Jordan Sample",legal:"Jordan A. Sample",email:"jordan@example.test",phone:"(303) 555-0101",association:"Primary contact",stage:"New Lead"},
    {name:"Taylor Sample",legal:"Taylor B. Sample",email:"taylor@example.test",phone:"(720) 555-0102",association:"Primary contact",stage:"Intake Sent"},
    {name:"Morgan Example",legal:"Morgan C. Example",email:"morgan@example.test",phone:"(970) 555-0103",association:"Joint contact",stage:"Intake Sent"},
    {name:"Casey Demo",legal:"Casey D. Demo",email:"casey@example.test",phone:"(303) 555-0104",association:"Primary contact",stage:"Intake Submitted"},
    {name:"Riley Example",legal:"Riley E. Example",email:"riley@example.test",phone:"(719) 555-0105",association:"Primary contact",stage:"Ready for Petition Prep"}
  ];

  const stepDocs=[
    [
      {key:"license",name:"Driver’s license",status:"Required to upload"},
      {key:"ssn",name:"Social Security card, W-2, or 1099",status:"Required to upload"},
      {key:"tax1",name:"Tax return — last year",status:"Needed"},
      {key:"tax2",name:"Tax return — two years ago",status:"Needed"}
    ],
    [
      {key:"paystubs",name:"Pay stubs — last 6 months",status:"Needed"},
      {key:"incomeproof",name:"Other income proof — last 6 months",status:"If applicable"}
    ],
    [],
    [{key:"debts",name:"Debt statements and collection letters",status:"Needed"}],
    [{key:"expenses",name:"Lease or recurring expense proof",status:"If applicable"}],
    [{key:"lawsuit",name:"Court or claim documents",status:"If applicable"}],
    [{key:"counseling",name:"Counseling class certificate",status:"Needed"}],
    [{key:"other",name:"Other documents",status:"Optional",optional:true}]
  ];

  const requiredDocuments=[
    {key:"license",name:"Driver’s license or photo ID",note:"Identity verification · Personal",strict:true},
    {key:"ssn",name:"Social Security card, W-2, or 1099",note:"Proof of Social Security number · Personal",strict:true},
    {key:"bank",name:"Bank statements — last 6 months",note:"All accounts, all pages · Income",strict:true},
    {key:"debts",name:"Statements for credit cards, medical bills & other debts",note:"Include collection or attorney letters · Debts",strict:true},
    {key:"tax1",name:"Tax return — last year",note:"Federal return, all schedules · Personal"},
    {key:"tax2",name:"Tax return — two years ago",note:"Federal return, all schedules · Personal"},
    {key:"counseling",name:"Counseling class certificate",note:"Comes automatically if taken through the firm link · Counseling"}
  ];

  const householdRows=[
    ["Household goods & furnishings","Appliances, furniture, linens, china, kitchenware"],
    ["Electronics","TVs, audio/video, computers, phones, cameras"],
    ["Collectibles of value","Antiques, artwork, books, coins"],
    ["Sports & hobby equipment","Exercise gear, bicycles, golf clubs, instruments"],
    ["Firearms","Pistols, rifles, shotguns, ammunition"],
    ["Clothes","Everyday clothes, coats, shoes, accessories"],
    ["Jewelry","Everyday and costume jewelry, rings, watches"],
    ["Animals / pets","Dogs, cats, birds, horses"]
  ];

  const genericQuestions={
    1:{
      title:"Income",
      description:"Tell us about every source of income received by you and anyone in your household.",
      sections:[
        ["Employment","Are you currently employed?","Do you receive overtime, bonuses, commissions, or tips?"],
        ["Other income","Do you receive Social Security, unemployment, retirement, or disability income?","Does anyone else in your household contribute income?"]
      ]
    },
    3:{
      title:"Debts",
      description:"List everyone you owe, including collection agencies, medical providers, personal loans, and disputed debts.",
      sections:[
        ["Secured debts","Do you have a mortgage, vehicle loan, or other debt secured by property?","Are any payments currently past due?"],
        ["Unsecured debts","Do you owe money on credit cards, medical bills, personal loans, or judgments?","Are any creditors suing or garnishing you?"]
      ]
    },
    4:{
      title:"Expenses",
      description:"Estimate your household’s regular monthly expenses. Use realistic current amounts.",
      sections:[
        ["Housing","Rent or mortgage","Electricity, gas, water, and trash","Home maintenance"],
        ["Household","Food and housekeeping supplies","Clothing and laundry","Medical and dental expenses"],
        ["Transportation","Vehicle payments","Fuel and maintenance","Insurance"]
      ],
      money:true
    },
    5:{
      title:"Financial Affairs",
      description:"These questions help your attorney identify transactions or events that must be disclosed.",
      sections:[
        ["Recent financial activity","Have you transferred property or paid any creditor more than usual?","Has any property been repossessed, foreclosed, or returned?"],
        ["Claims and proceedings","Are you involved in any lawsuit, administrative proceeding, or collection action?","Have you closed, sold, or transferred a business in recent years?"]
      ]
    },
    6:{
      title:"Counseling Class",
      description:"Bankruptcy law requires an approved credit-counseling course before filing.",
      sections:[
        ["Course status","Have you completed the required credit-counseling class?","Did you take the class using the link provided by your firm?"],
        ["Certificate","Do you have a certificate ready to upload?"]
      ]
    }
  };

  function esc(value){
    return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  }

  function showToast(message){
    toast.textContent=message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer=setTimeout(()=>toast.classList.remove("show"),2600);
  }

  function syncToolbar(){
    document.querySelectorAll("[data-view]").forEach(button=>button.classList.toggle("active",button.dataset.view===state.view));
  }

  function render(){
    syncToolbar();
    if(state.view==="crm") app.innerHTML=renderCrm();
    if(state.view==="intake") app.innerHTML=renderIntake();
    if(state.view==="signin") app.innerHTML=renderSignIn();
    if(state.view==="onboarding") app.innerHTML=renderOnboarding();
    modalRoot.innerHTML=state.modal?renderLeadModal():"";
  }

  function logo(){
    return '<div class="brand-wordmark">BK <em>FASTLANE</em></div>';
  }

  function renderCrm(){
    const page=state.crmPage;
    return `
      <div class="crm-shell">
        <aside class="crm-sidebar">
          <div class="crm-logo">${logo()}</div>
          <nav class="crm-nav" aria-label="CRM navigation">
            ${crmNavButton("dashboard","⌂","DASHBOARD")}
            ${crmNavButton("leads","♙","LEADS")}
            ${crmNavButton("contacts","♧","CONTACTS")}
            ${crmNavButton("settings","⚙","SETTINGS")}
          </nav>
          <div class="crm-side-bottom"><div class="avatar">ML</div><span>McCune Legal</span></div>
        </aside>
        <section class="crm-main">
          <header class="crm-topbar">
            <div class="workspace-label">CRM workspace</div>
            <button type="button" class="primary-btn" id="create-lead">Create New Lead&nbsp; +</button>
          </header>
          ${page==="dashboard"?renderDashboard():page==="lead-detail"?renderLeadDetail():page==="leads"?renderLeads():page==="contacts"?renderContacts():renderCrmPlaceholder(page)}
        </section>
      </div>`;
  }


  const canonicalStages=["New Lead","Intake Sent","Intake Submitted","Ready for Petition Prep"];
  function renderDashboard(){
    return `<main class="crm-list-page"><div class="crm-page-head"><div><h1>Dashboard</h1><p>Four stages from new lead to petition preparation.</p></div></div><div class="source-truth-note">September 29 navigation slice · Synthetic data only. Stage navigation and Lead Details overview are recreated; task widgets, incremental loading and remaining detail content are pending replica coverage.</div><div class="stage-grid">${canonicalStages.map((stage,i)=>{const rows=demoLeads.filter(lead=>lead.stage===stage);return `<section class="stage-card"><button class="stage-heading" data-stage-link="${stage}"><strong>${i+1}. ${stage==="Intake Submitted"?"Intake Inbox":stage}</strong><span>${rows.length} →</span></button><div class="stage-rows">${rows.map(lead=>`<button class="stage-lead" data-open-lead="${esc(lead.name)}"><strong>${esc(lead.name)}</strong><small>${esc(lead.created)}</small></button>`).join("")||"<p>No synthetic leads in this stage.</p>"}</div></section>`;}).join("")}</div></main>`;
  }
  function renderLeadDetail(){
    const lead=demoLeads.find(item=>item.name===state.selectedLead);
    if(!lead)return renderLeads();
    const tabs=["Dashboard","Intake Package","Documents","Communications","Notes","Tasks","AI"];
    const rows=[["Matter ID","DEMO-001"],["First name",lead.name.split(" ")[0]],["Middle name","—"],["Last name",lead.name.split(" ").slice(1).join(" ")],["Email",lead.email],["Phone",lead.phone],["Filing","Individual"],["Stage",lead.stage],["Intake sent","Synthetic example"],["Intake submitted","Synthetic example"],["Created",lead.created],["Notes","Fictional record for review only."]];
    return `<main class="crm-list-page"><button class="mini-btn" data-crm-nav="leads">← Back to Leads</button><div class="crm-page-head"><div><h1>${esc(lead.name)}</h1><p>DEMO-001 · Fictional Lead</p></div>${stageBadge(lead.stage)}</div><nav class="detail-tabs" aria-label="Lead detail tabs">${tabs.map(tab=>`<button class="mini-btn ${state.detailTab===tab?"selected":""}" data-detail-tab="${tab}">${tab}</button>`).join("")}</nav>${state.detailTab==="Dashboard"?`<div class="detail-grid"><section class="stage-card"><h2>Lead Details</h2><dl>${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></section><section class="stage-card"><h2>Contacts</h2><strong>${esc(lead.name)}</strong><p>${esc(lead.email)}</p><p>${esc(lead.phone)}</p></section></div>`:`<section class="stage-card"><h2>${esc(state.detailTab)}</h2><p>Implemented in the source; replica content coverage pending.</p><p>This navigation preview does not simulate saved documents, messages, tasks or AI results.</p></section>`}<div class="source-truth-note">Lead header, tab order and overview labels checked September 29. Safe local navigation only; no external requests or messages.</div></main>`;
  }

  function renderCrmPlaceholder(page){
    const title=page.charAt(0).toUpperCase()+page.slice(1);
    return `<div class="crm-coming"><div><h1>${esc(title)}</h1><p>Coming soon</p><div class="source-truth-note">Replica coverage pending for this route. The implementation has advanced beyond this dated view; this is not a claim that the source is unfinished.</div></div></div>`;
  }

  function stageBadge(stage){
    const tone={"New Lead":"blue","Intake Sent":"purple","Intake Submitted":"teal","Ready for Petition Prep":"green"}[stage]||"gray";
    return `<span class="stage-badge ${tone}">${esc(stage)}</span>`;
  }

  function pageSlice(rows,page){
    const pages=Math.max(1,Math.ceil(rows.length/crmPageSize));
    const safe=Math.min(page,pages-1);
    return {rows:rows.slice(safe*crmPageSize,(safe+1)*crmPageSize),page:safe,pages};
  }

  function crmPager(kind,page,pages,total){
    return `<div class="crm-pager"><span>Page ${page+1} of ${pages} · ${total} synthetic result${total===1?"":"s"}</span><div><button type="button" class="mini-btn" data-crm-page="${kind}:-1" ${page===0?"disabled":""}>Previous</button><button type="button" class="mini-btn" data-crm-page="${kind}:1" ${page>=pages-1?"disabled":""}>Next</button></div></div>`;
  }

  function renderLeads(){
    const query=state.leadSearch.trim().toLowerCase();
    const filtered=demoLeads.filter(lead=>(state.leadStage==="All"||lead.stage===state.leadStage)&&(!query||`${lead.name} ${lead.email} ${lead.phone}`.toLowerCase().includes(query)));
    const slice=pageSlice(filtered,state.leadPage); state.leadPage=slice.page;
    const stages=[...new Set(demoLeads.map(lead=>lead.stage))];
    return `<main class="crm-list-page"><div class="crm-page-head"><div><h1>Leads</h1><p>Search and filter the current lead list.</p></div><span>${filtered.length} results</span></div><div class="crm-list-tools"><input id="lead-search" class="list-search" value="${esc(state.leadSearch)}" placeholder="Search leads..." aria-label="Search leads"><select id="lead-stage" class="list-filter" aria-label="Filter by stage"><option value="All">All Stages</option>${stages.map(stage=>`<option ${state.leadStage===stage?"selected":""}>${esc(stage)}</option>`).join("")}</select></div>${renderCrmTable(["Full Name","Email","Phone","Stage","Created"],slice.rows.map(lead=>[lead.name,lead.email,lead.phone,stageBadge(lead.stage),lead.created]),"lead")}${crmPager("lead",slice.page,slice.pages,filtered.length)}<div class="source-truth-note">Synthetic navigation and Lead Details overview checked September 29. Additional detail content remains outside this replica slice.</div></main>`;
  }

  function renderContacts(){
    const query=state.contactSearch.trim().toLowerCase();
    const filtered=demoContacts.filter(contact=>!query||`${contact.name} ${contact.legal} ${contact.email} ${contact.phone}`.toLowerCase().includes(query));
    const slice=pageSlice(filtered,state.contactPage); state.contactPage=slice.page;
    return `<main class="crm-list-page"><div class="crm-page-head"><div><h1>Contacts</h1><p>Search the paginated contact list.</p></div><span>${filtered.length} total contacts</span></div><div class="crm-list-tools single"><input id="contact-search" class="list-search" value="${esc(state.contactSearch)}" placeholder="Search contacts..." aria-label="Search contacts"></div>${renderCrmTable(["Full Name","Legal Name","Email","Phone","Association","Stage"],slice.rows.map(contact=>[contact.name,contact.legal,contact.email,contact.phone,contact.association,stageBadge(contact.stage)]),"contact")}${crmPager("contact",slice.page,slice.pages,filtered.length)}<div class="source-truth-note">Contact detail is implemented in the source; its replica coverage is pending.</div></main>`;
  }

  function renderCrmTable(headers,rows,kind){
    return `<div class="crm-table-wrap"><table class="crm-table"><thead><tr>${headers.map(header=>`<th>${esc(header)}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.map((row,index)=>`<tr tabindex="0" ${kind==="lead"?`data-open-lead="${esc(row[0])}"`:`data-unavailable-detail="${kind}"`} aria-label="${esc(kind)} row ${index+1}">${row.map(cell=>`<td>${typeof cell==="string"&&cell.startsWith("<span")?cell:esc(cell)}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${headers.length}" class="empty-row">No ${kind}s found.</td></tr>`}</tbody></table></div>`;
  }

  function crmNavButton(key,icon,label){
    return `<button type="button" data-crm-nav="${key}" class="${state.crmPage===key?"active":""}"><span class="nav-icon">${icon}</span><span>${label}</span></button>`;
  }

  function renderLeadModal(){
    return `
      <div class="modal-backdrop" data-close-modal="backdrop">
        <section class="lead-modal" role="dialog" aria-modal="true" aria-labelledby="new-lead-title">
          <div class="modal-head"><h2 id="new-lead-title">New Lead</h2><button type="button" class="icon-btn" data-close-modal="button" aria-label="Close">×</button></div>
          <label class="field-label">Contact</label>
          <div class="segmented">
            <button type="button" data-contact-tab="new" class="${state.contactTab==="new"?"active":""}">New Contact</button>
            <button type="button" data-contact-tab="existing" class="${state.contactTab==="existing"?"active":""}">Existing Contact</button>
          </div>
          ${state.contactTab==="existing"?renderExistingContact():renderNewContactFields()}
          <div class="intake-link-box">
            <input type="checkbox" id="send-intake">
            <label for="send-intake"><strong>Send Intake Form Link</strong><p>Sends the “Intake Form Link” template email, logs it under Communications, and sets the stage to Intake Sent. Demo clicks do not send email.</p></label>
          </div>
          <div class="modal-actions"><button type="button" class="secondary-btn" data-close-modal="button">Cancel</button><button type="button" class="primary-btn" id="save-lead">Save Lead</button></div>
        </section>
      </div>`;
  }

  function renderExistingContact(){
    return `<div class="form-grid"><div class="col-6"><label class="field-label">Find an existing contact</label><select class="select-input"><option>Select a contact</option><option>Jordan Sample — demo@example.test</option><option>Taylor Sample — taylor@example.test</option></select></div><div class="col-6"><label class="field-label">Notes</label><textarea class="text-area" placeholder="Initial notes..."></textarea></div></div>`;
  }

  function renderNewContactFields(){
    return `<div class="form-grid">
      ${inputField("First Name","First name","col-2","lead-first")}
      ${inputField("Middle Name","Middle name","col-2")}
      ${inputField("Last Name","Last name","col-2","lead-last")}
      ${inputField("Email","email@example.com","col-3","lead-email","email")}
      ${inputField("Phone","(555) 555-0000","col-3")}
      <div class="col-6 check-line"><input type="checkbox" id="joint-case" ${state.joint?"checked":""}><label for="joint-case"><strong>Joint Case</strong> &nbsp;(add second contact)</label></div>
      ${state.joint?`${inputField("Second contact first name","First name","col-3")}${inputField("Second contact last name","Last name","col-3")}${inputField("Second contact email","email@example.com","col-3","","email")}${inputField("Second contact phone","(555) 555-0000","col-3")}`:""}
      <div class="col-6"><label class="field-label">Notes</label><textarea class="text-area" placeholder="Initial notes..."></textarea></div>
    </div>`;
  }

  function inputField(label,placeholder,column,id="",type="text"){
    return `<div class="${column}"><label class="field-label"${id?` for="${id}"`:""}>${label}</label><input class="text-input" type="${type}" ${id?`id="${id}"`:""} placeholder="${placeholder}"></div>`;
  }

  function renderSignIn(){
    return `<main class="auth-screen">
      <div class="auth-logo" aria-hidden="true">▰</div>
      <section class="auth-card">
        <h1>Sign in to your CRM workspace</h1>
        <p class="subtitle">Your secure workspace for managing leads, matters, and case workflows.</p>
        <div class="auth-field"><label class="field-label">Email</label><input class="text-input" type="email" placeholder="you@email.com"></div>
        <div class="auth-field"><label class="field-label">Password</label><input class="text-input" type="password" placeholder="Password"></div>
        <div class="auth-row"><label class="check-line"><input type="checkbox"> Remember Me</label><a href="#" data-noop>Forgot password?</a></div>
        <div class="captcha"><div class="captcha-code">3dkOk2</div><input class="text-input" placeholder="Enter captcha here..."><div class="captcha-actions">↻ ♪</div></div>
        <button type="button" class="primary-btn" style="width:100%" data-preview-crm>Preview workspace&nbsp; →</button>
        <p style="text-align:center;font-size:10px;margin:19px 0 0;color:#777f79">Need Help? <u>Contact Your Administration</u></p>
      </section>
      <p class="auth-note">Synthetic review only. No credentials are accepted or transmitted. The production screen states that authorized case information may be organized using AI-assisted tools and kept confidential.</p>
    </main>`;
  }

  function renderOnboarding(){
    return `<main class="onboarding-screen"><div class="onboarding-wrap">
      <div class="onboarding-head">${logo()}<h1>Add Organization</h1><p>Set up the firm workspace and primary administrator.</p></div>
      <section class="onboarding-card">
        <h2>Organization details</h2><p>Enter the business information shown to users in the workspace.</p>
        <div class="form-grid">
          <div class="col-2"><label class="field-label">Organization logo</label><div class="upload-logo">＋<br>Upload logo<br><small>PNG or JPG</small></div></div>
          <div class="col-2">${inputField("Organization name","McCune Legal","col-6")}${inputField("Subdomain","mccune","col-6")}</div>
          <div class="col-2">${inputField("Administrator first name","First name","col-6")}${inputField("Administrator last name","Last name","col-6")}</div>
          ${inputField("Administrator email","admin@example.com","col-3","","email")}
          ${inputField("Phone","(555) 555-0000","col-3")}
          ${inputField("Website","https://example.com","col-3")}
          <div class="col-3"><label class="field-label">Time zone</label><select class="select-input"><option>Mountain Time</option><option>Pacific Time</option><option>Central Time</option><option>Eastern Time</option></select></div>
        </div>
        <div class="modal-actions"><button type="button" class="secondary-btn" data-view="signin">Cancel</button><button type="button" class="primary-btn" data-create-demo-org>Create demo organization</button></div>
      </section>
    </div></main>`;
  }

  function renderIntake(){
    return `<main class="intake-page"><section class="intake-card">
      <header class="intake-head">
        <div class="firm-brand"><strong>MCCUNE LEGAL</strong><span>WE HELP PEOPLE STRUGGLING WITH DEBT</span></div>
        <div class="intake-title">Intake Form</div>
        <div class="debtor"><span>Jordan Sample</span><div class="avatar">JS</div></div>
      </header>
      <nav class="stepper" aria-label="Intake steps"><div class="step-location" aria-live="polite">You are here: <strong>${esc(steps[state.step])} step ${state.step+1} of ${steps.length}</strong></div>${steps.map((label,index)=>`<button type="button" class="step-button ${index===state.step?"active":""} ${index<state.step?"done":""}" data-step="${index}"><span class="step-num">${index<state.step?"✓":index+1}</span><span>${label}</span></button>`).join("")}</nav>
      <div class="intake-body">${renderDocSidebar()}<section class="intake-content">${renderStep()}</section></div>
    </section></main>`;
  }

  function assetDocuments(){
    const docs=[];
    if(state.answers["real-estate"]==="yes")docs.push({key:"zillow",name:"Zillow value report — your home",status:"Needed"});
    if(state.answers.vehicles==="yes")docs.push({key:"kbb",name:"KBB value report — your vehicle",status:"Needed"});
    if(state.answers.accounts==="yes")docs.push({key:"bank",name:"Bank statements — last 6 months",status:"Needed"});
    if(["stocks","retirement"].some(key=>state.answers[key]==="yes"))docs.push({key:"investments",name:"Investments, retirement, pensions, etc.",status:"Needed"});
    return docs;
  }

  function renderDocChip(doc){
    const icon='<span class="doc-chip-icon" aria-hidden="true">⇧</span>';
    if(!state.uploads.has(doc.key))return `<button type="button" class="doc-chip ${doc.optional?"optional":""}" data-demo-upload="${doc.key}"><span class="doc-chip-heading">${icon}<span>${esc(doc.name)}<small>${esc(doc.status)}</small></span></span></button>`;
    const expanded=state.expandedUploads.has(doc.key);
    return `<div class="doc-chip has-file"><div class="doc-chip-heading">${icon}<span>${esc(doc.name)}</span></div><div class="demo-file-box"><button type="button" class="demo-file-summary" data-toggle-files="${doc.key}" aria-expanded="${expanded}"><b>1</b><span>file uploaded</span><span>${expanded?"Hide":"View"}</span></button>${expanded?`<div class="demo-file-row"><span>synthetic-${esc(doc.key)}.pdf</span><button type="button" data-demo-upload="${doc.key}">Remove</button></div>`:""}</div></div>`;
  }

  function renderDocSidebar(){
    const docs=state.step===2?assetDocuments():stepDocs[state.step];
    const completed=docs.filter(doc=>state.uploads.has(doc.key)).length;
    const percent=docs.length?Math.round(completed/docs.length*100):0;
    return `<aside class="doc-sidebar">
      <div class="secure-box">♙ &nbsp; Secure upload<span>ENCRYPTED &amp; VERIFIED</span></div>
      ${docs.length?`<h3>Upload documents <span style="float:right;color:#79917f;font-size:10px">${completed} / ${docs.length}</span></h3><p>${state.step===7?"Everything still needed is listed on this page. Upload here or use the buttons on each row.":"Upload the documents for this section here."}</p><div class="doc-progress"><span style="width:${percent}%"></span></div>${docs.map(renderDocChip).join("")}`:`<p style="margin-top:44px;text-align:center">No documents needed for this step yet.</p>`}
    </aside>`;
  }

  function renderStep(){
    if(state.step===0)return renderPersonal();
    if(state.step===2)return renderAssets();
    if(state.step===7)return renderDocuments();
    return renderGenericStep(state.step);
  }

  function guide(title,text){
    return `<div class="guide-row"><div class="guide-copy"><h2>${esc(title)}</h2><p>${esc(text)}</p></div><div class="guide-video guide-logo-fallback" role="img" aria-label="Sample firm logo — no guide video supplied"><svg class="firm-guide-logo" viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="480" height="240" fill="#fff"/><text x="240" y="115" text-anchor="middle" fill="#245167" font-family="system-ui,sans-serif" font-size="32" font-weight="700">SAMPLE LEGAL</text><text x="240" y="145" text-anchor="middle" fill="#69716c" font-family="system-ui,sans-serif" font-size="13" letter-spacing="2">FICTIONAL REVIEW FIRM</text></svg></div></div>`;
  }

  function pageHeading(title,description){
    return `<div class="page-heading"><h1>${esc(title)}</h1><p>${esc(description)}</p></div>`;
  }

  function labeledInput(label,placeholder,column="col-2",required=false,type="text"){
    if(label==="State")return stateSelector(column,required);
    return `<div class="${column}"><label class="field-label">${esc(label)}${required?'<span class="required"> *</span>':""}</label><input class="text-input" type="${type}" placeholder="${esc(placeholder)}"></div>`;
  }

  const stateOptions="AL:Alabama|AK:Alaska|AZ:Arizona|AR:Arkansas|CA:California|CO:Colorado|CT:Connecticut|DE:Delaware|DC:District of Columbia|FL:Florida|GA:Georgia|HI:Hawaii|ID:Idaho|IL:Illinois|IN:Indiana|IA:Iowa|KS:Kansas|KY:Kentucky|LA:Louisiana|ME:Maine|MD:Maryland|MA:Massachusetts|MI:Michigan|MN:Minnesota|MS:Mississippi|MO:Missouri|MT:Montana|NE:Nebraska|NV:Nevada|NH:New Hampshire|NJ:New Jersey|NM:New Mexico|NY:New York|NC:North Carolina|ND:North Dakota|OH:Ohio|OK:Oklahoma|OR:Oregon|PA:Pennsylvania|RI:Rhode Island|SC:South Carolina|SD:South Dakota|TN:Tennessee|TX:Texas|UT:Utah|VT:Vermont|VA:Virginia|WA:Washington|WV:West Virginia|WI:Wisconsin|WY:Wyoming".split("|").map(item=>item.split(":"));
  function stateSelector(column,required){
    return `<div class="${column}"><label class="field-label">State${required?'<span class="required"> *</span>':""}</label><select class="select-input" aria-label="State" data-state-selector><option value="">Select state</option>${stateOptions.map(([code,name])=>`<option value="${code}">${name}</option>`).join("")}</select></div>`;
  }
  const stateTyping=new WeakMap();
  document.addEventListener("keydown",event=>{
    const select=event.target.closest?.("[data-state-selector]");
    if(!select||event.ctrlKey||event.metaKey||event.altKey)return;
    const typing=stateTyping.get(select)||{text:"",timer:null};
    if(event.key==="Escape"||event.key==="Tab"){clearTimeout(typing.timer);stateTyping.delete(select);return;}
    if(event.key==="Backspace"){typing.text=typing.text.slice(0,-1);stateTyping.set(select,typing);return;}
    if(!/^[a-z]$/i.test(event.key))return;
    event.preventDefault();
    typing.text+=event.key.toLowerCase();
    clearTimeout(typing.timer);
    typing.timer=setTimeout(()=>{
      const query=typing.text.trim();
      stateTyping.delete(select);
      const exact=stateOptions.find(([code,name])=>code.toLowerCase()===query||name.toLowerCase()===query);
      const candidates=stateOptions.filter(([,name])=>name.toLowerCase().startsWith(query));
      const match=exact||(query==="new"?stateOptions.find(([code])=>code==="NY"):candidates.length===1?candidates[0]:null);
      if(match){select.value=match[0];select.dispatchEvent(new Event("change",{bubbles:true}));stateTyping.delete(select);}
    },1000);
    stateTyping.set(select,typing);
  });

  function renderPersonal(){
    return `${pageHeading("Personal Information","Please provide your legal details below for our records. Your data is encrypted and secure.")}
      ${guide("Personal Information","Please provide your legal details below — your data is encrypted and secure. Upload to the left: your driver’s license; proof of Social Security number; and tax returns for the last two years.")}
      <div class="personal-grid">
        ${labeledInput("First name","Full legal first name","col-2",true)}
        ${labeledInput("Middle name","Full legal middle name","col-2")}
        ${labeledInput("Last name","Full legal last name (include suffix)","col-2",true)}
        ${labeledInput("Other names used in the last 8 years","Maiden name or prior names","col-3")}
        ${labeledInput("Email address","you@email.com","col-3",true,"email")}
        ${labeledInput("Contact number","(303) 000-0000","col-2",true)}
        ${labeledInput("Number and street","","col-2",true)}
        ${labeledInput("City","","col-2",true)}
        ${labeledInput("State","Select state","col-2",true)}
        ${labeledInput("ZIP code","","col-2",true)}
        ${labeledInput("County","","col-2",true)}
        ${labeledInput("Date of birth","MM / DD / YYYY","col-2",true,"date")}
        ${labeledInput("Social Security number","123-45-6789","col-2",true,"password")}
      </div>
      ${yesNoQuestion("filed","Have you filed for bankruptcy before?")}
      ${yesNoQuestion("dependents","Do you have dependents?")}
      <div class="question"><label for="marital-status" class="question-label">Marital status <span class="required">*</span></label><select id="marital-status" class="select-input" style="max-width:320px"><option value="">Select marital status</option>${["Single","Married","Separated","Divorced","Widowed"].map(status=>`<option ${state.maritalStatus===status?"selected":""}>${status}</option>`).join("")}</select></div>
      ${formActions()}`;
  }

  function yesNoQuestion(key,label,note=""){
    const answer=state.answers[key];
    return `<div class="question"><div class="question-label">${esc(label)} <span class="required">*</span>${note?` <small>${esc(note)}</small>`:""}</div><div class="yesno"><button type="button" data-yn="${key}:yes" class="${answer==="yes"?"active":""}">Yes</button><button type="button" data-yn="${key}:no" class="${answer==="no"?"active":""}">No</button></div></div>`;
  }

  const spouseIncomeQuestions=[
    ["spouse-job","Is your spouse employed?"],
    ["spouse-income","Is there any other source of monthly income from your spouse?"]
  ];

  function renderSpouseIncome(){
    if(state.maritalStatus!=="Married")return "";
    return `<section aria-label="Spouse income"><div class="section-title">Spouse income</div><p>Include your spouse’s income even if your spouse is not filing with you.</p>${spouseIncomeQuestions.map(([key,label])=>{
      const prompt=state.spouseIncomeAttempted&&!state.answers[key]?`<p class="spouse-income-error" role="alert">Please select Yes or No.</p>`:"";
      return `<div role="group" aria-label="${esc(label)}">${yesNoQuestion(key,label)}${prompt}</div>`;
    }).join("")}<small>This preview covers the two questions. Detailed employment and other-income entries are outside this preview.</small></section>`;
  }

  function canLeaveIncome(){
    if(state.step!==1||state.maritalStatus!=="Married")return true;
    if(spouseIncomeQuestions.every(([key])=>state.answers[key]))return true;
    state.spouseIncomeAttempted=true;
    render();
    document.querySelector(".spouse-income-error")?.scrollIntoView({block:"center"});
    return false;
  }

  function moveToStep(next){
    if(next!==state.step&&!canLeaveIncome())return;
    if(state.step===0&&state.maritalStatus!=="Married"){
      for(const [key] of spouseIncomeQuestions)delete state.answers[key];
      state.spouseIncomeAttempted=false;
    }
    state.step=next;
    render();
    window.scrollTo({top:0,left:0,behavior:"auto"});
    return true;
  }

  function renderAssets(){
    const financial=[
      ["cash","Cash on hand","",assetMoney("Cash total","0.00")],
      ["accounts","Bank or financial accounts","checking, savings, brokerage, Venmo, PayPal — even $0 balances",assetInstitution("Bank or credit union","Account type","Current balance")],
      ["stocks","Bonds, mutual funds, or publicly traded stocks","",assetInstitution("Institution / brokerage","Type","Current value")],
      ["business","Ownership in a business","LLC, partnership, sole proprietorship, non-public stock",assetDescribe("Describe the business","Estimated value")],
      ["bonds","Government or corporate bonds, or other negotiable instruments","",assetDescribe("Describe","Estimated value")],
      ["retirement","Retirement or pension accounts","401(k), IRA, pension",assetInstitution("Institution / plan","Type","Current value")],
      ["deposits","Security deposits or prepayments","with a landlord or utility",assetDescribe("Describe","Amount")],
      ["tax-refunds","Tax refunds owed to you","",assetMoney("Expected amount","0.00")],
      ["support","Family support owed to you","child support, alimony, maintenance",assetMoney("Amount owed","0.00")],
      ["claims","Legal claims or lawsuits","personal injury, workers comp, money owed, any claim you could win",assetDescribe("Describe the claim","Estimated value")],
      ["other-assets","Other financial assets not already listed","",assetDescribe("Describe","Estimated value")]
    ];
    return `${pageHeading("Assets","You must list everything you own or have any sort of interest in. Most assets are protected, but your attorney needs a detailed list and realistic values.")}
      ${guide("Assets","List everything you own or have an interest in. If you are filing jointly, list assets owned by you, your spouse, and jointly.")}
      <div class="section-title">Real Estate</div>
      ${yesNoQuestion("real-estate","Do you own or have any interest in any real estate?","residence, condo, land, timeshare, or mobile home")}
      ${state.answers["real-estate"]==="yes"?assetCard("Real estate detail card","Add property details",[
        ["Address","Number and street"],["City","City"],["State","Select state"],["ZIP code","ZIP"],["Purchase date","MM / YYYY"],["Estimated value","0.00"]
      ],"Please upload deeds, mortgage statements, or tax assessment documents in the secure upload bar when available."):""}
      <div class="section-title">Vehicles</div>
      ${yesNoQuestion("vehicles","Do you own or have any interest in any vehicles?","cars, trucks, motorcycles, RVs, trailers, boats, or ATVs")}
      ${state.answers.vehicles==="yes"?assetCard("Vehicle detail card","Add vehicle details",[
        ["Year","2021"],["Make","Toyota"],["Model","Camry"],["Mileage","48,000"],["Purchase date","MM / YYYY"],["Estimated value","0.00"]
      ],"Vehicle titles, loan statements, and insurance documents belong in the upload bar when available."):""}
      <div class="section-title">Personal and Household Items</div><p style="font-size:11px;color:#778079">Estimate what you would actually get selling these items used — think garage-sale value.</p>
      <table class="money-table"><tbody>${householdRows.map(row=>`<tr><td><strong>${esc(row[0])}</strong><small>${esc(row[1])}</small></td><td><div class="money-input">$<input inputmode="decimal" placeholder="0.00"></div></td></tr>`).join("")}</tbody></table>
      <div class="asset-card"><div class="asset-card-head"><span>Other household item</span><span>Asset detail card</span></div><div class="asset-detail-grid">${labeledInput("Describe","Item description","col-6")}${labeledInput("Estimated value","0.00","col-6")}</div></div>
      <div class="section-title">Financial Assets</div>
      ${financial.map(item=>`${yesNoQuestion(item[0],item[1],item[2])}${state.answers[item[0]]==="yes"?item[3]:""}${item[0]==="claims"?'<div class="warn-callout"><strong>!</strong><span><strong>Legal claims must be listed.</strong> A personal injury case, workers compensation claim, or money owed to you can count as an asset. Leaving one off could mean losing your right to it.</span></div>':""}`).join("")}
      <div class="section-title">Business Related Property</div>
      ${yesNoQuestion("business-property","Do you own or have any interest in any business related property?")}
      ${state.answers["business-property"]==="yes"?`<div class="asset-detail-card"><label class="field-label">Describe</label><textarea class="text-area" placeholder="Unpaid commissions, accounts receivable, equipment, inventory, tools, fixtures, or business interests."></textarea><span class="field-warning">Synthetic replica: AI/server warnings would appear here as orange review notes.</span></div>`:""}
      <div class="section-title">Farm &amp; Commercial Fishing Property</div>
      ${yesNoQuestion("farm-property","Do you own or have any interest in farm or commercial fishing related property?")}
      ${state.answers["farm-property"]==="yes"?`<div class="asset-detail-card"><label class="field-label">Describe</label><textarea class="text-area" placeholder="Livestock, crops, farm equipment, machinery, implements, or fishing property."></textarea></div>`:""}
      <div class="job-tip"><span>💡</span><span>The current Apptomate source wires this step to validation and save endpoints. This public version only toggles fields locally and never sends data.</span></div>
      ${formActions()}`;
  }

  function assetCard(kicker,title,fields,tip){
    return `<div class="asset-card"><div class="asset-card-head"><span>${esc(kicker)}</span><span>${esc(title)}</span></div><div class="asset-detail-grid">${fields.map(field=>assetField(field[0],field[1])).join("")}</div><button type="button" class="add-row" data-noop>＋ Add another</button><div class="job-tip"><span>💡</span><span>${esc(tip)}</span></div></div>`;
  }

  function assetField(label,placeholder){
    const money=/value|amount|balance/i.test(label);
    const date=/date/i.test(label);
    return `<div><label class="field-label">${esc(label)} <span class="required">*</span></label><div class="${money?"money-input":""}">${money?"$":""}<input class="text-input" type="${date?"month":"text"}" ${money?'inputmode="decimal"':""} placeholder="${esc(placeholder)}"></div></div>`;
  }

  function assetMoney(label,placeholder){
    return `<div class="asset-detail-card">${assetField(label,placeholder)}<span class="field-warning">Unusual values would be flagged for attorney review.</span></div>`;
  }

  function assetDescribe(label,valueLabel){
    return `<div class="asset-detail-card"><div class="asset-detail-grid">${assetField(label,"Describe")}${assetField(valueLabel,"0.00")}</div></div>`;
  }

  function assetInstitution(institutionLabel,typeLabel,valueLabel){
    return `<div class="asset-detail-card"><div class="asset-detail-grid">${assetField(institutionLabel,"Name")}${assetField(typeLabel,"Type")}${assetField(valueLabel,"0.00")}</div><button type="button" class="add-row" data-noop>＋ Add another account</button></div>`;
  }

  function renderGenericStep(index){
    const data=genericQuestions[index];
    const content=data.sections.map((section,sectionIndex)=>{
      const title=section[0];
      const questions=section.slice(1);
      return `<div class="section-title">${esc(title)}</div>${questions.map((question,questionIndex)=>data.money?`<div class="question"><div class="question-label">${esc(question)}</div><div class="money-input" style="max-width:250px">$<input inputmode="decimal" placeholder="0.00"></div></div>`:yesNoQuestion(`generic-${index}-${sectionIndex}-${questionIndex}`,question)).join("")}`;
    }).join("");
    return `${pageHeading(data.title,data.description)}${guide(data.title,`Complete each question in this section. The information and documents you provide help your attorney review your ${data.title.toLowerCase()}.`)}${content}${index===1?renderSpouseIncome():""}${index===4?renderCustomExpenses():""}${index===5?`<div class="section-title">Anything else for your attorney?</div><p>Optional — but helpful. Is there any additional information about your case or situation, big or small, that you’d like your attorney to know?</p><textarea id="attorney-note" class="text-area" maxlength="5000" placeholder="Share anything you think would help your attorney understand your situation.">${esc(state.attorneyNote)}</textarea>`:""}${formActions()}`;
  }

  function expenseError(row){
    const label=row.label.trim();
    if(!label&&row.amount.trim())return "This field is required";
    return label&&(!/[A-Za-z]/.test(label)||! /^[A-Za-z0-9]/.test(label))?"Enter a valid expense description.":"";
  }

  function renderCustomExpenses(){
    return `<section class="custom-expenses"><div class="section-title">Custom expenses</div><p>October 14 custom-row slice. Examples stay in this open page only; saved-data and full expense validation coverage remain pending.</p>${state.customExpenses.map(row=>`<div class="custom-expense-row" data-expense-row="${row.id}">${row.editing?`<input class="text-input" aria-label="Describe expense" placeholder="Describe expense" maxlength="100" data-expense-label="${row.id}" value="${esc(row.label)}">`:`<button class="expense-label" data-edit-expense="${row.id}">${esc(row.label||"Describe expense")}</button>`}<div class="money-input">$<input aria-label="Custom expense amount" inputmode="decimal" data-expense-amount="${row.id}" value="${esc(row.amount)}" placeholder="0.00"></div><button type="button" class="remove-expense" aria-label="Remove this expense" data-remove-expense="${row.id}">×</button><span class="expense-error" role="status">${esc(row.error||"")}</span></div>`).join("")}<button type="button" class="add-row" data-add-expense>＋ Add another expense</button></section>`;
  }

  let refreshingExpenses=false;
  function refreshExpenses(){
    refreshingExpenses=true;
    const section=document.querySelector(".custom-expenses");
    if(section)section.outerHTML=renderCustomExpenses();
    refreshingExpenses=false;
  }

  document.addEventListener("focusout",event=>{
    if(refreshingExpenses)return;
    const wrapper=event.target.closest?.("[data-expense-row]");
    if(!wrapper||wrapper.contains(event.relatedTarget))return;
    const row=state.customExpenses.find(item=>item.id===Number(wrapper.dataset.expenseRow));
    if(!row)return;
    if(!row.label.trim()&&!row.amount.trim())state.customExpenses=state.customExpenses.filter(item=>item!==row);
    else{row.error=expenseError(row);row.editing=Boolean(row.error);}
    setTimeout(refreshExpenses,0);
  });

  document.addEventListener("keydown",event=>{
    if(event.target.matches?.("[data-expense-label],[data-expense-amount]")&&["Enter","Escape"].includes(event.key)){event.preventDefault();event.target.blur();}
  });

  function renderDocuments(){
    const completed=requiredDocuments.filter(doc=>state.uploads.has(doc.key)).length;
    const strictOpen=requiredDocuments.filter(doc=>doc.strict&&!state.uploads.has(doc.key)).length;
    return `${pageHeading("Documents","Almost done. Your list below only shows what applies to you, based on your answers. Upload what you have — anything marked required is needed before submission.")}
      ${guide("You’re almost done","This checklist was built from your answers. Anything still open can be uploaded here, and most non-blocking items can be resolved by explaining why you do not have them.")}
      <div class="doc-check-card"><h3>Required documents <span style="float:right;font-weight:400;color:#7c847e">${completed} of ${requiredDocuments.length} resolved</span></h3><div class="doc-progress"><span style="width:${Math.round(completed/requiredDocuments.length*100)}%"></span></div><p>Optional items do not count toward this bar — they never hold you up.</p></div>
      <div class="info-callout">${state.maritalStatus==="Married"?"Sample checklist. Spouse-specific document requirements are outside this preview.":"✓ Based on your answers, we’re not asking for home paperwork, vehicle paperwork, spouse documents, court paperwork, support documents, or student-loan paperwork."}</div>
      <div class="doc-check-card"><h3>Required to submit</h3><p>MUST UPLOAD — we can’t move forward without these.</p>${requiredDocuments.filter(doc=>doc.strict).map(renderDocumentRow).join("")}</div>
      <div class="doc-check-card"><h3>Upload these — or tell us why you can’t</h3><p>Have it? Upload it. Don’t have it? Tell us why.</p>${requiredDocuments.filter(doc=>!doc.strict).map(renderDocumentRow).join("")}</div>
      <div class="form-actions"><span class="auto-save">✓ Saved automatically</span><button type="button" class="secondary-btn" data-save-exit>Save &amp; exit</button><button type="button" class="primary-btn" data-submit-intake ${strictOpen?"disabled":""}>Submit my intake&nbsp; →</button></div>
      ${strictOpen?`<p style="text-align:right;color:#8d6a5f;font-size:10px"><strong>${strictOpen} required items</strong> still need to be uploaded before you can submit.</p>`:""}`;
  }

  function renderDocumentRow(doc){
    const uploaded=state.uploads.has(doc.key);
    return `<div class="doc-row"><div><strong>${esc(doc.name)}</strong><small>${esc(doc.note)}</small></div><div class="doc-actions"><button type="button" class="mini-btn ${uploaded?"uploaded":""}" data-demo-upload="${doc.key}">${uploaded?"✓ Uploaded":"Upload"}</button>${doc.strict?"":`<button type="button" class="mini-btn" data-missing-doc="${doc.key}">I don’t have this</button>`}</div></div>`;
  }

  function formActions(){
    return `<div class="form-actions"><span class="auto-save">✓ Demo changes stay in this browser</span><button type="button" class="secondary-btn" data-save-exit>Save &amp; exit</button><button type="button" class="primary-btn" data-continue>Save &amp; continue&nbsp; →</button></div>`;
  }

  document.addEventListener("click",event=>{
    if(event.target.closest("[data-add-expense]")){
      const row={id:++state.nextExpenseId,label:"",amount:"",editing:true,error:""};state.customExpenses.push(row);refreshExpenses();document.querySelector(`[data-expense-label="${row.id}"]`)?.focus();return;
    }
    const removeExpense=event.target.closest("[data-remove-expense]");
    if(removeExpense){state.customExpenses=state.customExpenses.filter(row=>row.id!==Number(removeExpense.dataset.removeExpense));refreshExpenses();return;}
    const editExpense=event.target.closest("[data-edit-expense]");
    if(editExpense){const row=state.customExpenses.find(item=>item.id===Number(editExpense.dataset.editExpense));row.editing=true;refreshExpenses();document.querySelector(`[data-expense-label="${row.id}"]`)?.focus();return;}

    const viewButton=event.target.closest("[data-view]");
    if(viewButton){state.view=viewButton.dataset.view;state.modal=false;render();return;}

    const stageLink=event.target.closest("[data-stage-link]");
    if(stageLink){state.leadStage=stageLink.dataset.stageLink;state.leadSearch="";state.leadPage=0;state.crmPage="leads";render();return;}
    const openLead=event.target.closest("[data-open-lead]");
    if(openLead){state.selectedLead=openLead.dataset.openLead;state.detailTab="Dashboard";state.crmPage="lead-detail";render();return;}
    const detailTab=event.target.closest("[data-detail-tab]");
    if(detailTab){state.detailTab=detailTab.dataset.detailTab;render();return;}
    const crmNav=event.target.closest("[data-crm-nav]");
    if(crmNav){state.crmPage=crmNav.dataset.crmNav;render();return;}

    const crmPage=event.target.closest("[data-crm-page]");
    if(crmPage&&!crmPage.disabled){
      const [kind,delta]=crmPage.dataset.crmPage.split(":");
      if(kind==="lead")state.leadPage=Math.max(0,state.leadPage+Number(delta));
      if(kind==="contact")state.contactPage=Math.max(0,state.contactPage+Number(delta));
      render();return;
    }

    const unavailableDetail=event.target.closest("[data-unavailable-detail]");
    if(unavailableDetail){showToast(`${unavailableDetail.dataset.unavailableDetail==="lead"?"Lead":"Contact"} detail replica coverage is pending.`);return;}

    if(event.target.closest("#create-lead")){state.modal=true;render();return;}

    const close=event.target.closest("[data-close-modal]");
    if(close){
      if(close.dataset.closeModal==="backdrop"&&event.target!==close)return;
      state.modal=false;render();return;
    }

    const contactTab=event.target.closest("[data-contact-tab]");
    if(contactTab){state.contactTab=contactTab.dataset.contactTab;render();return;}

    if(event.target.closest("#save-lead")){
      const first=document.getElementById("lead-first")?.value.trim();
      const last=document.getElementById("lead-last")?.value.trim();
      const email=document.getElementById("lead-email")?.value.trim();
      if(state.contactTab==="new"&&(!first||!last||!email)){showToast("Add first name, last name, and email to save the demo lead.");return;}
      if(state.contactTab==="new")demoLeads.unshift({name:`${first} ${last}`,email,phone:"(303) 555-0199",stage:"New Lead",created:"Today"});
      state.modal=false;render();showToast("Demo lead saved locally. No email or API request was sent.");return;
    }

    const stepButton=event.target.closest("[data-step]");
    if(stepButton){moveToStep(Number(stepButton.dataset.step));return;}

    const yn=event.target.closest("[data-yn]");
    if(yn){const [key,value]=yn.dataset.yn.split(":");state.answers[key]=value;render();return;}

    const filesToggle=event.target.closest("[data-toggle-files]");
    if(filesToggle){const key=filesToggle.dataset.toggleFiles;if(state.expandedUploads.has(key))state.expandedUploads.delete(key);else state.expandedUploads.add(key);render();return;}

    const upload=event.target.closest("[data-demo-upload]");
    if(upload){
      const key=upload.dataset.demoUpload;
      if(state.uploads.has(key)){state.uploads.delete(key);state.expandedUploads.delete(key);}else state.uploads.add(key);
      render();showToast(state.uploads.has(key)?"Demo document marked uploaded.":"Demo upload removed.");return;
    }

    const missing=event.target.closest("[data-missing-doc]");
    if(missing){state.uploads.add(missing.dataset.missingDoc);render();showToast("Marked unavailable for attorney follow-up.");return;}

    if(event.target.closest("[data-continue]")){
      if(moveToStep(Math.min(state.step+1,steps.length-1)))showToast("Step saved in the synthetic replica.");
      return;
    }
    if(event.target.closest("[data-save-exit]")){showToast("Synthetic progress saved for this open page.");return;}
    if(event.target.closest("[data-submit-intake]")){showToast("Synthetic intake submitted for review. Nothing was transmitted.");return;}
    if(event.target.closest("[data-preview-crm]")){state.view="crm";render();showToast("Opened the synthetic CRM workspace.");return;}
    if(event.target.closest("[data-create-demo-org]")){state.view="crm";render();showToast("Demo organization created locally.");return;}
    if(event.target.closest("[data-noop]")){event.preventDefault();showToast("This control is visual only in the public replica.");}
  });

  document.addEventListener("keydown",event=>{if((event.key==="Enter"||event.key===" ")&&event.target.matches("tr[data-open-lead]")){event.preventDefault();event.target.click();}});

  document.addEventListener("change",event=>{
    if(event.target.id==="marital-status"){state.maritalStatus=event.target.value;return;}
    if(event.target.id==="joint-case"){state.joint=event.target.checked;render();return;}
    if(event.target.id==="lead-stage"){state.leadStage=event.target.value;state.leadPage=0;render();}
  });

  document.addEventListener("input",event=>{
    if(event.target.matches("[data-expense-label],[data-expense-amount]")){
      const row=state.customExpenses.find(item=>item.id===Number(event.target.dataset.expenseLabel||event.target.dataset.expenseAmount));
      if(event.target.hasAttribute("data-expense-label"))row.label=event.target.value.slice(0,100);else row.amount=event.target.value;
      row.error=expenseError(row);event.target.closest("[data-expense-row]").querySelector(".expense-error").textContent=row.error;return;
    }

    if(event.target.id==="attorney-note"){state.attorneyNote=event.target.value;return;}
    if(event.target.id!=="lead-search"&&event.target.id!=="contact-search")return;
    if(event.target.id==="lead-search"){state.leadSearch=event.target.value;state.leadPage=0;}
    if(event.target.id==="contact-search"){state.contactSearch=event.target.value;state.contactPage=0;}
    clearTimeout(renderCrm.searchTimer);
    renderCrm.searchTimer=setTimeout(render,250);
  });

  render();
})();
