import {h,button,tool,icon,row,stack,between,select,when,today,n,num,pct,empty,grid,panel,svg,tone} from './dom.js'
import {classes,units,money,age} from './financial.js'
import {dec,div,mul,sum,ratio} from '../core/decimal.js'
import {exchange} from '../core/books.js'
import {ring,spark,chart} from './chart.js'
const groups=[
 ['wealth','دارایی',['home','accounts','balance','report']],
 ['wallets','کیف پول',['wallet','activity']],
 ['markets','بازار',['markets','stocks','opportunities','news']],
 ['planning','برنامه‌ریزی',['goals','risk','treasury','bell']],
 ['books','دفتر و حساب',['ledger','budget','loans','sources','settings']]
]
const palette={crypto:0,stock:1,gold:2,coin:2,melt:2,bank:3,cash:4,broker:5,fund:6,nft:7,defi:6,other:7}
const tokenClass={BTC:'gold',ETH:'stock',SOL:'bank',USDT:'crypto',USDC:'cash',GOLD18:'gold',EMAMI:'coin',BNB:'gold',TRX:'broker'}
export const color=(key,i=0)=>'c'+(palette[key]??palette[tokenClass[key]]??i%8)
const artLabel={wealth:'سکه‌های شیشه‌ای',planning:'قطب‌نما',books:'دفتر مالی',markets:'ستون‌های بازار',wallets:'کیف پول',hero:'خورشید طلایی بر فراز کوه‌های فیروزه‌ای',texture:'بافت موجی',empty:'سینی خالی',search:'ذره‌بین'}
export function art(k){
 const img=h('img','art '+k+'Art')
 img.alt=artLabel[k];img.loading='lazy';img.decoding='async'
 img.width=k==='hero'?1800:k==='texture'?880:400
 img.height=k==='hero'?600:k==='texture'?495:400
 img.src='./assets/art/'+k+'.webp'
 return img
}
export function chip(text,key){
 const s=String(text)
 return h('span','symbol '+color(key??s),h('b','mono',s.slice(0,2).toUpperCase()),h('bdi','',s))
}
export function shell(c,id,routes,go,menu,save){
 const f=c.f,[title]=routes[id],group=groups.find(g=>g[2].includes(id))
 const link=(key,short=false)=>{
   const b=button(short?routes[key][2]:routes[key][0],()=>go(key),'navlink '+(id===key?'current':''),key)
   b.title=routes[key][0];b.setAttribute('aria-label',routes[key][0])
   if(key===id)b.setAttribute('aria-current','page')
   return b
 }
 const rail=h('nav','rail',h('div','brand',icon('emblem'),h('strong','','پرتفوی من')),
   groups.map(([,label,keys])=>h('section','navgroup',h('small','',label),keys.map(key=>link(key)))))
 const bottom=h('nav','bottom',['home','ledger','accounts','wallet','balance'].map(k=>link(k,true)),button('بیشتر',menu,'navlink','more'))
 const head=h('header','top',button('جست‌وجو',menu,'searchbtn','search'),h('kbd','','Ctrl K'),
   h('div','spacer'),select(units,f.settings.unit,x=>save(d=>{d.settings.unit=x}),'واحد'),
   tool('تغییر پوسته',f.settings.theme==='dark'?'sun':'moon',()=>save(d=>{d.settings.theme=d.settings.theme==='dark'?'light':'dark'})),
   tool('پنهان‌سازی',f.settings.private?'hide':'eye',()=>save(d=>{d.settings.private=!d.settings.private})),
   tool('اعلان‌ها','bell',()=>go('bell')),
   button(f.demo?'شروع شخصی':'نمایش نمونه',c.toggle,'switcher'))
 const intro=id==='home'?h('div','welcome',h('div','',h('h1','','سلام، خوش آمدید'),h('p','muted','نمای کلی دارایی‌های شما')),
   row(h('span','date',icon('calendar'),when(today())))):
   h('div','sectionhead',row(art(group[0]),stack(h('small','',group[1]),h('h1','',title))),
    h('div','subnav',group[2].filter(k=>k!==id).map(k=>button(routes[k][0],()=>go(k),'flat'))))
 return {rail,bottom,head,intro}
}

export function allocation(container,groups,gross){
 const data=Array.from(groups).sort((a,b)=>a[1].v>b[1].v?-1:1)
 if(!data.length){container.replaceChildren(empty('از بخش حساب‌ها شروع کنید.'));return}
 const parts=data.map(([label,g],i)=>{
    const pctValue=gross?div(g.v,gross)*100n:0n
    const code=palette[Object.keys(classes).find(k=>classes[k]===label)]??i%8
    return {percent:Number(pctValue)/1e18,color:'var(--s'+code+')',code,pctValue,label,g}
 })
 const legend=h('div','allocLegend',parts.map(p=>h('div','allocItem c'+p.code,
   h('span','bullet'),p.label,p.g.t?h('small','','هدف ',n(p.g.t)+'٪'):null,pct(p.pctValue,'muted'))))
 container.replaceChildren(parts.every(p=>p.percent>=0)&&gross>0n?ring(parts,n(String(parts.length)),'گروه دارایی'):h('p','muted','ارزش منفی در ترکیب سبد وجود دارد.'),legend)
}
export function hero(c,delta,entry){
 const {v,f}=c
 const primary=money(c,v.net)
 const future=[...f.accounts,...f.assets].filter(a=>a.start>today())
 const incomplete=v.excluded.length||v.net==null||!primary.dataset.value
 const secondary=f.settings.unit==='USD'?num(exchange(v.net,'USD','IRT',c.p),'تومان',0):num(v.net,'دلار')
 const buttons=h('div','quick',button('ثبت رویداد',()=>entry(c),'primary','plus'),
   button('کیف پول‌ها',()=>c.go('wallet'),'ghost','wallet'),button('گزارش عملکرد',()=>c.go('report'),'ghost','report'))
 const node=h('section','panel hero',art('hero'),h('div','herotext',h('span','eyebrow','ثروت خالص'+(incomplete?' · ناقص':'')+(c.oldQuotes.length?' · نرخ کهنه':'')),
   v.missing.map(m=>row(m.cached?'موجودی کهنه':'بدون قیمت',m.label,num(m.qty,m.ccy,18))),
   v.walletAges.map(w=>row(w.name,age(w.ts),w.stale?row('کهنه · خارج از جمع',w.partial?'برآورد ناقص':null,money(c,w.partial&&!w.subtotal?null:w.subtotal)):null)),
   future.length?button('حساب یا دارایی آینده · '+n(String(future.length)),()=>c.go('accounts'),'ghost'):null,
   h('div','big',primary),row(secondary,f.settings.unit==='USDT'?num(exchange(v.net,'USD','IRT',c.p),'تومان',0):null),
   h('div','daily',h('span','','تغییر امروز'),money(c,delta,'USD',tone(delta)),h('i',''),h('span','','کل دارایی'),money(c,!v.items.length&&v.excluded.length?null:v.gross)),buttons))
 if(primary.dataset.value&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const full=primary.textContent,unit=full.split(' ').at(-1),start=performance.now(),val=dec(primary.dataset.value??'0')
   primary.setAttribute('aria-label',full)
   function animate(t){
     if(!primary.isConnected)return
     const x=Math.min(1,Math.max(0,(t-start)/260))
     primary.textContent=x===1?full:n(val*BigInt(Math.floor(1000*(1-(1-x)**3)))/1000n,unit==='تومان'?0:2)+' '+unit
     if(x<1)requestAnimationFrame(animate)
   }
   requestAnimationFrame(animate)
 }
 return node
}
export function insights(c,alerts,returns){
 const v=c.v,g=c.f.goals[0]
 const progress=g&&v.net!=null?div(v.net,g.amount)*100n:null
 const movers=c.market.history.at(-1),prev=c.market.history.at(-2)
 const moves=Object.entries(movers?.prices??{}).flatMap(([k,x])=>{
   const y=prev?.prices[k]
   if(!x||!y||!dec(y))return []
   const change=div(dec(x)-dec(y),y)*100n
   return [{k,change,abs:change<0n?-change:change}]
 }).sort((a,b)=>a.abs>b.abs?-1:1).slice(0,5)
 const dues=v.loans.flatMap(l=>l.remaining.slice(0,2).map(d=>({...d,l}))).sort((a,b)=>a.date.localeCompare(b.date))
 const pl=[1,7,30].map((days,i)=>({date:['روز','هفته','ماه'][i],delta:exchange(returns(c,days),'USD',c.f.settings.unit,c.p)}))
 return [
 panel(4,'هدف مالی',g?stack(h('div','goal',ring([{percent:Number(progress??0n)/1e18,color:'var(--accent)'}],
    progress==null?'—':n(progress,1)+'٪','پیشرفت'),stack(h('strong','',g.name),money(c,g.amount),h('small','',when(g.date)))),
    button('همهٔ اهداف',()=>c.go('goals'),'flat')):button('اولین هدف را ثبت کنید',()=>c.go('goals'))),
 panel(4,'سه اقدام امروز',alerts.length?alerts.slice(0,3):empty('برای تحلیل امروز، دارایی یا هدف ثبت کنید.')),
 panel(4,'سررسید اقساط',dues.length?dues.slice(0,3).map(d=>h('div','item',between(stack(d.l.name,h('small','',when(d.date))),money(c,d.payment,d.l.ccy)))):empty('برای ثبت قسط، بخش وام و بدهی را باز کنید.')),
 panel(5,'بیشترین تغییرات بازار',moves.length?moves.map(({k,change})=>h('div','item',between(chip(k,c.config.assets[k]?.class),spark(c.market.history.slice(-21).map(r=>({value:r.prices[k]}))),pct(change)))):empty('برای مقایسه، قیمت دو روز لازم است.')),
 panel(7,'سود و زیان بدون جریان خارجی',chart(pl,['delta'],false,'bars'),between(pl.map(p=>stack(p.date,num(p.delta,c.f.settings.unit,2,tone(p.delta)))))),
 panel(12,'هشدارها و پیگیری',alerts.slice(0,4).map(el=>el.cloneNode(true)),button('مدیریت هشدارها',()=>c.go('bell'),'flat','bell'))
 ]
}
