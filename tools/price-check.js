// These examples refer to the December 2026 snapshot.
async page=>{
 const base=page.url().split('?')[0]
 const errors=[]
 const results=[]
 page.on('pageerror',e=>errors.push(String(e)))
 const check=(v,m)=>{if(!v)throw Error(m+' · '+page.url())}
 async function open(id,opts='',lang='en'){
   const listing=id.split('-')[0]
   await page.goto(base+'?q='+listing+'&lang='+lang+'&'+opts)
   await page.locator('#toolbar h2').waitFor()
   await page.evaluate(()=>document.fonts.ready)
   check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow')
   return page.locator('article[data-row="'+id+'"]')
 }
 async function detail(row){
   await row.locator('[data-do="detail"]').click()
   const d=page.locator('#panel')
   await d.waitFor()
   check(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Detail overflow')
   return d.innerText()
 }
 await page.setViewportSize({width:390,height:844})
 let row=await open('P1859428-3','term=year&max=350&mode=solo')
 check((await row.locator('.cost strong').textContent())==='$350','Annual price')
 let note=await detail(row)
 check(note.includes('$350')&&note.includes('$380')&&note.includes('Budget price'),'Annual and headline prices')
 results.push('annual')
 row=await open('P1664373-1','mode=solo&max=325')
 check(await row.count()===0,'Upper end of range')
 row=await open('P1664373-1','mode=solo&max=350')
 check((await row.locator('.cost strong').textContent())==='$300–$350','Per-bed price range')
 note=await detail(row)
 check(note.includes('per person'),'Per-bed explanation')
 results.push('range')
 row=await open('P1677407-1','mode=solo&extras=1&max=295')
 check((await row.locator('.cost strong').textContent())==='$295','Admin fee kept separate')
 check((await detail(row)).includes('$55'),'Administration amount')
 row=await open('P2069166-1','mode=solo&extras=1&max=574')
 check(await row.count()===0,'Weekly cost ceiling')
 row=await open('P2069166-1','mode=solo&extras=1&max=575','zh')
 check((await row.locator('.cost strong').textContent())==='$575','Fee included')
 note=await detail(row)
 check(note.includes('$575')&&note.includes('$550')&&note.includes('$25'),'Weekly fee breakdown')
 results.push('fees')
 row=await open('P1532589-1','mode=split&people=5')
 check(await row.count()===0,'Known occupancy limit')
 row=await open('P1532589-1','mode=split&people=4')
 check((await row.locator('.cost strong').textContent())==='$400','Occupancy surcharge')
 await detail(row)
 check(await page.locator('#splitter option').count()===3,'Only 2–4 people permitted')
 await page.locator('#splitter').selectOption('3')
 check((await page.locator('#splitValue').textContent()).includes('$500'),'Split reprice')
 results.push('occupancy')
 row=await open('P2068750-1','term=short,year')
 check(await row.count()===0,'Conflicting lease terms')
 row=await open('P2068750-1','term=verify')
 check(await row.count()===1,'Can find conflicting terms')
 row=await open('P1991155-1','mode=solo')
 check(await row.count()===0,'Two-person quote')
 results.push('uncertainty')
 check(!errors.length,'No errors')
 return {results,errors}
}
