import {icon as I} from './icons.js'
import {areaName,price,yearRate,groups,active,countChanges,sorts,uniqueAds} from './model.js'
import {zh,t,label,money,dateText,stayText,billText,yearText,listText,perUnit,nOptions,nListings,kmText,fmt} from './labels.js'

export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const button=(action,ic,alt,cl='',size=18,id='')=>`<button type="button" class="iconButton ${cl}" data-do="${action}" data-id="${esc(id)}" aria-label="${esc(alt)}" title="${esc(alt)}">${I(ic,size)}</button>`
export const openLink=(href,caption,cl='sourceLink')=>`<a class="${cl}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${caption}${I('arrow-up-right',16)}</a>`
export const areasChecked=s=>Object.values(s.areas).filter(x=>x.pages>0).length
export const amount=(r,f)=>money(price(r,f))+(r.to?'–'+money(r.to):'')
export function rateCaption(r,f){
  if(f.mode==='split'&&r.basis==='home'&&f.people>r.charges?.maximum)return t('Above occupancy limit','超过入住上限')
  if(f.mode==='split'&&r.basis==='home')return t(`Est. each · ${f.people} people`,`每人估算 · ${f.people} 人`)
  if(yearRate(r,f)&&yearRate(r,f)!==r.p)return t('12-month rate','一年租价')
  if(f.extras&&r.feePeriod==='week'&&r.fee)return perUnit(r)+t(' incl. fee',' 含周费')
  return perUnit(r)
}
export const bedText=(ad,long=false)=>[
  t(`${ad.beds} bed${ad.beds===1?'':'s'}`,`${ad.beds} 卧`),
  t(`${ad.baths} bath${ad.baths===1?'':'s'}`,`${ad.baths} 卫`),
  ...(long&&ad.occupants?[t(`${ad.occupants} flatmate${ad.occupants===1?'':'s'}`,`${ad.occupants} 位室友`)]:[])
].join(' · ')
export const roomTitle=r=>r.ad.rooms.length>1?t(`Option ${r.idx} of ${r.ad.rooms.length}`,`选项 ${r.idx} / ${r.ad.rooms.length}`):
 r.ad.count>1?t(`${r.ad.count} rooms · range`,`${r.ad.count} 间 · 区间价`):''
export const typeIcon=r=>({private:'bed-double',shared:'users-round',whole:'house',unknown:'door-open'})[r.room]
export const badge=(r,small=false)=>`<span class="badge ${r.room}">${small?'':I(typeIcon(r),15)}${label('room',r.room)}</span>`
export const yearBadge=r=>`<span class="termFlag ${r.term}" title="${esc(stayText(r))}">${r.term==='year'?I('circle-check',14):r.term==='short'?I('calendar-clock',14):I('circle-help',14)}${yearText(r)}</span>`
export function tagText(r){
  if(r.ad.check)return t('Check details','请核对详情')
  if(r.flags.includes('rateCheck'))return t('Verify rent','核对租金')
  if(r.flags.includes('billsCheck'))return t('Verify bills','核对账单')
  if(r.fromDescription)return t('Check layout','核对户型')
  if(r.feeKind==='admin')return t('Admin ','管理费 ')+money(r.fee)
  if(r.feePeriod==='week'&&r.fee)return t('Fee ','周费 ')+(r.feeEstimate?'≈':'')+money(r.fee)+t('/wk','/周')
  if(r.accept==='pair')return t('Couples only','限情侣')
  if(r.accept==='women'||r.accept==='men')return label('accept',r.accept)
  if(r.flags.includes('extra'))return t('Check fees','留意额外收费')
  if(r.flags.includes('cap'))return t('Usage limits?','核对用量上限')
  if(r.ad.early)return 'Early Bird'
  return ''
}
export function header(view,saved,comp){
  const nav=(action,ic,txt,n,selected)=>`<button data-do="${action}" class="nav-btn ${selected?'on':''}" aria-label="${txt}${n?' '+n:''}" ${selected?'aria-current="page"':''}>${I(ic,19)}<span>${txt}</span>${n?`<b>${n}</b>`:''}</button>`
  return `<div class="wrap head-content">
    <a class="brand" href="./" data-do="home" aria-label="Harbourlist"><img src="./assets/brand.svg" width="36" height="36" alt="">Harbourlist</a>
    <nav aria-label="${t('Main','主导航')}">
      ${nav('explore','compass',t('Explore','浏览'),0,view==='explore')}
      ${nav('saved','heart',t('Saved','收藏'),saved,view==='saved')}
      ${nav('compare','columns-2',t('Compare','对比'),comp,false)}
      <span class="divider"></span>
      <button class="nav-lang" data-do="lang" aria-label="${t('切换到简体中文','Switch to English')}">${I('globe-2',18)}${t('中文','EN')}</button>
    </nav>
  </div>`
}
export function hero(f,s,view,day){
 const area=(name,ic)=>`<button data-do="area" data-id="${name}" aria-pressed="${f.area===name}">${I(ic,17)}${label('area',name)}</button>`
 return `<div class="hero-art"></div><div class="wrap hero-inner">
   <button type="button" class="asof" data-do="about">${I('calendar-days',15)}<span>${t('Snapshot','房源快照')} · ${dateText(day,true)}</span><span class="middot">·</span><span>${t(`${areasChecked(s)} suburbs checked`,`已查 ${areasChecked(s)} 个街区`)}</span>${I('info',14)}</button>
   <h1 id="headline">${view==='saved'?t('Saved <em>rentals</em>','我的<em>收藏</em>'):t('Sydney <em>rentals</em>','悉尼<em>租房</em>')}</h1>
   <div class="areas" role="group" aria-label="${t('Area','选区')}">${area('all','map')+area('cbd','building-2')+area('unsw','graduation-cap')}</div></div>`
}
export function summaryChip(f,k){
 const v=f[k]
 if(k==='move')return t('By ','最晚 ')+dateText(v,true)
 if(k==='min')return t('From ','起价 ')+money(+v)
 if(k==='max')return t('Up to ','最高 ')+money(+v)
 if(k==='mode')return label('mode',v)+(v==='split'?t(` · ${f.people} people`,` · ${f.people} 人`):'')
 if(k==='bond')return t('Bond ≤ ','押金 ≤ ')+money(+v)
 if(k==='cbd'||k==='unsw')return label('key',k)+' ≤ '+kmText(+v)
 if(k==='beds'||k==='bathrooms')return label('key',k)+' ≥ '+v
 if(k==='maxMin')return t(`Min. stay ≤ ${v} mo`,`起租 ≤ ${v} 个月`)
 if(k==='q')return '“'+v+'”'
 return label('key',k)
}
export function chips(f,saved,view){
 const content=[]
 for(const k of Object.keys(f)){
  if(['sort','people','area'].includes(k)||!active(f,k))continue
  const vals=Array.isArray(f[k])?f[k]:[null]
  for(const v of vals){
   const caption=v==null?summaryChip(f,k):k==='suburbs'?areaName(v,zh):label(k,v)
   content.push(`<button class="chip" data-do="chip" data-id="${k}" data-val="${esc(v??'')}" aria-label="${t('Remove','移除')} ${esc(caption)}">${esc(caption)}${I('x',14)}</button>`)
  }
 }
 if(!content.length)return ''
 return `<div class="applied">${content.join('')}<button data-do="reset" class="link reset">${t('Clear all','清空筛选')}</button></div>`
}
export function filterBar(f){
 const total=countChanges(f,Object.keys(f).filter(k=>!['q','area','sort','people'].includes(k)))
 const ctrl=(id,ic,name='',cl='')=>{
   const n=id==='all'?total:countChanges(f,groups[id])
   const caption=name||label('group',id)
   return `<button aria-haspopup="dialog" data-do="filters" data-id="${id}" class="filter-control ${cl} ${n?'filtered':''}" aria-label="${label('group',id)}">
     ${I(ic,19)}<span>${esc(caption)}</span>${n?`<b>${n}</b>`:''}${id==='more'||id==='all'?'':I('chevron-down',15,'down')}</button>`
 }
 let priceText=f.mode==='solo'?t('One person','单人预算'):f.mode==='split'?t('Split rent','平摊租金'):t('Weekly rent','周租预算')
 if(f.max||f.min)priceText=f.min&&f.max?money(+f.min)+'–'+money(+f.max):f.min?money(+f.min)+'+':'≤ '+money(+f.max)
 return `<div class="wrap filter-inner">
   <div class="query ${f.q?'has-query':''}">
    <label for="search">${I('search',20)}</label>
    <input id="search" type="search" enterkeyhint="search" autocomplete="off" maxlength="90" placeholder="${t(window.innerWidth<560?'Suburb or ID':window.innerWidth<1240?'Suburb, postcode or ID':'Suburb, postcode or listing ID',window.innerWidth<560?'街区或编号':'街区、邮编或房源编号')}" aria-label="${t('Search by suburb, postcode or listing ID','按街区、邮编或编号搜索')}" value="${esc(f.q)}">
    ${button('clearq','x',t('Clear search','清空搜索'),'q-clear',17)}
    ${button('filters','map-pin',t('Choose suburbs or distance','按街区或距离筛选'),'q-loc'+(countChanges(f,groups.location)?' active':''),18,'location')}
   </div>
   ${ctrl('price','circle-dollar-sign',priceText,'weekly')}
   ${ctrl('room','bed-double','','type')}
   ${ctrl('bills','zap','','utility')}
   ${ctrl('lease','calendar-range',t('Lease length','租期'),'duration')}
   ${ctrl('move','calendar-days',t('Move-in','入住时间'),'move')}
   ${ctrl('all','sliders-horizontal',t('Filters','筛选'),'full')}
   </div>`
}
export function toolbar(rows,f,layout,view){
 const n=uniqueAds(rows)
 const unit=t(rows.length===1?'option':'options','个选项')
 const compactSort=({default:t('Sort','排序'),low:t('Rent ↑','租金 ↑'),high:t('Rent ↓','租金 ↓'),available:t('Move-in','入住日'),bond:t('Bond','押金'),cbd:'CBD',unsw:'UNSW',rooms:t('Beds','卧室')})[f.sort]
 const tabs=['list','split','map'].map((type,i)=>{
   const cap=[t('List','列表'),t('Split view','分栏'),t('Map','地图')][i]
   return `<button data-do="view" data-id="${type}" title="${cap}" aria-label="${cap}" aria-pressed="${layout===type}">${I(['list','panel-left','map'][i],17)}<span>${cap}</span></button>`
 }).join('')
 return `<div class="counter"><h2>${fmt(rows.length)} ${unit}</h2><span class="counter-detail">${t('from ','来自 ')}${nListings(n)}</span></div>
 <div class="toolbar-actions">
  <button class="solo-quick" data-do="solo" aria-label="${t('One person','单人价格')}" aria-pressed="${f.mode==='solo'}" title="${t('Full private-room rent or explicit per-person prices','独立卧室全价或明确的每人价')}">${I('user-round',16)} <span class="solo-label">${t('One person','单人价格')}</span><span class="solo-brief">${t('Solo','单人')}</span><span class="toggle-indicator"></span></button>
  <label class="sort" title="${label('sort',f.sort)}">
    ${I('arrow-up-down',16)}<span class="sort-label">${label('sort',f.sort)}</span><span class="sort-brief">${compactSort}</span>${I('chevron-down',14,'down')}
    <select id="sort" aria-label="${t('Sort by','排序')}">${sorts.map(k=>`<option value="${k}" ${f.sort===k?'selected':''}>${label('sort',k)}</option>`).join('')}</select>
  </label>
  <div class="layout-switch" role="group" aria-label="${t('Results layout','视图')}">${tabs}</div>
  <div class="tools">${button('tools','more-horizontal',t('Export or share','导出或分享'),'tools-trigger',20)}
   <div id="toolMenu" hidden>
    <button data-do="export">${I('download',17)} ${t('Export results as CSV','导出结果为 CSV')}</button>
    <button data-do="share">${I('link',17)} ${t('Copy search link','复制搜索链接')}</button>
    <button data-do="about">${I('info',17)} ${t('Sources & coverage','来源与覆盖')}</button>
   </div>
  </div>
 </div>`
}
export const star=(r,saved,cl='')=>{
 const on=saved.has(r.id),title=t(on?'Remove from saved':'Save option',on?'取消收藏':'收藏选项')
 return `<button class="iconButton save ${on?'on':''} ${cl}" data-do="save" data-id="${r.id}" aria-label="${title} · ${esc(r.area)} ${money(r.p)}" aria-pressed="${on}" title="${title}">${I('heart',21)}</button>`
}
export const compareButton=(r,comp)=>{
 const on=comp.has(r.id)
 return `<button class="compare-link ${on?'on':''}" data-do="toggleCompare" data-id="${r.id}" aria-pressed="${on}">${I(on?'check-square':'square',16)}${on?t('Selected','已选'):t('Compare','对比')}</button>`
}
export function card(r,f,saved,comp){
 const ad=r.ad
 const town=areaName(ad.area,zh)
 const costs=rateCaption(r,f)
 const avail=r.av&&r.av!=='now'?t('From ','可入住 ')+dateText(r.av):dateText(r.av)
 let sub=[label('kind',r.kind)]
 if(r.room==='whole')sub.push(bedText(r))
 else if(r.bath)sub.push(label('bath',r.bath))
 if(r.furn)sub.push(label('furn',r.furn))
 if(roomTitle(r))sub.push(roomTitle(r))
 const tag=tagText(r)
 const details=`${t('View details','查看详情')} · ${town} · ${amount(r,f)}`
 return `<article class="result ${r.room}" data-row="${r.id}" data-town="${esc(ad.area)}">
   <div class="card-grid">
    <div class="type-icon ${r.room}">${I(typeIcon(r),24)}</div>
    <div class="identity">
     <div class="card-heading"><h3><button data-do="detail" data-id="${r.id}" aria-label="${esc(details)}">${esc(town)}</button></h3>${badge(r,true)}</div>
     <div class="desc">${sub.join('<i>·</i>')}</div>
    </div>
    <div class="cost" title="${esc(costs)}">
      <div><strong class="${r.to?'range':''}">${amount(r,f)}</strong><span>${t('/wk','/周')}</span></div>
      <small>${costs}</small>
    </div>${star(r,saved)}
   </div>
   <div class="facts">
    <span class="fact ${r.bills==='core'?'positive':''}" title="${esc(r.inc.length?listText('inc',r.inc):billText(r))}">${I('zap',16)}${billText(r,true)}</span>
    <span class="fact" title="${esc(yearText(r))}">${I('calendar-range',16)}${stayText(r,true)}</span>
    <span class="fact">${I('key-round',16)}${avail}</span>
   </div>
   <div class="card-bottom">
    ${yearBadge(r)}${tag?`<span class="flag ${ad.check?'alert':''}">${esc(tag)}</span>`:''}
    <div class="card-links">${compareButton(r,comp)}${openLink(ad.url,'Flatmates')}</div>
   </div>
  </article>`
}
export function empty(view,saved,hasFilters){
 const noFav=view==='saved'&&saved.size===0
 return `<div class="empty"><div class="empty-icon">${I(noFav?'heart':'search',31)}</div>
  <h3>${noFav?t('No saved rentals yet','还没有收藏'):t('No matching rentals','没有符合条件的房源')}</h3>
  <p>${noFav?t('Tap the heart on a rental to keep it on this device.','点击房源上的爱心，即可在本设备保存。'):t('Try widening your budget or clearing a filter.','试试调整预算或减少筛选条件。')}</p>
  <button class="primary" data-do="${noFav?'explore':'reset'}">${noFav?t('Explore rentals','浏览房源'):t('Clear filters','重置筛选')}</button></div>`
}
export function pager(page,total){
 if(total<=1)return ''
 const pageButton=(n,content=n)=>`<button data-do="page" data-id="${n}" ${n===page?'aria-current="page"':''} ${n>total||n<1?'disabled':''} aria-label="${t('Page','第')} ${n}">${content}</button>`
 const pages=[1]
 for(let n=Math.max(2,page-1);n<=Math.min(total-1,page+1);n++)pages.push(n)
 pages.push(total)
 let out=pageButton(page-1,I('chevron-left',17))
 let last=0
 for(const n of pages){if(n-last>1)out+='<span>…</span>';out+=pageButton(n);last=n}
 return `<nav class="pager" aria-label="${t('Pages','页码')}">${out}${pageButton(page+1,I('chevron-right',17))}</nav>`
}
export function footer(day){
 return `<p>${t('Flatmates.com.au snapshot','Flatmates.com.au 房源快照')} · ${dateText(day,true)} · ${t('All rents in AUD per week. Check the original listing for current availability.','周租均为澳元，请以原始房源的最新状态为准。')}</p>
  <div><button data-do="about">${I('info',15)} ${t('Sources & coverage','来源与覆盖')}</button><button data-do="export">${I('file-down',16)} ${t('Export CSV','导出 CSV')}</button><button data-do="share">${I('share-2',15)} ${t('Share filters','分享筛选')}</button></div>`
}
