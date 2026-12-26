"""Build a minimal, non-personal Sydney rental snapshot from checked notes."""

import argparse
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

BASE = Path(__file__).resolve().parents[1]
DATA = BASE / '.work'
OUT = BASE / 'docs' / 'data'
AREAS = json.loads((BASE/'docs/assets/districts.json').read_text())['areas']
AU = ZoneInfo('Australia/Sydney')
SNAPSHOT_DAY = '2026-12-26'
URL = re.compile(r'https://flatmates\.com\.au/(share-house|whole-property|studio|1-bed|student-accommodation|granny-flat|homestay)-sydney(?:-[a-z-]+)?-\d{4}-(P\d+)$')
TYPES = {'Share House':'house', 'Flatshare':'flat', 'Student Accommodation':'student',
         'Homestay':'homestay','Whole Property':'entire', 'Studio':'studio', '1 Bed':'onebed', 'Granny Flat':'granny'}
ENTIRE = {'entire','studio','onebed','granny'}
BILLS = {'Electricity':'power', 'Water':'water','Gas':'gas','Internet':'internet','Home essentials':'basics'}
PARKING = {'Off-street parking':'off','On-street parking':'on','No parking':'none'}
CONTACT = {'Anyone (including couples)':'couples','Anyone except couples':'single','Couples only':'pair',
           'Men only':'men','Women only':'women','Students only':'students'}
FURN = {'Furnished':'yes','Unfurnished':'no','Flexible with furnishings':'flex'}
BATH = {'Own bathroom':'own','Shared bathroom':'shared','Ensuite bathroom':'ensuite','Private bathroom':'own'}
FEATURES = {'Air conditioner':'ac','Air conditioning':'ac','Desk':'desk','Door lock':'lock','Balcony':'balcony',
            'Kitchenette':'kitchen','Wardrobe':'wardrobe','TV':'tv','Heater':'heater','Ceiling fan':'fan',
            'Lift':'lift','Step-free home':'stepFree','Level access to home':'level','Wheelchair accessible':'wheelchair',
            'Students':'students','Pets':'pets','Backpackers':'backpackers','Children':'children',
            'Single bed':'singleBed','King single bed':'kingSingle','Double bed':'doubleBed',
            'Queen bed':'queen','King bed':'king','Bunk bed':'bunk'}
STAY_NAMES = {'day':'d','week':'w','month':'m','year':'y'}

def age_days(label):
    if label=='live': return -1
    if label=='today' or re.match(r'^(?:an?|\d+) (?:hours?|minutes?) ago$',label): return 0
    if label=='yesterday': return 1
    m = re.fullmatch(r'(\d+) days? ago',label)
    if m: return int(m[1])
    return 999

def parse_date(text):
    if text=='now': return 'now'
    if not text: return None
    for fmt in ('%d %B %Y','%d %b %Y','%Y-%m-%d'):
        try:
            day=datetime.strptime(text,fmt).date().isoformat()
            return 'now' if day<=SNAPSHOT_DAY else day
        except ValueError: pass
    raise ValueError(text)

def stay(value):
    """Return the published limits and the evidence for a 12-month term."""
    if not value: return {'term':'unknown'}
    if value.lower().startswith('flexible'): return {'term':'flex'}
    mode = 'min' if value.startswith('Minimum') else 'max' if value.startswith('Maximum') else 'fixed'
    value = re.sub(r'^(?:Maximum|Minimum)\s+|\s+stay$','',value,flags=re.I)
    parts = re.split(r'\s*[–—-]\s*',value)
    def amount(x,unit=None):
        m=re.fullmatch(r'(\d+)(?:\s+(day|week|month|year)s?)?',x)
        if not m: raise ValueError(f'Unexpected lease length {x}')
        u=STAY_NAMES[m[2]] if m[2] else unit
        if not u:raise ValueError(x)
        return str(int(m[1]))+u
    def reaches_year(x):return int(x[:-1])>={'w':52,'m':12,'y':1,'d':365}[x[-1]]
    hi=amount(parts[-1]) if mode!='min' else None
    lo=amount(parts[0], hi[-1] if hi else None) if mode!='max' else None
    if hi:
        status='year' if reaches_year(hi) else 'short'
    elif reaches_year(lo): status='year'
    else:status='min'
    return clean({'term':status,'min':lo,'max':hi})

def clean(d):
    return {k:v for k,v in d.items() if v is not None and v!=[] and v!='' and v!={}}

def first(labels,choices):
    return next((choices[k] for k in labels if k in choices),None)

def bill_fields(labels,summary=False):
    if 'Some bills included in rent' in labels:return {'bills':'some'}
    value=next((x for x in labels if x.startswith('Bills ')), '')
    if value.startswith('Bills not included'):return {'bills':'extra'}
    if not value.startswith('Bills included'):
        return {'bills':'listed' if summary else 'unknown'}
    items=[key for name,key in BILLS.items() if name in value]
    return clean({'bills':'core' if {'power','water','gas','internet'}<=set(items) else 'some' if items else 'listed','inc':items})

def load_sources(directory=DATA):
    # Only a suburb's own results are eligible. Last-page recommendations are omitted.
    primary=defaultdict(dict)
    for f in sorted((directory/'lists').glob('*.json')):
        doc=json.loads(f.read_text())
        for p in doc['rows']:
            p.update(at=doc['at'],date='live')
            primary[p['url'].split('?')[0]][p['url']]=p
    fallback=defaultdict(dict)
    for f in sorted((directory/'links').glob('*.json')):
        p=json.loads(f.read_text())
        if age_days(p.get('date',''))>7:continue
        p['at']=datetime.fromtimestamp(f.stat().st_mtime,timezone.utc).isoformat()
        fallback[p['url'].split('?')[0]][p['url']]=p
    # A paginated search may change part way through the survey. Reconciled
    # notes contain the first page's reported total and the observed cards
    # matched by source URL across same-day page reads for that suburb.
    for f in sorted((directory/'reconciled').glob('*.json')):
        batch=json.loads(f.read_text())
        ref=batch['source']
        target={}
        assert batch['date']=='today'
        assert len(batch['cards'])==batch['total']
        for i in range(0,batch['total'],12):
            url=ref+(f'?page={i//12+1}' if i else '')
            block=batch['cards'][i:i+12]
            target[url]={'url':url,'heading':batch['heading'],'at':batch['at'],
                         'date':batch['date'],'items':block,'total':batch['total']}
        primary.pop(ref,None)
        fallback[ref]=target
    targets={}
    for f in sorted(directory.glob('areas*.json')):
        for rec in json.loads(f.read_text()):
            targets[rec['heading'].split(',')[0]]=rec['url']
    assert set(targets)==set(AREAS), set(AREAS)^set(targets)
    details=defaultdict(list)
    for folder in ['facts','revisit','details']:
        for f in sorted((directory/folder).glob('*.json')):
            data=json.loads(f.read_text())
            for fact in (data if isinstance(data,list) else data['rows']):
                if fact.get('url') and fact.get('rooms'):
                    if '/whole-property-' in fact['url'] and all(r==fact['rooms'][0] for r in fact['rooms']):
                        fact['rooms']=fact['rooms'][:1]
                    details[fact['url']].append(fact)
    return primary,fallback,targets,details

def annotations(directory):
    """Keep only same-day observations of the public description."""
    results={}
    for f in sorted((directory/'about').glob('*.json')):
        for note in json.loads(f.read_text()):
            if not note.get('error') and note.get('age') in ('today','live'):
                results[note['url']]=note
    return results

def availability(directory):
    """A listing can retain its price and photos after it closes."""
    checks={}
    for path in sorted((directory/'status').glob('*.json')):
        for note in json.loads(path.read_text()):
            if note.get('date') not in ('today','live'):continue
            if note.get('state')=='closed':
                checks[note['url']]='closed'
            elif note.get('state')=='read':
                checks.setdefault(note['url'],'read')
    return checks

def info(card):
    url,title,town,quote,*rest=card
    match=URL.fullmatch(url)
    if not match:raise ValueError(url)
    one=re.fullmatch(r'(\d+) Rooms? in (.*)',title,re.I)
    n=int(one[1]) if one else 1
    typ=one[2] if one else title.removesuffix(' for rent')
    t=TYPES[typ]
    prices=[int(x) for x in re.findall(r'\d+',quote.replace(',',''))]
    date=next((p.removeprefix('Available ') for p in rest if p.startswith('Available ')),None)
    nums=[int(p) for p in rest if p.isdigit()]
    if len(nums)!=3:raise ValueError(card)
    return {'id':match[2],'url':url,'area':town.split(',')[0],'kind':t,'count':n,'beds':nums[0],
            'baths':nums[1],'occupants':nums[2],'low':min(prices),'high':max(prices),
            'inc':'inc. bills' in rest,'available':parse_date(date),'early':'Early bird' in rest}

def issues(ad,fact):
    if not fact or not fact.get('rooms'):return ['no-detail']
    defects=[]
    if age_days(fact.get('day',''))>7: defects.append('old')
    rooms=fact['rooms']
    if len(rooms)!=ad['count']:defects.append('count')
    rents=[r['p'] for r in rooms]
    if min(rents)!=ad['low'] or max(rents)!=ad['high']:defects.append('price')
    if any(not r.get('dur') or not r.get('av') for r in rooms):defects.append('term')
    if ad['available'] and not any(parse_date(r.get('av'))==ad['available'] for r in rooms):defects.append('date')
    if ad['kind'] not in ENTIRE and any(not set(r['labels'])&{'Private room','Shared room'} for r in rooms):defects.append('type')
    if any(not any(l.startswith(('Bills ','Some bills ')) for l in r['labels']) for r in rooms):defects.append('bills')
    if len(rooms)==1 and ad['inc']!=any(l.startswith('Bills included') for l in rooms[0]['labels']):defects.append('bills-diff')
    return defects

def best(ad,facts):
    def ranking(f):
        defects=issues(ad,f)
        major=bool(set(defects)&{'old','count','price','term','date','type'})
        return (f.get('day')!='live',major,len(defects),age_days(f.get('day','')),-sum(len(r['labels']) for r in f['rooms']))
    return min(facts,key=ranking) if facts else None

def make_offers(ad,fact,overrides,note=None):
    note=note or {}
    whole=ad['kind'] in ENTIRE
    defects=issues(ad,fact)
    conflict=set(defects)&{'no-detail','old','count','price','term','type'}
    if conflict:
        return [clean({'p':ad['low'],'to':ad['high'] if ad['high']>ad['low'] else None,
                       'basis':'home' if whole else 'roomCheck','room':'whole' if whole else 'unknown',
                       'av':ad['available'],'term':'unknown','bills':'listed' if ad['inc'] else 'unknown'})]
    offers=[]
    for i,row in enumerate(fact['rooms'],1):
        labels=row['labels']
        section=overrides.get(str(i),{})
        occ=first(labels,CONTACT)
        room='whole' if whole else 'shared' if 'Shared room' in labels else 'private' if 'Private room' in labels else 'unknown'
        basis={'whole':'home','private':'room','shared':'sharedCheck','unknown':'roomCheck'}[room]
        per=row['p'] in note.get('per',[]) or row['p'] in fact.get('clues',[])
        pair=row['p'] in note.get('pair',[])
        total=row['p'] in note.get('total',[])
        if room=='shared' and per and not (pair or total):basis='person'
        if not whole and pair and not per:basis='roomCheck'
        if occ=='pair' and not whole:basis='pair'
        if section.get('room'):
            room=section['room']
            basis={'whole':'home','unknown':'roomCheck','private':'room','shared':'sharedCheck'}[room]
        if section.get('basis'):basis=section['basis']
        av=ad['available'] if 'date' in defects and len(fact['rooms'])==1 else parse_date(row['av'])
        add=clean({'p':row['p'],'bond':row['b'],'room':room,'basis':basis,
                   'av':av,'bath':first(labels,BATH),'furn':first(labels,FURN) or FURN.get(fact.get('homeFurnish')) or (note.get('furn') if whole else None),
                   'accept':occ,'features':sorted({FEATURES[x] for x in labels if x in FEATURES}),
                   'fee':section.get('fee'),'feePeriod':section.get('feePeriod'),'feeKind':section.get('feeKind')})
        add.update(stay(row['dur']))
        if section.get('room'):
            add['fromDescription']=1
            if room=='whole':add.pop('bath',None)
        for key in ('kind','beds','baths','rates','feeNote','feeEstimate','yearNote','deposit','charges','personQuote','to'):
            if section.get(key) is not None:add[key]=section[key]
        if section.get('yearNote'):
            add['statedTerm']=add['term']
            add['term']='year'
        if section.get('leaseCheck'):
            add['statedTerm']=add['term']
            add['term']='verify'
        if 'bills-diff' in defects: add.update(bill_fields([],ad['inc']))
        else:add.update(bill_fields(labels,ad['inc'] and ad['count']==1))
        if section.get('bills'):
            add['bills']=section['bills']
            add.pop('inc',None)
        offers.append(add)
    return offers

def generate(src=DATA,out=OUT,strict=False):
    primary,fallback,targets,details=load_sources(src)
    notes=annotations(src)
    states=availability(src)
    extra=defaultdict(list)
    for path in sorted((src/'supplemental').glob('*.json')):
        for item in json.loads(path.read_text()):
            ad=info(item['card'])
            if item['date']!='today' or states.get(ad['url'])!='read':continue
            if issues(ad,best(ad,details.get(ad['url']))):continue
            extra[ad['area']].append(item['card'])
    excluded=[]
    edits=src/'review.json'
    edits=json.loads(edits.read_text()) if edits.exists() else {}
    ads=[]; seen=set(); audit={}; needs={}; stable=Counter(); summary={}; ignored=[]; checked=[]
    for area,ref in targets.items():
        live=bool(primary.get(ref))
        pages=primary.get(ref) or fallback.get(ref) or {}
        expected=None; started=len(ads); missing=set(); found=set(); details_ok=0
        cards=[]
        for url,p in sorted(pages.items(),key=lambda pair:int(pair[0].partition('?page=')[2] or 1)):
            if p['heading'].split(',')[0].removeprefix('Rooms for rent in ')!=area:raise ValueError(p['heading'])
            m=re.search(r'Viewing (\d+)-(\d+) of (\d+) results',p.get('summary',''))
            if url==ref:
                expected=p.get('total',int(m[3]) if m else 0)
            num=int(url.partition('?page=')[2] or 1)
            if expected is not None and num>max(1,(expected+11)//12):continue
            if not m and 'total' not in p and p['items']:raise ValueError(url)
            if m and len(p['items'])!=int(m[2])-int(m[1])+1:missing.add(num)
            found.add(num)
            checked.append(p['at'])
            cards.extend((raw,p['date'],False) for raw in p['items'])
        cards.extend((raw,'today',True) for raw in extra[area])
        for raw,source_day,supplement in cards:
            ad=info(raw)
            if states.get(ad['url'])=='closed':
                excluded.append(ad['url'])
                continue
            if ad['area']!=area:ignored.append((area,ad['area'],ad['id']));continue
            if ad['id'] in seen:continue
            if ad['id'] in edits and edits[ad['id']].get('exclude'):continue
            seen.add(ad['id'])
            fact=best(ad,details.get(ad['url']))
            defects=issues(ad,fact)
            age=age_days(fact['day']) if fact else None
            valid=not set(defects)&{'no-detail','old','count','price','type','term'}
            override=edits.get(ad['id'],{})
            note=notes.get(ad['url'],{})
            if not defects:details_ok+=1
            else:needs[ad['url']]=defects
            props=[]; hints=[]; park=None
            if valid:
                props=sorted(set(FEATURES[x] for x in fact.get('accept',[])+fact.get('amenities',[]) if x in FEATURES))
                park=PARKING.get(fact.get('parking'))
                hints=[h for h in fact.get('hints',[]) if h in ('extra','cap','partition','student','sublet')]
            markers={'fee':'extra','cap':'cap','layout':'partition','student':'student','limited':'dates'}
            hints.extend(markers[k] for k in note.get('hints',[]) if k in markers)
            if note.get('weekly'):hints.append('extra')
            hints=override.get('hints',sorted(set(hints)))
            rooms=make_offers(ad,fact,override,note)
            record=clean({**{k:ad[k] for k in ['id','url','area','kind','count','beds','baths','occupants']},
                   'early':1 if ad['early'] else None,'listed':age_days(source_day),'supplement':1 if supplement else None,
                   'screened':1 if states.get(ad['url'])=='read' else None,'detail':age if valid else None,
                   'parking':park,'tags':props,'flags':hints,'rooms':rooms,
                   'check':('mismatch' if set(defects)&{'date','price','count','bills-diff'} else 'card') if defects else None})
            ads.append(record)
            stable['direct' if source_day=='live' else 'indexed']+=1
            stable['complete' if not defects else 'check']+=1
        if expected is not None:
            missing|=set(range(1,max(1,(expected+11)//12)+1))-found
        count=len(ads)-started
        occurrences=Counter(info(c[0])['id'] for c in cards if not c[2])
        repeats=sum(v-1 for v in occurrences.values() if v>1)
        # The first and final pages can advertise different totals.
        # Keep that shortfall visible, separate from repeated listing IDs.
        offset=expected-sum(occurrences.values()) if expected is not None and not missing else 0
        removed=len({c[0][0] for c in cards if states.get(c[0][0])=='closed'})
        summary[area]={'source':ref,'count':count,'total':expected,'pages':len(found),'live':live,
                       'missing':sorted(missing),'detailed':details_ok,'repeats':repeats,'removed':removed,'offset':offset,
                       'recovered':sum(v.get('supplement',0) for v in ads[started:])}
        if expected!=count or missing:audit[area]=[count,expected,sorted(missing)]
    (src/'reports').mkdir(exist_ok=True)
    (src/'reports'/'incomplete.json').write_text(json.dumps(needs,indent=1))
    (src/'reports'/'closed.json').write_text(json.dumps(sorted(set(excluded)),indent=1))
    (src/'reports'/'coverage.json').write_text(json.dumps(audit,indent=1))
    (src/'reports'/'ignored.json').write_text(json.dumps(ignored,indent=1))
    snap={'version':1,'day':SNAPSHOT_DAY,'excluded':len(set(excluded)),'from':min(checked) if checked else None,'through':max(checked) if checked else None,
          'compiled':datetime.now(AU).isoformat(timespec='minutes'),'areas':dict(sorted(summary.items())),'ads':ads}
    out.mkdir(parents=True,exist_ok=True)
    target=out/'snapshot.json'
    render=json.dumps(snap,ensure_ascii=False,separators=(',',':'))+'\n'
    if strict:
        assert not ignored,ignored
        assert not needs,needs
        assert all(a['total']==a['count']+a['removed']+a['repeats']-a['recovered']+a['offset'] and
                   not a['missing'] for a in summary.values()),audit
        assert all(a['listed']<=0 and a['detail']<=0 and a.get('screened') for a in ads)
    target.with_suffix('.tmp').write_text(render)
    target.with_suffix('.tmp').replace(target)
    print(f'{len(ads)} unique listings. {sum(len(a["rooms"]) for a in ads)} result rows. {len(audit)} areas pending reconciliation.')
    print(stable,Counter(x for v in needs.values() for x in v),'ignored',len(ignored))
    print('Areas checked',sum(a['pages']>0 for a in summary.values()),'of',len(AREAS),'|',len(render),'bytes')
    return snap

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--strict',action='store_true')
    parser.add_argument('--source',type=Path,default=DATA)
    parser.add_argument('--out',type=Path,default=OUT)
    args=parser.parse_args()
    generate(args.source,args.out,args.strict)
