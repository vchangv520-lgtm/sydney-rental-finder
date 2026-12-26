import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {flatten,filterRows,onePerson,uniqueAds,ordered,filters,filterParams,readFilters,fresh,months,price,median,selections} from '../docs/model.js'
import {csv} from '../docs/details.js'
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
const roomFields=new Set(['p','to','bond','room','basis','av','term','min','max','statedTerm','yearNote','bills','inc','bath','furn','accept','features','fee','feePeriod','feeKind','feeNote','feeEstimate','deposit','rates','fromDescription','kind','beds','baths'])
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
assert.equal(count({mode:'split',people:3,max:'300'}),rows.filter(r=>r.basis==='home'&&r.p<=900).length)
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
