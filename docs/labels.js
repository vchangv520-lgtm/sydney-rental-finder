export let zh=false
export const setLang=lang=>{zh=lang}
export const t=(en,cn)=>zh?cn:en
const translations={
  area:{all:['All areas','全部区域'],cbd:['CBD & surrounds','CBD 及周边'],unsw:['Near UNSW','UNSW 附近']},
  mode:{listed:['Advertised rent','挂牌周租'],solo:['One person','单人价格'],split:['Split a home','整租平摊']},
  room:{private:['Private room','独立卧室'],shared:['Shared room','多人同屋'],whole:['Entire place','整套出租'],unknown:['Room type unclear','房间类型待核实']},
  basis:{room:['Per room','按房间'],person:['Per person','按人'],home:['Entire property','按整套'],pair:['Couples only','仅限情侣'],group:['Two occupants','两人合住报价'],sharedCheck:['Bed rate unconfirmed','床位价待核实'],roomCheck:['Rate unconfirmed','计价方式待核实']},
  kind:{flat:['Flatshare','公寓合租'],house:['Share house','多人合租屋'],student:['Student accommodation','学生公寓'],entire:['Whole property','整套住宅'],onebed:['1-bed apartment','一居室'],studio:['Studio','开放式单间'],granny:['Granny flat','独立附属住宅'],homestay:['Homestay','寄宿家庭']},
  term:{year:['12 months or more listed','列出一年或以上租期'],short:['Under 12 months','最长不足一年'],min:['Minimum only','只写最短租期'],flex:['Flexible stay','租期灵活'],verify:['Check duration','租期有待核实'],unknown:['Term not shown','未列明租期']},
  bills:{core:['4 key bills included','水电燃气网络均含'],some:['Some bills included','部分费用已含'],listed:['Included, not itemised','包费，项目未列明'],extra:['Bills extra','不包账单'],unknown:['Bills unclear','账单待核实']},
  inc:{power:['Electricity','电费'],gas:['Gas','燃气费'],water:['Water','水费'],internet:['Internet','网络费'],basics:['Home essentials','日用品']},
  bath:{ensuite:['Ensuite','套内独卫'],own:['Own bathroom','独用卫浴'],shared:['Shared bathroom','共用卫浴'],unknown:['Bathroom unclear','卫浴待核实']},
  furn:{yes:['Furnished','带家具'],no:['Unfurnished','不带家具'],flex:['Furnishing flexible','家具可协商'],unknown:['Furnishing unclear','家具待核实']},
  parking:{off:['Off-street parking','非路边停车'],on:['On-street parking','路边停车'],none:['No parking','无车位'],unknown:['Parking unclear','停车待核实']},
  accept:{single:['No couples','不接受情侣'],couples:['Couples welcome','接受情侣'],pair:['Couples only','只接受情侣'],women:['Women only','仅限女性'],men:['Men only','仅限男性'],students:['Students only','仅限学生'],unknown:['Not specified','未说明']},
  features:{students:['Students welcome','欢迎学生'],pets:['Pets welcome','可养宠物'],ac:['Air conditioning','空调'],desk:['Desk','书桌'],lock:['Room lock','卧室门锁'],balcony:['Balcony','阳台'],kitchen:['Kitchenette','小厨房'],wardrobe:['Wardrobe','衣柜'],heater:['Heating','暖气'],tv:['TV','电视'],fan:['Fan','风扇'],lift:['Lift','电梯'],stepFree:['Step-free home','屋内无台阶'],level:['Level access','平层入口'],wheelchair:['Wheelchair access','轮椅通道'],singleBed:['Single bed','单人床'],kingSingle:['King single','加大单人床'],doubleBed:['Double bed','双人床'],queen:['Queen bed','Queen 床'],king:['King bed','King 床'],bunk:['Bunk bed','上下铺'],children:['Children welcome','欢迎带小孩'],backpackers:['Backpackers welcome','欢迎背包客']},
  charges:{parking:['Optional parking per week','可选车位或停车证每周'],couple:['Couple surcharge per week','情侣入住每周另收'],exit:['End-of-lease cleaning','退租清洁费'],dryer:['Dryer per week','使用烘干机每周'],linen:['Linen per change','每次更换床品'],under6:['Weekly surcharge for stays under 6 months','租期不足六个月时每周另收'],overTwo:['Each person above two per week','超过两人后每人每周另收'],maximum:['Occupancy limit','入住人数上限']},
  flags:{rateCheck:['Check conflicting rent quotes','核对不同的租金报价'],typeCheck:['Verify room type','核对出租类型'],rate:['Check rates by lease length','核对不同租期的价格'],billsCheck:['Conflicting bill information','账单说明有冲突'],dates:['Check end date','确认退租日期'],extra:['Check extra charges','留意额外收费'],cap:['Check usage limits','留意用量上限'],partition:['Check room layout','确认隔断与布局'],sublet:['Check sublet terms','核对转租条件'],student:['Check student eligibility','核对学生身份要求']},
  source:{live:['Seen on live results','实时列表曾查到'],indexed:['From indexed results','来自索引列表'],today:['Details from snapshot day','采集当日详情'],card:['Needs review','待核实']},
  sort:{default:['Default order','默认排序'],low:['Price · low to high','周租从低到高'],high:['Price · high to low','周租从高到低'],available:['Earliest move-in','最早可入住'],bond:['Lowest bond','押金最低'],cbd:['Closest to CBD','离 CBD 最近'],unsw:['Closest to UNSW','离 UNSW 最近'],rooms:['Most bedrooms','卧室最多']},
  group:{price:['Weekly budget','每周预算'],room:['Room type','出租类型'],bills:['Bills','账单'],lease:['Length of stay','租期'],move:['Move-in date','入住日期'],location:['Location','位置'],more:['More filters','更多筛选'],all:['All filters','全部筛选']},
  key:{extras:['Include known weekly fees','计入已核实的额外周费'],area:['Area','区域'],q:['Search','搜索'],suburbs:['Suburbs','街区'],min:['Min rent','最低周租'],max:['Max rent','最高周租'],people:['People','人数'],mode:['Pricing','计价方式'],room:['Room type','出租类型'],basis:['Price basis','报价方式'],kind:['Property type','房源类别'],term:['Can I stay a year?','能否租满一年？'],bills:['Bills included','账单状态'],inc:['Must include','必须包含'],bath:['Bathroom','卫浴'],furn:['Furnishing','家具'],parking:['Parking','停车'],accept:['Advertised preferences','广告列明的入住条件'],features:['Amenities & preferences','设施和其他入住条件'],flags:['Things to check','需确认事项'],source:['Source status','来源状态'],beds:['Bedrooms','卧室数'],bathrooms:['Bathrooms','卫浴数'],bond:['Max bond','押金上限'],move:['Available by','最晚可入住日'],now:['Available now','可立即入住'],cbd:['To Town Hall','到市政厅'],unsw:['To UNSW','到 UNSW'],maxMin:['Minimum stay up to','最短起租上限'],detailed:['Matching details only','仅看详情与列表一致'],regular:['Hide Early Bird listings','隐藏 Early Bird 广告']},
}
export const label=(key,value)=>translations[key]?.[value]?.[zh?1:0]||t('Not specified','未说明')
export const money=n=>n==null?t('Not shown','未列明'):'$'+n.toLocaleString('en-AU',{maximumFractionDigits:2})
export const fmt=n=>n.toLocaleString('en-AU')
export function dateText(day,year=false){
  if(!day)return t('Check date','日期待确认')
  if(day==='now')return t('Available now','可立即入住')
  const d=new Date(day+'T00:00:00Z')
  return new Intl.DateTimeFormat(zh?'zh-CN':'en-AU',{timeZone:'UTC',day:'numeric',month:zh?'numeric':'short',...(year?{year:'numeric'}:{})}).format(d)
}
export function spanText(value,compact=false){
  const n=parseInt(value)
  const unit=value.slice(-1)
  const one=unit==='d'?t('day','天'):unit==='w'?t('week','周'):unit==='m'?t('month','个月'):t('year','年')
  if(zh)return n+' '+one
  const abbr=unit==='m'?'mo':unit==='y'?'yr':unit==='d'?'day':'wk'
  return n+' '+(compact?abbr:one)+(n===1||compact?'':'s')
}
export function stayText(r,short=false){
  const {min:a,max:b}=r
  if(a&&b&&a===b)return spanText(a,short)
  if(a&&b)return (a.slice(-1)===b.slice(-1)?parseInt(a):spanText(a,short))+'–'+spanText(b,short)
  if(a)return t(short?'Min. ':'Minimum ','至少 ')+spanText(a,short)
  if(b)return t(short?'Max. ':'Maximum ','最多 ')+spanText(b,short)
  return label('term',r.statedTerm||r.term)
}
export function yearText(r){
  if(r.term==='year'&&r.yearNote)return t('12 months in ad','正文列出一年租期')
  if(r.term==='year')return r.max==='12m'?t('12 months listed','可住满一年'):t('12+ months listed','可住一年及以上')
  if(r.term==='short')return t('Under 12 months','最长不足一年')
  return t('Confirm 12 months','一年租期待确认')
}
export const perUnit=(r,split=false)=>split?t('Est. per person','估算每人'):label('basis',r.basis)
export function billText(r,short=false){
  if(short&&r.bills==='core')return t('4 bills incl.','含四项账单')
  if(short&&r.bills==='some')return t('Some bills incl.','含部分账单')
  if(short&&r.bills==='listed')return t('Bills incl.*','含账单*')
  return label('bills',r.bills)
}
export const listText=(key,arr)=>arr?.length?arr.map(x=>label(key,x)).join(zh?'、':', '):t('Not listed','未列明')
export const nOptions=n=>t(`${fmt(n)} ${n===1?'option':'options'}`,`${fmt(n)} 个选项`)
export const nListings=n=>t(`${fmt(n)} ${n===1?'listing':'listings'}`,`${fmt(n)} 条广告`)
export const kmText=d=>d.toFixed(1)+t(' km',' 公里')
