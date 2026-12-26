import {icon as I} from './icons.js'
import {zh,t,label,money,dateText,stayText,billText,yearText,listText,perUnit,nOptions,nListings,kmText,fmt} from './labels.js'
import {onePerson,areaName,uniqueAds,price,weeklyTotal,splitEstimate} from './model.js'
import {esc,button,openLink,areasChecked,amount,rateCaption,bedText,roomTitle,badge,yearBadge,star,compareButton} from './ui.js'

const close=()=>button('close','x',t('Close','关闭'),'close')
const dash=()=>t('Not stated','未说明')
const fact=(ico,title,value,cl='')=>`<div class="property-fact ${cl}">${I(ico,19)}<div><dt>${title}</dt><dd>${value}</dd></div></div>`
const section=(heading,text)=>`<section class="explain"><h3>${heading}</h3>${text}</section>`
const attr=(x,ico='')=>`<span class="list-chip">${ico?I(ico,14):''}${esc(x)}</span>`
const hint=s=>`<p class="hint">${s}</p>`
export function sourceAge(days){
  if(days==null)return t('Not verified','未核实')
  if(days<0)return t('Live page at collection','采集时打开的原页')
  if(days===0)return t('Same-day index','采集当日索引')
  return t(`Index from ${days} day${days>1?'s':''} earlier`,`约 ${days} 天前的索引`)
}
export function yearExplanation(r){
 if(r.yearNote==='preferred')return t('The advertiser says they prefer a 12-month stay. Confirm the terms before committing.','发布者在正文中表示偏好一年租期，请在签约前核实。')
 if(r.yearNote==='priced')return t('A 12-month rate appears in the description. Confirm that it still applies.','正文列出一年租期的报价，请确认当前是否仍适用。')
 if(r.yearNote)return t('The description offers a year. The minimum or flexible term above comes from the listing fields.','原广告正文提供一年租期，上面的最短或灵活租期来自平台字段。')
 if(r.term==='verify')return t('The description and the stated term may differ. Confirm that the same price applies for a year.','正文与所列租期可能有出入，请确认一年租期能否使用这个价格。')
 if(r.term==='short')return t('The published term ends before 12 months.','标明的固定或最长租期不足一年。')
 if(r.term==='year'){
  if(r.max==='12m')return t('The stated term goes up to one year. An extension beyond that is not listed.','标明的租期可达一年，是否能续租一年以上需要另行确认。')
  if(r.min==='12m'&&!r.max)return t('At least one year is required. Ask about the maximum stay.','房源要求至少住满一年。最长能住多久请确认。')
  return t('A stay of at least a year is in the published terms.','所列租期包含一年或更长时间。')
 }
 if(r.term==='min')return t('Only the minimum is specified. Ask if a 12-month stay is possible.','只列出了最短起租期，能否住满一年需要确认。')
 if(r.term==='flex')return t('Flexible terms do not guarantee a full year.','租期可以协商，未确认能否租满一年。')
 return t('Confirm the exact dates and maximum term with the advertiser.','请向发布者确认准确日期和最长租期。')
}
function budgetExplanation(r){
 if(r.to&&r.basis==='person')return t('A range is quoted per person. Your budget must cover the top of the range. Confirm which bed is available.','此处列出每人价格区间，筛选预算需覆盖区间上限。请确认可订的床位。')
 if(r.personQuote&&r.basis==='group')return t(`The room is quoted for two at ${money(r.personQuote)} each per week. Confirm whether a single bed can be booked independently.`,`两人合租时每人每周 ${money(r.personQuote)}，单独预订一个床位仍需确认。`)
 if(r.to)return t('This is a price range for multiple rooms. Individual prices and room types still need checking.','同一广告列出多间房的区间价，每间房的价格和类型待核实。')
 if(r.basis==='roomCheck'||r.room==='unknown')return t('Confirm the price basis and whether this includes a self-contained home. Excluded from the solo budget.','请确认计价方式和是否为独立住宅，此项未纳入单人预算。')
 if(r.basis==='home')return t('This is the full rent for the entire home. Any split is an estimate.','这是整套住宅的完整租金。平摊价仅作估算。')
 if(r.basis==='person')return t('The ad quotes a per-person rate. Check who else uses the room.','广告按人报价，请确认会与谁共用卧室。')
 if(r.basis==='group')return t('The offer specifies two occupants. Confirm whether this is the combined weekly rent.','该报价注明两人入住，请核实是否为两人合计的周租。')
 if(r.basis==='pair')return t('The ad specifies couples only. Ask whether the price is for both occupants.','广告注明仅限情侣。请确认价格是否为两人合计。')
 if(r.basis==='room')return t('The solo budget uses the full price of this private room. Couples may be quoted a different rent.','单人预算按独立卧室的完整报价计算。情侣入住可能另有报价。')
 return t('Check if the price covers one bed or the entire room. Excluded from the solo budget.','请确认是每个床位还是整个房间的价格。此报价未纳入单人预算。')
}
function charges(r){
 return Object.entries(r.charges||{}).map(([key,value])=>label('charges',key)+' · '+(key==='maximum'?value:money(value)))
}
function extraCost(r){
 if(!r.fee)return ''
 const name=r.feeKind==='admin'?t('Administration fee','管理费'):r.feeKind==='cleaning'?t('Cleaning fee','清洁费'):r.feeKind==='utilities'?t('Utilities','账单'):t('Additional charge','额外收费')
 if(r.feePeriod==='week')return name+' '+money(r.fee)+t(' per week. At the listed rent that totals ','/周。加上挂牌价后为 ')+money(r.p+r.fee)+t('/wk.','/周。')
 if(r.feePeriod==='month')return name+' '+money(r.fee)+t(' per month per person. Confirm the bill terms.',' 每人每月，请确认账单条款。')
 if(r.feePeriod==='once')return name+' '+money(r.fee)+t(' once.','，一次性。')
 return name+' '+money(r.fee)+t('. Confirm how often it applies.','，请确认收取频率。')
}
function warning(r){
 const messages=[]
 if(r.ad.check==='mismatch')messages.push(t('The list and the detail page differ. The advertised rent and move-in date take priority. Recheck before relying on them.','列表与详情存在差异，优先采用列表的周租和入住日，请通过原链接复核。'))
 if(r.ad.check==='card')messages.push(t('Some details could not be verified. Check the source before comparing.','部分详情无法核实，比较前请查看原链接。'))
 if(r.fromDescription)messages.push(r.room==='whole'?t('The room heading or pricing notes identify an entire unit within a room listing. Check the original layout and occupancy.','虽然原广告分类为合租，但房型标题或报价说明指向整套。请确认具体户型和入住人数。'):t('The description and listing category differ. Verify the actual room arrangement.','广告正文和平台分类不同，请确认实际出租形式。'))
 if(r.personQuote&&r.basis!=='group')messages.push(t(`The description mentions ${money(r.personQuote)} per person per week. Check the rate for this bed.`,`正文另提到每人每周 ${money(r.personQuote)}。请核对当前床位的报价。`))
 if(r.deposit)messages.push(t('Additional key deposit ','另有钥匙押金 ')+money(r.deposit))
 if(r.feeNote==='waiver')messages.push(t('A utility fee waiver is mentioned for residents who do not cook at home. Ask about eligibility.','原文提到不在家做饭可能免除账单费，请确认条件。'))
 if(r.feeEstimate)messages.push(t('The weekly extra is an estimate from the listing.','额外周费为广告中列出的估计值。'))
 if(r.ad.early)messages.push(t('The listing is marked Early Bird. Messaging access may be limited.','广告标记为 Early Bird，联系权限可能受限。'))
 if(r.flags?.length)messages.push(t('Check the description for possible conditions.','请核对原文中可能涉及的条件。')+' '+r.flags.map(k=>label('flags',k)).join(' · '))
 if(r.fee)messages.push(extraCost(r))
 messages.push(...charges(r))
 return messages.length?`<div class="warning-box">${I('triangle-alert',18)}<div>${messages.map(a=>`<p>${esc(a)}</p>`).join('')}</div></div>`:''
}
export function optionDialog(r,f,saved,comp,notes,rowsById){
 const {ad,geo}=r
 const chips=r.features.map(k=>attr(label('features',k))).join('')+(r.parking?attr(label('parking',r.parking),'car'):'')
 const bills=r.inc.length?`<div class="list-chips bills-list">${r.inc.map(k=>attr(label('inc',k),'check')).join('')}</div>`:''
 const billNote={
  some:r.inc.length?t('Only the named items are confirmed. Ask about the remaining costs.','只确认列出的项目。请询问其余费用。'):t('Only some bills are covered. Ask which ones are included.','只包部分账单，请确认具体项目。'),
  listed:t('The ad marks bills as included without a breakdown.','广告标注包账单，未列出具体项目。'),
  extra:t('Add the cost of utilities to your budget.','请另计水、电、燃气和网络开销。'),
  unknown:t('No reliable bill information.','无法核实账单信息。'),
  core:t('Electricity, water, gas and internet are listed. Check any usage limits or separate fees.','明确包含水电、燃气和网络，请再确认用量限制或另收费用。')
 }[r.bills]
 const rateList=r.rates?`<div class="list-chips">${Object.entries(r.rates).map(([period,rent])=>attr(period+t(' mo · ',' 个月 · ')+money(rent)+t('/wk','/周'))).join('')}</div>`:''
 const priceLine=r.to?money(r.p)+'–'+money(r.to):money(r.p)
 const people=Math.min(f.people,r.charges?.maximum??8)
 const estimate=(weeklyTotal(r,f)!==r.p||f.mode==='split'&&r.basis==='home'&&people===f.people)?
  `<div class="estimate">${t('Budget price','筛选使用的价格')} · ${amount(r,f)}${t('/wk','/周')} · ${rateCaption(r,f)}</div>`:''
 const roomNav=ad.rooms.length<2?'':`<div class="room-nav"><span>${t('Same listing','同一条广告')}</span><div>${ad.rooms.map((o,i)=>{
   const other=rowsById.get(ad.id+'-'+(i+1))
   return `<button data-do="detail" data-id="${other.id}" aria-pressed="${other.id===r.id}">${t('Option ','选项 ')}${i+1} · ${money(o.p)}</button>`
 }).join('')}</div></div>`
 const extraInfo=r.basis==='home'?`<div class="calculator">
    <label for="splitter">${t('Estimate a split','平摊试算')}</label>
    <select id="splitter">${[2,3,4,5,6,7,8].filter(n=>n<=(r.charges?.maximum??8)).map(n=>`<option value="${n}" ${n===people?'selected':''}>${n} ${t('people','人')}</option>`).join('')}</select>
    <strong id="splitValue">${money(splitEstimate(r,f,people))}${t(' each/wk',' 每人/周')}</strong></div>`:''
 return `<div class="dialog-header"><div class="overline">${badge(r)}<span>${esc(ad.id)}</span></div><div class="actions">${star(r,saved)}${close()}</div></div>
  <div class="dialog-content">
   <div class="detail-title"><div><h2 id="dialogTitle">${esc(areaName(r.area,zh))}</h2><p>NSW ${geo.pc} · ${label('kind',r.kind)}</p></div>
    <div class="cost"><div><strong>${priceLine}</strong><span>${t('/wk','/周')}</span></div><small>${perUnit(r)}</small></div></div>
   ${roomNav}
   <div class="rent-note">${estimate}${budgetExplanation(r)}${rateList}${extraInfo}</div>
   <dl class="prop-grid">
    ${fact('calendar-days',label('group','move'),dateText(r.av,true))}
    ${fact('hand-coins',t('Bond','押金'),r.bond===0?t('$0 listed','原页列为 $0'):money(r.bond))}
    ${fact('building-2',t('Property','整套户型'),bedText({...ad,beds:r.beds,baths:r.baths},!r.fromDescription))}
    ${fact('users-round',label('key','accept'),label('accept',r.accept))}
    ${fact('bath',label('key','bath'),r.room==='whole'?t(`${r.baths} in the home`,`整套 ${r.baths} 卫`):r.bath?label('bath',r.bath):dash())}
    ${fact('armchair',label('key','furn'),r.furn?label('furn',r.furn):dash())}
   </dl>
   ${section(t('Length of stay','租期'),`<div class="pair-line"><b>${stayText(r)}</b>${yearBadge(r)}</div>${hint(yearExplanation(r))}`)}
   ${section(t('Utilities','账单明细'),`<strong>${billText(r)}</strong>${bills}${hint(billNote)}`)}
   ${chips?section(t('Features & preferences','设施与入住条件'),`<div class="list-chips">${chips}</div>`):''}
   ${warning(r)}
   ${section(t('Approximate location','大致位置'),`<div class="distances"><span>${I('building-2',17)}Town Hall <b>${kmText(geo.km[0])}</b></span><span>${I('graduation-cap',18)}UNSW <b>${kmText(geo.km[1])}</b></span></div>
    ${hint(t('Straight-line distances from the suburb centre. The address may be elsewhere in the suburb.','以上为街区中心的直线距离，并非具体房屋的通勤距离。'))}`)}
   <div class="notes"><label for="private-note">${I('notebook-text',17)}${t('My notes','我的笔记')}</label><textarea maxlength="1500" id="private-note" placeholder="${t('Inspection time, questions, pros and cons…','看房时间、待确认问题、优缺点等…')}">${esc(notes[r.id]||'')}</textarea>
   <small id="noteStatus">${t('Private to this browser. Excluded from exports and shared links.','只保存在本浏览器，不随链接分享或导出。')}</small></div>
   <div class="detail-info">${ad.supplement?t('Cross-checked on the individual ad','通过单条原广告复核'):t('Listing','列表')+' · '+sourceAge(ad.listed)}<br>${t('Terms','详情')} · ${sourceAge(ad.detail)}<button class="link" data-do="shareRow" data-id="${r.id}">${I('link',15)}${t('Copy option link','复制选项链接')}</button></div>
  </div>
  <div class="dialog-footer">${compareButton(r,comp)} ${openLink(ad.url,t('View on Flatmates','查看原房源'),'primary')}</div>`
}
export function aboutDialog(s,day){
 const a=Object.entries(s.areas),live=s.ads.filter(x=>x.listed===-1).length, missing=s.ads.filter(x=>x.check).length
 const pages=a.reduce((n,[,v])=>n+v.pages,0)
 const repeats=a.reduce((n,[,v])=>n+(v.repeats||0),0)
 const recovered=s.ads.filter(x=>x.supplement).length
 const total=s.ads.reduce((n,a)=>n+a.rooms.length,0)
 const details=a.map(([name,v])=>`<tr><td>${openLink(v.source,esc(areaName(name,zh)))}</td><td>${v.count}</td><td>${v.total??'—'}</td><td>${v.detailed}</td>
    <td>${v.live?t('Live page','原页'):v.pages?t('Indexed','索引'):t('Not read','未读到')}${v.missing.length?`<small>${t('Gap on p. ','缺页 ')}${v.missing.join(', ')}</small>`:''}</td></tr>`).join('')
 return `<div class="dialog-header"><h2 id="dialogTitle">${t('Sources & coverage','数据来源与范围')}</h2>${close()}</div>
 <div class="dialog-content">
  <div class="data-date">${I('calendar-days',18)}${dateText(day,true)} · ${t('Sydney time','悉尼时间')}</div>
  <p class="lead">${nOptions(total)} · ${nListings(s.ads.length)} · ${t(`${areasChecked(s)} suburbs checked`,`已查 ${areasChecked(s)} 个街区`)}</p>
  <p>${t(`This independent guide is a dated snapshot of Flatmates.com.au. We found ${fmt(live)} listings on the live results pages and ${fmt(s.ads.length-live)} in indexed results. Availability and prices can change. Always open the original ad to confirm.`,
  `这是整理自 Flatmates.com.au 的独立快照。${fmt(live)} 条来自采集时打开的列表页，${fmt(s.ads.length-live)} 条来自索引列表。价格和可租状态会变化，请打开原广告确认。`)}</p>
  <p>${t(`Each separately priced room or home is one option. Across ${pages} pages we collapsed ${repeats} repeated results.${s.excluded?` We also removed ${s.excluded} withdrawn listings.`:''} The same property may have several listing IDs.`,`每个单独报价的房间或整套住宅算一个选项。共核对 ${pages} 页，去除 ${repeats} 条跨页重复结果。${s.excluded?`另移除 ${s.excluded} 条已下架广告。`:''}同一套住宅也可能以不同广告编号出现。`)}</p>
  ${missing?`<p>${t(`${missing} listings need a second check on the source fields.`,`${missing} 条广告的平台字段待核实。`)}</p>`:''}
  <p>${t(`We separately checked ${fmt(s.ads.filter(x=>x.screened).length)} detail pages for a closure notice. A page can change after collection. ${fmt(recovered)} listings were recovered from their own pages when search totals or page order changed.`,`已单独检查 ${fmt(s.ads.filter(x=>x.screened).length)} 条详情页的下架提示。采集后状态可能改变。另有 ${fmt(recovered)} 条在分页总数或排序变化时通过原广告补回，均已计入总数。`)}</p>
  <p>${a.filter(([,v])=>v.count!==v.total).map(([name,v])=>`<strong>${esc(name)}</strong> ${v.count}/${v.total} · ${v.removed?t('withdrawn','已下架'):v.offset?t('page totals changed','分页总数变化'):t('overlapping pages','跨页重复')}`).join('<br>')}</p>
  ${section(t('Coverage by suburb','分区核对'),`<p>${t('“Found” counts distinct listing IDs. “Shown” is the total reported on the first result page. “Matched” counts listings whose detail fields agree with their card. When pages changed during collection, we matched listing IDs across checks. Dates, totals and ordering can differ, leaving gaps. Use each suburb link for the current search.','“收录”按广告编号去重，“原页”为首屏总数，“一致”为详情关键字段与列表一致的广告数。分页更新时会按广告编号交叉核对。页面时间、总数和排序的差异可能导致遗漏。可点击街区查看最新列表。')}</p>
  <div class="table-wrap"><table class="coverage"><thead><tr>${[t('Suburb','街区'),t('Found','收录'),t('Shown','原页'),t('Matched','一致'),t('Source','来源')].map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${details}</tbody></table></div>`)}
  ${section(t('Price & bills','价格与账单'),`<p>${t('Weekly rents are in Australian dollars. One person uses full private-room rent or an explicit per-person rate and excludes whole homes. Only a chosen split divides an entire home by the number of people. Shared-room prices without a clear basis are labelled for review. A range must fit entirely inside a selected budget.','租金按澳元/周计。单人模式使用独立卧室全价或明确每人价，排除整租。只有选择整租平摊才会按人数估算。多人同屋未明确单位的价格标为待确认。区间报价必须整体满足预算。')}</p>
  <p>${t('Four key bills means electricity, gas, water and internet are named. An asterisk means the ad marks bills as included without itemising them. Other fees and usage limits can still apply. All selected utilities and amenities must be named.','四项账单为电、燃气、水和网络。星号表示只写了包费，未列明细。可能另有收费或用量限制。勾选多项账单或设施时须全部满足。')}</p>`)}
  ${section(t('Lease length','租期判断'),`<p>${t('The year filter requires a stated term or limit reaching a year, or an explicit year offer in the description. Selecting only this term uses the 12-month rate where separately itemised. An upper limit of exactly 12 months does not confirm renewal. A shorter minimum or flexible stay needs confirmation. “Under 12 months” requires a shorter fixed term or a stated upper limit.','固定期限、上限或最低期限达到一年，或正文明确提及可租一年，均归入一年租期。单独选择此项时优先使用已列出的一年期报价。上限恰好一年不代表可续租。仅列出较短起租期或租期灵活时均待确认。只有固定期限或上限明确不足一年，才归入一年以下。')}</p>`)}
  ${section(t('Map & ordering','地图与排序'),`<p>${t('The search includes suburbs whose centre is within 4 km of Sydney Town Hall or UNSW Kensington, plus suburbs crossing either 3 km circle. Distances use suburb centres. Map prices are medians of the displayed rate per option in the suburb. Select a single price basis for a like-for-like comparison. Select a marker to narrow the list. Default order rotates through suburbs, placing complete records first.','以悉尼市政厅和 UNSW Kensington 校区为中心，纳入街区中心在 4 公里内或边界进入 3 公里圈的街区。距离按街区中心估算。地图价格为该街区选项当前显示价格的中位数，建议选定一种报价方式再比较。点击标记即可筛选。默认排序在街区之间交替展示，并优先显示详情完整的选项。')}</p>
  <p>${openLink('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')} · ODbL 1.0<br>${openLink('https://www.abs.gov.au/statistics/statistical-geography/australian-statistical-geography-standard-asgs','ABS ASGS 2021')} / ${openLink('https://github.com/thanhan910/AusGeo','AusGeo')} · CC BY 4.0</p>`)}
  ${section(t('Your data','你的数据'),`<p>${t('Saved rentals, notes and comparisons stay in this browser. Search links contain your selected filters. CSV files include the filtered results and original URLs, without private notes.','收藏、笔记与对比仅保存在当前浏览器。分享的搜索链接包含筛选条件。导出的 CSV 包含筛选结果及原链接，不含私人笔记。')}</p>`)}
  </div>`
}
export function compareDialog(rows,f){
 const tr=(name,render)=>`<tr><th scope="row">${name}</th>${rows.map(r=>`<td>${render(r)}</td>`).join('')}</tr>`
 const metrics=[
  [t('Rate per week','每周租金'),r=>`<strong>${money(r.p)}${r.to?'–'+money(r.to):''}</strong><small>${perUnit(r)}</small>`],
  [t('Budget price','预算筛选周租'),r=>`<strong>${amount(r,f)}</strong><small>${rateCaption(r,f)}</small>`],
  [t('One person','单人预算'),r=>onePerson(r)?money(weeklyTotal(r,f)):t('Not verified','不适用或未确认')],
  [t('Known weekly fee','已知额外周费'),r=>r.feePeriod==='week'?money(r.fee)+(r.feeEstimate?t(' estimated',' 估算'):'')+(r.feeNote==='waiver'?t(' · waiver possible',' · 可申请减免'):''):dash()],
  [t('Admin fee','管理费'),r=>r.feeKind==='admin'?money(r.fee):dash()],
  [t('Other terms','其他费用与条件'),r=>[...charges(r),r.deposit?t('Key deposit ','钥匙押金 ')+money(r.deposit):'',r.feePeriod==='month'?extraCost(r):'',r.personQuote?t('Check per-person rate ','待核实的每人价 ')+money(r.personQuote):''].filter(Boolean).join('<br>')||'—'],
  [t('Bond','押金'),r=>money(r.bond)],
  [t('Move-in','可入住日'),r=>dateText(r.av,true)],
  [t('Stay','租期'),r=>stayText(r)],
  [t('One year','能否满一年'),r=>yearBadge(r)],
  [t('Bills','账单'),r=>billText(r)+(r.inc.length?`<small>${listText('inc',r.inc)}</small>`:'')],
  [t('Type','类型'),r=>label('kind',r.kind)],
  [t('Home','户型'),r=>bedText({...r.ad,beds:r.beds,baths:r.baths},!r.fromDescription)],
  [t('Bathroom','卫浴'),r=>r.room==='whole'?t('Entire home','整租'):label('bath',r.bath)],
  [t('Furniture','家具'),r=>label('furn',r.furn)],
  [t('Preferences','入住条件'),r=>label('accept',r.accept)],
  [t('Features','设施'),r=>listText('features',r.features)],
  ['Town Hall',r=>kmText(r.geo.km[0])],
  ['UNSW',r=>kmText(r.geo.km[1])],
  [t('Source','原链接'),r=>openLink(r.ad.url,'Flatmates')],
 ]
 return `<div class="dialog-header"><h2 id="dialogTitle">${t('Compare rentals','房源对比')} <small>${rows.length}/4</small></h2>${close()}</div>
 <div class="dialog-content">${rows.length?`<div class="compare-wrap"><table class="comparison"><thead><tr><th scope="col">${t('Option','选项')}</th>${rows.map(r=>`<th scope="col">${button('removeCompare','x',t('Remove','移除'),'remove',16,r.id)}<button class="link" data-do="detail" data-id="${r.id}">${esc(areaName(r.area,zh))}</button><small>${label('room',r.room)} ${roomTitle(r)}</small></th>`).join('')}</tr></thead>
 <tbody>${metrics.map(line=>tr(...line)).join('')}</tbody></table></div>${hint(t('Distances use suburb centres. Prices are weekly in AUD.','距离从街区中心计算。周租单位为澳元。'))}`:
 `<div class="empty"><div class="empty-icon">${I('columns-2',30)}</div><h3>${t('Compare up to four options','最多对比四个选项')}</h3><p>${t('Select Compare on a rental to see prices, bills and lease terms side by side.','点击房源上的“对比”，即可并排比较价格、账单与租期。')}</p></div>`}</div>
 <div class="dialog-footer">${rows.length?`<button class="link" data-do="clearCompare">${t('Clear comparison','清空对比')}</button>`:''}<button class="primary" data-do="close">${t('Back to rentals','返回房源')}</button></div>`
}
export function csv(rows,f,day){
 const columns=[
  [t('Snapshot date','快照日期'),()=>day],['ID',r=>r.ad.id],[t('Option','选项'),r=>r.idx],
  [t('Suburb','街区'),r=>r.area],[t('Postcode','邮编'),r=>r.geo.pc],
  [t('Room','出租类型'),r=>label('room',r.room)],[t('Property','房源类别'),r=>label('kind',r.kind)],
  [t('Listed AUD/wk','挂牌周租'),r=>r.p],[t('Range max','区间上限'),r=>r.to],[t('Price basis','计价方式'),r=>perUnit(r)],
  [t('Budget price AUD/wk','预算筛选周租'),r=>price(r,f).toFixed(2)],[t('Include checked fees','含已核实周费'),()=>f.extras?t('Yes','是'):t('No','否')],
  [t('Solo AUD/wk','单人周租'),r=>onePerson(r)?weeklyTotal(r,f):null],[t('Est. split AUD/wk','估算平摊周租'),r=>r.basis==='home'&&f.mode==='split'?price(r,f).toFixed(2):null],
  [t('Split by','平摊人数'),r=>r.basis==='home'&&f.mode==='split'?f.people:null],
  [t('Bond AUD','押金'),r=>r.bond],[t('Known weekly extra AUD','已知额外周费'),r=>r.feePeriod==='week'?r.fee:null],[t('Fee terms','周费条件'),r=>r.feeEstimate?t('Estimate','估算'):r.feeNote==='waiver'?t('Possible waiver','可申请减免'):null],[t('Admin fee AUD','管理费'),r=>r.feeKind==='admin'?r.fee:null],[t('Key deposit AUD','钥匙押金'),r=>r.deposit],[t('Bills','账单'),r=>billText(r)],[t('Named inclusions','包含项目'),r=>listText('inc',r.inc)],
  [t('Other per-person quote (verify)','另列每人周租（需确认）'),r=>r.personQuote],[t('Monthly utilities AUD','每人每月账单'),r=>r.feePeriod==='month'?r.fee:null],[t('Other charges and conditions','其他费用与条件'),r=>charges(r).join(' / ')],
  [t('12-month rate in description','正文中的一年期周租'),r=>r.rates?.['12']],[t('Term source','租期依据'),r=>r.yearNote?t('Description','广告正文'):t('Listing fields','平台字段')],
  [t('Duration','租期'),r=>stayText(r)],[t('12 months','满一年'),r=>yearText(r)],[t('Available','可入住日'),r=>r.av==='now'?dateText('now'):r.av],
  [t('Bedrooms','卧室数'),r=>r.beds],[t('Bathrooms','卫浴数'),r=>r.baths],[t('Flatmates','室友数'),r=>r.ad.occupants],
  ...['bath','furn','parking','accept'].map(k=>[label('key',k),r=>label(k,r[k])]),
  [t('Features','设施'),r=>listText('features',r.features)],
  [t('Checks','需核对'),r=>[r.fromDescription?t('Type from description','按原文修正房型'):'',r.ad.check?t('Review listing','核对房源'):'',...(r.flags||[]).map(x=>label('flags',x))].filter(Boolean).join(' / ')],
  ['Town Hall km',r=>r.geo.km[0]],['UNSW km',r=>r.geo.km[1]],[t('List source','列表来源'),r=>r.ad.supplement?t('Individual page','单条原广告'):sourceAge(r.ad.listed)],[t('Detail source','详情来源'),r=>sourceAge(r.ad.detail)],
  ['URL',r=>r.ad.url]
 ]
 const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"'
 return '\uFEFF'+[columns.map(c=>quote(c[0])).join(','),...rows.map(r=>columns.map(c=>quote(c[1](r))).join(','))].join('\r\n')
}
