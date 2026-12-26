// Everything here works on one advertised room or on one unsplit property at a time.
export const filters = {
  area:'all', suburbs:[], q:'', mode:'listed', min:'', max:'', people:2, extras:false,
  room:[], basis:[], kind:[], term:[], bills:[], inc:[], bath:[], furn:[], parking:[],
  accept:[], features:[], flags:[], source:[], beds:'', bathrooms:'', bond:'',
  move:'', now:false, cbd:'', unsw:'', maxMin:'', detailed:false, regular:false,
  sort:'default'
}
export const selections = {
  room:['private','shared','whole','unknown'],
  basis:['room','person','home','pair','group','sharedCheck','roomCheck'],
  kind:['flat','house','student','entire','onebed','studio','granny','homestay'],
  term:['year','short','min','flex','verify','unknown'],
  bills:['core','some','listed','extra','unknown'],
  inc:['power','gas','water','internet','basics'],
  bath:['ensuite','own','shared','unknown'],
  furn:['yes','no','flex','unknown'],
  parking:['off','on','none','unknown'],
  accept:['single','couples','pair','women','men','students','unknown'],
  features:['students','pets','ac','desk','lock','balcony','kitchen','wardrobe','heater','tv',
    'lift','stepFree','level','wheelchair','singleBed','doubleBed','queen','king','kingSingle','bunk','fan','children','backpackers'],
  flags:['extra','cap','partition','sublet','student','dates','rate','billsCheck','typeCheck','rateCheck'],
  source:['live','indexed','today','card']
}
export const groups = {
  price:['mode','min','max','people','extras'], room:['room','kind','basis'], bills:['bills','inc'],
  lease:['term','maxMin'], move:['now','move'], location:['suburbs','cbd','unsw'],
  more:['bath','furn','parking','accept','features','flags','source','beds','bathrooms','bond','detailed','regular']
}
export const sorts=['default','low','high','available','bond','cbd','unsw','rooms']
export const fresh=()=> structuredClone(filters)
export const norm=s=>String(s??'').toLowerCase().replace(/[\s,_\-'.]/g,'')
export const areaName=(s,zh=false)=>s==='Sydney' ? (zh?'悉尼 CBD':'Sydney CBD') : s
export const number=(v)=>v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null
export function onePerson(r) {
  return (r.basis==='person'||(r.basis==='room' && r.room==='private')) && r.accept!=='pair'
}
export function yearRate(r,f) {
  return f.term?.length===1 && f.term[0]==='year' ? r.rates?.['12'] : null
}
export function weeklyTotal(r,f) {
  return (yearRate(r,f)??r.p)+(f.extras&&r.feePeriod==='week'&&r.fee?r.fee:0)
}
export function splitEstimate(r,f,people) {
  if(r.charges?.maximum&&people>r.charges.maximum)return null
  const occupancyFee=(r.charges?.overTwo||0)*Math.max(0,people-2)
  return (weeklyTotal(r,f)+occupancyFee)/people
}
export function price(r,f) {
  // No division of a listing without the reader choosing a household size.
  const perWeek=weeklyTotal(r,f)
  return f.mode==='split'&&r.basis==='home' ? splitEstimate(r,f,f.people)??perWeek : perWeek
}
export function months(limit) {
  if(!limit) return null
  const n=Number.parseInt(limit), u=limit.slice(-1)
  return n*12/({d:365,w:52,m:12,y:1})[u]
}
export function flatten(snapshot,districts) {
  const list=[]
  const known=new Set()
  for(const ad of snapshot.ads) {
    const geo=districts.areas[ad.area]
    if (!geo || known.has(ad.id) || !/^P\d+$/.test(ad.id) ||
        !/^https:\/\/flatmates\.com\.au\/[a-z0-9-]+-P\d+$/.test(ad.url) || !ad.url.endsWith('-'+ad.id)) continue
    known.add(ad.id)
    const alias=({
      Sydney:'cbd townhall town hall 市中心 悉尼 悉尼市中心 达令港',Haymarket:'chinatown central 唐人街',
      Kensington:'unsw kenso 肯辛顿 新南',Kingsford:'unsw 金斯福德', Randwick:'unsw 兰德威克',
      Ultimo:'uts 悉尼科技大学', Chippendale:'uts 悉大', Darlington:'usyd 悉尼大学', Camperdown:'usyd 悉尼大学',
      Zetland:'green square', Alexandria:'green square',Waterloo:'green square',Pyrmont:'darling harbour 达令港',
      'Potts Point':'kings cross',Glebe:'usyd',Redfern:'usyd',Coogee:'库吉'
    })[ad.area]||''
    const search=norm([ad.id,ad.area,geo.pc,alias].join(' '))
    ad.rooms.forEach((o,i)=>{
      const r={...o,id:ad.id+'-'+(i+1),idx:i+1,ad,geo,area:ad.area,kind:o.kind||ad.kind,parking:ad.parking,search,
        beds:o.beds??ad.beds,baths:o.baths??ad.baths,
        features:[...new Set([...(o.features||[]),...(ad.tags||[])])],flags:ad.flags||[],inc:o.inc||[],sources:[]}
      r.sources.push(ad.listed===-1?'live':'indexed')
      if(ad.detail!=null&&ad.detail<=0)r.sources.push('today')
      if(ad.check||ad.detail==null)r.sources.push('card')
      list.push(r)
    })
  }
  return list
}
function values(arr,v) {return !arr.length || arr.includes(v||'unknown')}
function all(arr,vals){return arr.every(v=>vals.includes(v))}
function any(arr,vals){return !arr.length||arr.some(v=>vals.includes(v))}
export function matches(r,f,needle=norm(f.q)) {
  if(f.area!=='all'&&!r.geo.regions.includes(f.area==='cbd'?0:1))return false
  if(f.suburbs.length&&!f.suburbs.includes(r.area))return false
  if(needle){
    if(/^\d{4}$/.test(needle)){if(r.geo.pc!==needle)return false}
    else if(!r.search.includes(needle))return false
  }
  if(f.mode==='solo'&&!onePerson(r))return false
  if(f.mode==='split'&&(r.basis!=='home'||f.people>r.charges?.maximum))return false
  const cost=price(r,f)
  // If the property has an unresolved price range, only match a budget that contains that full range.
  if(f.min!==''&&cost<Number(f.min))return false
  if(f.max!==''&&(r.to||cost)>Number(f.max))return false
  if(f.bond!==''&&(r.bond==null||r.bond>Number(f.bond)))return false
  if(f.move&&(!r.av||(r.av!=='now'&&r.av>f.move)))return false
  if(f.now&&r.av!=='now')return false
  if(f.cbd!==''&&r.geo.km[0]>Number(f.cbd))return false
  if(f.unsw!==''&&r.geo.km[1]>Number(f.unsw))return false
  if(f.maxMin!==''&&(!r.min||months(r.min)>Number(f.maxMin)))return false
  if(f.beds!==''&&r.beds<Number(f.beds))return false
  if(f.bathrooms!==''&&r.baths<Number(f.bathrooms))return false
  if(f.detailed&&(r.ad.check||r.ad.detail==null))return false
  if(f.regular&&r.ad.early)return false
  for(const key of ['room','basis','kind','term','bills','bath','furn','parking','accept']){
    if(key==='kind'&&r.ad.kind==='student'&&f.kind.includes('student'))continue
    if(!values(f[key],r[key]))return false
  }
  return all(f.inc,r.inc)&&all(f.features,r.features)&&any(f.flags,r.flags)&&any(f.source,r.sources)
}
export function filterRows(rows,f) {
  const query=norm(f.q)
  return rows.filter(r=>matches(r,f,query))
}
const availability=r=>!r.av?'9999':r.av==='now'?'0000':r.av
const quality=r=>(r.ad.check?64:0)+(r.ad.detail==null?64:r.ad.detail>0?8:0)+
    (r.basis==='sharedCheck'||r.basis==='roomCheck'?5:0)+(r.ad.early?1:0)+(r.av==='now'?0:1)
const priority=['Sydney','Kensington','Haymarket','Kingsford','Ultimo','Randwick','Surry Hills','Zetland','Pyrmont','Chippendale','Coogee']
export function ordered(rows,f){
  const value=r=>price(r,f)
  const order=(a,b)=>quality(a)-quality(b)||a.ad.id.localeCompare(b.ad.id)||a.idx-b.idx
  const byPrice=(a,b)=>value(a)-value(b)||order(a,b)
  const copy=rows.slice()
  switch(f.sort) {
    case 'low': return copy.sort(byPrice)
    case 'high':return copy.sort((a,b)=>value(b)-value(a)||order(a,b))
    case 'available':return copy.sort((a,b)=>availability(a).localeCompare(availability(b))||order(a,b))
    case 'bond':return copy.sort((a,b)=>(a.bond??1e9)-(b.bond??1e9)||byPrice(a,b))
    case 'cbd':return copy.sort((a,b)=>a.geo.km[0]-b.geo.km[0]||byPrice(a,b))
    case 'unsw':return copy.sort((a,b)=>a.geo.km[1]-b.geo.km[1]||byPrice(a,b))
    case 'rooms':return copy.sort((a,b)=>b.beds-a.beds||byPrice(a,b))
  }
  // Interleave neighbourhoods, keeping unconfirmed cards behind fully checked options.
  const ranks=new Map(), seen=new Map()
  for(const r of copy.sort(order)){
    const n=seen.get(r.area)||0
    seen.set(r.area,n+1)
    const place=priority.indexOf(r.area)
    ranks.set(r.id,(r.ad.check||r.ad.detail==null?1e7:0)+n*100+
      (place<0?20+Math.min(...r.geo.km):place))
  }
  return copy.sort((a,b)=>ranks.get(a.id)-ranks.get(b.id)||order(a,b))
}
export function active(f,k){
  if(k==='people')return f.mode==='split'&&f.people!==2
  return Array.isArray(f[k])?f[k].length>0:f[k]!==filters[k]
}
export function countChanges(f,keys=Object.keys(filters)){
  return keys.reduce((t,k)=>t+(active(f,k)?(Array.isArray(f[k])?f[k].length:1):0),0)
}
export function uniqueAds(rows){return new Set(rows.map(r=>r.ad.id)).size}
export function readFilters(params,areas){
  const f=fresh()
  for(const [k,def] of Object.entries(filters)){
    if(!params.has(k))continue
    const v=params.get(k)
    if(Array.isArray(def)) {
      const allowed=k==='suburbs'?Object.keys(areas):selections[k]
      f[k]=[...new Set(params.getAll(k).flatMap(x=>x.split(',')).filter(x=>allowed.includes(x)))]
    }else if(k==='q') f.q=v.slice(0,90)
    else if(k==='move'){if(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v)))f.move=v}
    else if(k==='sort'){if(sorts.includes(v))f.sort=v}
    else if(k==='area'){if(['all','cbd','unsw'].includes(v))f.area=v}
    else if(k==='mode'){if(['listed','solo','split'].includes(v))f.mode=v}
    else if(typeof def==='boolean')f[k]=v==='1'
    else if(k==='people'){if(/^[2-8]$/.test(v))f.people=Number(v)}
    else if(/^\d{1,7}(?:\.\d{1,2})?$/.test(v))f[k]=v
  }
  return f
}
export function filterParams(f){
  const p=new URLSearchParams()
  for(const [k,v] of Object.entries(f)){
    if(active(f,k))p.set(k,Array.isArray(v)?v.join(','):typeof v==='boolean'?'1':String(v))
  }
  return p
}
export function median(list){
  const a=list.slice().sort((a,b)=>a-b)
  if(!a.length)return 0
  return Math.round((a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2)
}
