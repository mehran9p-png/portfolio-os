import {h,button,field,form,row,stack,between,grid,panel,num,pct,table,when,today,n,toast,modal,close,select,tone,bar,pills,empty,confirmAction} from '../ui/dom.js'
import {classes,units,editor,remove,opts,money,age,dateField,download,names,now} from '../ui/financial.js'
import {dec,fmt,mul,div,sum,digits} from '../core/decimal.js'
import {dateAt,jalali,month,exchange,schedule,xirr,orders,csv,parseCSV} from '../core/books.js'
import {monthlyGrowth,shockFactor,forecast,simulation,goalsAt,radar} from '../core/finance.js'
import {chart,spark} from '../ui/chart.js'

import {calculate} from '../services/risk.js'
import {svg} from '../ui/dom.js'
const labels={annual:'بازده مؤثر سالانه ٪',inflation:'تورم مؤثر سالانه ٪',vol:'نوسان سالانه ٪',monthly:'واریز ماهانه دلار',duration:'افق ماه',
 reserve:'ذخیرهٔ فوری ٪',park:'پارک سرمایه ٪',levels:'تعداد پله',safety:'وزن امنیت',income:'وزن بازده',liquidity:'وزن نقدشوندگی',
 dip:'فاصلهٔ پله ٪',stop:'حد تمرکز ٪'}
function params(c,keys){
 return form(keys.map(k=>field(k,labels[k],c.f.params[k],'decimal')),v=>c.save(f=>{
   for(const k of keys)f.params[k]=fmt(v[k])
 }))
}
function projection(c,start,p){
 const rows=simulation(start??0n,p),end=rows.at(-1)
 return stack(h('p','muted','شبیه‌سازی تقریبی ۲۴۰ مسیر · خط طلایی میانه، خطوط دیگر صدک‌های ۱۰ و ۹۰، پول راکد و هدف حفظ قدرت خرید'),
   chart(rows,['mid','low','high','idle','real']),
   table(['محافظه‌کار','میانه','خوش‌بین','راکد','همگام تورم'],[[end.low,end.mid,end.high,end.idle,end.real].map(x=>money(c,x))]))
}
export function goals(c){
 const p=c.f.params,v=c.v
 return grid(panel(12,'هدف مالی',button('هدف جدید',()=>editor(c,'goals','هدف',[['name','عنوان'],['amount','مبلغ دلار','decimal'],['date','مهلت','date']])),
  table(['نام','مهلت','مبلغ','پیشرفت','پس‌انداز ماهانه','ماه محافظه‌کار','ماه پایه','ماه خوش‌بین',''],c.f.goals.map(g=>{
    const months=Math.ceil((Date.parse(g.date)-Date.parse(today()))/2629800000)
    const required=v.net==null?null:goalsAt(v.net,g.amount,months,p.annual)
    const rows=required==null?[]:simulation(v.net,{...p,monthly:fmt(required)})
    return [g.name,when(g.date),money(c,g.amount),pct(v.net==null?null:div(v.net,g.amount)*100n,'muted'),
     money(c,required),...['low','base','high'].map(k=>{
       if(!rows.length)return 'ناموجود'
       const i=rows.findIndex(r=>r[k]>=dec(g.amount));return i<0?'خارج از افق':n(String(i))
     }),remove(c,'goals',g.id)]
  }),'مبلغ و تاریخ هدف را ثبت کنید.')),panel(12,'مفروضات سالانه',params(c,['annual','vol','monthly','duration','inflation'])),
  panel(12,'مسیر احتمالی ثروت',v.net==null?empty('نرخ ارز را ثبت کنید.'):projection(c,v.net,p)))
}
export function treasury(c){
 const cash=sum(c.v.items.filter(a=>['cash','bank','broker'].includes(a.kind)).map(a=>a.usd))
 const p=c.f.params,annual=mul(cash,p.annual)/100n,out=stack()
 const f=form([field('amount','سرمایهٔ دلار',fmt(cash),'decimal'),field('style','ریسک',[['0','پایه'],['10','محافظه‌کار · ۱۰٪ ذخیره بیشتر'],['-10','جسور · ۱۰٪ ذخیره کمتر']]),
   field('months','افق ماه',p.duration,'decimal')],v=>{
   const reserve=mul(v.amount,dec(p.reserve)+dec(v.style))/100n,park=mul(v.amount,p.park)/100n
   const dry=dec(v.amount)-reserve-park,count=+p.levels,duration=+digits(v.months)
   if(reserve<0n||dry<0n||!Number.isInteger(duration)||duration<1||duration>120)throw Error()
   const part=dry/BigInt(count)
   out.replaceChildren(table(['ذخیرهٔ فوری','درآمد ثابت و طلا','نقد آمادهٔ ورود'],[[reserve,park,dry].map(x=>money(c,x))]),
     table(['پله','زمان','مبلغ'],Array.from({length:count},(_,i)=>[n(String(i+1)),when(month(today(),Math.floor(i*duration/count))),
       money(c,i===count-1?dry-part*BigInt(i):part)])),projection(c,v.amount,{...p,duration}))
 },'محاسبهٔ تخصیص')
 queueMicrotask(()=>{if(f.isConnected)f.requestSubmit()})
 return grid(panel(12,'هزینهٔ فرصت نقد راکد',row('نقد',money(c,cash),'ماه',money(c,mul(cash,monthlyGrowth(p.annual)-dec('1'))),'سال',money(c,annual))),
   panel(12,'مفروضات قابل تغییر',params(c,['annual','inflation','vol','monthly','reserve','park','levels'])),
   panel(12,'خزانه و ورود پلکانی',stack(f,out)))
}
export function opportunities(c){
 const p=c.f.params,ks=['income','safety','liquidity'],total=sum(ks.map(k=>p[k]))
 function edit(r){editor(c,'opportunities','فرصت سرمایه‌گذاری',[['name','عنوان'],['income','امتیاز بازده','decimal'],
   ['safety','امنیت','decimal'],['liquidity','نقدشوندگی','decimal']],r)}
 const list=c.f.opportunities.map(r=>({...r,score:total?div(sum(ks.map(k=>mul(r[k],p[k]))),total):0n})).sort((a,b)=>a.score>b.score?-1:1)
 return grid(panel(12,'امتیاز از صد · میانگین وزنی',stack(params(c,ks),row(button('افزودن فرصت',()=>edit())),
   table(['عنوان','بازده','امنیت','نقدشوندگی','امتیاز',''],list.map(r=>[r.name,...ks.map(k=>num(r[k])),num(r.score),
     row(button('ویرایش',()=>edit(r)),remove(c,'opportunities',r.id))]),'امتیاز هر معیار را از صفر تا صد وارد کنید.'))),
   panel(12,'رادار خرید · میانگین سقف و میانگین قیمت ۳۰ روز اخیر با تخفیف پلکانی',stack(params(c,['dip']),
    table(['دارایی','پله','میانگین','سقف','سطح','فاصله'],radar(c.history,p.dip).map(r=>[r.id,n(String(r.step)),num(r.avg),num(r.high),
      num(r.zone,r.id==='USDT'?'IRT':'USD'),pct(r.dist)]),'برای رادار حداقل هفت قیمت روزانه لازم است.'))))
}
export function risk(c){
 const result=stack(),matrix=stack(),v=c.v
 const presets={rial:['افت ریال',0,0,0,40],crypto:['ریزش رمزارز',-40,0,0,0],stocks:['ریزش بورس',0,-30,0,0],
   rally:['جهش طلا',0,0,25,0],all:['ترکیبی',-35,-25,20,40]}
 function scenario(k){
   const out=h('div'),fields=['رمزارز ٪','سهام ٪','طلا ٪','افزایش نرخ دلار ٪'].map((l,i)=>field('a'+i,l,String(presets[k][i+1]),'decimal'))
   const draw=()=>{
     try{
       const [crypto,stock,gold,fx]=fields.map(e=>shockFactor(e.querySelector('input').value))
       if(!c.p.fx||v.net==null||fx<=0n)throw Error()
       const sumNew=sum(v.items.map(i=>{
         const shock=i.kind==='crypto'?crypto:i.kind==='stock'?stock:['gold','melt','fund','coin'].includes(i.kind)?gold:dec('1')
         return mul(i.ccy==='IRT'?div(i.usd,fx):i.usd,shock)
       }))
       const after=sumNew-sum(v.loans.map(l=>l.ccy==='IRT'?div(l.usd,fx):l.usd))
       out.replaceChildren(row('ارزش جدید',num(after,'USD'),num(mul(mul(after,c.p.fx),fx),'IRT',0),'تغییر',num(after-v.net,'USD',2,tone(after-v.net))))
     }catch{out.textContent='نرخ ارز و ورودی‌ها را بررسی کنید.'}
   }
   const form1=h('div','actions',fields,h('small','','توکن غیرمثلی، دیفای و سایر بدون شوک مستقیم‌اند. تغییر نرخ ارز جداگانه اعمال می‌شود.'));form1.oninput=draw;result.replaceChildren(form1,out);draw()
 }
 scenario('all')
 async function recalc(days){
   const series=Object.fromEntries(c.ids.map(id=>[id,c.history.map(r=>({date:r.date,value:r.prices[id]}))]))
   series.portfolio=c.points.map(p=>({date:p.date,value:p.twr}))
   matrix.replaceChildren(h('div','skeleton'))
   try{
     const r=await calculate(series,+days)
     const keys=Object.keys(series).filter(k=>r.risk[k])
     const label=k=>k==='portfolio'?'سبد':k
     matrix.replaceChildren(table(['نام','نوسان سالانه',...keys.map(label)],keys.map(k=>[label(k),pct((r.risk[k].volatility*100).toFixed(4),'muted'),
       ...keys.map(j=>{
         const x=r.matrix[k][j]
         return typeof x==='number'?h('span',x<0?'cold':'warm',n(x.toFixed(5))):'—'
       })]),'برای محاسبه به سابقهٔ قیمت نیاز است.'))
   }catch{matrix.replaceChildren(button('تلاش دوباره',()=>recalc(days)))}
 }
 recalc(90)
 return grid(panel(12,'آزمون تنش',stack(select(Object.entries(presets).map(([k,a])=>[k,a[0]]),'all',scenario,'سناریو'),result)),
  panel(12,'تمرکز دارایی',params(c,['stop']),v.items.filter(r=>v.gross&&div(r.usd,v.gross)*100n>dec(c.f.params.stop)).map(r=>
    row(h('span','warn',r.label),pct(div(r.usd,v.gross)*100n,'warn')))),
  panel(12,'همبستگی بازده · حداقل ۳۰ مشاهده',select(['30','90','180'],'90',recalc,'روز'),matrix),
  panel(12,'شبیه‌سازی مونت‌کارلو',params(c,['annual','monthly','duration','vol','inflation']),v.net==null?null:projection(c,v.net,c.f.params)))
}
