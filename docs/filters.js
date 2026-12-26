import {icon as I} from './icons.js'
import {zh,t,label,nOptions,money} from './labels.js'
import {areaName,selections,groups,filterRows,fresh,active,norm} from './model.js'
import {esc,button} from './ui.js'

const help=msg=>`<p class="hint">${msg}</p>`
const section=(caption,body,cl='',id='')=>`<fieldset class="fieldset ${cl}" ${id?`id="f-${id}"`:''}><legend>${caption}</legend>${body}</fieldset>`
function radio(f,key,vals) {
  return `<div class="switcher">${vals.map(v=>`<label><input type="radio" name="${key}" value="${v}" ${f[key]===v?'checked':''}><span>${label(key,v)}</span></label>`).join('')}</div>`
}
const tick=(f,key,val=null,caption='',cl='')=>{
  const on=val===null?f[key]:f[key].includes(val)
  const cap=caption||(val===null?label('key',key):label(key,val))
  return `<label class="tick ${cl}"><input type="checkbox" name="${key}" ${val==null?'':`value="${esc(val)}"`} ${on?'checked':''}><span class="box">${I('check',13)}</span><span>${cap}</span></label>`
}
function checks(f,key,vals=selections[key],caption='',intro=''){
 return section(caption||label('key',key),(intro?help(intro):'')+`<div class="tick-grid ${['term','bills','basis','flags'].includes(key)?'longer':''}">${vals.map(v=>tick(f,key,v)).join('')}</div>`,'',key)
}
function num(f,key,caption,placeholder,currency=true,max=50000){
 return `<label class="input-label">${caption}<span class="input-box">${currency?'<span>$</span>':''}<input type="number" name="${key}" min="0" max="${max}" step="any" inputmode="decimal" placeholder="${placeholder}" value="${esc(f[key])}"></span></label>`
}
function choose(f,key,arr,suffix='',empty=t('Any','不限')){
 return `<label class="input-label">${label('key',key)}<span class="input-box select-box">
  <select name="${key}"><option value="">${empty}</option>${arr.map(a=>`<option value="${a}" ${String(f[key])===String(a)?'selected':''}>${a}${suffix}</option>`).join('')}</select>${I('chevron-down',15)}</span></label>`
}
function pricing(f){
 const note={
  listed:t('The weekly price for the room, bed or whole property, as listed.','按广告列出的房间、床位或整套周租筛选。'),
  solo:t('Pay the full private-room rate or an explicit per-person price. Excludes whole homes, couples-only offers and unclear bed prices.','按独立卧室全价或明确的每人报价筛选。剔除整租、仅限情侣和床位价不明的选项。'),
  split:t('Estimate only. Divide the whole-home rent equally. Check occupancy limits and bills on the listing.','仅为估算。将整套周租平均分摊，请核对房源入住人数限制和账单。')
 }
 return section(t('Weekly budget · AUD','每周预算 · 澳元'),radio(f,'mode',['listed','solo','split'])+
   help(note[f.mode])+(f.mode==='split'?`<div class="people"><span>${t('People sharing','合租人数')}</span><div>${[2,3,4,5,6,7,8].map(n=>`<button type="button" data-pick="people" data-value="${n}" aria-pressed="${f.people===n}">${n}</button>`).join('')}</div></div>`:'')+
   `<div class="pair">${num(f,'min',t('Min per week','最低周租'),'0')}${num(f,'max',t('Max per week','最高周租'),t('No limit','不限'))}</div>
    <div class="presets">${[300,400,500,600].map(n=>`<button type="button" data-pick="max" data-value="${n}" aria-pressed="${+f.max===n}">≤ ${money(n)}</button>`).join('')}</div>
    ${tick(f,'extras')}
    <p class="hint fee-help">${t('Only itemised weekly extras checked separately are added. Unpriced bills and one-off costs are excluded.','只加上单独核实过金额的每周收费。未定价账单和一次性费用另计。')}</p>
    <p id="priceWarning" class="warning" role="alert" hidden>${t('Enter a valid range with the minimum below or equal to the maximum.','请检查价格区间，最低价不能高于最高价。')}</p>`,'','price')
}
function room(f){
 return checks(f,'room')+checks(f,'kind')+checks(f,'basis',undefined,'',
   t('A private room uses its full room rate. A shared-room price needs confirmation unless the ad explicitly quotes per person.','独立卧室按房间全价计算。多人同屋未明确每人价格时，标为床位价待核实。'))
}
function bills(f){
 return checks(f,'bills',undefined,'',t('The four key items are electricity, gas, water and internet. A partial list only confirms the items named.','四项为电、燃气、水和网络。部分包费只确认广告中明确列出的项目。'))+
   checks(f,'inc',undefined,'',t('Matches all selected items.','所选项目须全部包含。'))
}
function lease(f){
 return checks(f,'term',undefined,'',t('A minimum below 12 months or a flexible term leaves a year unconfirmed. A term ending at 12 months covers one year only.','起租不足一年或租期灵活，都无法确认能否住满一年。上限为 12 个月时只确认可满一年。'))+
  section(t('Move-in commitment','起租要求'),choose(f,'maxMin',[0.5,1,2,3,4,6,9,12],t(' months',' 个月'))+
   help(t('Uses the published minimum or fixed term. Two weeks is roughly half a month.','按已公布的最短或固定租期筛选。两周约为半个月。')))
}
function move(f){
 return section(t('Availability','可入住时间'),tick(f,'now')+
  `<label class="input-label date-field">${t('Available on or before','最晚可入住日期')}<input type="date" name="move" value="${esc(f.move)}"></label>`+
  help(t('Includes earlier start dates. “Available now” means available when the snapshot was taken.','包含更早可入住的房源。“可立即入住”指采集时页面显示的状态。')),'','move')
}
function location(f,snapshot){
 return section(t('Approximate distance','街区估算距离'),
  `<div class="pair">${choose(f,'cbd',[1,1.5,2,2.5,3,3.5,4,5,6,8],' km')}${choose(f,'unsw',[1,1.5,2,2.5,3,3.5,4,5,6,8],' km')}</div>`+
   help(t('Straight-line distance from the suburb centre. Selecting both applies both limits.','按街区中心点的直线距离估算，同时设置两项时需同时满足。')),'','location')+
  section(t('Select suburbs','选择街区'),`<input type="search" id="findArea" placeholder="${t('Filter suburbs or postcodes','输入街区或邮编')}" aria-label="${t('Filter suburbs or postcodes','输入街区或邮编')}">
   <div class="tick-grid suburb-list">${Object.keys(snapshot.areas).map(a=>{
     const count=snapshot.areas[a].count
     return `<div data-match="${esc(norm(a+snapshot.geo.areas[a].pc+(a==='Sydney'?' CBD':'')))}">${tick(f,'suburbs',a,esc(areaName(a,zh))+`<small>${count}</small>`)}</div>`
   }).join('')}<p id="noArea" hidden>${t('No matching suburb','未找到街区')}</p></div>`,
  '','suburbs')
}
function more(f){
 return checks(f,'bath')+checks(f,'furn')+
  section(t('Home size & bond','户型与押金'),`<div class="pair">${choose(f,'beds',[1,2,3,4,5,6],'+')}${choose(f,'bathrooms',[1,2,3,4],'+')}</div>${num(f,'bond',label('key','bond'),t('No limit','不限'))}`)+
  checks(f,'parking')+checks(f,'accept')+
  checks(f,'features',undefined,'',t('Every selected feature must be listed. Missing information is excluded.','必须明确列出所有已选条件，信息缺失的不纳入。'))+
  checks(f,'flags',undefined,'',t('Possible caveats in the description. Check the original to confirm.','广告中可能提及的限制或费用，具体以原文为准。'))+
  section(t('Listing quality','广告完整度'),tick(f,'detailed')+tick(f,'regular'))+
  checks(f,'source',undefined,'',t('Select any matching source. All dates refer to this snapshot.','匹配任一来源。“当日”指数据快照采集日期。'))
}
const builders={price:pricing,room,bills,lease,move,location,more}
export function startFilters({panel,key,filters,snapshot,universe,apply,close,trigger}){
 let draft=structuredClone(filters)
 const wide=key==='all'||key==='more'
 const keys=key==='all'?Object.keys(groups):[key]
 const included=keys.flatMap(k=>groups[k])
 const all=key==='all'
 const paint=()=>{
  panel.className='filter-dialog '+(wide?'full-filter':'drop-filter')
  panel.setAttribute('aria-labelledby','filterTitle')
  panel.innerHTML=`<div class="dialog-header"><h2 id="filterTitle">${label('group',key)}</h2>${button('close','x',t('Close','关闭'))}</div>
   ${all?`<div class="anchor-strip">${['price','room','lease','bills','move','location','more'].map(k=>`<button type="button" data-section="${k}">${label('group',k)}</button>`).join('')}</div>`:''}
   <form id="filterForm" autocomplete="off">
    <div class="dialog-content">${keys.map(k=>`<div class="filter-part" id="part-${k}">${builders[k](draft,snapshot)}</div>`).join('')}</div>
    <div class="dialog-footer"><button type="button" class="link" data-pick="clear">${t('Clear','清空')}</button><button type="submit" id="apply" class="primary"></button></div>
   </form>`
  const form=panel.querySelector('form')
  const update=()=>{
   const limit=panel.querySelector('#priceWarning')
   const bad=(draft.min!==''&&draft.max!==''&&Number(draft.min)>Number(draft.max))||!form.checkValidity()
   if(limit)limit.hidden=!bad
   const applyButton=form.querySelector('#apply')
   applyButton.disabled=bad
   const n=filterRows(universe,draft).length
   applyButton.textContent=t('Show ','查看 ')+nOptions(n)
  }
  form.addEventListener('submit',e=>{e.preventDefault();if(!form.querySelector('#apply').disabled){close();apply(draft)}})
  form.addEventListener('input',e=>{
    const input=e.target,k=input.name
    if(input.id==='findArea'){
      let c=0
      form.querySelectorAll('[data-match]').forEach(a=>{a.hidden=!a.dataset.match.includes(norm(input.value));if(!a.hidden)c++})
      form.querySelector('#noArea').hidden=!!c;return
    }
    if(!included.includes(k))return
    if(Array.isArray(draft[k]))draft[k]=[...form.querySelectorAll(`input[name="${k}"]:checked`)].map(c=>c.value)
    else if(input.type==='checkbox')draft[k]=input.checked
    else draft[k]=input.value
    if(k==='mode'){
      const part=form.querySelector('#part-price');part.innerHTML=pricing(draft)
      part.querySelector('input:checked').focus({preventScroll:true})
    }
    if(k==='now'&&draft.now){draft.move='';form.elements.move.value=''}
    if(k==='move'&&draft.move){draft.now=false;form.elements.now.checked=false}
    if(k==='max')form.querySelectorAll('[data-pick="max"]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.value===+draft.max))
    update()
  })
  form.addEventListener('click',e=>{
   const pick=e.target.closest('button[data-pick]')
   if(!pick)return
   const {pick:k,value:v}=pick.dataset
   if(k==='clear'){
     const cleared=fresh()
     if(all)draft={...cleared,sort:draft.sort}
     else included.forEach(n=>draft[n]=cleared[n])
     paint();return
   }
   if(k==='max'||k==='people'){
     draft[k]=k==='max'?(draft[k]===v?'':v):Number(v)
     if(k==='max')form.elements.max.value=draft.max
     form.querySelectorAll(`[data-pick="${k}"]`).forEach(b=>b.setAttribute('aria-pressed',b.dataset.value===String(draft[k])))
     update()
   }
  })
  panel.querySelector('.anchor-strip')?.addEventListener('click',e=>{
    const section=e.target.dataset.section
    if(section){
     const content=form.querySelector('.dialog-content')
     content.scrollTo({top:form.querySelector('#part-'+section).offsetTop-4,behavior:'auto'})
    }
  })
  update()
 }
 paint()
 const position=()=>{
    panel.style.removeProperty('left');panel.style.removeProperty('top')
    if(wide||window.innerWidth<740||!trigger)return
    const b=trigger.getBoundingClientRect()
    const x=Math.min(Math.max(14,b.left-10),window.innerWidth-panel.offsetWidth-14)
    const y=Math.max(10,Math.min(b.bottom+11,window.innerHeight-panel.offsetHeight-12))
    panel.style.left=x+'px';panel.style.top=y+'px'
 }
 position()
 return position
}
