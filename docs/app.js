import {icon as I} from './icons.js'
import {t,zh,setLang,money,dateText,nOptions,nListings} from './labels.js'
import {filters,fresh,flatten,filterRows,ordered,filterParams,readFilters,uniqueAds,countChanges,splitEstimate} from './model.js'
import {esc,button,header,hero,filterBar,toolbar,chips,card,pager,empty,footer} from './ui.js'
import {makeMap} from './map.js'
import {startFilters} from './filters.js'
import {optionDialog,aboutDialog,compareDialog,csv} from './details.js'

const $=id=>document.getElementById(id)
const panel=$('panel')
const small=matchMedia('(max-width: 950px)')
const prefix='harbourlist.v1.'
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key)
function get(key,def){
  try{return JSON.parse(localStorage.getItem(prefix+key))??def}catch{return def}
}
function put(key,value){
  try{localStorage.setItem(prefix+key,JSON.stringify(value));return true}catch{return false}
}
let msgTimer
function toast(message){
 const el=$('toast')
 if(panel.open)panel.append(el);else document.body.append(el)
 el.textContent=message
 el.classList.add('show')
 clearTimeout(msgTimer)
 msgTimer=setTimeout(()=>el.classList.remove('show'),2700)
}
const pageSize=24
let snapshot,geo,all,day,lookup,rows=[],currentPage=1,f=fresh(),layout='split',view='explore',map,
    opened='',currentRow,positionDialog,trigger,searchTimer,heldId
let exploreState=null
let saved=new Set(),comp=new Set(),notes={},noMap=false

const maxPage=()=>Math.max(1,Math.ceil(rows.length/pageSize))
const universe=()=>view==='saved'?all.filter(r=>saved.has(r.id)):all
const compareRows=()=>[...comp].map(x=>lookup.get(x)).filter(Boolean)
function setLabels(){
 document.documentElement.lang=zh?'zh-Hans':'en-AU'
 document.title=t('Harbourlist — Sydney rentals near the CBD & UNSW','Harbourlist — 悉尼 CBD 及 UNSW 周边租房')
 $('skip').textContent=t('Skip to results','跳到结果')
 $('results').setAttribute('aria-label',t('Rental results','房源筛选结果'))
 $('mapPanel').setAttribute('aria-label',t('Suburb map','街区地图'))
}
function parseURL(){
 let p=new URLSearchParams(location.search)
 f=readFilters(p,geo.areas)
 layout=['list','map','split'].includes(p.get('layout'))?p.get('layout'):(small.matches?'list':'split')
 if(small.matches&&layout==='split')layout='list'
 setLang(p.get('lang')?p.get('lang')==='zh':get('lang','en')==='zh')
 view=p.get('view')==='saved'?'saved':'explore'
 currentPage=Math.max(1,Number.parseInt(p.get('page'),10)||1)
 heldId=lookup.has(p.get('option'))?p.get('option'):null
 setLabels()
}
function buildURL(shared=false,rowId=null){
 const url=new URL(location.href)
 const p=rowId&&shared?new URLSearchParams():filterParams(f)
 if(zh)p.set('lang','zh')
 if(!shared&&view==='saved')p.set('view','saved')
 if(!shared&&currentPage>1)p.set('page',String(currentPage))
 if(layout!==(small.matches?'list':'split')&&!shared)p.set('layout',layout)
 if(rowId)p.set('option',rowId)
 url.search=p.toString();url.hash=''
 return url
}
function sync(){
 const u=buildURL(false,opened==='detail'?currentRow?.id:null)
 if(u.href!==location.href)history.replaceState(null,'',u.href)
}
function top(){
 $('header').innerHTML=header(view,saved.size,comp.size)
 $('hero').innerHTML=hero(f,snapshot,view,day)
 $('footer').innerHTML=footer(day)
}
function compareBar(){
 const bar=$('compareBar')
 bar.hidden=comp.size===0
 document.body.classList.toggle('comparing',!!comp.size)
 if(comp.size===0){bar.innerHTML='';return}
 bar.innerHTML=`<div class="compare-float"><button class="clear-cmp" data-do="clearCompare" aria-label="${t('Clear comparison','清空对比')}">${I('x',17)}</button>
 <div>${t(`${comp.size} / 4 selected`,`已选 ${comp.size} / 4`)}</div><button data-do="compare">${I('columns-2',17)} ${t('Compare','对比')} ${I('arrow-right',16)}</button></div>`
}
function renderFilters(){
 $('filters').innerHTML=filterBar(f)
}
function displayCards(){
 const result=$('results')
 if(rows.length===0){
    result.innerHTML=empty(view,saved,countChanges(f));return
 }
 const cards=rows.slice((currentPage-1)*pageSize,currentPage*pageSize)
 const notice=f.mode==='split'?`<div class="mode-note">${I('info',17)}${t(`Estimates divide the entire rent between ${f.people} people. Confirm permitted occupancy.`,`整套租金由 ${f.people} 人平摊估算，请确认允许的入住人数。`)}</div>`:''
 result.innerHTML=notice+cards.map(r=>card(r,f,saved,comp)).join('')+pager(currentPage,maxPage())
}
function renderMap(reset=false){
 const show=layout!=='list'&&!noMap
 $('mapPanel').hidden=!show
 if(!show)return
 try{
   map??=makeMap(geo,{select:toggleArea,changeView:setLayout,fitArea:setArea,info:showAbout})
   map.update(rows,f,layout,reset)
 }catch(err){
   console.error(err);noMap=true;layout='list';$('workspace').className='list';$('mapPanel').hidden=true
   $('toolbar').innerHTML=toolbar(rows,f,layout,view)
   toast(t('Map unavailable. The rental list is still available.','地图暂不可用，仍然可以浏览列表。'))
 }
}
function render({search=false,resetMap=false}={}){
 if(!search){top();renderFilters()}
 rows=ordered(filterRows(universe(),f),f)
 currentPage=Math.max(1,Math.min(currentPage,maxPage()))
 $('chips').innerHTML=chips(f,saved,view)
 $('toolbar').innerHTML=toolbar(rows,f,layout,view)
 $('workspace').className=layout
 $('announcement').textContent=nOptions(rows.length)
 displayCards()
 renderMap(resetMap)
 compareBar()
 sync()
}
function resultsTop(force=false){
 const dif=$('filters').offsetTop
 if(force||window.scrollY>dif-2){
   const y=$('chips').getBoundingClientRect().top+window.scrollY-$('filters').offsetHeight
   window.scrollTo({top:Math.max(0,y),behavior:'instant'})
 }
}
function change(next,resetMap=false){
 clearTimeout(searchTimer)
 f=next;currentPage=1
 const scrolled=window.scrollY>$('header').offsetHeight+$('hero').offsetHeight
 render({resetMap})
 if(scrolled)resultsTop(true)
}
function setArea(value){
 change({...f,area:value,suburbs:[],q:'',cbd:'',unsw:''},true)
}
function toggleArea(name){
 if(!own(geo.areas,name))return
 let was=f.suburbs.includes(name)
 change({...f,suburbs:was?f.suburbs.filter(a=>a!==name):[name]})
}
function setLayout(value){
 if(value==='split'&&small.matches)value='list'
 if(layout===value)return
 if(noMap&&value!=='list')noMap=false
 layout=value
 const oldTop=window.scrollY>$('header').offsetHeight+$('hero').offsetHeight
 render({resetMap:true})
 if(oldTop||value==='map')resultsTop(true)
}
function closeDialog(){
 if($('toast'))document.body.append($('toast'))
 if(panel.open)panel.close()
 panel.innerHTML=''
 panel.className=''
 panel.removeAttribute('style')
 opened='';currentRow=null;positionDialog=null
 document.documentElement.classList.remove('modal')
 sync()
}
function showPanel(name,markup,cl,from=null){
 if($('toast'))document.body.append($('toast'))
 if(!panel.open)trigger=from||document.activeElement
 opened=name
 panel.className=cl;panel.removeAttribute('style')
 panel.setAttribute('aria-labelledby','dialogTitle')
 panel.innerHTML=markup
 if(!panel.open)panel.showModal()
 document.documentElement.classList.add('modal')
 const content=panel.querySelector('.dialog-content')
 if(content)content.scrollTop=0
 panel.querySelector('[data-do="close"]')?.focus({preventScroll:true})
 sync()
}
function showAbout(){showPanel('about',aboutDialog(snapshot,day),'info-dialog')}
function showDetail(id){
 const r=lookup.get(id)
 if(!r)return
 currentRow=r
 showPanel('detail',optionDialog(r,f,saved,comp,notes,lookup),'detail-dialog')
}
function showCompare(){
 showPanel('compare',compareDialog(compareRows(),f),'compare-dialog')
}
function showFilters(key,buttonEl){
 trigger=buttonEl;opened='filters'
 panel.removeAttribute('style')
 positionDialog=startFilters({panel,key,filters:f,snapshot,universe:universe(),close:closeDialog,apply:change,trigger})
 if(!panel.open)panel.showModal()
 document.documentElement.classList.add('modal')
 positionDialog()
}
function storageProblem(){
 toast(t('Browser storage is off. These changes only last for this visit.','本地存储被禁用，所做修改仅在本次浏览中保留。'))
}
function toggle(set,id,key){
 if(!lookup.has(id))return
 if(set.has(id))set.delete(id)
 else set.add(id)
 if(!put(key,[...set]))storageProblem()
}
function updateActions(id){
 $('header').innerHTML=header(view,saved.size,comp.size)
 for(const el of document.querySelectorAll(`[data-do="save"][data-id="${id}"]`)){
    const on=saved.has(id)
    el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))
    el.title=t(on?'Remove from saved':'Save option',on?'取消收藏':'收藏选项')
    el.setAttribute('aria-label',el.title+' · '+lookup.get(id).area+' '+money(lookup.get(id).p))
 }
 for(const el of document.querySelectorAll(`[data-do="toggleCompare"][data-id="${id}"]`)){
    const on=comp.has(id)
    el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))
    el.innerHTML=I(on?'check-square':'square',16)+(on?t('Selected','已选'):t('Compare','对比'))
 }
 compareBar()
}
function performExport(){
 if(!rows.length){toast(t('No results to export.','没有可以导出的结果。'));return}
 const file=new Blob([csv(rows,f,day)],{type:'text/csv;charset=utf-8;'})
 const anchor=document.createElement('a')
 anchor.download=`sydney-rentals-${day}.csv`;anchor.href=URL.createObjectURL(file)
 document.body.append(anchor);anchor.click();anchor.remove()
 setTimeout(()=>URL.revokeObjectURL(anchor.href),30000)
 toast(t(`Exported ${nOptions(rows.length)}.`,`已导出 ${nOptions(rows.length)}。`))
}
async function copyURL(id=null){
 const url=buildURL(true,id).href
 try{
  await navigator.clipboard.writeText(url)
  toast(id?t('Option link copied.','已复制选项链接。'):view==='saved'?t('Filters copied. Saved items stay private.','已复制筛选链接，私人收藏不会分享。'):t('Search link copied.','已复制搜索链接。'))
 }catch{
   const el=document.createElement('textarea');el.value=url;el.className='clip-fallback'
   ;(panel.open?panel:document.body).append(el);el.select()
   const ok=document.execCommand('copy');el.remove()
   if(!ok)window.prompt(t('Copy link','复制链接'),url)
   else toast(t('Link copied.','已复制。'))
 }
}
function removeChip(key,value){
 if(!own(filters,key))return
 const next={...f,[key]:Array.isArray(f[key])?f[key].filter(x=>x!==value):filters[key]}
 if(key==='mode')next.people=2
 change(next)
}
document.addEventListener('click',e=>{
 if(!snapshot)return
 const el=e.target.closest('[data-do]')
 const menu=$('toolMenu')
 if(menu&&!e.target.closest('.tools-trigger'))menu.hidden=true
 if(!el){
   if(e.target===panel&&panel.open){
     const rect=panel.getBoundingClientRect()
     if(e.clientX<rect.left||e.clientY<rect.top||e.clientX>rect.right||e.clientY>rect.bottom)closeDialog()
   }
   const row=e.target.closest('article[data-row]')
   if(row&&!e.target.closest('a,button,input,select,textarea')&&!window.getSelection()?.toString())showDetail(row.dataset.row)
   return
 }
 const {do:action,id,val}=el.dataset
 if(e.metaKey||e.ctrlKey){if(el.matches('a'))return}
 e.preventDefault()
 switch(action){
  case 'home':
    exploreState=null;view='explore';change(fresh(),true);window.scrollTo(0,0);break
  case 'explore':case 'saved':
    if(view==='saved'){
      view='explore'
      clearTimeout(searchTimer)
      f=exploreState?.filters||fresh()
      currentPage=exploreState?.page||1
      render({resetMap:true})
      window.scrollTo(0,exploreState?.scroll||0)
      exploreState=null
    }else if(action==='saved'){
      exploreState={filters:structuredClone(f),page:currentPage,scroll:window.scrollY}
      view='saved';change(fresh(),true);window.scrollTo(0,0)
    }else{change(fresh(),true);window.scrollTo(0,0)}
    break
  case 'lang':
    setLang(!zh);put('lang',zh?'zh':'en');setLabels();render();break
  case 'area':setArea(id);break
  case 'solo':change({...f,mode:f.mode==='solo'?'listed':'solo'});break
  case 'clearq':
    change({...f,q:''});$('search').focus({preventScroll:true});break
  case 'chip':removeChip(id,val);break
  case 'reset':change({...fresh(),sort:f.sort},true);break
  case 'view':setLayout(id);break
  case 'save':
    toggle(saved,id,'saved')
    if(view==='saved'&&!saved.has(id))render()
    updateActions(id);break
  case 'close':closeDialog();break
  case 'detail':showDetail(id);break
  case 'about':showAbout();break
  case 'compare':showCompare();break
  case 'toggleCompare':case 'removeCompare':
    if(!comp.has(id)&&comp.size>=4){toast(t('Compare up to four. Remove one to add another.','最多对比四项，请先移除一项。'));break}
    toggle(comp,id,'comp');updateActions(id)
    if(opened==='compare')showCompare()
    break
  case 'clearCompare':{
    const olds=[...comp];comp.clear();put('comp',[])
    olds.forEach(updateActions)
    if(opened==='compare')closeDialog()
    break
  }
  case 'filters':showFilters(id,el);break
  case 'tools':if(menu)menu.hidden=!menu.hidden;break
  case 'export':performExport();break
  case 'share':copyURL();break
  case 'shareRow':copyURL(id);break
  case 'page':
    currentPage=Math.max(1,Math.min(+id,maxPage()))
    displayCards();sync();resultsTop(true);$('main').focus({preventScroll:true});break
 }
})
document.addEventListener('input',e=>{
 const input=e.target
 if(input.id==='search'){
  f={...f,q:input.value};currentPage=1
  input.closest('.query').classList.toggle('has-query',!!f.q)
  clearTimeout(searchTimer)
  searchTimer=setTimeout(()=>{render({search:true});resultsTop()},110)
 }
 if(input.id==='private-note'&&currentRow){
  const id=currentRow.id
  if(input.value.trim())notes[id]=input.value;else delete notes[id]
  $('noteStatus').textContent=put('notes',notes)?t('Saved in this browser only.','已保存在当前浏览器。'):t('Storage unavailable. Copy this note before leaving.','本地保存失败，请先复制笔记。')
 }
})
document.addEventListener('change',e=>{
 if(e.target.id==='sort')change({...f,sort:e.target.value})
 if(e.target.id==='splitter'&&currentRow)$('splitValue').textContent=money(splitEstimate(currentRow,f,Number(e.target.value)))+t(' each/wk',' 每人/周')
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('toolMenu'))$('toolMenu').hidden=true
 if(e.target.id==='search'&&e.key==='Enter'){e.preventDefault();e.target.blur();resultsTop(true)}
 if(e.key==='/'&&!panel.open&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){
    e.preventDefault();$('search')?.focus()
 }
})
panel.addEventListener('cancel',e=>{e.preventDefault();closeDialog()})
function linkCardHover(e){
 const item=e.target.closest('article')
 if(!item||item.contains(e.relatedTarget))return
 if(layout==='split')map?.highlight(['pointerover','focusin'].includes(e.type)?item.dataset.town:null)
}
for(const ev of ['pointerover','pointerout','focusin','focusout'])$('results').addEventListener(ev,linkCardHover)
window.addEventListener('resize',()=>{if(panel.open)positionDialog?.()})
small.addEventListener('change',()=>{if(snapshot)setLayout(small.matches?(layout==='split'?'list':layout):(layout==='list'?'split':layout))})
window.addEventListener('popstate',()=>{if(!snapshot)return
 if(panel.open){
   if($('toast'))document.body.append($('toast'))
   panel.close();opened='';currentRow=null
   document.documentElement.classList.remove('modal')
 }
 parseURL();render();if(heldId)showDetail(heldId)
})
function restoreCollections(){
 const read=key=>{const v=get(key,[]);return Array.isArray(v)?v.filter(id=>lookup.has(id)):[]}
 saved=new Set(read('saved'));comp=new Set(read('comp').slice(0,4))
 const savedNotes=get('notes',{})
 notes=savedNotes&&typeof savedNotes==='object'?savedNotes:{}
}
window.addEventListener('storage',e=>{
 if(snapshot&&e.key?.startsWith(prefix)&&!panel.open){restoreCollections();render()}
})
async function loadJSON(path){
 const resp=await fetch(new URL(path,document.baseURI),{cache:'no-cache'})
 if(!resp.ok)throw Error(resp.status+' '+path)
 return resp.json()
}
async function init(){
 const [s,g]=await Promise.all([loadJSON('data/snapshot.json'),loadJSON('assets/districts.json')])
 snapshot=s;geo=g;snapshot.geo=geo
 day=snapshot.day||snapshot.compiled.slice(0,10)
 all=flatten(snapshot,geo);lookup=new Map(all.map(r=>[r.id,r]))
 restoreCollections();parseURL();render()
 if(heldId)showDetail(heldId)
}
init().catch(err=>{
 console.error(err)
 $('results').innerHTML=`<div class="empty"><h2>Couldn’t open the rental snapshot</h2><p>Check your connection, then reload the page.</p><a class="primary" href="./">Reload</a> <a class="link" href="https://flatmates.com.au/rooms/sydney-2000">Open Flatmates ↗</a></div>`
})
