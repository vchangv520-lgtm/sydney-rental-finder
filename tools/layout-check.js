// With Harbourlist open, use playwright-cli run-code --filename tools/layout-check.js
async page=>{
  const base=page.url().split('?')[0]
  const sizes=[320,350,360,375,390,430,560,600,740,768,800,915,950,960,1024,1100,1180,1245,1280,1360,1440,1600,1920]
  const findings=[]
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  const reports=[]
  for(const lang of ['en','zh']){
    for(const width of sizes){
      const height=width<600?812:width<1200?800:920
      await page.setViewportSize({width,height})
      const q=width%2?'':'&mode=solo&min=250&max=590&sort=available&room=private&area=unsw&term=year&extras=1&bills=core&inc=water,internet'
      await page.goto(base+'?lang='+lang+q)
      await page.locator('#toolbar h2').waitFor()
      await page.evaluate(()=>document.fonts.ready)
      const result=await page.evaluate(()=>{
        const $=q=>document.querySelector(q)
        const problems=[]
        if(document.documentElement.scrollWidth>innerWidth+1)problems.push(['body',document.documentElement.scrollWidth-innerWidth])
        const labels=['.wrap','#filters','#toolbar','.card-grid','.identity','.card-heading','.desc','.fact','.card-links','.card-bottom','.filter-control','.areas','.counter','h1','.nav-btn','.cost','.applied','.pager','.map-mode button']
        for(const el of document.querySelectorAll(labels.join(','))){
          if(!el.offsetWidth)continue
          const r=el.getBoundingClientRect()
          // The selection badges and heart controls use up to 8px of the gutter.
          const allowance=el.matches('.wrap,#toolbar,.card-grid,.filter-control.filtered')?8:2
          if(el.scrollWidth>el.clientWidth+allowance)problems.push([el.className||el.id||el.nodeName,el.scrollWidth-el.clientWidth])
          if(r.left< -1||r.right>innerWidth+1)problems.push([el.className||el.id,'offscreen'])
        }
        const overlap=(a,b)=>{
          let p=$(a).getBoundingClientRect(),q=$(b).getBoundingClientRect()
          if(p.width&&q.width&&p.right>q.left+1&&p.top<q.bottom&&p.bottom>q.top)problems.push([a,b,'overlap'])
        }
        overlap('.brand','header nav')
        overlap('.counter','.toolbar-actions')
        overlap('.query','.weekly')
        overlap('.identity','.cost')
        overlap('.cost','.save')
        const unique=[...new Set(problems.map(x=>JSON.stringify(x)))]
        return {problems:unique.slice(0,5),h:Math.round($('#filters').offsetHeight),r:Math.round($('article').offsetHeight),hero:Math.round($('#hero').offsetHeight)}
      })
      if(result.problems.length)findings.push([lang,width,result.problems])
      if([320,390,800,1024,1360].includes(width))reports.push([lang,width,result.r,result.h,result.hero])
      if([320,390,740,1024,1360].includes(width)){
        for(const sel of ['[data-do=filters][data-id=all]','article [data-do=detail]','.asof']){
          await page.locator(sel).first().click()
          const info=await page.locator('dialog').evaluate(el=>{
            const r=el.getBoundingClientRect()
            const cc=el.querySelector('.dialog-content')
            const b=el.querySelector('.dialog-footer')?.getBoundingClientRect()
            return [r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1,cc.scrollWidth-cc.clientWidth,b?b.bottom>innerHeight+1:false]
          })
          if(info[0]||info[1]>2||info[2])findings.push([lang,width,sel,info])
          await page.keyboard.press('Escape')
        }
      }
    }
  }
  await page.setViewportSize({width:1440,height:970})
  await page.goto(base+'?lang=en')
  return {findings,errors,reports}
}
