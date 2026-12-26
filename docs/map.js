import {icon} from './icons.js'
import {price,median,uniqueAds,areaName} from './model.js'
import {t,zh,money,nOptions} from './labels.js'

const ll=([x,y])=>[y,x]
const byName=['Sydney','Kensington','Randwick','Haymarket','Kingsford','Pyrmont','Surry Hills','Glebe','Coogee','Zetland','Newtown','Bondi Junction','Potts Point','Paddington','Maroubra','Mascot','Balmain','Kirribilli']
const contextPlaces=['North Sydney','Bondi Beach','Botany','Lilyfield','Enmore','Point Piper','Bondi','Mosman','Tamarama','Marrickville','Botany Bay','Bellevue Hill','Neutral Bay','St Peters','Wollstonecraft','Rose Bay','Vaucluse','Randwick','Camperdown','Waverley']
const esc=s=>String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]))
export function makeMap(geo,{select,changeView,fitArea,info}){
  const el=document.getElementById('map')
  const L=window.L
  const panel=document.getElementById('mapPanel')
  const extent=[[0,0],[geo.width,geo.width]]
  const base=L.map(el,{crs:L.CRS.Simple,minZoom:-6,maxZoom:-1.3,zoomSnap:0.02,zoomDelta:.67,
       zoomControl:false,attributionControl:false,scrollWheelZoom:false,boxZoom:false,
       maxBounds:extent,maxBoundsViscosity:1,zoomAnimation:true,fadeAnimation:false,
       keyboard:true,preferCanvas:true})
  L.imageOverlay(new URL('assets/sydney.svg',document.baseURI).href,extent,{alt:'',interactive:false}).addTo(base)
  base.createPane('districts').style.zIndex='310'
  const labels=L.layerGroup().addTo(base)
  const boundaries=L.layerGroup().addTo(base)
  const spotlight=L.layerGroup().addTo(base)
  let buckets={},mode='price',shownCount=0,selection=[],state,view,plan=[],hover,starting=true,scheduled=0
  const getPlace=name=>geo.areas[name]
  const poly=(area,active=false)=>L.polygon(getPlace(area).boundary.map(ring=>ring.map(ll)),
    {pane:'districts',color:'#006456',fillColor:'#128571',weight:active?2.2:1.65,
     opacity:0.9,fillOpacity:active?0.17:.11,interactive:false})
  const home=()=>{
    const {x:w,y:h}=base.getSize()
    const key=state?.area||'all'
    const sizes={all:[[8750,8850],9550,9800],cbd:[[10930,7830],7100,7100],unsw:[[6350,10090],7500,7650]}
    const [center,spanX,spanY]=sizes[key]
    let z=Math.min(w/spanX,h/spanY)
    base.setView(center,Math.log2(Math.max(z,0.023)),{animate:!starting})
    starting=false
  }
  const frame=()=>{
    const s=base.getSize()
    if(!s.x||!s.y)return
    base.setMinZoom(Math.min(-2,Math.log2(Math.max(s.x,s.y)/geo.width)))
  }
  function layout(){
    cancelAnimationFrame(scheduled)
    scheduled=requestAnimationFrame(draw)
  }
  function draw(){
    if(!state||!el.clientWidth)return
    labels.clearLayers()
    const w=el.clientWidth,h=el.clientHeight,z=base.getZoom()
    let occupied=[
      [-10,-10,zh?137:170,55],
      [w-61,-2,w+2,168],
      [0,h-36,w,h+20],
      [w-66,h-100,w+10,h]
    ]
    if(view==='map')occupied.push([w/2-125,h-102,w/2+125,h-41])
    function fits(x,y,W,H,space=3){
      let rect=[x-W/2,y-H/2,x+W/2,y+H/2]
      if(rect[0]<5||rect[1]<6||rect[2]>w-5||rect[3]>h-6)return false
      if(occupied.some(r=>rect[0]<r[2]+space&&rect[1]<r[3]+space&&rect[2]>r[0]-space&&rect[3]>r[1]-space))return false
      occupied.push(rect);return true
    }
    function placeMarker(pos,markup,cl,width,height,alt,cback,whenOver,whenOut){
      const marker=L.marker(pos,{title:alt,alt,keyboard:!!cback,interactive:!!cback,
         riseOnHover:!!cback,icon:L.divIcon({className:cl,html:markup,iconSize:[width,height],iconAnchor:[width/2,height/2]})})
      if(cback)marker.on('click',e=>{L.DomEvent.stopPropagation(e);cback()})
      if(whenOver)marker.on('mouseover',whenOver)
      if(whenOut)marker.on('mouseout',whenOut)
      marker.addTo(labels)
      const node=marker.getElement()
      if(cback){
        node.setAttribute('aria-label',alt)
        node.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();cback()}})
      }else node.setAttribute('aria-hidden','true')
      return node
    }
    for(const [i,pos] of geo.anchors.entries()){
      const [title,pic]=i?['UNSW','graduation-cap']:['CBD','building-2']
      const p=base.latLngToContainerPoint(ll(pos))
      const width=i?75:60
      if(!fits(p.x,p.y,width,28))continue
      placeMarker(ll(pos),`<span>${icon(pic,15)}${title}</span>`,'poi '+(i?'uni':'cbd'),width,28,
        i?t('Filter near UNSW','筛选 UNSW 附近'):t('Filter around the CBD','筛选市中心周边'),()=>fitArea(i?'unsw':'cbd'))
    }

    for(let a of plan){
      const {area,pin,rows,value}=a
      const p=base.latLngToContainerPoint(pin)
      if(p.x<0||p.x>w||p.y<0||p.y>h)continue
      const txt=mode==='price'?money(value):String(uniqueAds(rows))
      const areaDisplay=area==='Sydney'?t('Sydney','悉尼'):area
      const width=Math.max(43,txt.length*8+18)
      const fullWidth=Math.max(width,areaDisplay.length*6.25+6)
      let x=p.x, y=p.y, display=false,ok=false
      const special=selection.includes(area)
      const shifts=area==='Kensington'||area==='Sydney'||special?
         [[0,0],[0,-22],[-26,18],[28,-17],[0,20]]:[[0,0]]
      for(const [dx,dy] of shifts){
        x=p.x+dx;y=p.y+dy
        if(fits(x,y+8,fullWidth,43,3)){display=ok=true;break}
        if(!special&&z<-3.9&&byName.includes(area))continue
        if(fits(x,y,width,27,5)){ok=true;break}
      }
      if(!ok){
        if(fits(p.x,p.y,10,10,3)){
          const dot=placeMarker(pin,'<span></span>','map-dot',14,14,areaName(area,zh)+' · '+txt,()=>select(area),
            ()=>highlight(area,true),()=>highlight(null,true))
          dot.dataset.suburb=area
        }
        continue
      }
      const pos=(x===p.x&&y===p.y)?pin:base.containerPointToLatLng([x,y])
      const caption=display?`<small>${esc(areaDisplay)}</small>`:''
      const alt=`${areaName(area,zh)} · ${nOptions(rows.length)} · ${t('Median','中位数')} ${money(value)}`
      const node=placeMarker(pos,`<span>${txt}</span>${caption}`,'rent-pin'+(special?' selected':'')+(area===hover?' active':''),width,28,alt,()=>select(area),
        ()=>highlight(area,true),()=>highlight(null,true))
      node.dataset.suburb=area
    }
    const ghost={...geo.context}
    for (const name of Object.keys(geo.areas)){
      if(!buckets[name])ghost[name]=geo.areas[name].xy
    }
    for(const name of [...new Set([...contextPlaces,...byName,...Object.keys(ghost)])]){
      if(!ghost[name]||buckets[name])continue
      const p=base.latLngToContainerPoint(ll(ghost[name]))
      const width=Math.max(48,name.length*6+5)
      if(!fits(p.x,p.y,width,18,z<-3.8?13:6))continue
      placeMarker(ll(ghost[name]),esc(name),'carto-label',width,18,name)
    }
  }
  function highlight(area,fromPin=false){
    hover=area
    spotlight.clearLayers()
    if(area&&geo.areas[area]&&!selection.includes(area))poly(area).addTo(spotlight)
    el.querySelectorAll('[data-suburb]').forEach(node=>node.classList.toggle('active',node.dataset.suburb===area))
    if(fromPin){
      const bar=document.getElementById('mapPeek')
      if(!bar)return
      bar.hidden=!area
      if(area){
        const a=plan.find(row=>row.area===area)
        if(a)bar.innerHTML=`<strong>${esc(areaName(area,zh))}</strong><span>${nOptions(a.rows.length)} · ${money(a.value)} ${t('median','中位数')}</span>`
      }
    }
  }
  function controls(){
    const btn=(key,ic,alt)=>`<button class="mapTool" data-map="${key}" title="${alt}" aria-label="${alt}">${icon(ic,18)}</button>`
    const container=document.getElementById('mapTools')
    container.innerHTML=`<div class="map-mode"><button data-map="toggle" title="${t('Switch map metric','切换地图指标')}">${mode==='price'?t('Median rent','周租中位数'):t('Listings','广告数')} ${icon('chevron-down',15)}</button><div id="metrics" hidden><button data-map="price">${t('Median rent','周租中位数')}</button><button data-map="count">${t('Listings','广告数')}</button></div></div>
      <div class="map-controls">${btn('expand',view==='map'?'minimize-2':'maximize-2',view==='map'?t('Exit large map','退出大地图'):t('Expand map','放大地图'))}
        <div>${btn('in','plus',t('Zoom in','放大'))}${btn('out','minus',t('Zoom out','缩小'))}</div>
        ${btn('home','locate-fixed',t('Reset map','地图复位'))}</div><div id="mapPeek" hidden></div>`
    if(view==='map'){
      const summary=selection.length===1?esc(areaName(selection[0],zh))+' · ':''
      container.insertAdjacentHTML('beforeend',`<button class="map-results" data-map="results">${icon('list',17)}${summary}${t('View ','查看 ')}${nOptions(shownCount)}</button>`)
    }
    const key=document.getElementById('mapKey')
    const note=mode==='count'?t('Listings by suburb','按街区统计的广告数'):
      state.mode==='split'?t('Estimated share by suburb','按区估算的人均价'):t('Suburb medians · AUD/wk','街区中位数 · 澳元/周')
    key.innerHTML=`<button data-map="about">${icon('info',13)} ${note}</button><div><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · <a href="https://www.abs.gov.au/statistics/statistical-geography/australian-statistical-geography-standard-asgs" target="_blank" rel="noreferrer">ABS</a></div>`
    el.setAttribute('aria-label',t('Interactive suburb map. Select a marker to filter.','街区地图。点击标记可筛选。'))
  }
  function update(rows,f,display,reset=false){
    const old=state?.area
    state=f;view=display;selection=f.suburbs;shownCount=rows.length
    buckets={}
    for(const r of rows)(buckets[r.area]??=[]).push(r)
    plan=Object.entries(buckets).map(([area,rs])=>{
      let rank=byName.indexOf(area)
      const value=median(rs.map(r=>price(r,state)))
      return {area,rows:rs,pin:ll(getPlace(area).xy),value,
        order:selection.includes(area)?-500:rank<0?1000-rs.length:rank}
    }).sort((a,b)=>a.order-b.order)
    hover=null;spotlight.clearLayers()
    controls()
    boundaries.clearLayers()
    selection.forEach(n=>poly(n,true).addTo(boundaries))
    base.invalidateSize({animate:false,pan:true})
    frame()
    if(starting||reset||old!==state.area)home()
    const target=selection.length===1?selection[0]:plan.length===1?plan[0].area:null
    if(target&&!base.getBounds().pad(-0.16).contains(ll(getPlace(target).xy))){
      base.panTo(ll(getPlace(target).xy),{animate:false})
    }
    layout()
  }
  panel.addEventListener('click',e=>{
    const act=e.target.closest('[data-map]')?.dataset.map
    const box=document.getElementById('metrics')
    if(act==='toggle'){box.hidden=!box.hidden;return}
    if(box)box.hidden=true
    if(act==='price'||act==='count'){mode=act;controls();layout()}
    if(act==='in')base.zoomIn()
    if(act==='out')base.zoomOut()
    if(act==='home')home()
    if(act==='about')info()
    if(act==='results')changeView('list')
    if(act==='expand')changeView(view==='map'?'split':'map')
  })
  base.on('moveend resize zoomend',layout)
  new ResizeObserver(()=>{
    if(!el.clientWidth||!state)return
    base.invalidateSize({animate:false,pan:true});frame();layout()
  }).observe(el)
  return {update,highlight,home}
}
