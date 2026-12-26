import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {flatten,filterRows,onePerson,uniqueAds,ordered,filters,filterParams,readFilters,fresh,months,price,splitEstimate,weeklyTotal,median,selections} from '../docs/model.js'
import {csv,optionDialog,compareDialog} from '../docs/details.js'
import {card} from '../docs/ui.js'
import {label,setLang} from '../docs/labels.js'

const read=p=>JSON.parse(readFileSync(new URL('../docs/'+p,import.meta.url)))
const s=read('data/snapshot.json')
const g=read('assets/districts.json')
const rows=flatten(s,g)
const list=s.ads
const indexed=new Set(list.map(a=>a.url))
const areaList=Object.entries(s.areas)
assert.equal(list.length,indexed.size)
assert.equal(list.length,uniqueAds(rows))
assert.equal(rows.length,new Set(rows.map(r=>r.id)).size)
assert.equal(rows.length,list.reduce((n,a)=>n+a.count,0))
assert.deepEqual(Object.keys(s.areas).sort(),Object.keys(g.areas).sort())
for(const [name,v] of areaList) {
  const ads=list.filter(a=>a.area===name)
  assert.match(v.source,/^https:\/\/flatmates\.com\.au\/rooms\/[a-z-]+-\d{4}$/)
  assert.equal(v.count,ads.length)
  assert.equal(v.detailed,ads.filter(a=>!a.check).length)
  assert.equal(v.pages,Math.max(1,Math.ceil(v.total/12)),name)
  assert.deepEqual(v.missing,[],name)
  assert.equal(v.count+v.repeats+v.removed-v.recovered+v.offset,v.total,name)
  assert.equal(v.recovered,ads.filter(a=>a.supplement).length)
}
const allowed=new Set(['id','url','area','kind','count','beds','baths','occupants','early','listed','detail','screened','supplement','parking','tags','flags','rooms','check'])
const roomFields=new Set(['p','to','bond','room','basis','av','term','min','max','statedTerm','yearNote','bills','inc','bath','furn','accept','features','fee','feePeriod','feeKind','feeNote','feeEstimate','deposit','rates','charges','personQuote','fromDescription','kind','beds','baths'])
for(const ad of list){
  assert(Object.keys(ad).every(k=>allowed.has(k)))
  assert.match(ad.url,/^https:\/\/flatmates\.com\.au\/[a-z0-9-]+-P\d+$/)
  assert(ad.url.endsWith('-'+ad.id))
  assert.equal(ad.count,ad.rooms.length)
  assert([-1,0].includes(ad.listed))
  assert([-1,0].includes(ad.detail))
  assert.equal(ad.screened,1,ad.id)
  assert.equal(ad.check,undefined,ad.id)
  for(const r of ad.rooms)assert(Object.keys(r).every(k=>roomFields.has(k)),ad.id)
}
const count=(changes={})=>filterRows(rows,{...fresh(),...changes}).length
for(const r of rows){
  assert(Number.isFinite(r.p)&&r.p>0)
  assert(!r.bond||r.bond>0)
  assert(r.av==='now'||(/^\d{4}-\d\d-\d\d$/.test(r.av)&&r.av>s.day))
  assert.equal(r.room==='whole',r.basis==='home')
  assert.equal(onePerson(r),r.accept!=='pair'&&((r.basis==='room'&&r.room==='private')||r.basis==='person'))
  if(r.to)assert(r.to>=r.p)
  if(r.personQuote)assert(r.personQuote>0&&!onePerson(r))
  if(r.fee){
    assert(r.fee>0)
    assert(['once','unspecified','month','week'].includes(r.feePeriod))
    if(r.feeKind==='admin')assert(!['month','week'].includes(r.feePeriod))
  }
  for(const [k,value] of Object.entries(r.charges||{})){
    assert(['parking','couple','exit','dryer','linen','under6','maximum','overTwo'].includes(k))
    assert(Number.isFinite(value)&&value>0)
  }
  if(r.term==='year')assert(r.yearNote||months(r.max)>=12||months(r.min)>=12)
  if(r.term==='short')assert(r.max&&months(r.max)<12)
  if(r.term==='min')assert(r.min&&!r.max&&months(r.min)<12)
  if(r.term==='flex')assert(!r.max&&!r.min)
  if(r.bills==='core')assert(['gas','power','water','internet'].every(k=>r.inc.includes(k)))
  if(r.bills==='extra'||r.bills==='unknown')assert.equal(r.inc.length,0)
  for(const k of ['term','room','basis','kind','bills','bath','accept','furn','parking']){
    if(r[k])assert(selections[k].includes(r[k]),r.id+' · '+k+' '+r[k])
  }
  for(const k of ['inc','features','flags'])for(const v of r[k])assert(selections[k].includes(v),r.id+' · '+v)
}
assert.equal(count(),rows.length)
for(const k of ['room','term','bills','basis','furn','parking','bath','accept']){
  assert.equal(selections[k].reduce((n,v)=>n+count({[k]:[v]}),0),rows.length,k)
}
const soloCount=count({mode:'solo'})
assert.equal(soloCount,rows.filter(onePerson).length)
assert.equal(count({mode:'solo',room:['whole']}),0)
assert.equal(count({mode:'solo',basis:['pair','group','sharedCheck','roomCheck']}),0)
assert.equal(count({mode:'split'}),count({room:['whole']}))
assert.equal(count({mode:'split',people:3,max:'300'}),rows.filter(r=>r.basis==='home'&&(r.charges?.maximum??8)>=3&&r.p+(r.charges?.overTwo??0)<=900).length)
const byId=new Map(rows.map(r=>[r.id,r]))
// Small independent examples cover prices that vary with lease, occupancy or fees.
const single={...fresh(),mode:'solo',extras:true,term:['year']}
const home={p:1400,room:'whole',basis:'home',charges:{overTwo:100,maximum:4}}
assert.equal(splitEstimate(home,fresh(),4),400)
assert.equal(splitEstimate(home,fresh(),5),null)
assert.equal(price({p:420,fee:30,feePeriod:'week'},single),450)
assert.equal(price({p:330,fee:55,feePeriod:'once'},single),330)
assert.equal(price({p:380,rates:{12:350},feePeriod:'week',fee:15},single),365)
for(const r of rows){
  const solo={...fresh(),mode:'solo',extras:true}
  if(onePerson(r)){
    assert.equal(filterRows([r],{...solo,max:String((r.to??weeklyTotal(r,solo))-1)}).length,0,r.id)
    assert.equal(filterRows([r],{...solo,max:String(r.to??weeklyTotal(r,solo))}).length,1,r.id)
  }
  if(r.basis==='home'&&r.charges?.maximum)assert.equal(filterRows([r],{...fresh(),mode:'split',people:r.charges.maximum+1}).length,0,r.id)
}
assert.equal(count({inc:['gas','water','power','internet']}),count({bills:['core']}))
assert.equal(count({q:'CBD'}),count({suburbs:['Sydney']}))
assert.equal(count({q:'2033'}),count({suburbs:['Kensington']}))
assert.equal(count({q:'No-match-zzz'}),0)
assert.equal(count({move:s.day}),count({now:true}))
assert.equal(median([7,4,3,1]),4)
assert.equal(months('1y'),12)
assert.equal(months('52w'),12)
assert.equal(months('365d'),12)
const preset={...fresh(),area:'unsw',mode:'solo',term:['year'],bills:['core'],max:'400',sort:'low',extras:true}
const matches=ordered(filterRows(rows,preset),preset)
assert(matches.length>0)
assert(matches.every((r,i)=>r.geo.regions.includes(1)&&onePerson(r)&&price(r,preset)<=400&&(!i||price(matches[i-1],preset)<=price(r,preset))))
assert.deepEqual(readFilters(filterParams(preset),g.areas),preset)
const combo={...fresh(),features:['desk','lock'],now:true,suburbs:['Potts Point','Sydney'],mode:'split',people:4,max:'478.50'}
assert.deepEqual(readFilters(filterParams(combo),g.areas),combo)
assert.deepEqual(readFilters(new URLSearchParams('area=no&mode=no&term=bad&people=0&max=-40&move=foo&sort=test&basis=xx'),g.areas),filters)
for(const zh of [false,true]){
  setLang(zh)
  const saved=new Set(),comp=new Set()
  for(const r of rows){
    const html=card(r,single,saved,comp)+optionDialog(r,single,saved,comp,{},byId)
    assert(html.includes(r.ad.url)&&html.includes(r.ad.id),r.id)
    assert(!/undefined|NaN|\[object Object\]/.test(html),r.id)
  }
  const review=rows.filter(r=>r.to||r.fee||r.rates||r.charges||r.personQuote)
  for(let i=0;i<review.length;i+=4){
    const html=compareDialog(review.slice(i,i+4),single)
    assert(!/undefined|NaN|\[object Object\]/.test(html))
  }
  const doc=csv(rows,fresh(),s.day)
  assert(doc.startsWith('\uFEFF'))
  assert.equal(doc.split('\r\n').length,rows.length+1)
  assert(doc.split('\r\n').slice(1).every((l,i)=>l.endsWith('"'+rows[i].ad.url+'"')))
  assert(!doc.includes('undefined')&&!doc.includes('NaN'))
  assert(!JSON.stringify(s).includes('mailto:'))
  assert(label('term','year').length>3)
}
console.log(JSON.stringify({
  snapshot:s.day,suburbs:areaList.length,pages:areaList.reduce((n,[,v])=>n+v.pages,0),
  unique:list.length,offers:rows.length,withdrawalChecks:list.filter(a=>a.screened).length,
  solo:soloCount,annual:count({term:['year']}),short:count({term:['short']}),
  needsConfirmation:count({term:['min','flex','unknown','verify']}),
  whole:count({room:['whole']}),fourBills:count({bills:['core']}),
  nearUNSWPreset:matches.length,nearUNSWListings:uniqueAds(matches),
  cbdPreset:count({...preset,area:'cbd'}),allPreset:count({...preset,area:'all'})
},null,2))
