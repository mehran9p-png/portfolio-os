import {chip} from '../ui/studio.js'
import {insights,hero,allocation} from '../ui/studio.js'
import {entry} from './books.js'
import {h,button,field,form,row,stack,between,grid,panel,num,pct,table,when,today,n,toast,modal,close,select,tone,bar,pills,empty,confirmAction} from '../ui/dom.js'
import {classes,units,editor,remove,opts,money,age,dateField,download,names,now} from '../ui/financial.js'
import {dec,fmt,mul,div,sum,digits} from '../core/decimal.js'
import {dateAt,jalali,month,exchange,schedule,xirrDetail,orders,csv,parseCSV} from '../core/books.js'
import {forecast,simulation,goalsAt,radar} from '../core/finance.js'
import {chart,spark} from '../ui/chart.js'

import {drawdown} from '../core/ledger.js'
const one=dec('1')
function signals(c){
 const v=c.v,f=c.f,messages=[],last=dateAt(today(),7)
 for(const l of v.loans){
   const due=l.remaining[0]
   if(due&&due.date<=last)messages.push(row('قسط',l.name,when(due.date),money(c,due.payment,l.ccy)))
 }
 for(const r of f.rules){
   const q=c.p[r.asset]
   if(q&&(r.side==='up'?dec(q)>=dec(r.amount):dec(q)<=dec(r.amount)))
     messages.push(row(chip(r.asset,c.config.assets[r.asset]?.class),r.side==='up'?'بالاتر از حد':'پایین‌تر از حد',num(r.amount),'قیمت',num(q)))
 }
 if(c.stale)messages.push(row('تازگی قیمت‌ها را بررسی کنید.',when(c.market.updated)))
 const total=v.gross
 for(const i of v.items)if(total>0n){
   const weight=div(i.usd,total)*100n,delta=weight-dec(f.targets[i.id]??'0')
   if(f.targets[i.id]!=null&&(delta>dec(f.params.tolerance)||-delta>dec(f.params.tolerance)))
    messages.push(row('بازبینی وزن',chip(i.label,i.kind),pct(weight,'muted'),'فاصله از هدف',pct(delta)))
 }
 const cash=sum(v.items.filter(i=>['cash','bank','broker'].includes(i.kind)).map(i=>i.usd))
 if(total>0n)messages.push(row('پوشش ذخیرهٔ نقد',pct(div(cash,total)*100n,'muted'),'هدف',pct(f.params.reserve,'muted')))
 const zones=radar(c.history,f.params.dip).filter(r=>r.dist!=null).sort((a,b)=>a.dist<b.dist?-1:1)
 if(zones.length)messages.push(row('نزدیک‌ترین سطح بررسی',zones[0].id,'فاصله',pct(zones[0].dist)))
 for(const w of f.wallets){
   const n1=c.latest(w)?.activity.filter(t=>t.ts>(f.seen??'')).length
   if(n1)messages.push(row(w.name,'فعالیت تازه',num(String(n1))))
 }
 return messages.map((r,i)=>h('div','item',row(h('strong','accent',n(String(i+1))),r)))
}
function returns(c,days){
 const xs=c.points.slice(-days-1),a=xs[0],b=xs.at(-1)
 if(xs.length<=days||xs.some(r=>r.usd==null)||xs.slice(1).some(r=>r.flow==null))return null
 return b.usd-a.usd-sum(xs.slice(1).map(r=>r.flow))
}
function summary(c,points){
 const gap=points.findLastIndex(r=>r.usd==null||r.flow==null||r.twr==null)
 const xs=points.slice(gap+1),first=xs[0],last=xs.at(-1),d=drawdown(xs)
 if(xs.length<2||!first?.usd||last.usd==null||xs.some(r=>r.usd==null||r.flow==null))return empty('برای بازده، سابقهٔ پیوستهٔ قیمت و جریان پول لازم است.')
 const {rate,reason}=xirrDetail([{date:first.date,amount:-first.usd},...xs.slice(1).map(r=>({date:r.date,amount:-r.flow})),{date:last.date,amount:last.usd}])
 return row(gap>=0?'بازهٔ ناقص حذف شد · از '+when(first.date):null,'بازده سرمایه‌گذاری بدون درآمد و هزینه',pct(first.twr?div(last.twr-first.twr,first.twr)*100n:null),rate==null?'XIRR ناموجود · '+reason:row('بازده پول‌وزن سالانه',pct(rate*100n)),
   'بیشترین افت',pct(-d.worst*100n),d.from?when(d.from)+' ← '+when(d.trough):null)
}
export function home(c){
 const v=c.v,p=c.points,box=h('div'),distribution=h('div','distribution')
 function draw(range){
   const rows=p.slice(-({'1M':30,'3M':90,'6M':180,'1Y':365,All:Infinity}[range]))
   const first=rows.find(r=>r.usd&&r.irt)
   box.replaceChildren(between(h('h2','','روند ثروت خالص'),pills(['1M','3M','6M','1Y','All'],range,draw)),
    h('small','baseline','شاخص شروع ۱۰۰'),
    first&&rows.length>1?chart(rows.map(r=>({date:jalali(r.date),usd:r.usd!=null?div(r.usd,first.usd)*100n:null,
      irt:r.irt!=null?div(r.irt,first.irt)*100n:null})),['usd','irt']):empty('برای مقایسه، قیمت دو روز را ثبت کنید.'),summary(c,rows))
 }
 draw('3M')
 function group(key){
   const groups=new Map()
   for(const i of v.items){
     const label=(key==='kind'?classes[i.kind]:i[key])||'دستی'
     const g=groups.get(label)??{v:0n,t:0n}
     g.v+=i.usd;g.t+=dec(c.f.targets[i.id]??'0');groups.set(label,g)
   }
   allocation(distribution,groups,v.gross)
 }
 group('kind')
 const delta=returns(c,1)
 const ranked=v.assets.filter(a=>a.units&&a.cost&&c.p[a.id])
   .map(a=>({name:a.name,rate:div(mul(a.units,c.p[a.id])-a.cost,a.cost)*100n}))
   .sort((a,b)=>a.rate>b.rate?-1:1)
 return grid(hero(c,delta,entry),
   panel(8,null,box),panel(4,null,between(h('h2','','ترکیب سبد'),select([['kind','گروه'],['network','شبکه'],['wallet','کیف'],['ccy','ارز']],'kind',group,'تفکیک')),distribution),
   insights(c,signals(c),returns),
   ranked.length>1?panel(12,'بازده نسبت به بهای خرید',between(row('بهترین',ranked[0].name,pct(ranked[0].rate)),
     row('ضعیف‌ترین',ranked.at(-1).name,pct(ranked.at(-1).rate)))):null)
}
export function alertsView(c){
 return grid(panel(6,'هشدارهای فعال',signals(c).length?signals(c):empty('یک آستانهٔ قیمت تعریف کنید.')),
   panel(6,'آستانهٔ قیمت',button('هشدار جدید',()=>editor(c,'rules','هشدار',[['asset','نماد',Object.keys(c.p)],
    ['side','جهت',[['up','بالاتر'],['down','پایین‌تر']]],['amount','قیمت','decimal']])),
    table(['نماد','جهت','مبلغ',''],c.f.rules.map(r=>[r.asset,r.side==='up'?'بالاتر':'پایین‌تر',num(r.amount),remove(c,'rules',r.id)]),'از دکمهٔ هشدار جدید استفاده کنید.')))
}
export function balance(c){
 const v=c.v,targets=c.f.targets,out=h('div'),msg=h('span')
 const fields=v.items.map((r,i)=>field('x'+i,r.label,targets[r.id]??'0','decimal'))
 if(!fields.length)return empty()
 function weights(f){return Object.fromEntries(v.items.map((r,i)=>[r.id,fmt(f['x'+i])]))}
 const form1=form([...fields,field('fee','کارمزد درصدی',c.f.params.fee,'decimal'),field('tolerance','دامنهٔ درصدی',c.f.params.tolerance,'decimal'),
   field('cash','واریز تازه دلار','0','decimal'),msg],v1=>{
    const t=weights(v1)
    if(sum(Object.values(t))!==dec('100'))throw Error()
    return c.save(f=>{f.targets=t;f.params.fee=fmt(v1.fee);f.params.tolerance=fmt(v1.tolerance)})
   },'ذخیرهٔ اهداف')
 form1.oninput=()=>{
   try{
    const v1=Object.fromEntries(new FormData(form1)),t=weights(v1)
    msg.textContent='جمع '+n(sum(Object.values(t)))+'٪'
    const plan=orders(v.items,t,v1.fee,v1.cash)
    out.replaceChildren(table(['نام','فعلی','هدف','انحراف','ترتیب','مبلغ خالص معامله','تعداد','کارمزد','پس از معامله'],plan.map(r=>{
      const change=dec(t[r.id])-(v.gross?div(r.usd,v.gross)*100n:0n)
      const unit=exchange(c.p[r.id]??'1',r.ccy,'USD',c.p)
      return [r.label,money(c,r.usd),pct(t[r.id],'muted'),pct(change),
        r.trade<0n?'فروش':r.trade>0n?'خرید':'حفظ',money(c,r.trade),num(unit?div(r.trade,unit):null,'',12),money(c,r.charge),money(c,r.after)]
    })),button('کپی برنامه',async()=>{await navigator.clipboard.writeText(plan.map(r=>r.label+' '+fmt(r.trade)+' USD').join('\n'));toast('کپی شد.')}))
   }catch{out.replaceChildren(empty('جمع اهداف باید صد درصد و ورودی‌ها معتبر باشد.'))}
 }
 form1.oninput()
 return grid(panel(12,'هدف هر دارایی و مفروضات',form1),panel(12,'ابتدا فروش و سپس خرید · برآورد بدون اجرای سفارش',out))
}
export function report(c){
 const out=stack()
 function draw(days){
   const rows=c.points.slice(-days),pl=returns(c,days),start=dateAt(today(),1-days)
   const fees={fee:0n,gas:0n}
   const charge=(k,x)=>{fees[k]=x==null||fees[k]==null?null:fees[k]+x}
   for(const e of c.f.entries.filter(e=>e.date>=start)){
     if(e.chainOnly)continue
     const a=c.v.accounts.find(i=>i.id===e.account)
     charge('fee',exchange(e.fee,a.ccy,'USD',c.p))
     if(e.type in fees)charge(e.type,exchange(mul(e.qty,e.price),a.ccy,'USD',c.p))
   }
   const seen=new Set()
   for(const w of c.f.wallets.filter(w=>w.enabled&&w.role!=='watch')){
     for(const t of c.latest(w)?.activity??[]){
       const k=w.chain+':'+t.txHash
       if(!t.fee||seen.has(k)||t.ts.slice(0,10)<start||t.type==='in')continue
       const quote=c.p[t.feeAsset??t.assetId]
       charge('gas',quote?mul(t.fee,quote):null);seen.add(k)
     }
   }
   out.replaceChildren(row(when(start),'تا',when(today()),'سود خالص',money(c,pl),'کارمزد',money(c,fees.fee),'گس',money(c,fees.gas)),
     chart(rows.map(r=>({...r,date:jalali(r.date)})),['usd','net']),
     table(['روز','خالص دلار','خالص تومان','جریان خارجی'],rows.map(r=>[when(r.date),num(r.usd),num(r.irt,'',0),num(r.flow)])),
     row(button('چاپ',()=>window.print()),button('خروجی CSV',()=>download('report.csv','date,usd,irt,flow\n'+rows.map(r=>
       [r.date,...[r.usd,r.irt,r.flow].map(v=>v==null?'':fmt(v))].join(',')).join('\n')))))
 }
 draw(7)
 return grid(panel(12,null,between(h('h2','','گزارش عملکرد'),row(button('هفته',()=>draw(7)),button('ماه',()=>draw(30)))),out))
}
