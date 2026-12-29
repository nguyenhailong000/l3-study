const {SETS,VIG,NOTES,BODIES,VER}=window.DATA,PHONE=!!window.PHONE;
const KEY='cfa3app-v1';
const SUB=[['AA','Asset Allocation'],['PC','Portfolio Construction'],['PM','Portfolio Management Pathway'],['DER','Derivatives & Risk Management'],['PERF','Performance Measurement'],['ETH','Ethical and Professional Standards']];
const SUBN=Object.fromEntries(SUB);
const Q={};SETS.forEach((s,i)=>s.items.forEach((q,j)=>{q.si=i;q.j=j;Q[q.id]=q}));
let S={ans:{},flag:{},txt:{},score:{},mock:{},note:{},dark:false,learned:{},pace:2,exam:'',fs:17};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
let storeOK=true;const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(storeOK){storeOK=false;alert('Trình duyệt không cho lưu tiến độ. Hãy mở file bằng Chrome hoặc Edge.')}}};
const $=s=>document.querySelector(s), $$=(s,r=document)=>r.querySelectorAll(s), main=$('#main');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const look=()=>{document.body.classList.toggle('dark',S.dark);document.documentElement.style.setProperty('--fs',S.fs+'px');contrast()};
/* ---------- progress ---------- */
const res=q=>{const a=S.ans[q.id];if(q.a)return a&&a.c?a.c===q.a:null;const sc=S.score[q.id];return sc==null?null:sc>=q.p*0.7};
const isWrong=q=>{const a=S.ans[q.id];return res(q)===false||!!(a&&a.w&&!a.cleared)};
const wrongList=()=>Object.values(Q).filter(isWrong);
const stats=items=>{let d=0,ok=0,w=0;items.forEach(q=>{const r=res(q);if(r!==null){d++;if(r)ok++}if(isWrong(q))w++});return{n:items.length,d,ok,w}};
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
const NB={};NOTES.forEach(n=>NB[n.id]=n);
const noteTitle=id=>{const n=NB[id];return n?`${SUBN[n.code]||'Ghi chú'}${n.lm?' · LM'+n.lm:''}: ${n.title}`:id};
const lmOf=q=>q.l[0]?q.l[0][0]:null;
let LMQ={};Object.values(Q).forEach(q=>{const k=lmOf(q);if(k&&!SETS[q.si].mock)(LMQ[k]=LMQ[k]||[]).push(q)});
const ordered=()=>NOTES.filter(n=>SUBN[n.code]&&n.lm).sort((a,b)=>SUB.findIndex(s=>s[0]===a.code)-SUB.findIndex(s=>s[0]===b.code)||a.lm-b.lm);
/* ---------- navigation ---------- */
let cur='home',sess=null,timer=null;
const TABS=[['home','Dashboard'],['bank','Question Bank'],['mocks','Mock Exam'],['notes','Notes'],['review','Ôn câu sai'],['search','Tìm câu'],['data','Đồng bộ & sao lưu']];
const I={home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',bank:'<path d="M5 4h14v16H5zM9 9h6M9 13h6"/>',mocks:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',notes:'<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7"/>',review:'<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',data:'<path d="M12 3v11M8 10l4 4 4-4M4 19h16"/>',moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',no:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',book:'<path d="M4 5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h14v-3"/>'};const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
function head(){const t=cur.split(':')[0],k=({mock:'mocks',note:'notes'})[t]||t,H=$('#hd');if(!H.firstChild)H.innerHTML='<span class="brand">L3 Study</span>'+TABS.map(([k,v])=>`<a data-go="${k}"><span class="ti">${ic(k)}</span><span class="tl">${v}</span><span class="ts">${{home:'Home',bank:'Câu hỏi',mocks:'Mock',notes:'Notes',review:'Câu sai',search:'Tìm',data:'Thêm'}[k]}</span>${k==='review'?' <span id="wc"></span>':''}</a>`).join('')+'<span class="sp"></span><a data-go="smaller" title="Chữ nhỏ hơn">A−</a><a data-go="bigger" title="Chữ lớn hơn">A+</a><a data-go="dark" title="Sáng / tối">'+ic('moon')+'</a><i id="ink"></i>';
$('#wc').textContent='('+wrongList().length+')';$$('a',H).forEach(a=>a.classList.toggle('on',a.dataset.go===k));ink()}
function ink(){const a=$('#hd a.on');if(a)$('#ink').style.transform=`translateX(${a.offsetLeft+13}px) scaleX(${(a.offsetWidth-26)/100})`}addEventListener('resize',ink);
const toast=(t,ms=5000)=>{const d=document.createElement('div');d.textContent=t;$('#toast').append(d);setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),220)},ms)};
const stag=r=>{r.classList.add('in');[r,...$$('.grid,.wk',r)].forEach(g=>[...g.children].forEach((c,i)=>{c.style.setProperty('--n',i);const x=c.querySelector&&c.querySelector('.c i');if(x)x.style.setProperty('--n',i)}))};
function go(v){if(v==='dark'){S.dark=!S.dark;save();look();return}if(v==='smaller'||v==='bigger'){S.fs=Math.min(23,Math.max(14,S.fs+(v==='bigger'?1:-1)));save();look();ink();return}
document.body.classList.remove('exm');clearInterval(timer);cur=v;sess=null;closeD();const[k,a]=v.split(':');main.scrollTop=0;
({home,bank:()=>bank(+a||0),mocks,mock:()=>mockStart(+a),notes:()=>notesPage(a),note:()=>notesPage(a),review,search,data:dataPage})[k]();head()}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go)}});
const page=(h,still)=>{main.innerHTML=`<div class="wrap">${h}</div>`;if(!still)stag(main.firstChild)};
/* ---------- dashboard ---------- */
const monday=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime()};
function home(){const all=stats(Object.values(Q));const L=ordered(),wk=monday();
const doneWeek=L.filter(n=>S.learned[n.id]>=wk),left=L.filter(n=>!S.learned[n.id]);const plan=left.slice(0,Math.max(0,S.pace-doneWeek.length));
const lmRow=n=>{const qs=LMQ[n.id]||[],t=stats(qs);return `<tr><td><input type="checkbox" data-learn="${n.id}" ${S.learned[n.id]?'checked':''}></td><td><a class="l" data-go="note:${n.id}">${esc(noteTitle(n.id))}</a><div class="sm mut">${t.d}/${t.n} câu đã làm · đúng ${pct(t.ok,t.d)}</div></td><td class="act">${t.n-t.d?`<button data-do="new:${n.id}">Làm ${Math.min(20,t.n-t.d)} câu mới</button>`:''} ${t.w?`<button data-do="wrong:${n.id}">Sửa ${t.w} câu sai</button>`:''}</td></tr>`};
const weak=Object.keys(LMQ).map(id=>({id,...stats(LMQ[id])})).filter(x=>x.d>0&&(x.w||x.ok<x.d)).sort((a,b)=>a.ok/a.d-b.ok/b.d||b.w-a.w).slice(0,8);
let days='';if(S.exam){const n=Math.ceil((new Date(S.exam)-new Date())/864e5);if(n>=0){const w=Math.max(1,Math.floor(n/7));days=`Còn <b>${n}</b> ngày. Để xong ${left.length} LM còn lại và chừa 6 tuần luyện mock, cần khoảng <b>${w>6?Math.ceil(left.length/(w-6)*10)/10:left.length}</b> LM mỗi tuần.`}}
const nx=plan[0]||left[0],day=k=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-k);return d};
const act=[6,5,4,3,2,1,0].map(k=>{const a=+day(k),z=+day(k-1);return{d:day(k),n:Object.values(S.ans).filter(x=>x.t>=a&&x.t<z).length}}),mx=Math.max(1,...act.map(x=>x.n));
const gap={};wrongList().forEach(q=>{const l=q.l[0];if(l&&l[1]){const g=gap[l[0]+l[1]]=gap[l[0]+l[1]]||{l,n:[]};g.n.push(q)}});const gaps=Object.values(gap).sort((a,b)=>b.n.length-a.n.length).slice(0,6);
const cov=MOCKS.map(i=>{const q=SETS[i].items.filter(q=>lmOf(q));return{i,c:q.filter(x=>S.learned[lmOf(x)]).length/q.length,done:S.mock[i]&&S.mock[i].done}}),mk=cov.filter(x=>!x.done).sort((a,b)=>b.c-a.c)[0];
const acc=all.d?all.ok/all.d:0,CIR=2*Math.PI*44;
page(`<div class="card hero"><div><div class="mut sm">Portfolio Management Pathway</div><h1>${days?days.replace(/^Còn <b>(\d+)<\/b> ngày\..*$/,'Còn $1 ngày tới kỳ thi'):'Hôm nay học gì?'}</h1><div class="mut">${nx?'Học tiếp: '+esc(noteTitle(nx.id)):'Bạn đã học xong tất cả LM. Giờ là lúc luyện mock.'}</div><div class="row" style="margin-top:16px">${nx?`<button class="pri" data-go="note:${nx.id}">Mở note</button>${(LMQ[nx.id]||[]).length?`<button data-do="new:${nx.id}">Làm 20 câu của LM này</button>`:''}`:'<button class="pri" data-go="mocks">Mở Mock Exam</button>'}${all.w?`<button data-go="review">Sửa ${all.w} câu sai</button>`:''}</div></div>
<div class="ringw"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/>${all.ok?`<circle class="v" cx="50" cy="50" r="44" stroke-dasharray="${acc*CIR} ${CIR}"/>`:''}</svg><div><b>${pct(all.ok,all.d)}</b><span class="sm mut">đúng</span></div></div></div>
<div class="grid fit"><div class="card"><div class="sm mut">Câu đã làm</div><div class="big">${all.d} <span class="mut sm" style="font-weight:400">/ ${all.n}</span></div><div class="bar"><i style="--v:${all.d/all.n}"></i></div><div class="sm mut" style="margin-top:10px">${L.length-left.length}/${L.length} LM đã học · ${all.w} câu trong sổ câu sai</div></div>
<div class="card"><div class="sm mut">Số câu làm trong 7 ngày qua</div><div class="wk">${act.map(x=>`<div>${x.n||''}<div class="c"><i style="--v:${Math.max(.03,x.n/mx)};${x.n?'':'opacity:.25'}"></i></div>${['CN','T2','T3','T4','T5','T6','T7'][x.d.getDay()]}</div>`).join('')}</div></div>
<div class="card"><div class="row"><label class="sm">Ngày thi <input type="date" id="ex" value="${esc(S.exam)}"></label><label class="sm">LM/tuần <input type="number" id="pace" min="1" max="8" value="${S.pace}" style="width:72px"></label></div><div class="sm" style="margin-top:8px">${days||'Nhập ngày thi để tính nhịp học cần thiết.'}</div></div></div>
<h2>Tuần này</h2><div class="card">${plan.length?`<div class="sm mut">Nên học tiếp (theo thứ tự Asset Allocation → Portfolio Construction → PM Pathway → Derivatives → Performance → Ethics). Học xong LM nào thì tick ô bên trái.</div><table class="st">${plan.map(lmRow).join('')}</table>`:'<div>Bạn đã đạt chỉ tiêu tuần này. Ôn lại các LM yếu ở dưới.</div>'}
${doneWeek.length?`<h2>Đã học xong tuần này, giờ nên luyện</h2><table class="st">${doneWeek.map(lmRow).join('')}</table>`:''}</div>
<h2>Đang hổng ở đâu</h2>${gaps.length?`<div class="card" style="margin-bottom:14px"><b>Phần kiến thức sai nhiều nhất</b><div class="sm mut">Gom các câu sai theo mục trong note. Bấm tên mục để đọc lại đúng chỗ đó.</div><table class="st">${gaps.map((g,k)=>`<tr><td><a class="l" data-gap="${k}">${esc(g.l[2])}</a><div class="sm mut">${esc(noteTitle(g.l[0]))}</div></td><td class="act">${g.n.length} câu sai</td><td class="act"><button data-gq="${k}">Làm lại</button></td></tr>`).join('')}</table></div>`:''}<div class="card">${weak.length?`<table class="st"><tr><th>Learning module</th><th>Đã làm</th><th>Đúng</th><th>Còn sai</th><th></th></tr>${weak.map(x=>`<tr><td><a class="l" data-go="note:${x.id}">${esc(noteTitle(x.id))}</a></td><td>${x.d}</td><td style="color:var(${x.ok/x.d<.6?'--no':'--tx'});font-weight:700">${pct(x.ok,x.d)}</td><td>${x.w}</td><td>${x.w?`<button data-do="wrong:${x.id}">Làm lại</button>`:''}</td></tr>`).join('')}</table><div class="sm mut">Xếp theo tỷ lệ đúng thấp nhất. LM làm dưới 10 câu thì con số chưa đáng tin.</div>`:'Chưa có câu sai nào. Làm vài câu, bảng này sẽ chỉ ra phần yếu.'}</div>
${mk?`<h2>Mock nên làm tiếp</h2><div class="card"><div class="row"><div class="grow"><b>${SETS[mk.i].name}</b><div class="sm mut">Bạn đã học các LM ứng với ${Math.round(mk.c*100)}% số câu của mock này. ${mk.c<.8?'Theo mình nên đợi đến khoảng 80% rồi mới thi, để không phí một đề còn nguyên. Trước mắt làm Question Bank của LM vừa học.':'Đủ để thi thử trọn đề có tính giờ.'}</div></div><button class="${mk.c<.8?'':'pri'}" data-go="mocks">Mở Mock Exam</button></div><div class="bar" style="margin-top:12px"><i style="--v:${mk.c}"></i></div></div>`:''}<h2>Theo môn</h2><div class="grid">${SUB.map(([c,v],i)=>{const t=stats(SETS[i].items),lm=L.filter(n=>n.code===c),ld=lm.filter(n=>S.learned[n.id]).length;return `<div class="card hov" data-go="bank:${i}"><b>${v}</b><div class="sm mut">Đã học ${ld}/${lm.length} LM · ${t.d}/${t.n} câu · đúng ${pct(t.ok,t.d)}</div><div class="bar" style="margin-top:8px"><i style="--v:${t.d/t.n}"></i></div></div>`}).join('')}</div>
<p class="sm mut">Tick tất cả LM đã học xong ở trang Notes. Phím tắt khi làm bài: 1/2/3 chọn, Enter nộp, ← → chuyển câu, F đánh dấu, Esc đóng note.</p>`,home.still);home.still=0;$$('[data-gap]',main).forEach(b=>b.onclick=()=>openD(gaps[+b.dataset.gap].l));$$('[data-gq]',main).forEach(b=>b.onclick=()=>{const g=gaps[+b.dataset.gq];start(g.n,g.l[2],{fresh:true})});
$('#ex').onchange=e=>{S.exam=e.target.value;save();home.still=1;home()};$('#pace').onchange=e=>{S.pace=Math.max(1,+e.target.value||2);save();home.still=1;home()};wire()}
function wire(){$$('[data-learn]',main).forEach(c=>c.onchange=()=>{c.checked?S.learned[c.dataset.learn]=Date.now():delete S.learned[c.dataset.learn];save();if(cur==='home'){home.still=1;home()}});
$$('[data-do]',main).forEach(b=>b.onclick=()=>{const[k,id]=b.dataset.do.split(':');const L=(LMQ[id]||[]).filter(q=>k==='wrong'?isWrong(q):res(q)===null);start(k==='new'?L.slice(0,20):L,noteTitle(id),{fresh:true})})}
/* ---------- question bank ---------- */
const readingLabel=(s,rd)=>{if({19:1,20:1,21:1,22:1}[rd])return{19:'Code of Ethics',20:'Guidance for Standards I–VII',21:'Application of the Standards',22:'Asset Manager Code'}[rd];const q=s.items.find(x=>x.rd===rd),n=q&&NB[lmOf(q)];return n?`LM${n.lm}. ${n.title}`:'Reading '+rd};
function bank(i){const s=SETS[i];const rds=[...new Set(s.items.map(q=>q.rd))].sort((a,b)=>parseFloat(a.replace('P',''))-parseFloat(b.replace('P','')));
page(`<h1>Question Bank</h1><div class="tabs">${SUB.map(([c,v],k)=>`<button data-go="bank:${k}" class="${k===i?'on':''}">${v}</button>`).join('')}</div>
<div class="card"><div class="row"><label>Lọc <select id="fl"><option value="all">Tất cả câu</option><option value="new">Chưa làm</option><option value="wrong">Đang sai</option><option value="flag">Đánh dấu</option></select></label><label><input type="checkbox" id="rnd"> Trộn ngẫu nhiên</label><label>Số câu <input id="num" type="number" min="1" placeholder="tất cả" style="width:100px"></label><button class="pri" data-rd="">Bắt đầu cả môn</button></div>
<table class="st" style="margin-top:12px"><tr><th>Learning module</th><th>Số câu</th><th>Đã làm</th><th>Đúng</th><th></th></tr>${rds.map(r=>{const t=stats(s.items.filter(q=>q.rd===r));return `<tr><td>${esc(readingLabel(s,r))}</td><td>${t.n}</td><td>${t.d}</td><td>${pct(t.ok,t.d)}</td><td style="width:1%"><button data-rd="${r}">Làm</button></td></tr>`}).join('')}</table></div>`);
$$('[data-rd]',main).forEach(b=>b.onclick=()=>{const rd=b.dataset.rd,f=$('#fl').value;let L=s.items.filter(q=>(!rd||q.rd===rd)&&(f==='all'||f==='new'&&res(q)===null||f==='wrong'&&isWrong(q)||f==='flag'&&S.flag[q.id]));
if($('#rnd').checked)L=shuffle(L.slice());const n=+$('#num').value;if(n>0)L=L.slice(0,n);if(!L.length){toast('Không có câu nào khớp bộ lọc.');return}start(L,s.name,{fresh:f!=='all'})})}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
/* ---------- review and search ---------- */
function listTable(L){return `<table class="st">${L.map(q=>`<tr data-q="${q.id}"><td style="width:210px" class="sm mut">${esc(SETS[q.si].name)} · #${q.j+1}</td><td class="sm"><a class="l">${esc(q.s.slice(0,230))}…</a></td></tr>`).join('')}</table>`}
function wireList(L,title,opt){$$('[data-q]',main).forEach(r=>r.onclick=()=>{start(L,title,opt);sess.i=L.findIndex(q=>q.id===r.dataset.q);render()})}
function review(kind){const L=kind==='flag'?Object.keys(S.flag).map(i=>Q[i]).filter(Boolean):wrongList();const by={};L.forEach(q=>(by[lmOf(q)]=by[lmOf(q)]||[]).push(q));
page(`<h1>Ôn lại</h1><div class="tabs"><button id="tw" class="${kind==='flag'?'':'on'}">Câu sai (${wrongList().length})</button><button id="tf" class="${kind==='flag'?'on':''}">Đánh dấu (${Object.keys(S.flag).length})</button></div>
${L.length?`<div class="row" style="margin-bottom:14px"><button class="pri" id="redo">Làm lại cả ${L.length} câu</button><button id="redor">Làm lại, trộn ngẫu nhiên</button></div>${Object.entries(by).sort((a,b)=>b[1].length-a[1].length).map(([id,qs])=>`<div class="card" style="margin-bottom:12px"><div class="row"><b class="grow">${esc(noteTitle(id))} · ${qs.length} câu</b><button data-go="note:${id}">Mở note</button></div>${listTable(qs)}</div>`).join('')}`:'<div class="card">Chưa có câu nào.</div>'}`);
$('#tw').onclick=()=>review();$('#tf').onclick=()=>review('flag');if(!L.length)return;$('#redo').onclick=()=>start(L,'Ôn lại',{fresh:true});$('#redor').onclick=()=>start(shuffle(L.slice()),'Ôn lại',{fresh:true});wireList(L,'Ôn lại',{fresh:true})}
function search(){page(`<h1>Tìm câu hỏi</h1><div class="card"><input id="kw" style="width:100%" placeholder="Ví dụ: immunization, soft dollar, roll yield"></div><div id="out" style="margin-top:14px"></div>`);
$('#kw').oninput=()=>{const k=$('#kw').value.trim().toLowerCase();if(k.length<3){$('#out').innerHTML='';return}const L=Object.values(Q).filter(q=>q.s.toLowerCase().includes(k));
$('#out').innerHTML=`<div class="card">${L.length} câu${listTable(L.slice(0,200))}</div>`;wireList(L,'Kết quả tìm: '+k,{})};$('#kw').focus()}
/* ---------- mocks ---------- */
const mpts=q=>q.a?3:q.p;
const MOCKS=SETS.map((s,i)=>i).filter(i=>SETS[i].mock);
const fmt=s=>`${s/3600|0}:${String(s/60%60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function scoreOf(i){const s=SETS[i],m=S.mock[i];let mc=0,mcm=0,es=0,esm=0,ung=0;s.items.forEach(q=>{if(q.a){mcm+=3;if(m.pick[q.id]===q.a)mc+=3}else{esm+=q.p;if(S.score[q.id]==null)ung++;else es+=S.score[q.id]}});return{mc,mcm,es,esm,ung}}
function mocks(){page(`<h1>Mock Exam</h1><div class="grid">${MOCKS.map(i=>{const s=SETS[i],m=S.mock[i];let st='Chưa làm';if(m){if(m.done){const r=scoreOf(i);st=`Multiple choice ${r.mc}/${r.mcm} · Essay ${r.es}/${r.esm}${r.ung?` (${r.ung} câu chưa chấm)`:''} · Tổng <b>${pct(r.mc+r.es,r.mcm+r.esm)}</b> · ${fmt(m.sec)}`}else st=`Đang làm dở · ${fmt(m.sec)}`}
return `<div class="card"><h2 style="margin-top:0">${s.name}</h2><div class="sm mut">${s.items.length} câu: ${s.items.filter(q=>!q.a).length} essay, ${s.items.filter(q=>q.a).length} multiple choice</div><p class="sm">${st}</p><div class="row">${m?`<button class="pri" data-m="open:${i}">${m.done?'Xem lại và chấm essay':'Làm tiếp'}</button><button data-m="new:${i}">Làm lại từ đầu</button>`:`<button class="pri" data-m="new:${i}">Bắt đầu thi</button>`}</div></div>`}).join('')}</div><p class="sm mut">Trong lúc thi, đáp án bị ẩn cho tới khi nộp bài. Essay tự chấm theo guideline answer.</p>`);
$$('[data-m]',main).forEach(b=>b.onclick=()=>{const[k,i]=b.dataset.m.split(':');mockStart(+i,k==='new')})}
function mockStart(i,fresh){const s=SETS[i],m=S.mock[i];if(fresh||!m){if(m&&!confirm('Xóa bài làm của mock này?'))return;s.items.forEach(q=>{delete S.ans[q.id];delete S.txt[q.id];delete S.score[q.id]});S.mock[i]={sec:0,done:false,pos:0,pick:{}};save()}start(s.items,s.name,{mock:i});sess.i=S.mock[i].pos||0;render()}
/* ---------- exam screen ---------- */
function start(list,title,opt={}){if(!list.length)return;sess={list,title,i:0,fresh:opt.fresh,shown:{},redo:{},sel:{},mock:opt.mock};if(!opt.fresh&&opt.mock==null){const k=list.findIndex(q=>res(q)===null);if(k>0)sess.i=k}render()}
const qt=h=>`<div class="qt">${h}</div>`;
function render(){document.body.classList.add('exm');clearInterval(timer);closeD();const L=sess.list,q=L[sess.i],mi=sess.mock,m=mi!=null?S.mock[mi]:null,exam=m&&!m.done;
const own=sess.fresh||sess.redo[q.id];
const picked=m?m.pick[q.id]:(own?sess.shown[q.id]:S.ans[q.id]&&S.ans[q.id].c);
const revealed=m?m.done:(q.a?!!picked:!!(sess.shown[q.id]||(!own&&S.score[q.id]!=null)));
const chosen=revealed||exam?picked:sess.sel[q.id];
let r=qt(q.q);
if(q.a){r+=['A','B','C'].slice(0,q.o?q.o.length:3).map((o,k)=>{let c='';if(revealed){if(o===q.a)c='ok';else if(o===picked)c='no'}else if(o===chosen)c='sel';return `<div class="opt ${c}" role="radio" tabindex="0" aria-checked="${o===chosen}" data-o="${o}"><span class="r">${o}</span>${qt(q.o?q.o[k]:'')}</div>`}).join('');
if(!revealed&&!exam)r+=`<p><button class="pri" id="ok" ${chosen?'':'disabled'}>Submit</button></p>`;
if(revealed)r+=`<div class="verdict ${picked===q.a?'ok':'no'}">${picked===q.a?ic('ok')+'<span>Correct</span>':picked?ic('no')+'<span>Incorrect. Đáp án đúng là '+q.a+'</span>':'Bỏ trống. Đáp án đúng là '+q.a}</div>`;
if(revealed&&q.inf)r+='<p class="sm mut">PDF Schweser không đánh dấu đáp án câu này; C là do mình suy ra từ phần explanation và Exhibit 2.</p>'}
else{if(q.o)r+=q.o.map((o,k)=>`<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><b>${'ABC'[k]})</b>${qt(o)}</div>`).join('');
r+=`<p class="sm mut">Essay · ${q.p} điểm${q.pg?' (PDF không ghi số điểm, mình tạm để 4)':''}</p><textarea id="ta" placeholder="Viết câu trả lời (bullet ngắn, đúng command word)…">${esc(S.txt[q.id]||'')}</textarea>`;if(!revealed&&!exam)r+='<p><button class="pri" id="show">Xem guideline answer</button></p>'}
if(revealed){r+=`<h2>${q.a?'Explanation':'Guideline answer'} <span class="sm mut">(Schweser)</span></h2><div class="expl">${qt(q.e)}</div>`;
if(!q.a)r+=`<div class="row"><b>Tự chấm:</b>${Array.from({length:q.p+1},(_,k)=>`<button data-sc="${k}" class="${S.score[q.id]===k?'pri':''}">${k}</button>`).join('')}<span class="sm mut">dưới 70% điểm sẽ vào sổ câu sai</span></div>`;
if(q.l.length)r+=`<div class="notebox"><div class="sm mut">Ôn lại trong note · ${esc(noteTitle(q.l[0][0]))}</div>${q.l.map((x,k)=>k?`<div class="sm"><a class="l" data-l="${k}">${esc(x[2])}</a></div>`:`<button class="pri" data-l="0" style="margin:8px 0">${ic('book')} ${esc(x[2])}</button>`).join('')}</div>`;
if(!m)r+='<p><button id="again">↺ Làm lại câu này</button></p>'}
const prevV=main.querySelector('.pane.vig'),top=prevV&&prevV.dataset.v===q.v?prevV.scrollTop:0;
main.innerHTML=`<div class="exam ${sess.seen?'':'in'}"><div class="prog"><i style="--v:${(sess.i+1)/L.length}"></i></div><div class="ehead"><button id="quit">← Thoát</button><b>${esc(sess.title)}</b><span class="mut">Question ${sess.i+1} of ${L.length}${q.m?' · Module '+q.m:''}</span><span class="grow"></span>${m?`<b id="clk">${fmt(m.sec)}</b>`:''}<button id="flg">${S.flag[q.id]?'★ Đã đánh dấu':'☆ Đánh dấu'}</button>${exam?'<button class="pri" id="sub">Nộp bài</button>':''}${m&&m.done?'<button id="res">Kết quả</button>':''}</div>
<div class="panes ${q.v?'':'one'}">${q.v?`<section class="pane vig" data-v="${q.v}">${qt(VIG[q.v])}</section>`:''}<section class="pane" id="qp">${r}</section></div>
<div class="efoot"><button id="pv" ${sess.i?'':'disabled'}>← Previous</button><button id="pl">Danh sách câu (${sess.i+1}/${L.length})</button><button id="nx" class="pri" ${sess.i<L.length-1?'':'disabled'}>Next →</button></div></div><div id="pal" class="card"></div>`;
sess.seen=1;const nv=main.querySelector('.pane.vig');if(nv)nv.scrollTop=top;
const move=k=>{sess.i=Math.max(0,Math.min(L.length-1,k));if(m){m.pos=sess.i;save()}render()};
$('#pv').onclick=()=>move(sess.i-1);$('#nx').onclick=()=>move(sess.i+1);
$('#quit').onclick=()=>go(cur);
$('#pl').onclick=()=>{const p=$('#pal');if(p.style.display==='block'){p.style.display='none';p.classList.remove('on');return}p.innerHTML='<div class="dots">'+L.map((x,k)=>{let c='';if(m){if(m.done){const v=x.a?m.pick[x.id]===x.a:res(x);c=v===null?'':v?'ok':'no'}else if(m.pick[x.id]||S.txt[x.id])c='done'}else{const v=sess.fresh?(x.a?(sess.shown[x.id]?sess.shown[x.id]===x.a:null):(sess.shown[x.id]?res(x):null)):res(x);c=v===null?'':v?'ok':'no'}return `<b data-k="${k}" class="${c}${k===sess.i?' cur':''}${S.flag[x.id]?' fl':''}">${k+1}</b>`}).join('')+'</div>';p.style.display='block';p.classList.add('on');$$('[data-k]',p).forEach(b=>b.onclick=()=>move(+b.dataset.k))};
$('#flg').onclick=()=>{S.flag[q.id]?delete S.flag[q.id]:S.flag[q.id]=1;save();render()};
$$('[data-o]',main).forEach(b=>{b.onclick=()=>choose(b.dataset.o)});
if($('#ok'))$('#ok').onclick=submit;
if($('#again'))$('#again').onclick=()=>{sess.redo[q.id]=1;delete sess.shown[q.id];delete sess.sel[q.id];render()};
if($('#ta'))$('#ta').oninput=e=>{S.txt[q.id]=e.target.value;save()};
if($('#show'))$('#show').onclick=()=>{sess.shown[q.id]=1;render();$('#qp').classList.add('pop')};
$$('[data-sc]',main).forEach(b=>b.onclick=()=>{const t=$('#qp').scrollTop;S.score[q.id]=+b.dataset.sc;const pass=S.score[q.id]>=q.p*.7;const a=S.ans[q.id]||{};a.w=a.w||!pass;a.cleared=pass;a.t=Date.now();S.ans[q.id]=a;save();render();head();$('#qp').scrollTop=t});
$$('[data-l]',main).forEach(b=>b.onclick=()=>openD(q.l[+b.dataset.l]));
if($('#sub'))$('#sub').onclick=()=>{const blank=L.filter(x=>x.a?!m.pick[x.id]:!(S.txt[x.id]||'').trim()).length;if(!confirm(`Nộp bài? Còn ${blank} câu bỏ trống.`))return;m.done=true;L.forEach(x=>{if(x.a&&m.pick[x.id]){const ok=m.pick[x.id]===x.a;const o=S.ans[x.id]||{};S.ans[x.id]={c:m.pick[x.id],w:o.w||!ok,cleared:ok,t:Date.now()}}});save();go('mocks')};
if($('#res'))$('#res').onclick=()=>go('mocks');
if(exam)timer=setInterval(()=>{m.sec++;const c=$('#clk');if(c)c.textContent=fmt(m.sec);if(m.sec%5===0)save()},1000)}
function choose(o){if(!sess)return;const q=sess.list[sess.i];if(!q.a||(q.o&&'ABC'.indexOf(o)>=q.o.length))return;const mi=sess.mock;if(mi!=null){const m=S.mock[mi];if(m.done)return;m.pick[q.id]=o;save()}else{if(sess.fresh||sess.redo[q.id]?sess.shown[q.id]:(S.ans[q.id]&&S.ans[q.id].c))return;sess.sel[q.id]=o}
const t=$('#qp').scrollTop;render();$('#qp').scrollTop=t}
function submit(){const q=sess.list[sess.i],o=sess.sel[q.id];if(!o||sess.mock!=null)return;sess.shown[q.id]=o;const prev=S.ans[q.id]||{},ok=o===q.a;S.ans[q.id]={c:o,w:prev.w||!ok,cleared:ok,t:Date.now()};save();const t=$('#qp').scrollTop;render();head();$('#qp').scrollTop=t;$('#qp').classList.add('pop');const v=$('.verdict');if(v)v.scrollIntoView({block:'nearest'})}
/* ---------- notes ---------- */
function figs(box){$$('svg[viewBox]',box).forEach(v=>{const w=v.viewBox.baseVal.width||680;let f=v.parentElement;if(f.tagName!=='DIV'||f.classList.contains('note')){f=document.createElement('div');v.replaceWith(f);f.append(v)}f.classList.add('fig','chart');f.style.setProperty('--w',(w/11.5).toFixed(1));const c=document.createElement('div');c.className='sc';v.replaceWith(c);c.append(v)});
$$('.note img',box).forEach(i=>{const w=+i.getAttribute('width')||600,f=document.createElement('span');f.className='fig';f.style.setProperty('--w',(w/11.5).toFixed(1));
const p=i.parentElement;let cap=i.previousSibling;while(cap&&cap.nodeType===3&&!cap.textContent.trim())cap=cap.previousSibling;if(p.tagName==='P'&&cap&&cap.nodeName==='STRONG'&&p.firstElementChild===cap&&!(cap.previousSibling&&cap.previousSibling.textContent.trim())){cap.style.display='block';cap.classList.add('cap')}
i.replaceWith(f);f.append(i);i.style.width='100%'})}
document.addEventListener('click',e=>{const z=$('#zoom');if(z.classList.contains('on')){if(e.target.closest('#zoom')){z.classList.remove('on');z.innerHTML=''}return}const f=e.target.closest('.fig');if(!f||String(getSelection()))return;const d=document.createElement('div');[...f.children].forEach(c=>d.append(c.cloneNode(true)));z.replaceChildren(d);z.classList.add('on');z.scrollTop=0});
/* text drawn on a coloured bar keeps enough contrast in both themes */
function contrast(box=document){const P=s=>(s.match(/[\d.]+/g)||[]).map(Number),L=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},R=(a,b)=>{a=L(a);b=L(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
$$('.fig.chart svg',box).forEach(v=>{const bg=P(getComputedStyle(v.closest('.fig')).backgroundColor).slice(0,3),rs=[...v.querySelectorAll('rect')].map(e=>({e,b:e.getBBox(),s:getComputedStyle(e)})).filter(r=>r.s.fill!=='none');if(!rs.length)return;v.querySelectorAll('text').forEach(t=>{if(t.dataset.f)t.style.fill=t.dataset.f;
const b=t.getBBox(),x=b.x+b.width/2,y=b.y+b.height/2;let u=bg,hit=0;for(const r of rs)if(x>r.b.x&&x<r.b.x+r.b.width&&y>r.b.y&&y<r.b.y+r.b.height&&r.e.compareDocumentPosition(t)&4){const p=P(r.s.fill),a=(p[3]??1)*r.s.fillOpacity*r.s.opacity;if(a){hit=1;u=u.map((q,i)=>q*(1-a)+p[i]*a)}}
if(!hit||R(P(getComputedStyle(t).fill).slice(0,3),u)>=3)return;t.dataset.f=t.style.fill||t.getAttribute('fill')||'currentColor';t.style.fill=R([255,255,255],u)>=3?'#fff':'#0a1a30'})})}
function fill(box,id){box.innerHTML=`<div class="note">${BODIES[id]||''}</div>`;figs(box);contrast(box);const N=$('.note',box).getBoundingClientRect();$$('.note li .fig',box).forEach(f=>{const r=f.getBoundingClientRect();f.style.position='relative';f.style.left=(N.left+N.right-r.left-r.right)/2+'px'});if(innerWidth<=900)$$('.note math',box).forEach(m=>{const h=m.closest('td,th,li,p,blockquote,.note');if(m.closest('td,th')||Math.max(...[m,...m.querySelectorAll('*')].map(e=>e.getBoundingClientRect().right))<=h.getBoundingClientRect().right+1)return;const w=document.createElement('span');w.className='mw';m.replaceWith(w);w.append(m);const k=w.clientWidth/w.scrollWidth;if(k<1)w.style.fontSize=Math.max(.72,k*.98)+'em';const e=()=>w.classList.toggle('more',w.scrollLeft+w.clientWidth<w.scrollWidth-2);e();w.addEventListener('scroll',e,{passive:true})})}
function notesPage(id){const have=NOTES.filter(n=>true);if(!id||!NB[id])id=S.lastNote&&NB[S.lastNote]?S.lastNote:'AA1';S.lastNote=id;save();const n=NB[id],code=n.code;
const codes=[...SUB];if(have.some(x=>!SUBN[x.code]))codes.push(['OTHER','Ghi chú khác']);
const list=have.filter(x=>x.code===code).sort((a,b)=>a.lm-b.lm||a.title.localeCompare(b.title));const rel=(LMQ[id]||[]);
main.innerHTML=`<div class="npage"><aside class="nside"><select id="sub">${codes.map(([c,v])=>`<option value="${c}" ${c===code?'selected':''}>${v}</option>`).join('')}</select><button id="nmore" style="width:100%;margin-bottom:8px">Danh sách LM và mục lục</button>${list.map(x=>`<a data-go="note:${x.id}" class="${x.id===id?'on':''}">${S.learned[x.id]?'✓ ':''}${x.lm?'LM'+x.lm+'. ':''}${esc(x.title)}</a>${x.id===id?'<div id="toc"></div>':''}`).join('')}</aside>
<div class="nbody in"><div class="row"><h1 class="grow" style="margin:0">${n.lm?'LM'+n.lm+'. ':''}${esc(n.title)}</h1><label class="sm"><input type="checkbox" data-learn="${id}" ${S.learned[id]?'checked':''}> Đã học xong</label>${rel.length?`<button class="pri" id="pr">Luyện ${rel.length} câu của LM này</button>`:''}</div><div id="nb"></div></div></div>`;
$('#nmore').onclick=()=>main.querySelector('.nside').classList.toggle('open');$('#sub').onchange=e=>{const f=have.filter(x=>x.code===e.target.value).sort((a,b)=>a.lm-b.lm)[0];if(f)go('note:'+f.id)};
fill($('#nb'),id);const hs=[...$$('#nb h3[id]')];$('#toc').innerHTML=hs.map((h,k)=>`<a class="toc" data-h="${k}">${esc(h.textContent)}</a>`).join('');$$('[data-h]',main).forEach(a=>a.onclick=()=>{main.querySelector('.nside').classList.remove('open');hs[+a.dataset.h].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
if($('#pr'))$('#pr').onclick=()=>start(rel,'Luyện theo note: '+n.title,{fresh:true});wire()}
let dnote=null;
function openD(l){const[id,sid,title]=l;dnote=id;$('#drawer').classList.add('on');$('#scrim').classList.add('on');$('#dt').textContent=noteTitle(id);fill($('#dbody'),id);$('#dbody').scrollTop=0;
if(sid){const box=$('#dbody');let t=box.querySelector('#'+CSS.escape(sid));const norm=s=>s.replace(/\s+/g,' ').trim();if(!t||norm(t.textContent)!==norm(title))t=[...box.querySelectorAll('h3,h4')].find(h=>norm(h.textContent)===norm(title))||t;
if(t){requestAnimationFrame(()=>{t.scrollIntoView();t.classList.add('flash')});setTimeout(()=>{if(t.isConnected)t.scrollIntoView()},380)}}}
let dt=0;function closeD(){const d=$('#drawer');if(!d.classList.contains('on'))return;d.classList.remove('on');$('#scrim').classList.remove('on');clearTimeout(dt);dt=setTimeout(()=>{if(!d.classList.contains('on'))$('#dbody').innerHTML=''},260)}$('#scrim').onclick=closeD;
$('#dx').onclick=closeD;$('#dfull').onclick=()=>go('note:'+dnote);
/* ---------- Obsidian sync ---------- */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('cfa3app',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=async(k,v)=>{const db=await idb();return new Promise((ok,no)=>{const t=db.transaction('kv',v===undefined?'readonly':'readwrite').objectStore('kv');const r=v===undefined?t.get(k):t.put(v,k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})};
function renderMD(src,img){const md=markdownit({html:true,linkify:false,breaks:false});const store=[];const keep=h=>`\u0001${store.push(h)-1}\u0002`;
const math=(t,d)=>{try{return katex.renderToString(t,{output:'mathml',displayMode:d,throwOnError:false,strict:'ignore'})}catch(e){return '<code>'+esc(t)+'</code>'}};
src=src.replace(/\r\n/g,'\n').replace(/^---\n[\s\S]*?\n---\n/,'');
src=src.replace(/```[\s\S]*?```|`[^`\n]+`/g,m=>keep(md.render(m).replace(/^<p>|<\/p>\n$/g,'')));
src=src.replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>keep(math(t.replace(/\n>\s?/g,'\n'),true)));
src=src.replace(/(?<![\\$])\$(?=\S)((?:\\.|[^$\n])+?)(?<=\S)\$(?!\d)/g,(m,t)=>keep(math(t.replace(/\\\|/g,'|'),false)));
src=src.replace(/!\[\[([^\]|]+)(?:\\?\|(\d+))?[^\]]*\]\]/g,(m,n,w)=>keep(img(n,w)));
src=src.replace(/!\[[^\]]*\]\(((?!https?:)[^)]+)\)/g,(m,n)=>keep(img(n)));
src=src.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,a,b)=>b||a);
let h=md.render(src);for(let k=0;k<3;k++)h=h.replace(/\u0001(\d+)\u0002/g,(m,i)=>store[+i]);return h}
const codeOf=p=>{const d=p.split('/'),f=d.pop();for(const x of d.reverse()){const c=codeOf1(x);if(c!=='OTHER')return c}return codeOf1(f)};
const codeOf1=p=>{const s=p.toLowerCase();return /asset.?alloc/.test(s)?'AA':/construct/.test(s)?'PC':/deriv/.test(s)?'DER':/perf/.test(s)?'PERF':/ethic/.test(s)?'ETH':/(^|\/)pm(\/| |-|$)|pathway|portfolio management/.test(s)?'PM':'OTHER'};
const dataURL=f=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(f)});
async function importVault(files){ /* files: [{path, file}] */
const imgs={};for(const x of files)if(/\.(png|jpe?g|webp|svg|gif)$/i.test(x.path))imgs[x.path.split('/').pop().toLowerCase()]=x.file;
const out=[],missing=new Set();const used={};
const mds=files.filter(x=>/\.md$/i.test(x.path)&&!/(^|\/)\./.test(x.path)&&!/backup|_truoc|trash/i.test(x.path)).sort((a,b)=>b.file.lastModified-a.file.lastModified);
for(const x of mds){const text=await x.file.text();if(!text.trim())continue;const name=x.path.split('/').pop().replace(/\.md$/i,'');const code=codeOf(x.path);const mm=name.match(/(?:^|\b)(?:LM|Module)\s*0*(\d+)/i);let lm=mm?+mm[1]:0;
let id=code!=='OTHER'&&lm?code+lm:null;if(!id||used[id]){id=code+'-x'+out.length;lm=0}used[id]=1;
const cache={};const need=[...text.matchAll(/!\[\[([^\]|\\]+)|!\[[^\]]*\]\(([^)]+)\)/g)].map(m=>decodeURIComponent((m[1]||m[2]).trim()).split('/').pop().toLowerCase());
for(const k of need)if(imgs[k])cache[k]=await dataURL(imgs[k]);
let h=renderMD(text,(n,w)=>{const k=decodeURIComponent(n.trim()).split('/').pop().toLowerCase();if(!cache[k]){missing.add(k);return `<em>[thiếu hình ${esc(k)}]</em>`}return `<img loading="lazy" ${w?`width="${w}"`:''} src="${cache[k]}">`});
if(/<h2>/.test(h))h=h.replace(/<(\/?)h([2-4])>/g,(m,s,k)=>`<${s}h${+k+1}>`);let c=0;h=h.replace(/<(h[34])>/g,(m,t)=>`<${t} id="${id}-s${c++}">`);
const old=NB[id];out.push({id,code,lm,title:old?old.title:name.replace(/^(?:LM|Module)\s*\d+\s*[-.:]?\s*/i,'')||name,html:h,at:x.file.lastModified})}
return{notes:out,missing:[...missing]}}
function applyNotes(list){for(const n of list){BODIES[n.id]=n.html;const i=NOTES.findIndex(x=>x.id===n.id);const m={id:n.id,code:n.code,lm:n.lm,title:n.title};i<0?NOTES.push(m):NOTES[i]=m;NB[n.id]=m}}
async function sync(files,quiet){const r=await importVault(files);if(!r.notes.length){toast('Không thấy file .md nào trong thư mục này.');return}
applyNotes(r.notes);const info={at:Date.now(),n:r.notes.length,missing:r.missing.length};try{await kv('notes',r.notes);info.ver=VER;await kv('info',info)}catch(e){toast('Đã cập nhật, nhưng trình duyệt không lưu được: lần mở sau phải đồng bộ lại.')}
if(!quiet||r.missing.length)toast(`Đã đồng bộ ${r.notes.length} note từ Obsidian.`+(r.missing.length?` Thiếu ${r.missing.length} hình: ${r.missing.slice(0,4).join(', ')}`:''));if(!sess)go(cur)}
async function walk(dir,path,out){for await(const[name,h] of dir.entries()){if(name.startsWith('.'))continue;const p=path?path+'/'+name:name;if(h.kind==='directory')await walk(h,p,out);else if(/\.(md|png|jpe?g|webp|svg|gif)$/i.test(name))out.push({path:p,file:await h.getFile()})}return out}
async function pick(again){try{let h=again?await kv('dir'):null;if(h){if(await h.requestPermission({mode:'read'})!=='granted')return}else{h=await showDirectoryPicker();try{await kv('dir',h)}catch(e){}}await sync(await walk(h,'',[]))}catch(e){if(e.name!=='AbortError')toast('Không đọc được thư mục: '+e.message+'. Dùng nút "Chọn thư mục (cách 2)".')}}
async function dataPage(){let info=null,dir=null;try{info=await kv('info');dir=await kv('dir')}catch(e){}if(cur!=='data')return;
page(`<h1>Đồng bộ & sao lưu</h1><div class="card" ${PHONE?'hidden':''}><h2 style="margin-top:0">Notes từ Obsidian</h2><p>Chọn thư mục <b>CFA L3</b> trong vault. Sau khi sửa note trong Obsidian, quay lại đây bấm <b>Đồng bộ lại</b>. App chỉ đọc, không sửa gì trong vault. Nếu Chrome hỏi quyền và bạn chọn cho phép mỗi lần truy cập, app sẽ tự cập nhật note mỗi khi mở.</p>
<p class="sm mut">${info?`Lần đồng bộ gần nhất: ${new Date(info.at).toLocaleString('vi-VN')} · ${info.n} note`:'Chưa đồng bộ lần nào: đang dùng bản notes đóng gói sẵn.'}</p><div class="row">${window.showDirectoryPicker?`${dir?'<button class="pri" id="again">Đồng bộ lại</button><button id="pick">Đổi thư mục</button>':'<button class="pri" id="pick">Chọn thư mục vault</button>'}`:''}<label class="sm">Chọn thư mục (cách 2): <input type="file" id="fold" webkitdirectory></label></div></div>
<div class="card" style="margin-top:14px"><h2 style="margin-top:0">Điện thoại</h2>${PHONE?`<p class="sm">Dữ liệu đang nằm trong máy này, học được khi không có mạng. Khi có file dữ liệu mới từ máy tính, nạp ở đây; tiến độ hai bên được gộp lại.</p><label class="sm">Nạp file dữ liệu mới: <input type="file" id="pdata" accept=".json,application/json"></label>`:`<p class="sm">Tạo một file gồm câu hỏi, note hiện tại và tiến độ, để nạp vào app trên điện thoại. File chỉ nằm trên máy của bạn.</p><button class="pri" id="pfile">Tạo file cho điện thoại</button>`}</div>
<div class="card" style="margin-top:14px"><h2 style="margin-top:0">Hiển thị</h2><div class="row"><button data-go="smaller">Chữ nhỏ hơn</button><button data-go="bigger">Chữ lớn hơn</button><button data-go="dark">Đổi sáng / tối</button></div></div>
<div class="card" style="margin-top:14px"><h2 style="margin-top:0">Tiến độ học</h2><p class="sm">Tiến độ lưu trong trình duyệt của máy này. Trước khi đổi máy hoặc xóa dữ liệu trình duyệt, hãy tải file backup. Khi nạp file, app gộp tiến độ: câu nào làm sau thì lấy kết quả đó.</p><div class="row"><button class="pri" id="ex">Tải file backup</button><label class="sm">Nạp và gộp: <input type="file" id="imp" accept=".json"></label><button id="rst">Xóa toàn bộ tiến độ</button></div></div>`);
if($('#pick'))$('#pick').onclick=()=>pick(false);if($('#again'))$('#again').onclick=()=>pick(true);
if($('#pfile'))$('#pfile').onclick=phoneFile;if($('#pdata'))$('#pdata').onchange=e=>window.loadData(e.target.files[0]);
if($('#fold'))$('#fold').onchange=e=>sync([...e.target.files].map(f=>({path:f.webkitRelativePath,file:f})));
$('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='cfa-l3-progress-'+new Date().toISOString().slice(0,10)+'.json';a.click()};
$('#imp').onchange=e=>{e.target.files[0].text().then(t=>{try{const o=JSON.parse(t);if(!o.ans)throw 0;merge(o);save();look();toast('Đã gộp tiến độ từ file.');go('home')}catch(x){alert('File không đúng định dạng backup.')}})};
$('#rst').onclick=()=>{if(confirm('Xóa hết tiến độ, câu sai và đánh dấu?')){localStorage.removeItem(KEY);location.reload()}}}
function merge(o){const T=x=>x&&x.t||0;for(const k in o.ans)if(!S.ans[k]||T(o.ans[k])>=T(S.ans[k])){S.ans[k]=o.ans[k];if(o.txt&&k in o.txt)S.txt[k]=o.txt[k];if(o.score&&k in o.score)S.score[k]=o.score[k]}
for(const k in o.txt||{})if(!(S.txt[k]||'').trim())S.txt[k]=o.txt[k];for(const k in o.score||{})if(S.score[k]==null)S.score[k]=o.score[k];Object.assign(S.flag,o.flag||{});for(const k in o.learned||{})S.learned[k]=Math.min(S.learned[k]||1/0,o.learned[k]);
for(const k in o.mock||{}){const a=S.mock[k],b=o.mock[k];if(!a||(!a.done&&b.done)||(a.done===b.done&&b.sec>a.sec))S.mock[k]=b}if(o.exam&&!S.exam){S.exam=o.exam;S.pace=o.pace||S.pace}}
window.mergeIn=p=>{merge(p);save();look();go('home')};
function phoneFile(){const items=SETS.map(s=>({...s,items:s.items.map(({si,j,...q})=>q)}));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({kind:'l3study',VER,SETS:items,VIG,NOTES,BODIES,progress:S})],{type:'application/json'}));a.download='l3-study-data.json';a.click();toast('Đã tạo l3-study-data.json. Chuyển file này sang điện thoại rồi mở trong app.')}
/* ---------- keys ---------- */
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#zoom').classList.contains('on')){$('#zoom').classList.remove('on');$('#zoom').innerHTML='';return}const p=$('#pal');if(p)p.style.display='none';return closeD()}if(!sess||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||$('#drawer').classList.contains('on'))return;const k=e.key.toLowerCase();
const o={a:'A',b:'B',c:'C',1:'A',2:'B',3:'C'}[k];if(o)choose(o);else if(k==='enter'){e.preventDefault();const f=e.target.dataset&&e.target.dataset.o;f?choose(f):submit()}else if(k==='arrowright')$('#nx')&&$('#nx').click();else if(k==='arrowleft')$('#pv')&&$('#pv').click();else if(k==='f')$('#flg')&&$('#flg').click()});
look();go('home');
kv('notes').then(async n=>{const inf=await kv('info');if(n&&inf&&inf.ver===VER){applyNotes(n);if(!sess)go(cur)}const h=await kv('dir');if(h&&h.queryPermission&&await h.queryPermission({mode:'read'})==='granted')await sync(await walk(h,'',[]),true)}).catch(()=>{});
