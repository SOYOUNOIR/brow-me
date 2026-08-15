const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const channelName = { instagram: '인스타 DM', sms: '문자', call: '전화' };
const initials = (name) => name.slice(0, 1);
const todayISO = new Date().toISOString().slice(0, 10);

const seedBookings = [];
const seedThreads = [];

let bookings = load('salon_bookings_v2', seedBookings);
let threads = load('salon_threads_v2', seedThreads);
let activeThread = threads[0]?.id;
let channelFilter = 'all';
let bookingFilter = 'all';

function shiftDate(days){const d=new Date();d.setDate(d.getDate()+days);return d.toISOString().slice(0,10)}
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
function save(){localStorage.setItem('salon_bookings_v2',JSON.stringify(bookings));localStorage.setItem('salon_threads_v2',JSON.stringify(threads))}
function money(v){return Number(v||0).toLocaleString('ko-KR')+'원'}
function formatDate(v){const d=new Date(v+'T00:00:00');return `${d.getMonth()+1}.${String(d.getDate()).padStart(2,'0')} (${['일','월','화','수','목','금','토'][d.getDay()]})`}
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1800)}

const now=new Date();$('#todayLabel').textContent=`${now.getFullYear()}년 ${now.getMonth()+1}월 ${now.getDate()}일 · ${['일요일','월요일','화요일','수요일','목요일','금요일','토요일'][now.getDay()]}`;

function navigate(page){
  $$('.page').forEach(el=>el.classList.toggle('active',el.id===page+'Page'));
  $$('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===page));
  const titles={dashboard:'오늘의 살롱',inbox:'통합 문의함',bookings:'예약 문서',customers:'고객 기록',settings:'연동 설정'};
  $('#pageTitle').textContent=titles[page]; $('#sidebar').classList.remove('open');
  if(page==='inbox')renderInbox(); if(page==='bookings')renderBookings(); if(page==='customers')renderCustomers(); if(page==='settings')loadPrivateSettings();
}
$$('.nav-item').forEach(b=>b.onclick=()=>navigate(b.dataset.page));
$$('[data-go]').forEach(b=>b.onclick=()=>navigate(b.dataset.go));
$('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');

function renderDashboard(){
  const today=bookings.filter(b=>b.date===todayISO&&!['취소','노쇼'].includes(b.status));
  const unread=threads.filter(t=>t.unread).length;
  const weekEnd=shiftDate(7), confirmed=bookings.filter(b=>b.date>=todayISO&&b.date<=weekEnd&&b.status==='예약확정');
  $('#metricToday').textContent=today.length;$('#welcomeToday').textContent=today.length+'건';
  $('#metricUnread').textContent=unread;$('#welcomeUnread').textContent=unread+'건';$('#inboxBadge').textContent=unread;$('#inboxBadge').style.display=unread?'block':'none';
  $('#metricWeek').textContent=confirmed.length;$('#metricRevenue').textContent=Math.round(confirmed.reduce((s,b)=>s+Number(b.price||0),0)/10000);
  $('#todaySchedule').innerHTML=today.sort((a,b)=>a.time.localeCompare(b.time)).map(b=>`<div class="schedule-item"><time>${b.time}</time><i class="bar"></i><div><b>${escapeHTML(b.name)} · ${escapeHTML(b.service)}</b><small>${channelName[b.channel]} · ${escapeHTML(b.memo||'메모 없음')}</small></div><span class="status ${b.status}">${b.status}</span></div>`).join('')||'<p class="empty">오늘 예약이 없습니다.</p>';
  $('#recentInquiries').innerHTML=threads.slice(0,5).map(t=>`<div class="recent-item" data-thread="${t.id}"><span class="avatar">${initials(t.name)}</span><div><b>${escapeHTML(t.name)}</b><small>${escapeHTML(t.preview)}</small></div><span class="channel-icon">${channelName[t.channel]}</span></div>`).join('');
  $$('[data-thread]').forEach(el=>el.onclick=()=>{activeThread=el.dataset.thread;navigate('inbox')});
}

function filteredThreads(){const q=$('#threadSearch').value.trim().toLowerCase();return threads.filter(t=>(channelFilter==='all'||t.channel===channelFilter)&&(!q||[t.name,t.contact,t.preview].join(' ').toLowerCase().includes(q)))}
function renderInbox(){
  const list=filteredThreads(); if(!list.some(t=>t.id===activeThread))activeThread=list[0]?.id;
  $('#threadList').innerHTML=list.map(t=>`<div class="thread ${t.id===activeThread?'active':''} ${t.unread?'unread':''}" data-select-thread="${t.id}"><span class="avatar">${initials(t.name)}</span><div><b>${escapeHTML(t.name)}</b><small>${channelName[t.channel]} · ${escapeHTML(t.contact||'')}</small></div><small>${t.time}</small><p>${escapeHTML(t.preview)}</p></div>`).join('')||'<p class="empty">검색 결과가 없습니다.</p>';
  $$('[data-select-thread]').forEach(el=>el.onclick=()=>{activeThread=el.dataset.selectThread;const t=threads.find(x=>x.id===activeThread);t.unread=false;save();renderInbox();renderDashboard()});
  const t=threads.find(x=>x.id===activeThread);
  if(!t){$('#conversation').innerHTML='<div class="empty">문의를 선택해 주세요.</div>';$('#customerCard').innerHTML='';return}
  $('#conversation').innerHTML=`<div class="conversation-head"><div><b>${escapeHTML(t.name)}</b><small>${channelName[t.channel]} · ${escapeHTML(t.contact||'연락처 없음')}</small></div><button class="secondary" id="convertBtn">이 고객 예약 잡아주기</button></div><div class="messages">${t.messages.map(m=>`<div class="message ${m.me?'me':''}"><p>${escapeHTML(m.text)}</p><small>${m.time}</small></div>`).join('')}</div><div class="reply"><textarea id="replyText" rows="2" placeholder="답변 또는 상담 기록을 입력하세요"></textarea><button class="primary" id="sendReply">상담 내용 남기기</button></div>`;
  $('#customerCard').innerHTML=`<div class="customer-top"><span class="avatar">${initials(t.name)}</span><h3>${escapeHTML(t.name)}</h3><p>${escapeHTML(t.contact||'연락처 미등록')}</p></div><div class="info-list"><div><small>유입 채널</small><b>${channelName[t.channel]}</b></div><div><small>최근 문의</small><b>${t.time}</b></div><div><small>예약 기록</small><b>${bookings.filter(b=>b.name===t.name).length}건</b></div></div><div class="memo-box"><label>고객 상담 메모</label><textarea id="threadMemo" rows="6">${escapeHTML(t.memo||'')}</textarea><button class="secondary" id="saveMemo">다음 상담을 위해 기억하기</button></div>`;
  $('#sendReply').onclick=()=>{const text=$('#replyText').value.trim();if(!text)return;t.messages.push({me:true,text,time:'방금'});t.preview=text;t.time='방금';save();renderInbox();toast('상담 기록을 저장했습니다')};
  $('#saveMemo').onclick=()=>{t.memo=$('#threadMemo').value;save();toast('고객 메모를 저장했습니다')};
  $('#convertBtn').onclick=()=>openBooking({name:t.name,phone:t.contact,channel:t.channel,memo:t.memo});
}

function renderBookings(){
  const rows=bookings.filter(b=>bookingFilter==='all'||b.status===bookingFilter).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  $('#bookingTable').innerHTML=rows.map(b=>`<tr><td><b>${formatDate(b.date)}</b><small>${b.time}</small></td><td><b>${escapeHTML(b.name)}</b><small>${escapeHTML(b.phone)}</small></td><td>${channelName[b.channel]}</td><td>${escapeHTML(b.service)}</td><td>${money(b.deposit)}</td><td><span class="status ${b.status}">${b.status}</span></td><td title="${escapeHTML(b.memo||'')}">${escapeHTML((b.memo||'-').slice(0,24))}</td><td><button class="more-btn" data-message="${b.id}">안내문 복사</button>${nextStatus(b.status)?`<button class="more-btn" data-advance="${b.id}">${nextStatus(b.status)}로 넘기기</button>`:''}<button class="more-btn" data-edit="${b.id}">내용 다듬기</button></td></tr>`).join('')||'<tr><td colspan="8">아직 접수된 예약이 없습니다.</td></tr>';
  $$('[data-edit]').forEach(b=>b.onclick=()=>openBooking(bookings.find(x=>x.id===b.dataset.edit)));
  $$('[data-advance]').forEach(el=>el.onclick=()=>{const b=bookings.find(x=>x.id===el.dataset.advance);b.status=nextStatus(b.status);save();renderBookings();renderDashboard();toast(`${b.name} 고객을 ${b.status} 상태로 변경했습니다`)});
  $$('[data-message]').forEach(el=>el.onclick=()=>copyCustomerMessage(bookings.find(x=>x.id===el.dataset.message)));
}

function nextStatus(status){return ({'문의':'예약금대기','예약금대기':'예약확정','예약확정':'방문예정','방문예정':'방문완료'})[status]||''}
function customerMessage(b){
  if(b.status==='문의')return `[소유누아] ${b.name}님, ${formatDate(b.date)} ${b.time} ${b.service} 예약을 원하시면 예약금 안내를 도와드릴게요.`;
  if(b.status==='예약금대기')return `[소유누아] ${b.name}님, 예약금 입금 확인 후 ${formatDate(b.date)} ${b.time} 예약이 최종 확정됩니다.`;
  if(b.status==='예약확정')return `[소유누아] ${b.name}님, ${formatDate(b.date)} ${b.time} ${b.service} 예약이 확정되었습니다. 일정 변경은 미리 말씀해 주세요.`;
  if(b.status==='방문예정')return `[소유누아] ${b.name}님, ${formatDate(b.date)} ${b.time} 예약입니다. 예약 시간에 맞춰 편하게 방문해 주세요.`;
  return `[소유누아] ${b.name}님, 오늘 방문해 주셔서 감사합니다. 관리 중 궁금한 점은 언제든 DM 주세요.`;
}
async function copyCustomerMessage(b){try{await navigator.clipboard.writeText(customerMessage(b));toast(`${b.name} 고객 안내문을 복사했습니다`)}catch{toast('안내문을 복사하지 못했습니다')}}

function renderCustomers(){
  const q=$('#customerSearch').value.trim().toLowerCase();const map=new Map();
  bookings.forEach(b=>{if(!map.has(b.name))map.set(b.name,{name:b.name,contact:b.phone,channel:b.channel,visits:0,last:'',memo:b.memo});const c=map.get(b.name);if(b.status==='시술완료')c.visits++;if(b.date>c.last)c.last=b.date});
  threads.forEach(t=>{if(!map.has(t.name))map.set(t.name,{name:t.name,contact:t.contact,channel:t.channel,visits:0,last:'',memo:t.memo})});
  const data=[...map.values()].filter(c=>!q||[c.name,c.contact,c.memo].join(' ').toLowerCase().includes(q));
  $('#customerGrid').innerHTML=data.map(c=>`<article class="customer-box"><div class="top"><span class="avatar">${initials(c.name)}</span><div><h3>${escapeHTML(c.name)}</h3><p>${escapeHTML(c.contact||'연락처 없음')} · ${channelName[c.channel]}</p></div></div><div class="stats"><div><small>완료 시술</small><b>${c.visits}회</b></div><div><small>최근/예정</small><b>${c.last?formatDate(c.last):'-'}</b></div></div><small>${escapeHTML(c.memo||'등록된 고객 메모가 없습니다.')}</small></article>`).join('');
}

function openBooking(data={}){const f=$('#bookingForm');f.reset();$('#modalTitle').textContent=data.id?'예약 수정':'새 예약 등록';for(const [k,v] of Object.entries(data)){if(f.elements[k])f.elements[k].value=v}if(!data.date)f.elements.date.value=todayISO;if(!data.time)f.elements.time.value='10:00';$('#bookingModal').classList.add('open');$('#bookingModal').setAttribute('aria-hidden','false')}
function closeBooking(){$('#bookingModal').classList.remove('open');$('#bookingModal').setAttribute('aria-hidden','true')}
$$('[data-open-modal]').forEach(b=>b.onclick=()=>openBooking());$$('[data-close-modal]').forEach(b=>b.onclick=closeBooking);
$('#bookingForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const isEdit=Boolean(d.id);d.price=Number(d.price);d.deposit=Number(d.deposit);if(isEdit){const i=bookings.findIndex(b=>b.id===d.id);bookings[i]=d}else{d.id='b'+Date.now();bookings.push(d)}save();closeBooking();renderDashboard();renderBookings();toast(isEdit?'예약 문서를 수정했습니다':'새 예약을 등록했습니다')};

$('#newInquiryBtn').onclick=()=>$('#inquiryModal').classList.add('open');$$('[data-close-inquiry]').forEach(b=>b.onclick=()=>$('#inquiryModal').classList.remove('open'));
$('#inquiryForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const t={id:'t'+Date.now(),name:d.name,contact:d.contact,channel:d.channel,unread:false,time:'방금',preview:d.message,memo:'',messages:[{me:false,text:d.message,time:'방금'}]};threads.unshift(t);activeThread=t.id;save();e.target.reset();$('#inquiryModal').classList.remove('open');renderInbox();renderDashboard();toast('새 문의 기록을 추가했습니다')};

$('#threadSearch').oninput=renderInbox;$('#customerSearch').oninput=renderCustomers;
$$('[data-filter]').forEach(b=>b.onclick=()=>{channelFilter=b.dataset.filter;$$('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));renderInbox()});
$$('[data-booking-filter]').forEach(b=>b.onclick=()=>{bookingFilter=b.dataset.bookingFilter;$$('[data-booking-filter]').forEach(x=>x.classList.toggle('active',x===b));renderBookings()});
$('#exportBtn').onclick=()=>{const headers=['예약일','시간','고객명','연락처','채널','서비스','금액','예약금','상태','메모'];const rows=bookings.map(b=>[b.date,b.time,b.name,b.phone,channelName[b.channel],b.service,b.price,b.deposit,b.status,b.memo]);const csv='\ufeff'+[headers,...rows].map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`살롱예약_${todayISO}.csv`;a.click();URL.revokeObjectURL(a.href);toast('예약 문서를 내려받았습니다')};
$('#searchBtn').onclick=()=>{navigate('inbox');$('#threadSearch').focus()};
$('#shareBookingLink').onclick=async()=>{const url=new URL('reserve.html',location.href).href;try{await navigator.clipboard.writeText(url);toast('고객에게 보낼 예약 요청 링크를 복사했습니다')}catch{prompt('아래 링크를 복사해 고객에게 보내세요',url)}};
function loadPrivateSettings(){const s=load('salon_private_settings',{});$('#ownerPhone').value=s.phone||'';$('#smsProvider').value=s.provider||''}
$('#savePrivateSettings').onclick=()=>{localStorage.setItem('salon_private_settings',JSON.stringify({phone:$('#ownerPhone').value,provider:$('#smsProvider').value}));toast('이 기기에만 설정을 저장했습니다')};
$('#metaConnectBtn').onclick=()=>$('#integrationGuide').classList.add('open');$('#closeGuide').onclick=()=>$('#integrationGuide').classList.remove('open');
$('#clearDataBtn').onclick=()=>{if(!confirm('현재 기기의 모든 문의와 예약을 삭제할까요?'))return;bookings=[];threads=[];activeThread=undefined;save();renderDashboard();renderInbox();renderBookings();renderCustomers();toast('모든 상담 데이터를 초기화했습니다')};
function escapeHTML(v=''){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}

renderDashboard();renderInbox();renderBookings();renderCustomers();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
