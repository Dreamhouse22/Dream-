const KEY='fayoum-estate-v2';
const BRAND={company:'DREAM HOUSE',name:'ENGINEER AHMED GALAL',phone:'01035032020',phone2:'01005222621'};
const seed={properties:[
{id:'P-001',title:'شقة ألترا سوبر لوكس رئيسي',type:'شقة',area:'دله',purpose:'بيع',price:3200000,size:180,floor:'مميز',rooms:3,baths:2,status:'متاح',owner:'مالك خاص',phone:BRAND.phone,desc:'تشطيب ألترا سوبر لوكس، ريسبشن 3 قطع، موقع مميز، متاح فيديو للجادين.'},
{id:'P-002',title:'بيت للبيع في المسلة',type:'بيت',area:'المسلة',purpose:'بيع',price:2500000,size:130,floor:'3 أدوار',rooms:6,baths:2,status:'متاح',owner:'مالك خاص',phone:BRAND.phone,desc:'3 أدوار، الرخصة فيها دورين، العدادات متشطبة.'},
{id:'P-003',title:'عمارة استثمارية 140م',type:'عمارة',area:'الفيوم',purpose:'بيع',price:8500000,size:140,floor:'6 + سابع',rooms:12,baths:7,status:'متاح',owner:'مالك خاص',phone:BRAND.phone,desc:'6 أدوار + الدور السابع غرفتين وروف وغرفة أسانسير، أسانسير شغال بعداده، الأرضي 5 محلات، سوبر ألترا سوبر لوكس.'},
{id:'P-004',title:'شقة بحرية في دله',type:'شقة',area:'دله',purpose:'بيع',price:3000000,size:150,floor:'السابع',rooms:3,baths:1,status:'متاح',owner:'مالك خاص',phone:BRAND.phone,desc:'برج ساكن + أسانسير، ريسبشن كبير، مطبخ، حمام، فيو بحر، قانوني بتصالح – نموذج 8، جاهزة للسكن.'}
],clients:[{id:'C-001',name:'أحمد محمد',phone:'01000000000',type:'شقة',budget:3500000,area:'دله',status:'نشط',notes:'يفضل دور مميز وتشطيب ممتاز'},{id:'C-002',name:'محمد علي',phone:'01100000000',type:'بيت',budget:3000000,area:'المسلة',status:'نشط',notes:'يريد بيت جاهز للسكن'}]};
let db=load();let selected=new Set();let carouselIndex=0;let propertyPageLimit=30;
const SB_CONFIG=window.DREAM_HOUSE_SUPABASE||{};
let sbClient=null;
let supabaseInitPromise=null;
async function ensureSupabaseClient(){
  if(sbClient)return sbClient;
  if(supabaseInitPromise)return supabaseInitPromise;
  supabaseInitPromise=(async()=>{
    const url=String(SB_CONFIG.url||'').trim();
    const key=String(SB_CONFIG.anonKey||'').trim();
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!key||key.includes('PASTE_')){
      throw new Error('إعدادات الاتصال ناقصة. راجع ملف supabase-config.js داخل مجلد الموقع.');
    }
    let createClient=window.supabase?.createClient;
    if(!createClient){
      const moduleSources=[
        'https://esm.sh/@supabase/supabase-js@2',
        'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
      ];
      for(const source of moduleSources){
        try{const mod=await import(source);if(typeof mod.createClient==='function'){createClient=mod.createClient;break}}catch(error){console.warn('Supabase SDK source unavailable:',source,error)}
      }
    }
    if(!createClient){
      const scriptSources=[
        'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
        'https://unpkg.com/@supabase/supabase-js@2'
      ];
      for(const src of scriptSources){
        try{await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.async=true;script.onload=resolve;script.onerror=()=>reject(new Error('SDK download failed'));document.head.appendChild(script)});if(window.supabase?.createClient){createClient=window.supabase.createClient;break}}catch(error){console.warn('Supabase fallback unavailable:',src,error)}
      }
    }
    if(!createClient)throw new Error('تعذر تحميل مكتبة الاتصال. تأكد من الإنترنت أو جرّب إيقاف مانع المحتوى مؤقتًا ثم أعد فتح الموقع.');
    sbClient=createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    return sbClient;
  })();
  try{return await supabaseInitPromise}catch(error){supabaseInitPromise=null;throw error}
}
let cloudReady=false;
let realtimeChannel=null;
let cloudSnapshot={properties:new Map(),clients:new Map()};
let remoteApplying=false;
let currentUserEmail=''; let currentRole='viewer'; let teamMembers=[]; const PRIMARY_ADMIN_EMAIL='dam572877@gmail.com'; const isPrimaryAdmin=()=>currentUserEmail.toLowerCase()===PRIMARY_ADMIN_EMAIL; const canManage=()=>['owner','manager'].includes(currentRole); const canEdit=()=>['owner','manager','agent'].includes(currentRole);
const ROLE_LABELS={owner:'المالك / المدير العام',manager:'مدير',agent:'موظف',viewer:'مشاهدة فقط'};
async function loadMyRole(){const {data:userData,error:userError}=await sbClient.auth.getUser();if(userError||!userData?.user)throw new Error('تعذر التحقق من جلسة الدخول. سجل الدخول مرة أخرى.');const {data,error}=await sbClient.from('dh_team_members').select('role,active,full_name').eq('user_id',userData.user.id).single();if(error)throw new Error('تعذر تحميل صلاحيات حسابك. تأكد من تشغيل ملف supabase.sql المحدث. '+error.message);if(!data.active)throw new Error('هذا الحساب موقوف. تواصل مع مالك الشركة.');currentRole=currentUserEmail===PRIMARY_ADMIN_EMAIL?'owner':(data.role==='owner'?'manager':data.role);document.body.classList.toggle('is-admin',isPrimaryAdmin());$('#teamNav').classList.toggle('hidden',!isPrimaryAdmin());$('#teamBottomNav')?.classList.toggle('hidden',!isPrimaryAdmin());$('#logoutBtn').innerHTML=(ROLE_LABELS[currentRole]||'عضو الشركة')+' <span>↪</span>'; }
function load(){try{const raw=localStorage.getItem(KEY);const base=raw?JSON.parse(raw):structuredClone(seed);base.properties=Array.isArray(base.properties)?base.properties.map(enrichProperty):[];base.clients=Array.isArray(base.clients)?base.clients:[];const ids=new Set(base.properties.map(p=>p.id));for(const item of EXCEL_PROPERTIES.filter(hasExcelPrice)){if(!ids.has(item.id)){base.properties.push(item);ids.add(item.id)}}for(const link of CATALOG_MATCHES){const item=CATALOG_PROPERTIES.find(x=>x.id===link.catalogId),target=base.properties.find(x=>x.id===link.existingId);if(item&&target){target.sourceRegion=item.sourceRegion;target.landLocation=target.landLocation||item.landLocation;target.sourceCatalog=item.sourceCatalog;target.sourceNumber=item.sourceNumber;target.sourcePage=item.sourcePage;target.sourcePrice=item.sourcePrice;target.sourceTotal=item.sourceTotal;target.sourceDetails=item.sourceDetails;if(!target.priceText&&item.priceText)target.priceText=item.priceText;if(!target.sizeText&&item.sizeText)target.sizeText=item.sizeText;if(item.sourceDetails&&!String(target.desc||'').includes(item.sourceDetails))target.desc=[target.desc,item.sourceDetails].filter(Boolean).join('؛ ');ids.add(item.id)}}for(const item of CATALOG_PROPERTIES){if(!ids.has(item.id)){base.properties.push(item);ids.add(item.id)}}return base}catch{return {...structuredClone(seed),properties:[...structuredClone(seed).properties,...EXCEL_PROPERTIES.filter(hasExcelPrice)].map(enrichProperty)}}}
async function uploadImageIfNeeded(value,recordId,kind){if(!value||!String(value).startsWith('data:'))return value||'';const blob=await fetch(value).then(r=>r.blob());const ext=(blob.type.split('/')[1]||'jpg').replace('jpeg','jpg');const path=`${String(recordId).replace(/[^a-zA-Z0-9_-]/g,'_')}/${kind}.${ext}`;const {error}=await sbClient.storage.from('dh-property-images').upload(path,blob,{upsert:true,contentType:blob.type||'image/jpeg'});if(error)throw error;return sbClient.storage.from('dh-property-images').getPublicUrl(path).data.publicUrl}
function stableJSON(v){try{return JSON.stringify(v,Object.keys(v||{}).sort())}catch(_){return JSON.stringify(v)}}
async function syncCloud(){
  if(!cloudReady||!sbClient||remoteApplying)return;
  const localProps=new Map(db.properties.map(x=>[String(x.id),x]));
  const localClients=new Map(db.clients.map(x=>[String(x.id),x]));
  const changedProps=[];
  for(const [id,item] of localProps){
    const copy={...item};
    copy.imageData=await uploadImageIfNeeded(copy.imageData,id,'main');
    copy.sketchData=await uploadImageIfNeeded(copy.sketchData,id,'sketch');
    item.imageData=copy.imageData;item.sketchData=copy.sketchData;
    if(!cloudSnapshot.properties.has(id)||JSON.stringify(cloudSnapshot.properties.get(id))!==JSON.stringify(copy))changedProps.push({id,data:copy});
  }
  const deletedProps=[...cloudSnapshot.properties.keys()].filter(id=>!localProps.has(id));
  const changedClients=[];
  for(const [id,item] of localClients){if(!cloudSnapshot.clients.has(id)||JSON.stringify(cloudSnapshot.clients.get(id))!==JSON.stringify(item))changedClients.push({id,data:item})}
  const deletedClients=[...cloudSnapshot.clients.keys()].filter(id=>!localClients.has(id));
  if(changedProps.length){const {error}=await sbClient.from('dh_properties').upsert(changedProps);if(error)throw error;changedProps.forEach(x=>cloudSnapshot.properties.set(x.id,structuredClone(x.data)))}
  if(deletedProps.length){const {error}=await sbClient.from('dh_properties').delete().in('id',deletedProps);if(error)throw error;deletedProps.forEach(id=>cloudSnapshot.properties.delete(id))}
  if(changedClients.length){const {error}=await sbClient.from('dh_clients').upsert(changedClients);if(error)throw error;changedClients.forEach(x=>cloudSnapshot.clients.set(x.id,structuredClone(x.data)))}
  if(deletedClients.length){const {error}=await sbClient.from('dh_clients').delete().in('id',deletedClients);if(error)throw error;deletedClients.forEach(id=>cloudSnapshot.clients.delete(id))}
}

// Central save pipeline: persist locally first, then synchronize the shared company database.
// This prevents a temporary network failure from silently discarding a user's form changes.
async function save(){
  if(!canEdit()){
    toast('حسابك بصلاحية مشاهدة فقط ولا يمكنه تعديل البيانات');
    return false;
  }
  try{
    localStorage.setItem(KEY,JSON.stringify(db));
  }catch(storageError){
    console.error('Local persistence failed',storageError);
    toast('مساحة التخزين على الجهاز ممتلئة. لم يتم تأكيد الحفظ.');
    return false;
  }
  if(cloudReady){
    try{
      await syncCloud();
      try{localStorage.setItem(KEY,JSON.stringify(db))}catch(_){}
    }catch(syncError){
      console.error('Company cloud sync failed',syncError);
      renderAll();
      window.__saveWarning='تم حفظ التعديل على هذا الجهاز، لكن المزامنة مع الشركة لم تكتمل. افحص الاتصال ثم حدّث البيانات.';
      return true;
    }
  }
  window.__saveWarning='';
  renderAll();
  return true;
}

async function refreshCloudWorkspace(){
  if(!sbClient)throw new Error('Supabase client unavailable');
  const [pr,cr]=await Promise.all([
    sbClient.from('dh_properties').select('id,data'),
    sbClient.from('dh_clients').select('id,data')
  ]);
  if(pr.error)throw pr.error;if(cr.error)throw cr.error;
  db.properties=(pr.data||[]).map(row=>enrichProperty(row.data||{}));
  db.clients=(cr.data||[]).map(row=>row.data||{});
  cloudSnapshot.properties=new Map((pr.data||[]).map(row=>[String(row.id),structuredClone(enrichProperty(row.data||{}))]));
  cloudSnapshot.clients=new Map((cr.data||[]).map(row=>[String(row.id),structuredClone(row.data||{})]));
  cloudReady=true;
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch(error){console.warn('Local backup skipped',error)}
  renderAll();startRealtime();
}
function applyRealtimeRow(table,event,payload){
  const isProperty=table==='dh_properties',kind=isProperty?'properties':'clients',id=String(payload?.new?.id??payload?.old?.id??'');if(!id)return;
  const list=db[kind],idx=list.findIndex(x=>String(x.id)===id);
  if(event==='DELETE'){if(idx>=0)list.splice(idx,1);cloudSnapshot[kind].delete(id);selected.delete(id)}
  else{const row=payload.new||{},item=isProperty?enrichProperty(row.data||{}):(row.data||{});if(idx>=0)list[idx]=item;else list.unshift(item);cloudSnapshot[kind].set(id,structuredClone(item))}
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch(_){}
  renderAll();
  const status=$('#liveStatus');if(status){status.dataset.state='live';status.querySelector('span').textContent='متصل · تحديث مباشر'}
}
function startRealtime(){
  if(!sbClient||!cloudReady)return;
  if(realtimeChannel)sbClient.removeChannel(realtimeChannel);
  realtimeChannel=sbClient.channel('dh-company-live-workspace')
    .on('postgres_changes',{event:'*',schema:'public',table:'dh_properties'},p=>applyRealtimeRow('dh_properties',p.eventType,p))
    .on('postgres_changes',{event:'*',schema:'public',table:'dh_clients'},p=>applyRealtimeRow('dh_clients',p.eventType,p))
    .subscribe(status=>{const el=$('#liveStatus');if(!el)return;const live=status==='SUBSCRIBED';el.dataset.state=live?'live':'offline';el.querySelector('span').textContent=live?'متصل · تحديث مباشر':'جارٍ الاتصال بالمزامنة';});
}
async function loadCloudData(){
  if(!sbClient)throw new Error('لم يتم إعداد رابط Supabase والمفتاح العام في supabase-config.js');
  const [pr,cr]=await Promise.all([
    sbClient.from('dh_properties').select('id,data'),
    sbClient.from('dh_clients').select('id,data')
  ]);
  if(pr.error)throw pr.error;
  if(cr.error)throw cr.error;

  // Merge instead of replacing local data. Cloud values win for matching IDs;
  // local-only records are retained and uploaded, preventing accidental loss.
  const propertyMap=new Map((Array.isArray(db.properties)?db.properties:[]).map(item=>[String(item.id),enrichProperty(item)]));
  for(const row of (pr.data||[])){
    const item=enrichProperty(row.data||{});
    propertyMap.set(String(row.id),item);
  }
  db.properties=[...propertyMap.values()];

  const clientMap=new Map((Array.isArray(db.clients)?db.clients:[]).map(item=>[String(item.id),item]));
  for(const row of (cr.data||[])){
    const item=row.data||{};
    clientMap.set(String(row.id),item);
  }
  db.clients=[...clientMap.values()];

  cloudSnapshot.properties=new Map((pr.data||[]).map(row=>[String(row.id),structuredClone(enrichProperty(row.data||{}))]));
  cloudSnapshot.clients=new Map((cr.data||[]).map(row=>[String(row.id),structuredClone(row.data||{})]));
  cloudReady=true;
  await syncCloud();
  startRealtime();
  try{localStorage.setItem(KEY,JSON.stringify(db))}
  catch(localErr){console.warn('Local backup skipped',localErr)}
  renderAll();
}
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
function toast(msg){
  const t=$('#toast'); if(!t)return;
  t.textContent=String(msg??'');
  Object.assign(t.style,{
    position:'fixed',top:'auto',right:'auto',bottom:'calc(104px + env(safe-area-inset-bottom))',
    left:'50%',width:'max-content',minWidth:'0',maxWidth:'min(90vw,520px)',
    height:'auto',minHeight:'0',maxHeight:'20vh',margin:'0',padding:'10px 17px',
    boxSizing:'border-box',whiteSpace:'normal',overflow:'hidden',overflowWrap:'anywhere',
    textAlign:'center',lineHeight:'1.55',fontSize:'13px',borderRadius:'14px',
    transform:'translate(-50%,0)',opacity:'1',pointerEvents:'none',zIndex:'2147483000'
  });
  t.classList.add('show');clearTimeout(window.__toast);
  window.__toast=setTimeout(()=>{t.classList.remove('show');t.style.opacity='0';t.style.transform='translate(-50%,10px)'},2600);
}
function money(n){return new Intl.NumberFormat('ar-EG').format(Number(n||0))+' ج.م'}
function displayPrice(p){return p?.priceText||money(p?.price)}
function displaySize(p){return p?.sizeText||((p?.size||0)?`${p.size} م²`:'—')}
function hasExcelPrice(p){return p?.source!=='Excel'||String(p?.priceText??'').trim()!==''&&String(p?.priceText??'').trim()!=='—'}
function propertyGroup(p){if(propCategory(p)==='أراضي')return 'أراضي';if((p?.type||'')==='شقة'||(p?.type||'')==='فيلا')return 'شقق';if(['عمارة','برج','بيت','بيت مشاركة'].includes(p?.type))return 'عمارات';return 'أخرى'}
function propCategory(p){return p?.category||((p?.type||'').startsWith('أرض')||p?.type==='أسهم'?'أراضي':'عمارات')}
function esc(v){return String(v??'').replace(/[&<>'"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[m]||m))}
function showSection(id){if(id==='team'&&!isPrimaryAdmin()){toast('This section is available to the company owner only.');return}$$('.section').forEach(x=>{x.classList.toggle('active-section',x.id===id);if(x.id===id){x.classList.remove('section-replay');void x.offsetWidth;x.classList.add('section-replay')}});$$('[data-section]').forEach(x=>x.classList.toggle('active',x.dataset.section===id));window.scrollTo({top:0,behavior:'smooth'})}
$$('[data-section]').forEach(b=>b.onclick=()=>showSection(b.dataset.section));$$('[data-go]').forEach(b=>b.onclick=()=>showSection(b.dataset.go));
function setLoginStatus(message,isError=false){const status=$('#loginStatus');if(status){status.textContent=message||'';status.classList.toggle('is-error',!!isError);status.classList.toggle('is-visible',!!message)}}
function enterWorkspace(){
  document.body.classList.toggle('is-admin',isPrimaryAdmin());
  document.body.classList.remove('login-active');
  document.body.classList.add('workspace-active');
  $('#loginView').classList.add('hidden');
  $('#appView').classList.remove('hidden');
  $('#appView').setAttribute('aria-hidden','false');
  $('#loginView').setAttribute('aria-hidden','true');
  window.scrollTo({top:0,left:0,behavior:'instant'});
  document.documentElement.scrollTop=0;
  document.body.scrollTop=0;
  $('#logoutBtn').innerHTML=(ROLE_LABELS[currentRole]||'Company Member')+' <span>↪</span>';
}
async function doLogin(){
  const email=$('#loginUser').value.trim(),password=$('#loginPass').value;
  if(!email||!password){setLoginStatus('Please enter your email address and password.',true);return}
  const btn=$('#loginBtn'),label=btn.querySelector('.login-btn-label');
  if(btn.disabled)return;
  btn.disabled=true;btn.classList.add('is-loading');if(label)label.textContent='Connecting…';setLoginStatus('Preparing secure connection…');
  try{
    await ensureSupabaseClient();
    if(label)label.textContent='Signing in…';
    setLoginStatus('Verifying your secure access…');
    const {data,error}=await sbClient.auth.signInWithPassword({email,password});
    if(error)throw error;
    currentUserEmail=(data.user?.email||email).toLowerCase();
    await loadMyRole();
    await loadCloudData();
    setLoginStatus('Access granted. Opening your workspace…');
    enterWorkspace();
    toast('مرحبًا بك في مساحة عمل DREAM HOUSE');
  }catch(err){
    console.error('Login failed',err);
    try{await sbClient.auth.signOut()}catch(_){}
    currentUserEmail='';currentRole='viewer';
    const message=err.message==='Invalid login credentials'?'The email address or password is incorrect.':(err.message||'Please check your connection and try again.');
    setLoginStatus(message,true);
  }finally{
    btn.disabled=false;btn.classList.remove('is-loading');if(label)label.textContent='Sign In';
  }
}
$('#loginBtn').onclick=doLogin;
$('#loginPass').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();doLogin()}});

const refreshButton=$('#refreshDataBtn');
if(refreshButton)refreshButton.addEventListener('click',async()=>{
  if(!sbClient||!cloudReady){toast('اتصال الشركة غير جاهز. سجّل الدخول وتأكد من الاتصال.');return}
  if(refreshButton.disabled)return;
  refreshButton.disabled=true;refreshButton.classList.add('is-refreshing');
  try{await refreshCloudWorkspace();toast('تم تحديث بيانات الشركة بنجاح')}catch(error){console.error('Manual refresh failed',error);toast('تعذر تحديث البيانات. تحقق من الاتصال وحاول مرة أخرى.')}finally{refreshButton.disabled=false;refreshButton.classList.remove('is-refreshing')}
});

$('#logoutBtn').onclick=async()=>{if(realtimeChannel&&sbClient){await sbClient.removeChannel(realtimeChannel);realtimeChannel=null}if(sbClient)await sbClient.auth.signOut();cloudReady=false;currentUserEmail='';currentRole='viewer';document.body.classList.remove('is-admin');document.body.classList.remove('workspace-active');document.body.classList.add('login-active');$('#appView').classList.add('hidden');$('#appView').setAttribute('aria-hidden','true');$('#loginView').classList.remove('hidden');$('#loginView').setAttribute('aria-hidden','false');setLoginStatus('');window.scrollTo({top:0,left:0,behavior:'instant'});document.documentElement.scrollTop=0;document.body.scrollTop=0};
async function restoreAuthSession(){try{await ensureSupabaseClient();const {data:{session},error}=await sbClient.auth.getSession();if(error)throw error;if(session){currentUserEmail=(session.user?.email||'').toLowerCase();await loadMyRole();await loadCloudData();enterWorkspace()}else{setLoginStatus('Secure connection ready. Sign in to continue.')}}catch(err){console.error('Supabase initialization/session restore failed',err);setLoginStatus(err.message||'تعذر الاتصال بخدمة البيانات. تأكد من الإنترنت وإعدادات الاتصال.',true);currentUserEmail='';currentRole='viewer'}}
async function renderTeam(){if(!isPrimaryAdmin())return;const root=$('#teamList');if(!root)return;root.innerHTML='<div class="panel">جاري تحميل فريق الشركة...</div>';try{const {data,error}=await sbClient.from('dh_team_members').select('user_id,email,full_name,role,active,created_at').order('created_at',{ascending:true});if(error)throw error;teamMembers=data||[];root.innerHTML=teamMembers.map(m=>`<article class="team-member"><div class="team-avatar">${esc((m.full_name||m.email||'D').slice(0,1).toUpperCase())}</div><div class="team-person"><b>${esc(m.full_name||m.email)}</b><small>${esc(m.email)}</small></div><span class="team-role">${esc(ROLE_LABELS[m.role]||m.role)}</span>${m.email.toLowerCase()===PRIMARY_ADMIN_EMAIL?'<span class="owner-lock">مالك الشركة</span>':`<select aria-label="صلاحية الموظف" onchange="updateTeamRole('${m.user_id}',this.value)"><option value="manager" ${m.role==='manager'?'selected':''}>مدير</option><option value="agent" ${m.role==='agent'?'selected':''}>موظف</option><option value="viewer" ${m.role==='viewer'?'selected':''}>مشاهدة فقط</option></select><button class="ghost" onclick="toggleTeamMember('${m.user_id}',${!m.active})">${m.active?'إيقاف':'تفعيل'}</button>`}</article>`).join('')||'<div class="panel">لم تتم إضافة أعضاء بعد.</div>';const audit=$('#auditList');if(audit){const {data:logs,error:logError}=await sbClient.from('dh_audit_log').select('table_name,record_id,action,actor_email,changed_at').order('changed_at',{ascending:false}).limit(30);if(logError)throw logError;audit.innerHTML=(logs||[]).map(x=>`<article class="team-member"><div class="team-avatar">${x.action==='INSERT'?'＋':x.action==='DELETE'?'×':'↻'}</div><div class="team-person"><b>${esc(x.action==='INSERT'?'إضافة':x.action==='DELETE'?'حذف':'تعديل')} · ${esc(x.table_name==='dh_properties'?'عقار':'عميل')} ${esc(x.record_id)}</b><small>${esc(x.actor_email||'عضو الشركة')} · ${new Date(x.changed_at).toLocaleString('ar-EG')}</small></div></article>`).join('')||'<div class="panel">لا توجد عمليات مسجلة حتى الآن.</div>'}}catch(e){console.error(e);root.innerHTML='<div class="panel">تعذر تحميل الفريق أو سجل النشاط. تأكد من تشغيل تحديث قاعدة البيانات في Supabase.</div>'}}
window.updateTeamRole=async(id,role)=>{if(!isPrimaryAdmin()||!['manager','agent','viewer'].includes(role))return;const {error}=await sbClient.from('dh_team_members').update({role}).eq('user_id',id);if(error){toast('تعذر تحديث الصلاحية: '+error.message);renderTeam();return}toast('تم تحديث صلاحية العضو');renderTeam()};
window.toggleTeamMember=async(id,active)=>{if(!isPrimaryAdmin())return;const {error}=await sbClient.from('dh_team_members').update({active}).eq('user_id',id);if(error){toast('تعذر تحديث حالة العضو');return}toast(active?'تم تفعيل الحساب':'تم إيقاف الحساب');renderTeam()};
$('#teamNav')?.addEventListener('click',()=>renderTeam());$('#teamBottomNav')?.addEventListener('click',()=>renderTeam());
function renderAll(){syncAreaOptions();renderStats();renderRecent();renderProperties();renderClients();renderCarousel()}

function renderCarousel(){
 const items=db.properties.filter(p=>p.status!=='مباع'&&p.status!=='مؤجر').slice().reverse().slice(0,8);
 const root=$('#estateCarousel');if(!root)return;
 if(!items.length){$('#carouselTitle').textContent='اكتشف عقارك القادم';$('#carouselMeta').textContent='أضف أول عقار ليظهر هنا';$('#carouselPrice').textContent='DREAM HOUSE · FAYOUM';$('#carouselVisual').innerHTML='<div class="carousel-placeholder"><span>DH</span><small>YOUR NEXT ADDRESS</small></div>';$('#carouselWord').textContent='DREAM';$('#carouselCounter').textContent='00 / 00';$('#carouselDots').innerHTML='';return}
 carouselIndex=((carouselIndex%items.length)+items.length)%items.length;const p=items[carouselIndex],themes=['sage'];root.dataset.theme=themes[0];
 $('#carouselWord').textContent=carouselIndex%2?'LIVING':'DREAM';$('#carouselTitle').textContent=p.title||p.type||'عقار مميز';$('#carouselMeta').textContent=[p.area,p.type,p.purpose].filter(Boolean).join('  ·  ');$('#carouselPrice').textContent=displayPrice(p);$('#carouselCounter').textContent=String(carouselIndex+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
 $('#carouselVisual').innerHTML=p.imageData?`<img src="${p.imageData}" alt="${esc(p.title)}">`:`<div class="carousel-placeholder"><span>${esc(p.type||'DH')}</span><small>${esc(p.area||'FAYOUM')} · DREAM HOUSE</small></div>`;
 $('#carouselDots').innerHTML=items.map((_,i)=>`<button type="button" class="carousel-dot ${i===carouselIndex?'active':''}" data-slide="${i}" aria-label="العقار ${i+1}"></button>`).join('');
 $('#carouselDots').querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>{carouselIndex=Number(b.dataset.slide);renderCarousel()});
 $('#carouselDetails').onclick=()=>{showSection('properties');$('#propertySearch').value=p.title||'';renderProperties()};
}
$('#carouselPrev')&&( $('#carouselPrev').onclick=()=>{carouselIndex--;renderCarousel()} );$('#carouselNext')&&( $('#carouselNext').onclick=()=>{carouselIndex++;renderCarousel()} );
const carouselStage=$('#carouselStage')||$('#carouselVisual')?.parentElement;let carouselTouchX=null;if(carouselStage){carouselStage.addEventListener('touchstart',e=>{carouselTouchX=e.touches[0]?.clientX??null},{passive:true});carouselStage.addEventListener('touchend',e=>{if(carouselTouchX===null)return;const dx=e.changedTouches[0].clientX-carouselTouchX;carouselTouchX=null;if(Math.abs(dx)>45){carouselIndex+=dx<0?1:-1;renderCarousel()}},{passive:true})}
function syncAreaOptions(){const el=$('#areaFilter');if(!el)return;const keep=el.value,known=new Set([...el.options].map(o=>o.value));const areas=[...new Set(db.properties.flatMap(p=>[p.area,p.sourceRegion]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));areas.forEach(a=>{if(!known.has(a)){const o=document.createElement('option');o.value=a;o.textContent=a;el.appendChild(o)}});el.value=keep}
function renderStats(){$('#heroCount').textContent=db.properties.length;$('#statAll').textContent=db.properties.length;$('#allCount').textContent=db.properties.length;$('#statSale').textContent=db.properties.filter(p=>p.purpose==='بيع').length;$('#statRent').textContent=db.properties.filter(p=>p.purpose==='إيجار').length;$('#statClients').textContent=db.clients.length;$('#landCount').textContent=db.properties.filter(p=>propertyGroup(p)==='أراضي').length;$('#buildingCount').textContent=db.properties.filter(p=>propertyGroup(p)==='عمارات').length;$('#apartmentCount').textContent=db.properties.filter(p=>propertyGroup(p)==='شقق').length;const other=$('#otherCount');if(other)other.textContent=db.properties.filter(p=>propertyGroup(p)==='أخرى').length}
function renderRecent(){const arr=db.properties.slice(-5).reverse();$('#recentProperties').innerHTML=arr.map(p=>`<div class="property-row"><span class="dot ${p.status==='متاح'?'green':'coral'}"></span><div><b>${esc(p.title)}</b><div class="meta">${esc(p.area)} · ${esc(p.type)} · ${esc(p.purpose)}</div></div><span class="price">${esc(displayPrice(p))}</span></div>`).join('')||'<div class="meta">لا توجد عقارات</div>'}
function filteredProps(){const q=$('#propertySearch').value.trim().toLowerCase(),type=$('#typeFilter').value,purpose=$('#purposeFilter').value,area=$('#areaFilter').value,category=window.propertyCategory||'';return db.properties.filter(p=>(!q||Object.values(enrichProperty(p)).join(' ').toLowerCase().includes(q))&&(!type||p.type===type)&&(!purpose||p.purpose===purpose)&&(!area||p.area===area||p.sourceRegion===area)&&(!category||propertyGroup(p)===category))}
function renderProperties(){const all=filteredProps(),arr=all.slice(0,propertyPageLimit);$('#propertiesList').innerHTML=arr.map(p=>{const g=propertyGroup(p);let meta='';if(g==='أراضي'){meta=`<span>${esc(displaySize(p))}</span><span>${esc(p.license||'—')}</span><span>${esc(p.corner==='نعم'?'ناصية':p.facade||'—')}</span>`}else if(g==='شقق'){meta=`<span>${esc(displaySize(p))}</span><span>${esc(p.floor||'—')}</span><span>${p.rooms??'—'} غرف</span><span>${p.baths??'—'} حمام</span><span>أسانسير: ${esc(p.elevator||'—')}</span><span>ريسبشن: ${esc(p.reception||'—')}</span>`}else if(g==='عمارات'){meta=`<span>${esc(displaySize(p))}</span><span>${esc(p.floors||p.floor||'—')}</span><span>أسانسير: ${esc(p.buildingElevator||'—')}</span><span>محلات: ${esc(p.shops||'—')}</span><span>عدادات: ${esc(p.meters||'—')}</span>`}else{meta=`<span>${esc(displaySize(p))}</span><span>${esc(p.floor||'—')}</span>`}return `<article class="property-card ${selected.has(String(p.id))?'selected':''}"><button type="button" class="check ${selected.has(String(p.id))?'on':''}" data-select-id="${esc(p.id)}" aria-label="تحديد">${selected.has(String(p.id))?'✓':''}</button><div class="prop-top"><span class="tag">● ${esc(p.status)}</span><span class="tag">${esc(p.purpose)}</span></div>${p.imageData?`<img class="property-thumb" src="${p.imageData}" alt="صورة العقار">`:`<div class="property-thumb property-thumb-empty">DREAM HOUSE</div>`}<div class="prop-title">${esc(p.title)}</div><div class="prop-area">${esc(p.area)} · ${esc(p.type)} · ${esc(propCategory(p))}</div><div class="prop-price">${esc(displayPrice(p))}</div><div class="prop-meta">${meta}</div><div class="card-actions"><button class="ghost" onclick="editProperty('${p.id}')">تعديل</button>${canEdit()?`<button class="ghost danger" onclick="deleteProperty('${p.id}')">حذف</button>`:``}</div></article>`}).join('')||'<div class="panel">لا توجد نتائج مطابقة.</div>';if(all.length>arr.length)$('#propertiesList').insertAdjacentHTML('beforeend',`<button class="primary load-more-properties" onclick="showMoreProperties()">عرض 30 عقارًا إضافيًا · المتبقي ${all.length-arr.length}</button>`);$('#selectedCount').textContent=db.properties.filter(p=>selected.has(String(p.id))).length;bindPropertySelectionButtons()}
window.showMoreProperties=()=>{propertyPageLimit+=30;renderProperties()};
window.toggleSelect=id=>{const key=String(id);selected.has(key)?selected.delete(key):selected.add(key);renderProperties()};
function bindPropertySelectionButtons(){
  $$('#propertiesList [data-select-id]').forEach(button=>{
    if(button.dataset.selectionBound==='1')return;
    button.dataset.selectionBound='1';
    button.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();
      window.toggleSelect(button.dataset.selectId);
    },{passive:false});
  });
}
window.editProperty=id=>openProperty(db.properties.find(p=>String(p.id)===String(id)));window.deleteProperty=async id=>{if(!canEdit()){toast('حسابك بصلاحية مشاهدة فقط');return}if(confirm('حذف هذا العقار؟')){db.properties=db.properties.filter(p=>String(p.id)!==String(id));selected.delete(String(id));if(await save())toast(window.__saveWarning||'تم حذف العقار');window.__saveWarning=''}};
['propertySearch','typeFilter','purposeFilter','areaFilter'].forEach(id=>$(('#'+id)).addEventListener('input',()=>{propertyPageLimit=30;renderProperties()}));
window.propertyCategory='';
$$('[data-property-category]').forEach(b=>b.onclick=()=>{window.propertyCategory=b.dataset.propertyCategory;$$('[data-property-category]').forEach(x=>x.classList.toggle('active',x===b));renderProperties()});
$('#clearFilters').onclick=()=>{$('#propertySearch').value='';$('#typeFilter').value='';$('#purposeFilter').value='';$('#areaFilter').value='';window.propertyCategory='';$$('[data-property-category]').forEach(x=>x.classList.toggle('active',x.dataset.propertyCategory===''));renderProperties()};
$('#selectAll').onclick=()=>{const visible=filteredProps(),allSelected=visible.length>0&&visible.every(p=>selected.has(String(p.id)));visible.forEach(p=>allSelected?selected.delete(String(p.id)):selected.add(String(p.id)));renderProperties();toast(allSelected?'تم إلغاء تحديد العقارات':'تم تحديد العقارات المعروضة')};

function enrichProperty(p){
  const x={...p}; const d=String(x.desc||'');
  if(!x.elevator && /أسانسير\s*(?:شغال|موجود|يوجد)/i.test(d)) x.elevator='يوجد';
  if(!x.buildingElevator && /أسانسير\s*(?:شغال|موجود|يوجد)/i.test(d)) x.buildingElevator='يوجد';
  if(!x.rooms){const m=d.match(/(\d+)\s*(?:غرف|غرفة|غرف نوم)/);if(m)x.rooms=+m[1]}
  if(!x.baths){const m=d.match(/(\d+)\s*(?:حمام|حمامات)/);if(m)x.baths=+m[1]}
  if(!x.reception){const m=d.match(/ريسبشن\s*([^،|.]+)/);if(m)x.reception=m[1].trim()}
  if(!x.kitchen && /مطبخ/i.test(d)){const m=d.match(/(مطبخ[^،|.]*)/i);if(m)x.kitchen=m?.[1]?.trim()||'مذكور في التفاصيل'}
  if(!x.floor && /الدور/i.test(d)){const m=d.match(/الدور\s*([^،|.]+)/i);if(m)x.floor=m?.[1]?.trim()}
  if(!x.building && /برج|عمارة/i.test(d)){const m=d.match(/((?:برج|عمارة)\s*[^،|.]*)/i);if(m)x.building=m?.[1]?.trim()}
  if(!x.floors && /\d+\s*(?:أدوار|ادوار|دور)/i.test(d)){const m=d.match(/(\d+(?:\s*\+\s*\d+)?\s*(?:أدوار|ادوار|دور))/i);if(m)x.floors=m?.[1]?.trim()}
  if(!x.shops && /محلات?/i.test(d)){const m=d.match(/(\d+)\s*محلات?/i);if(m)x.shops=m[1]}
  if(!x.meters && /عدادات?/i.test(d)){const m=d.match(/(كامل\s+العدادات|بكامل\s+العدادات|عدادات?[^،|.]*)/i);if(m)x.meters=m?.[1]?.trim()||'مذكورة في التفاصيل'}
  if(!x.finish && /سوبر لوكس|ألترا/i.test(d)){const m=d.match(/((?:ألترا\s+)?(?:سوبر لوكس)[^،|.]*)/i);if(m)x.finish=m?.[1]?.trim()||'مذكور في التفاصيل'}
  if(!x.buildingCorner && /ناصي[هة]/i.test(d)) x.buildingCorner='نعم';
  if(!x.corner && /ناصي[هة]/i.test(d)) x.corner='نعم';
  if(!x.buildingFacade){const m=d.match(/(واجه[هة][^|]*)/i);if(m)x.buildingFacade=m[1].trim()}
  if(!x.facade){const m=d.match(/(واجه[هة][^|]*)/i);if(m)x.facade=m[1].trim()}
  if(!x.roof && /روف/i.test(d)) x.roof='يوجد روف / ملحق';
  if(!x.meters && /عدادات?/i.test(d)) x.meters='مذكورة في التفاصيل';
  if(!x.license && /مرخص(?:ة|ه)?/i.test(d)) x.license='مرخصة';
  if(!x.buildingLicense && /مرخص(?:ة|ه)?/i.test(d)) x.buildingLicense='مرخصة';
  if(!x.category) x.category=propertyKind(x.type)==='land'?'أراضي':propertyKind(x.type)==='apartment'?'شقق':propertyKind(x.type)==='building'?'عمارات':'أخرى';
  return x;
}
function propertyKind(type){if(['أرض','أرض مشاركة','أرض زراعية','أسهم'].includes(type))return 'land';if(['شقة','فيلا'].includes(type))return 'apartment';if(['عمارة','برج','بيت','بيت مشاركة'].includes(type))return 'building';return 'other'}
function togglePropertyFields(){const k=propertyKind($('#pType').value);['landFields','apartmentFields','buildingFields'].forEach(id=>$('#'+id).classList.toggle('hidden-fields',({land:'landFields',apartment:'apartmentFields',building:'buildingFields'}[k]||'')!==id));$('#propertyTypeHint').textContent=k==='land'?'بيانات الأرض فقط.':k==='apartment'?'بيانات الشقة فقط.':k==='building'?'بيانات العمارة والبرج فقط.':'بيانات النوع المختار فقط.';$$('[data-type-quick]').forEach(b=>b.classList.toggle('active',b.dataset.typeQuick===$('#pType').value))}
function setv(id,v){const el=$('#'+id);if(el)el.value=v??''}
function openProperty(p){if(!canEdit()){toast('حسابك بصلاحية مشاهدة فقط');return}$('#pImageFile').value='';$('#pSketchFile').value='';$('#pImagePreview').innerHTML=p?.imageData?`<img src="${p.imageData}" alt="صورة العقار">`:'＋ إضافة صورة';$('#pSketchPreview').innerHTML=p?.sketchData?`<img src="${p.sketchData}" alt="الكروكي">`:'＋ إضافة كروكي';$('#propertyModal').classList.remove('hidden');$('#propertyModalTitle').textContent=p?'تعديل عقار':'إضافة عقار';setv('propertyId',p?.id||'');setv('pTitle',p?.title||'');setv('pType',p?.type||'شقة');setv('pArea',p?.area||'');setv('pPurpose',p?.purpose||'بيع');setv('pPrice',p?.priceText||p?.price||'');setv('pSize',p?.sizeText||p?.size||'');setv('pLicense',p?.license||'');setv('pLegal',p?.legal||'');setv('pFacade',p?.facade||'');setv('pCorner',p?.corner||'');setv('pLandUse',p?.landUse||'');setv('pLandLocation',p?.landLocation||'');setv('pFloor',p?.floor||'');setv('pBuilding',p?.building||'');setv('pElevator',p?.elevator||'');setv('pRooms',p?.rooms||'');setv('pBaths',p?.baths||'');setv('pKitchen',p?.kitchen||'');setv('pReception',p?.reception||'');setv('pFinish',p?.finish||'');setv('pApartmentLegal',p?.apartmentLegal||'');setv('pFloors',p?.floors||'');setv('pBuildingElevator',p?.buildingElevator||'');setv('pShops',p?.shops||'');setv('pMeters',p?.meters||'');setv('pBuildingLicense',p?.buildingLicense||'');setv('pBuildingLegal',p?.buildingLegal||'');setv('pBuildingFacade',p?.buildingFacade||'');setv('pBuildingCorner',p?.buildingCorner||'');setv('pRoof',p?.roof||'');setv('pStatus',p?.status||'متاح');setv('pOwner',p?.owner||'');setv('pPhone',p?.phone||'');setv('pAddress',p?.address||'');setv('pStreetWidth',p?.streetWidth||'');setv('pUnitsPerFloor',p?.unitsPerFloor||'');setv('pTotalUnits',p?.totalUnits||'');setv('pSoldUnits',p?.soldUnits||'');setv('pAvailableUnits',p?.availableUnits||'');setv('pShopIncome',p?.shopIncome||'');setv('pShopsArea',p?.shopsArea||'');setv('pAdminArea',p?.adminArea||'');setv('pBasementArea',p?.basementArea||'');setv('pConstructionStatus',p?.constructionStatus||'');setv('pSaleShare',p?.saleShare||'');setv('pDesc',p?.desc||'');togglePropertyFields()}
$('#pType').onchange=togglePropertyFields;$$('[data-type-quick]').forEach(b=>b.onclick=()=>{$('#pType').value=b.dataset.typeQuick;togglePropertyFields();$$('[data-type-quick]').forEach(x=>x.classList.toggle('active',x===b))});$('#addPropertyBtn').onclick=()=>openProperty();$('#addFromDash').onclick=()=>{showSection('properties');openProperty()};
async function compressUpload(file){if(!file)return '';if(!file.type.startsWith('image/'))throw new Error('يرجى اختيار ملف صورة');const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=data});const scale=Math.min(1,1100/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.72)}
['pImageFile','pSketchFile'].forEach((id)=>$('#'+id).addEventListener('change',async()=>{const file=$('#'+id).files[0];if(!file)return;try{const data=await compressUpload(file);$('#'+(id==='pImageFile'?'pImagePreview':'pSketchPreview')).innerHTML=`<img src="${data}" alt="معاينة الصورة">`}catch{toast('تعذر قراءة الصورة')}}));
$('#propertyForm').onsubmit=async e=>{e.preventDefault();const id=$('#propertyId').value||'P-'+Date.now(),type=$('#pType').value,k=propertyKind(type),priceText=$('#pPrice').value.trim();if(!priceText){toast('السعر مطلوب — لا يمكن حفظ عقار بدون سعر');return}const existing=db.properties.find(x=>x.id===id)||{};let imageData=existing.imageData||'',sketchData=existing.sketchData||'';try{if($('#pImageFile').files[0])imageData=await compressUpload($('#pImageFile').files[0]);if($('#pSketchFile').files[0])sketchData=await compressUpload($('#pSketchFile').files[0])}catch(err){toast('تعذر تجهيز الصور، جرّب صورة أخرى');return}const p={...existing,imageData,sketchData,id,title:$('#pTitle').value.trim(),type,area:$('#pArea').value.trim(),purpose:$('#pPurpose').value,price:(Number(priceText.replace(/[^0-9.]/g,''))||0),priceText,size:(Number(String($('#pSize').value).replace(/[^0-9.]/g,''))||0),sizeText:$('#pSize').value.trim(),category:k==='land'?'أراضي':k==='apartment'?'شقق':k==='building'?'عمارات':'أخرى',status:$('#pStatus').value,owner:$('#pOwner').value.trim(),phone:$('#pPhone').value.trim(),address:$('#pAddress').value.trim(),streetWidth:$('#pStreetWidth').value.trim(),unitsPerFloor:$('#pUnitsPerFloor').value.trim(),totalUnits:$('#pTotalUnits').value.trim(),soldUnits:$('#pSoldUnits').value.trim(),availableUnits:$('#pAvailableUnits').value.trim(),shopIncome:$('#pShopIncome').value.trim(),shopsArea:$('#pShopsArea').value.trim(),adminArea:$('#pAdminArea').value.trim(),basementArea:$('#pBasementArea').value.trim(),constructionStatus:$('#pConstructionStatus').value.trim(),saleShare:$('#pSaleShare').value.trim(),desc:$('#pDesc').value.trim()};if(k==='land')Object.assign(p,{license:$('#pLicense').value,legal:$('#pLegal').value.trim(),facade:$('#pFacade').value,corner:$('#pCorner').value,landUse:$('#pLandUse').value.trim(),landLocation:$('#pLandLocation').value.trim()});if(k==='apartment')Object.assign(p,{floor:$('#pFloor').value.trim(),building:$('#pBuilding').value.trim(),elevator:$('#pElevator').value,rooms:+$('#pRooms').value||0,baths:+$('#pBaths').value||0,kitchen:$('#pKitchen').value.trim(),reception:$('#pReception').value.trim(),finish:$('#pFinish').value.trim(),apartmentLegal:$('#pApartmentLegal').value.trim()});if(k==='building')Object.assign(p,{floors:$('#pFloors').value.trim(),buildingElevator:$('#pBuildingElevator').value.trim(),shops:$('#pShops').value.trim(),meters:$('#pMeters').value.trim(),buildingLicense:$('#pBuildingLicense').value.trim(),buildingLegal:$('#pBuildingLegal').value.trim(),buildingFacade:$('#pBuildingFacade').value.trim(),buildingCorner:$('#pBuildingCorner').value.trim(),roof:$('#pRoof').value.trim()});const i=db.properties.findIndex(x=>x.id===id);i>=0?db.properties[i]=p:db.properties.push(p);if(!(await save()))return;$('#propertyModal').classList.add('hidden');toast(window.__saveWarning||'تم حفظ العقار بنجاح');window.__saveWarning=''};
function autoFillFromDetails(){
  const raw={desc:$('#pDesc').value.trim(),type:$('#pType').value};
  const x=enrichProperty(raw);
  const map={pFloor:'floor',pBuilding:'building',pElevator:'elevator',pRooms:'rooms',pBaths:'baths',pKitchen:'kitchen',pReception:'reception',pFinish:'finish',pLicense:'license',pLegal:'legal',pFacade:'facade',pCorner:'corner',pLandUse:'landUse',pLandLocation:'landLocation',pFloors:'floors',pBuildingElevator:'buildingElevator',pShops:'shops',pMeters:'meters',pBuildingLicense:'buildingLicense',pBuildingLegal:'buildingLegal',pBuildingFacade:'buildingFacade',pBuildingCorner:'buildingCorner',pRoof:'roof'};
  Object.entries(map).forEach(([id,key])=>{if(x[key]!==undefined&&x[key]!==''&&x[key]!==0)setv(id,x[key])});
  toast('تم استخراج البيانات من التفاصيل');
}
const autoFillButton=$('#autoFillDetails');if(autoFillButton)autoFillButton.addEventListener('click',autoFillFromDetails);
['quickApartment','quickBuilding','quickLand'].forEach(id=>$('#'+id).onclick=()=>{const type=id==='quickApartment'?'شقة':id==='quickBuilding'?'عمارة':'أرض';showSection('properties');openProperty();$('#pType').value=type;togglePropertyFields();$$('[data-type-quick]').forEach(x=>x.classList.toggle('active',x.dataset.typeQuick===type));setTimeout(()=>$('#pTitle').focus(),100)});

function renderClients(){const q=$('#clientSearch').value.trim().toLowerCase(),type=$('#clientTypeFilter').value;const arr=db.clients.filter(c=>(!q||Object.values(c).join(' ').toLowerCase().includes(q))&&(!type||c.type===type));$('#clientsList').innerHTML=arr.map(c=>`<article class="client-card"><h4>${esc(c.name)}</h4><p>${esc(c.phone)} · ${esc(c.area||'كل الفيوم')}</p><div class="client-meta"><span class="tag">${esc(c.type)}</span><span class="tag">حتى ${money(c.budget)}</span><span class="tag">${esc(c.status)}</span></div><p>${esc(c.notes||'لا توجد ملاحظات')}</p><div class="card-actions">${canEdit()?`<button class="ghost" onclick="editClient('${c.id}')">تعديل</button><button class="ghost danger" onclick="deleteClient('${c.id}')">حذف</button>`:''}</div></article>`).join('')||'<div class="panel">لا توجد نتائج.</div>'}
window.editClient=id=>{if(!canEdit())return;const c=db.clients.find(x=>String(x.id)===String(id));if(!c)return;$('#clientForm').reset();setv('clientId',c.id);setv('cName',c.name);setv('cPhone',c.phone);setv('cType',c.type);setv('cBudget',c.budget);setv('cArea',c.area);setv('cStatus',c.status);setv('cNotes',c.notes);$('#clientModal').classList.remove('hidden')};
window.deleteClient=async id=>{if(!canEdit())return;if(!confirm('حذف سجل العميل؟'))return;db.clients=db.clients.filter(x=>String(x.id)!==String(id));if(await save())toast('تم حذف العميل')};
$('#clientSearch').oninput=renderClients;$('#clientTypeFilter').oninput=renderClients;$('#addClientBtn').onclick=()=>{if(!canEdit()){toast('حسابك بصلاحية مشاهدة فقط');return}$('#clientModal').classList.remove('hidden')};$('#clientForm').onsubmit=async e=>{e.preventDefault();const id=$('#clientId')?.value||'C-'+Date.now(),item={id,name:$('#cName').value.trim(),phone:$('#cPhone').value.trim(),type:$('#cType').value,budget:+$('#cBudget').value||0,area:$('#cArea').value.trim(),status:$('#cStatus').value,notes:$('#cNotes').value.trim()};const ix=db.clients.findIndex(x=>String(x.id)===String(id));if(ix>=0)db.clients[ix]=item;else db.clients.push(item);if(!(await save()))return;$('#clientModal').classList.add('hidden');e.target.reset();setv('clientId','');toast(window.__saveWarning||'تم حفظ العميل');window.__saveWarning=''};
$$('[data-close]').forEach(b=>b.onclick=()=>$('#'+b.dataset.close).classList.add('hidden'));$('#themeInfo').onclick=()=>toast(`${BRAND.company} · ${BRAND.name} · ${BRAND.phone} · ${BRAND.phone2}`);

function recordCard(x,kind){const el=document.createElement('div');el.className='pdf-item';if(kind==='clients'){el.innerHTML=`<div class="pdf-item-head"><div class="pdf-index">${esc(x.id||'')}</div><h3>${esc(x.name)}</h3></div><div class="pdf-grid"><div><b>الهاتف</b><span>${esc(x.phone)}</span></div><div><b>الطلب</b><span>${esc(x.type)}</span></div><div><b>الميزانية</b><span>${money(x.budget)}</span></div><div><b>المنطقة</b><span>${esc(x.area||'كل الفيوم')}</span></div><div><b>الحالة</b><span>${esc(x.status)}</span></div></div><div class="pdf-desc"><b>ملاحظات</b><span>${esc(x.notes||'لا توجد ملاحظات')}</span></div>`}else{el.innerHTML=`<div class="pdf-item-head"><div class="pdf-index">${esc(x.id||'')}</div><h3>${esc(x.title)}</h3></div><div class="pdf-sub">${esc(x.area)} · ${esc(x.type)} · ${esc(propCategory(x))} · ${esc(x.purpose)}</div><div class="pdf-grid"><div><b>السعر</b><span>${esc(displayPrice(x))}</span></div><div><b>المساحة</b><span>${esc(displaySize(x))}</span></div><div><b>الدور</b><span>${esc(x.floor||'—')}</span></div><div><b>الغرف</b><span>${x.rooms||'—'}</span></div><div><b>الحمامات</b><span>${x.baths||'—'}</span></div><div><b>الحالة</b><span>${esc(x.status)}</span></div></div><div class="pdf-desc"><b>التفاصيل</b><span>${esc(x.desc||'لا توجد تفاصيل إضافية')}</span></div>`}return el}
function buildPDFPage(kind,items,pageNo,totalPages){const page=document.createElement('div');page.className='pdf-page';page.innerHTML=`<header class="pdf-header"><div><div class="pdf-kicker">${BRAND.company} · REAL ESTATE</div><div class="pdf-title">${kind==='clients'?'تقرير العملاء والطلبات':'تقرير العقارات'}</div><div class="pdf-date">الفيوم · ${new Date().toLocaleDateString('ar-EG')} · ${items.length} سجل</div></div><div class="pdf-logo">DREAM<br><span>HOUSE</span></div></header><div class="pdf-contact"><strong>${BRAND.name}</strong><span>${BRAND.phone} · ${BRAND.phone2}</span></div><div class="pdf-items"></div><footer class="pdf-footer"><span>${BRAND.company} · ${BRAND.name} · ${BRAND.phone} · ${BRAND.phone2}</span><span>صفحة ${pageNo} / ${totalPages}</span></footer>`;const wrap=page.querySelector('.pdf-items');items.forEach(x=>wrap.appendChild(recordCard(x,kind)));return page}
function chunk(arr,n){const out=[];for(let i=0;i<arr.length;i+=n)out.push(arr.slice(i,i+n));return out}
function filename(kind,count){const d=new Date().toISOString().slice(0,10);return `${BRAND.company.replace(/ /g,'-')}-${kind==='clients'?'Clients':'Properties'}-${d}-${count}.pdf`}
async function exportPDF(kind,style='details'){const items=kind==='clients'?db.clients:(kind==='all'?db.properties:db.properties.filter(p=>selected.has(String(p.id)))); if(!items.length){toast(kind==='clients'?'لا توجد بيانات عملاء':'حدد عقارًا واحدًا على الأقل');return}const btns=$$('#pdfSelected,#reportSelected,#reportAll,#reportClients,#reportFlyerSelected,#reportFlyerAll');btns.forEach(b=>b.disabled=true);toast('جاري تجهيز ملف PDF...');try{if(!window.DreamHousePDF)throw new Error('PDF_ENGINE_MISSING');const base=filename(kind,items.length).replace('.pdf','');const result=await window.DreamHousePDF.export(kind==='clients'?'clients':'properties',items,`${base}-${style==='social'?'Social-Flyers':'Client-Details'}.pdf`,style);if(result==='shared')toast(`تم تجهيز PDF · ${items.length} سجل`);else if(result==='cancelled')toast('تم إلغاء مشاركة الملف');else if(result==='opened')toast('تم فتح ملف PDF — استخدم مشاركة iPhone ثم حفظ في الملفات');else toast(`تم تجهيز PDF · ${items.length} سجل`)}catch(err){console.error('PDF export failed',err);toast('حدث خطأ أثناء إنشاء PDF. أعد المحاولة.')}finally{btns.forEach(b=>b.disabled=false)}}
$('#pdfSelected').onclick=()=>exportPDF('selected','details');$('#reportSelected').onclick=()=>exportPDF('selected','details');$('#reportFlyerSelected').onclick=()=>exportPDF('selected','social');$('#reportAll').onclick=()=>exportPDF('all','details');$('#reportFlyerAll').onclick=()=>exportPDF('all','social');$('#reportClients').onclick=()=>exportPDF('clients','details');
renderAll();restoreAuthSession();

// Subtle pointer-responsive depth on the hero banner (desktop only).
const motionHero=document.querySelector('.hero');if(motionHero&&window.matchMedia('(hover:hover) and (pointer:fine)').matches){motionHero.addEventListener('pointermove',e=>{const r=motionHero.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;motionHero.style.setProperty('--pointer-x',`${x*14}px`);motionHero.style.setProperty('--pointer-y',`${y*10}px`)});motionHero.addEventListener('pointerleave',()=>{motionHero.style.setProperty('--pointer-x','0px');motionHero.style.setProperty('--pointer-y','0px')})}
