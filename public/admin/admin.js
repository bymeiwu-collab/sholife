{
const SITS={night:'夜裡怕摸黑',slip:'地板容易滑',bend:'彎腰拿東西吃力',read:'字太小看不清',grip:'手沒力打不開',stiff:'久坐肩頸僵',cold:'天冷手腳冰',forget:'東西常常忘',sleep:'想睡得更好',out:'出門散步',bath:'洗澡不方便',eat:'吃飯喝水'};
const ROOMS={door:'玄關',living:'客廳',bed:'臥室',kitchen:'廚房',bath:'浴室'};
const ICONS={light:'燈',shoe:'鞋',box:'收納盒',grab:'長柄工具',lens:'放大鏡',ball:'球',roll:'滾筒',cup:'瓶杯',blanket:'毯子',opener:'廚房小物',clock:'時鐘電子',bag:'包包外出',pillow:'枕頭寢具',mat:'地墊'};
const PAL=['#d9d4c6','#cfd8cf','#e3d7c5','#d4dbd9','#e6dccb','#d3ddd7','#ddd2c4','#e4d6cc'];
const PL=[['shopee','蝦皮'],['momo','momo'],['pchome','PChome'],['amazon','Amazon']];
const WS=['新願望','研究中','已做成商品','暫不處理'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const app=$('app');
const nt=n=>'NT$'+Number(n||0).toLocaleString('en-US');

async function api(path,opt={}){
 const o=Object.assign({},opt);o.headers=Object.assign({'x-sholife-admin':'1'},opt.headers||{});
 if(o.json!==undefined){o.body=JSON.stringify(o.json);o.headers['content-type']='application/json';delete o.json}
 const r=await fetch('/admin/api/'+path,o);
 const ct=r.headers.get('content-type')||'';
 const data=ct.includes('json')?await r.json():{error:await r.text()};
 if(!r.ok||data.ok===false)throw new Error(data.error||('錯誤 '+r.status));
 return data;
}
let S={products:[],wishes:[],settings:{},user:'',trials:[],bundles:[]},tab='products',q='',flt='all',sitF='',edit=null;
const toast=t=>{const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),2400)};
const linkCount=p=>PL.filter(([k])=>String(p['link_'+k]||'').startsWith('https://')).length;

async function load(){
 app.innerHTML='<div class="empty">讀取中…</div>';
 try{
  const [a,b,c,t,bd]=await Promise.all([api('products'),api('wishes'),api('settings'),api('trials'),api('bundles')]);
  S={products:a.products,wishes:b.wishes,settings:c.settings,user:c.user,trials:t.trials,bundles:bd.bundles};shell();
 }catch(e){app.innerHTML=`<div class="login"><h1>昇活家後台</h1><p class="err">${esc(e.message)}</p><button class="btn" onclick="location.reload()">重新整理</button></div>`}
}
function shell(){
 const nw=S.wishes.filter(w=>w.status==='新願望').length;
 app.innerHTML=`<header><b>昇活家後台</b><span class="user hide-m">${esc(S.user)}</span><div class="tabs" role="tablist">
  <button role="tab" data-t="products" aria-selected="${tab==='products'}">商品</button>
  <button role="tab" data-t="bundles" aria-selected="${tab==='bundles'}">組合</button>
  <button role="tab" data-t="trials" aria-selected="${tab==='trials'}">試用紀錄</button>
  <button role="tab" data-t="wishes" aria-selected="${tab==='wishes'}">許願池${nw?` (${nw})`:''}</button>
  <button role="tab" data-t="stats" aria-selected="${tab==='stats'}">數據</button>
  <button role="tab" data-t="settings" aria-selected="${tab==='settings'}">設定</button></div></header><main id="main"></main>
  <div class="ov" id="ov"></div><aside class="drawer" id="dr" aria-label="編輯商品"></aside>`;
 app.querySelector('.tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;shell()}};
 $('ov').onclick=closeDr;
 ({products:viewProducts,bundles:viewBundles,trials:viewTrials,wishes:viewWishes,stats:viewStats,settings:viewSettings})[tab]();
}

/* ---------- 商品 ---------- */
function viewProducts(){
 const P=S.products,on=P.filter(p=>p.active).length,own=P.filter(p=>p.own).length,nol=P.filter(p=>!linkCount(p)).length;
 $('main').innerHTML=`<div class="stats"><span><b>${P.length}</b>件商品</span><span><b>${on}</b>上架中</span><span><b>${own}</b>昇活家自製</span><span><b style="${nol?'color:var(--red)':''}">${nol}</b>缺賣場連結</span></div>
 <div class="bar"><input type="search" id="q" placeholder="搜尋名稱、理由、關鍵字" value="${esc(q)}" aria-label="搜尋商品">
 <select id="flt" aria-label="篩選"><option value="all">全部商品</option><option value="on">上架中</option><option value="off">已下架</option><option value="own">昇活家自製</option><option value="nolink">缺賣場連結</option><option value="noimg">還沒有照片</option></select>
 <select id="sitF" aria-label="情境"><option value="">全部情境</option>${Object.entries(SITS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
 <button class="btn" id="add">＋ 新增商品</button></div>
 <table><thead><tr><th>上架</th><th class="hide-m"></th><th>名稱</th><th class="hide-m">情境</th><th class="hide-m">賣場</th><th class="num">售價</th><th></th></tr></thead><tbody id="tb"></tbody></table>`;
 $('flt').value=flt;$('sitF').value=sitF;
 $('q').oninput=e=>{q=e.target.value;rows()};$('flt').onchange=e=>{flt=e.target.value;rows()};$('sitF').onchange=e=>{sitF=e.target.value;rows()};
 $('add').onclick=()=>openDr({});
 $('tb').onclick=e=>{const b=e.target.closest('[data-e]');if(b)openDr(S.products.find(p=>p.id===b.dataset.e))};
 $('tb').onchange=async e=>{const c=e.target.closest('[data-tg]');if(!c)return;const p=S.products.find(x=>x.id===c.dataset.tg);const v=c.checked;p.active=v?1:0;rows();
  try{await api('products/'+encodeURIComponent(p.id),{method:'PATCH',json:{active:v}});toast(v?'已上架':'已下架')}catch(err){p.active=v?0:1;rows();toast('儲存失敗：'+err.message)}};
 rows();
}
function rows(){
 const qq=q.trim().toLowerCase();
 const list=S.products.filter(p=>{
  if(flt==='on'&&!p.active)return false;if(flt==='off'&&p.active)return false;if(flt==='own'&&!p.own)return false;
  if(flt==='nolink'&&linkCount(p))return false;if(flt==='noimg'&&p.image)return false;
  if(sitF&&!String(p.situations).split(',').includes(sitF))return false;
  return !qq||[p.name,p.why,p.keyword].join(' ').toLowerCase().includes(qq);
 });
 $('tb').innerHTML=list.map(p=>{
  const links=PL.filter(([k])=>String(p['link_'+k]||'').startsWith('https://')).map(([,l])=>l);
  return `<tr class="${p.active?'':'off'}"><td><label class="sw"><input type="checkbox" data-tg="${esc(p.id)}" ${p.active?'checked':''} aria-label="上架 ${esc(p.name)}"><span></span></label></td>
  <td class="hide-m">${p.image?`<img class="thumb" src="${esc(p.image)}" alt="">`:'<span class="thumb"></span>'}</td>
  <td>${esc(p.name)}${p.own?'<span class="own">自製</span>':''}</td>
  <td class="hide-m">${String(p.situations||'').split(',').filter(Boolean).map(s=>`<span class="tag">${esc(SITS[s]||s)}</span>`).join('')}</td>
  <td class="hide-m plats">${links.length?esc(links.join('・')):'<span style="color:var(--red)">缺連結</span>'}</td>
  <td class="num">${nt(p.price)}</td><td><button class="link" data-e="${esc(p.id)}">編輯</button></td></tr>`}).join('')||`<tr><td colspan="7" class="empty">沒有符合條件的商品</td></tr>`;
}

function openDr(p){
 edit=Object.assign({active:1,own:0,icon:'box',palette:0,situations:'',room:'living',image:''},p);
 const sits=String(edit.situations||'').split(',').filter(Boolean);
 const F=(h,label,type='text',cls='',ph='')=>`<label class="f ${cls}">${label}<input type="${type}" data-f="${h}" value="${esc(edit[h])}" placeholder="${esc(ph)}"></label>`;
 const T=(h,label,hint='')=>`<label class="f full">${label}${hint?`<span style="font-size:12px">${hint}</span>`:''}<textarea data-f="${h}">${esc(edit[h])}</textarea></label>`;
 $('dr').innerHTML=`<div class="dh"><h2>${p.id?'編輯商品':'新增商品'}</h2><button class="btn ghost" id="dx">關閉</button></div>
 <div class="dbody">
  <div class="up" style="margin-bottom:16px"><img id="upv" src="${esc(edit.image)}" alt="" ${edit.image?'':'style="visibility:hidden"'}>
   <div><span class="btn ghost file" role="button">上傳商品照片<input type="file" id="upf" accept="image/jpeg,image/png,image/webp" aria-label="上傳商品照片"></span>
   <div style="font-size:12px;color:var(--soft);margin-top:6px">JPG／PNG／WebP，5 MB 以內。沒有照片時網站會顯示插圖。</div>
   ${edit.image?'<button class="link" id="uprm">移除照片</button>':''}</div></div>
  <label class="f">或貼上照片網址（例如賣場商品頁的圖片網址，https:// 開頭）<input type="url" id="imgUrl" value="${esc(edit.image&&edit.image.startsWith('https://')?edit.image:'')}" placeholder="https://"></label>
  <div class="grid2">
  ${F('name','名稱','text','full')}
  ${F('price','售價（NT$）','number')}${F('sort','排序（數字小的排前面）','number')}
  <label class="f">房間<select data-f="room">${Object.entries(ROOMS).map(([k,v])=>`<option value="${k}" ${edit.room===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <label class="f">插圖（沒有照片時使用）<select data-f="icon">${Object.entries(ICONS).map(([k,v])=>`<option value="${k}" ${edit.icon===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <fieldset class="full"><legend>生活情境（可多選）</legend><div class="chips" id="sitc">${Object.entries(SITS).map(([k,v])=>`<button type="button" data-s="${k}" aria-pressed="${sits.includes(k)}">${v}</button>`).join('')}</div></fieldset>
  <fieldset class="full"><legend>插圖底色</legend><div class="chips" id="palc">${PAL.map((c,i)=>`<button type="button" class="swatch" data-p="${i}" style="background:${c}" aria-label="底色 ${i+1}" aria-pressed="${Number(edit.palette)===i}"></button>`).join('')}</div></fieldset>
  </div>
  <h3 class="sec">選物內容</h3><div class="grid2">
  ${T('why','選物理由')}${T('fit','適合誰')}${T('not_fit','不適合誰','昇活家的特色，請誠實寫')}
  ${T('story','選物故事（選填，自製商品特別推薦寫）')}
  ${T('steps','大字使用卡：使用步驟','一行一個步驟')}${F('warn','注意事項','text','full')}
  ${F('video','示範影片網址（選填，例如 YouTube）','url','full','https://')}
  </div>
  <h3 class="sec">昇活家賣場連結</h3><div class="grid2">
  ${PL.map(([k,l])=>F('link_'+k,`${l}（沒有在這個平台賣就留空）`,'url','full','https://')).join('')}
  ${F('keyword','搜尋關鍵字（站內搜尋用）','text','full')}
  </div>
  <label class="f" style="flex-direction:row;align-items:center;gap:10px;color:var(--ink)"><span class="sw"><input type="checkbox" data-f="own" ${edit.own?'checked':''}><span></span></span>昇活家自製商品</label>
  <label class="f" style="flex-direction:row;align-items:center;gap:10px;color:var(--ink)"><span class="sw"><input type="checkbox" data-f="active" ${edit.active?'checked':''}><span></span></span>上架顯示在網站上</label>
  ${p.id?`<h3 class="sec">包裝 QR code</h3><div class="qr"><img id="qrImg" alt="QR code"><div><div style="font-size:13px;color:var(--soft);margin-bottom:8px;word-break:break-all">${esc(qrURL(p.id))}</div><a class="btn ghost" id="qrDl" download="sholife-${esc(p.id)}-qr.png" style="display:inline-flex;align-items:center;text-decoration:none">下載 QR code</a><div style="font-size:12px;color:var(--soft);margin-top:6px">印在包裝上，客人掃了直接看到大字使用卡和「問我們」按鈕。</div></div></div>`:''}
  <div class="err" id="derr"></div></div>
 <div class="df">${p.id?'<button class="btn danger" id="ddel">刪除</button>':''}<button class="btn ghost" id="dc">取消</button><button class="btn" id="ds">儲存</button></div>`;
 $('ov').classList.add('on');$('dr').classList.add('on');
 $('dx').onclick=$('dc').onclick=closeDr;
 $('sitc').onclick=e=>{const b=e.target.closest('[data-s]');if(b)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')};
 $('palc').onclick=e=>{const b=e.target.closest('[data-p]');if(b)$('palc').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
 $('upf').onchange=upload;
 $('imgUrl').oninput=e=>{const v=e.target.value.trim();edit.image=v;$('upv').src=v;$('upv').style.visibility=v?'visible':'hidden'};
 if($('uprm'))$('uprm').onclick=()=>{edit.image='';$('upv').style.visibility='hidden';$('uprm').remove()};
 $('ds').onclick=save;if($('ddel'))$('ddel').onclick=del;
 if(p.id)drawQR(p.id);
 $('dr').querySelector('[data-f="name"]').focus();
}
function closeDr(){$('ov').classList.remove('on');$('dr').classList.remove('on');edit=null}
async function upload(e){
 const f=e.target.files[0];if(!f)return;
 if(f.size>5*1024*1024){$('derr').textContent='照片請小於 5 MB';return}
 $('derr').textContent='上傳中…';
 try{const fd=new FormData();fd.append('file',f);const r=await api('upload',{method:'POST',body:fd});edit.image=r.url;$('upv').src=r.url;$('upv').style.visibility='visible';$('derr').textContent='照片已上傳，記得按「儲存」'}
 catch(err){$('derr').textContent='上傳失敗：'+err.message}
}
async function save(){
 const d=Object.assign({},edit);
 $('dr').querySelectorAll('[data-f]').forEach(el=>{d[el.dataset.f]=el.type==='checkbox'?el.checked:el.value.trim()});
 d.situations=[...$('sitc').querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.s).join(',');
 const pb=$('palc').querySelector('[aria-pressed=true]');d.palette=pb?Number(pb.dataset.p):(edit.palette??0);
 if(!d.name){$('derr').textContent='請填寫名稱';return}
 $('ds').disabled=true;$('ds').textContent='儲存中…';
 try{const r=await api('products',{method:'POST',json:d});const i=S.products.findIndex(p=>p.id===r.product.id);if(i>=0)S.products[i]=r.product;else S.products.unshift(r.product);closeDr();viewProducts();toast('已儲存，網站約 1 分鐘內更新')}
 catch(e){$('derr').textContent='儲存失敗：'+e.message;$('ds').disabled=false;$('ds').textContent='儲存'}
}
async function del(){
 const b=$('ddel');
 if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='確定刪除？再按一次';return}
 b.disabled=true;
 try{await api('products/'+encodeURIComponent(edit.id),{method:'DELETE'});S.products=S.products.filter(p=>p.id!==edit.id);closeDr();viewProducts();toast('已刪除')}
 catch(e){$('derr').textContent='刪除失敗：'+e.message;b.disabled=false}
}

/* ---------- 許願池 ---------- */
function viewWishes(){
 const W=S.wishes;
 $('main').innerHTML=`<div class="stats">${WS.map(s=>`<span><b>${W.filter(w=>w.status===s).length}</b>${s}</span>`).join('')}</div>
 <p style="color:var(--soft);margin:-6px 0 18px">新願望預設不公開，打開「公開」才會顯示在網站上，回覆也會一起公開。</p>
 <div id="wl">${W.map(w=>`<div class="wish" data-w="${esc(w.id)}"><div><p>${esc(w.text)}</p><small>${esc(w.name||'匿名')}・${esc(w.date)}・<span class="st-${esc(w.status)}">${esc(w.status)}</span></small></div>
  <div class="ctl"><select data-k="status" aria-label="狀態">${WS.map(s=>`<option ${w.status===s?'selected':''}>${s}</option>`).join('')}</select>
  <label style="display:flex;align-items:center;gap:8px;font-size:13px">公開<span class="sw"><input type="checkbox" data-k="public" ${w.public?'checked':''}><span></span></span></label></div>
  <textarea data-k="reply" placeholder="給許願者的回覆（公開時會顯示）" aria-label="回覆">${esc(w.reply)}</textarea>
  <div class="act"><button class="btn danger" data-a="rm">刪除</button><button class="btn ghost" data-a="mk">做成商品</button><button class="btn" data-a="sv">儲存回覆</button></div></div>`).join('')||'<div class="empty">還沒有任何願望</div>'}</div>`;
 const wl=$('wl');
 const upd=async(id,patch)=>{const w=S.wishes.find(x=>x.id===id);try{await api('wishes/'+encodeURIComponent(id),{method:'PATCH',json:patch});Object.assign(w,patch);toast('已更新')}catch(e){toast('更新失敗：'+e.message)}};
 wl.onchange=e=>{const el=e.target.closest('[data-k]');if(!el||el.dataset.k==='reply')return;upd(el.closest('[data-w]').dataset.w,{[el.dataset.k]:el.type==='checkbox'?el.checked:el.value})};
 wl.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const card=b.closest('[data-w]'),id=card.dataset.w,w=S.wishes.find(x=>x.id===id);
  if(b.dataset.a==='sv')upd(id,{reply:card.querySelector('[data-k=reply]').value.trim()});
  else if(b.dataset.a==='mk'){tab='products';shell();openDr({why:'來自許願池：「'+w.text+'」',active:0})}
  else{if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='確定刪除？';return}
   try{await api('wishes/'+encodeURIComponent(id),{method:'DELETE'});S.wishes=S.wishes.filter(x=>x.id!==id);viewWishes();toast('已刪除')}catch(err){toast('刪除失敗：'+err.message)}}};
}

/* ---------- 設定 ---------- */
function viewSettings(){
 const st=S.settings;
 $('main').innerHTML=`<div style="max-width:620px;background:#fff;border:1px solid var(--line);padding:24px;margin-bottom:20px">
 <h3 class="sec" style="margin-top:0;border:0;padding:0">網站設定</h3>
 <label class="f">LINE 官方帳號連結<input id="s1" type="url" value="${esc(st.line_oa)}" placeholder="https://line.me/R/ti/p/@..."></label>
 <label class="f">網站網址（LINE 分享時使用）<input id="s2" type="url" value="${esc(st.site_url)}"></label>
 <div class="err" id="serr"></div><button class="btn" id="ssave">儲存設定</button></div>
 <div style="max-width:620px;background:#fff;border:1px solid var(--line);padding:24px;margin-bottom:20px">
 <h3 class="sec" style="margin-top:0;border:0;padding:0">大量編輯（CSV）</h3>
 <p style="color:var(--soft);margin:0 0 14px">匯出後用 Excel 或 Google 試算表修改，再匯入。匯入會依 id 新增或更新，不會刪除 CSV 裡沒有的商品。</p>
 <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn ghost" href="/admin/api/export" style="display:inline-flex;align-items:center;text-decoration:none">匯出商品 CSV</a>
 <span class="btn file" role="button" style="display:inline-flex;align-items:center">匯入 CSV<input type="file" id="csvf" accept=".csv,text/csv" aria-label="匯入 CSV"></span></div>
 <pre class="err" id="cerr" style="white-space:pre-wrap;font-family:inherit"></pre></div>
 <div style="max-width:620px;color:var(--soft)">登入帳號：${esc(S.user)}　<a href="/cdn-cgi/access/logout" style="color:var(--teal)">登出</a></div>`;
 $('ssave').onclick=async()=>{
  const s={line_oa:$('s1').value.trim(),site_url:$('s2').value.trim()};
  try{await api('settings',{method:'PUT',json:s});Object.assign(S.settings,s);$('serr').textContent='';toast('設定已儲存')}catch(e){$('serr').textContent='儲存失敗：'+e.message}
 };
 $('csvf').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('cerr').textContent='匯入中…';
  try{const r=await api('import',{method:'POST',body:await f.text(),headers:{'content-type':'text/csv'}});$('cerr').textContent='';toast(`已匯入 ${r.count} 件商品`);S.products=(await api('products')).products}
  catch(err){$('cerr').textContent=err.message}e.target.value=''};
}

/* ---------- QR ---------- */
function qrURL(id){const base=(S.settings.site_url||location.origin).replace(/\/$/,'');return base+'/p/'+encodeURIComponent(id)+'?from=qr'}
function drawQR(id){
 if(typeof qrcode==='undefined'){$('qrImg').alt='QR 產生器載入失敗';return}
 const q=qrcode(0,'M');q.addData(qrURL(id));q.make();
 const n=q.getModuleCount(),cell=12,m=4*cell,c=document.createElement('canvas');c.width=c.height=n*cell+2*m;
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#1d2122';
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))g.fillRect(m+k*cell,m+r*cell,cell,cell);
 const url=c.toDataURL('image/png');$('qrImg').src=url;$('qrDl').href=url;
}

/* ---------- 情境組合 ---------- */
function viewBundles(){
 const B=S.bundles;
 $('main').innerHTML=`<div class="bar"><span style="color:var(--soft);flex:1">網站「情境組合」區塊顯示的整組推薦。商品 id 用逗號分隔，可以在商品列表的編輯畫面看到 id。</span><button class="btn" id="badd">＋ 新增組合</button></div>
 <div class="cards">${B.map(b=>`<div class="box"><h3>${esc(b.name)}${b.active?'':'（未上架）'}</h3><p style="color:var(--soft);margin:0 0 8px">${esc(b.intro)}</p><p style="font-size:13px;margin:0 0 12px">${String(b.items).split(',').map(i=>{const p=S.products.find(x=>x.id===i);return esc(p?p.name:i+'（找不到）')}).join('、')}</p><button class="link" data-be="${esc(b.id)}">編輯</button></div>`).join('')||'<div class="empty">還沒有組合</div>'}</div><div id="bform"></div>`;
 $('badd').onclick=()=>bundleForm({active:1,items:''});
 $('main').querySelectorAll('[data-be]').forEach(x=>x.onclick=()=>bundleForm(B.find(b=>b.id===x.dataset.be)));
}
function bundleForm(b){
 $('bform').innerHTML=`<div class="box" style="margin-top:20px;max-width:640px"><h3>${b.id?'編輯組合':'新增組合'}</h3>
 <label class="f">名稱<input id="bn" value="${esc(b.name||'')}"></label><label class="f">說明<textarea id="bi">${esc(b.intro||'')}</textarea></label>
 <label class="f">商品 id（逗號分隔，最多 8 件）<input id="bit" value="${esc(b.items||'')}" placeholder="light,shoe,b01"></label>
 <label class="f">排序<input id="bs" type="number" value="${esc(b.sort??999)}"></label>
 <label class="f" style="flex-direction:row;align-items:center;gap:10px;color:var(--ink)"><span class="sw"><input type="checkbox" id="ba" ${b.active?'checked':''}><span></span></span>上架</label>
 <div class="err" id="berr"></div><div style="display:flex;gap:8px;flex-wrap:wrap">${b.id?'<button class="btn danger" id="bdel">刪除</button>':''}<button class="btn" id="bsave">儲存</button></div></div>`;
 $('bform').scrollIntoView({behavior:'smooth'});
 $('bsave').onclick=async()=>{try{const r=await api('bundles',{method:'POST',json:{id:b.id,name:$('bn').value,intro:$('bi').value,items:$('bit').value,sort:$('bs').value,active:$('ba').checked}});S.bundles=(await api('bundles')).bundles;viewBundles();toast('已儲存')}catch(e){$('berr').textContent=e.message}};
 if($('bdel'))$('bdel').onclick=async()=>{if($('bdel').dataset.c!=='1'){$('bdel').dataset.c='1';$('bdel').textContent='確定刪除？';return}try{await api('bundles/'+encodeURIComponent(b.id),{method:'DELETE'});S.bundles=S.bundles.filter(x=>x.id!==b.id);viewBundles();toast('已刪除')}catch(e){$('berr').textContent=e.message}};
}

/* ---------- 試用紀錄 ---------- */
function viewTrials(){
 const T=S.trials;
 $('main').innerHTML=`<div class="bar"><span style="color:var(--soft);flex:1">真人試用的結果。打開「公開」才會顯示在網站的商品頁和「真人試用」區塊。</span><button class="btn" id="tadd">＋ 新增試用紀錄</button></div>
 <table><thead><tr><th>公開</th><th>商品</th><th>試用者</th><th class="hide-m">日期</th><th></th></tr></thead><tbody>${T.map(t=>`<tr><td>${t.public?'公開':'—'}</td><td>${esc(t.product_name||t.product_id)}</td><td>${esc(t.tester)}</td><td class="hide-m">${esc(t.tried_on)}</td><td><button class="link" data-te="${esc(t.id)}">編輯</button></td></tr>`).join('')||'<tr><td colspan="5" class="empty">還沒有試用紀錄</td></tr>'}</tbody></table><div id="tform"></div>`;
 $('tadd').onclick=()=>trialForm({});
 $('main').querySelectorAll('[data-te]').forEach(x=>x.onclick=()=>trialForm(T.find(t=>t.id===x.dataset.te)));
}
function trialForm(t){
 const F=(k,l,ph='')=>`<label class="f">${l}<textarea id="t_${k}" placeholder="${esc(ph)}">${esc(t[k]||'')}</textarea></label>`;
 $('tform').innerHTML=`<div class="box" style="margin-top:20px;max-width:720px"><h3>${t.id?'編輯試用紀錄':'新增試用紀錄'}</h3>
 <label class="f">商品<select id="t_product_id">${S.products.map(p=>`<option value="${esc(p.id)}" ${p.id===t.product_id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
 <div class="grid2"><label class="f">試用者（暱稱與年齡層）<input id="t_tester" value="${esc(t.tester||'')}" placeholder="例如：林媽媽，72 歲"></label><label class="f">試用期間<input id="t_tried_on" value="${esc(t.tried_on||'')}" placeholder="例如：2026 年 12 月，兩週"></label></div>
 ${F('grip','拿得穩嗎','重量、握感、手小或手沒力時好不好拿')}${F('readable','看得懂嗎','不看說明，第一次能不能自己用')}${F('keep_using','用得久嗎','用滿兩週後，還會不會繼續用')}${F('not_fit','不適合誰','試用中發現的限制')}${F('note','其他')}
 <label class="f" style="flex-direction:row;align-items:center;gap:10px;color:var(--ink)"><span class="sw"><input type="checkbox" id="t_public" ${t.public?'checked':''}><span></span></span>公開在網站上（請先取得試用者同意）</label>
 <div class="err" id="terr"></div><div style="display:flex;gap:8px;flex-wrap:wrap">${t.id?'<button class="btn danger" id="tdel">刪除</button>':''}<button class="btn" id="tsave">儲存</button></div></div>`;
 $('tform').scrollIntoView({behavior:'smooth'});
 $('tsave').onclick=async()=>{const b={id:t.id};['product_id','tester','tried_on','grip','readable','keep_using','not_fit','note'].forEach(k=>b[k]=$('t_'+k).value);b.public=$('t_public').checked;
  try{await api('trials',{method:'POST',json:b});S.trials=(await api('trials')).trials;viewTrials();toast('已儲存')}catch(e){$('terr').textContent=e.message}};
 if($('tdel'))$('tdel').onclick=async()=>{if($('tdel').dataset.c!=='1'){$('tdel').dataset.c='1';$('tdel').textContent='確定刪除？';return}try{await api('trials/'+encodeURIComponent(t.id),{method:'DELETE'});S.trials=S.trials.filter(x=>x.id!==t.id);viewTrials();toast('已刪除')}catch(e){$('terr').textContent=e.message}};
}

/* ---------- 數據 ---------- */
let statDays=30;
async function viewStats(){
 $('main').innerHTML='<div class="empty">讀取中…</div>';
 let d;try{d=await api('stats?days='+statDays)}catch(e){$('main').innerHTML=`<div class="empty">${esc(e.message)}</div>`;return}
 const T=d.totals||{},PN={shopee:'蝦皮',momo:'momo',pchome:'PChome',amazon:'Amazon'};
 const bars=(rows,label,val='n')=>{const mx=Math.max(1,...rows.map(r=>r[val]));return rows.length?`<div class="bars">${rows.map(r=>`<div class="bar2"><span>${esc(label(r))}</span><i style="width:${Math.round(r[val]/mx*100)}%"></i><span>${r[val]}</span></div>`).join('')}</div>`:'<p style="color:var(--soft)">還沒有資料</p>'};
 const days=[];for(let i=d.days-1;i>=0;i--){const t=new Date(Date.now()+8*3600e3-i*864e5).toISOString().slice(0,10);const r=d.daily.find(x=>x.day===t);days.push({day:t,views:r?r.views:0})}
 const mxv=Math.max(1,...days.map(x=>x.views));
 $('main').innerHTML=`<div class="bar"><select id="sd" aria-label="期間"><option value="7">最近 7 天</option><option value="30">最近 30 天</option><option value="90">最近 90 天</option></select><span style="color:var(--soft)">只統計每天的次數，不記錄個人資料。</span></div>
 <div class="stats"><span><b>${T.view||0}</b>次看商品</span><span><b>${T.buy||0}</b>次點購買</span><span><b>${T.share||0}</b>次 LINE 分享</span><span><b>${T.ask||0}</b>次問問商品</span><span><b>${T.qr||0}</b>次掃包裝 QR</span><span><b>${T.ai||0}</b>次用 AI</span></div>
 <div class="box" style="margin-bottom:16px"><h3>每天看商品次數</h3><div class="spark">${days.map(x=>`<i title="${x.day}：${x.views}" style="height:${Math.round(x.views/mxv*100)}%"></i>`).join('')}</div><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--soft);margin-top:4px"><span>${days[0].day}</span><span>${days[days.length-1].day}</span></div></div>
 <div class="cards">
  <div class="box"><h3>最多人看的商品</h3>${bars(d.views,r=>r.name||r.id)}</div>
  <div class="box"><h3>最多人點購買的商品</h3>${bars(d.buys,r=>r.name||r.id)}</div>
  <div class="box"><h3>購買按鈕：各平台</h3>${bars(d.plats,r=>PN[r.platform]||r.platform)}</div>
  <div class="box"><h3>最熱門的生活情境</h3>${bars(d.sits,r=>r.name)}</div>
 </div>`;
 $('sd').value=statDays;$('sd').onchange=e=>{statDays=+e.target.value;viewStats()};
}

load();
}
