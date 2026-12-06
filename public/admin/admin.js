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
let S={products:[],wishes:[],settings:{},user:''},tab='products',q='',flt='all',sitF='',edit=null;
const toast=t=>{const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),2400)};
const linkCount=p=>PL.filter(([k])=>String(p['link_'+k]||'').startsWith('https://')).length;

async function load(){
 app.innerHTML='<div class="empty">讀取中…</div>';
 try{
  const [a,b,c]=await Promise.all([api('products'),api('wishes'),api('settings')]);
  S={products:a.products,wishes:b.wishes,settings:c.settings,user:c.user};shell();
 }catch(e){app.innerHTML=`<div class="login"><h1>昇活家後台</h1><p class="err">${esc(e.message)}</p><button class="btn" onclick="location.reload()">重新整理</button></div>`}
}
function shell(){
 const nw=S.wishes.filter(w=>w.status==='新願望').length;
 app.innerHTML=`<header><b>昇活家後台</b><span class="user hide-m">${esc(S.user)}</span><div class="tabs" role="tablist">
  <button role="tab" data-t="products" aria-selected="${tab==='products'}">商品</button>
  <button role="tab" data-t="wishes" aria-selected="${tab==='wishes'}">許願池${nw?` (${nw})`:''}</button>
  <button role="tab" data-t="settings" aria-selected="${tab==='settings'}">設定</button></div></header><main id="main"></main>
  <div class="ov" id="ov"></div><aside class="drawer" id="dr" aria-label="編輯商品"></aside>`;
 app.querySelector('.tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;shell()}};
 $('ov').onclick=closeDr;
 ({products:viewProducts,wishes:viewWishes,settings:viewSettings})[tab]();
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
  ${T('steps','大字使用卡：使用步驟','一行一個步驟')}${F('warn','注意事項','text','full')}
  </div>
  <h3 class="sec">昇活家賣場連結</h3><div class="grid2">
  ${PL.map(([k,l])=>F('link_'+k,`${l}（沒有在這個平台賣就留空）`,'url','full','https://')).join('')}
  ${F('keyword','搜尋關鍵字（站內搜尋用）','text','full')}
  </div>
  <label class="f" style="flex-direction:row;align-items:center;gap:10px;color:var(--ink)"><span class="sw"><input type="checkbox" data-f="own" ${edit.own?'checked':''}><span></span></span>昇活家自製商品</label>
  <label class="f" style="flex-direction:row;align-items:center;gap:10px;color:var(--ink)"><span class="sw"><input type="checkbox" data-f="active" ${edit.active?'checked':''}><span></span></span>上架顯示在網站上</label>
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

load();
}
