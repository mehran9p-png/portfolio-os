import {dec,mul} from './decimal.js'

// Only observable flows enter performance. An unresolved quantity change breaks the return series.
export function custody(f,date,prices){
 const tokens=new Map()
 for(const w of f.wallets){
   if(!w.enabled||w.role==='watch')continue
   const snap=f.snaps.filter(s=>s.walletId===w.id&&s.ts.slice(0,10)<=date).sort((a,b)=>b.ts.localeCompare(a.ts))[0]
   if(!snap)continue
   for(const t of snap.tokens){
     const key=[w.chain,w.address,t.id].join(':')
     if(t.hidden&&!f.unhide.includes(key))continue
     const price=prices[key]??((t.native||t.id===w.chain+':'+t.symbol)?prices[t.symbol]:null)??t.price
     tokens.set(key,{qty:dec(t.qty),price,wallet:w.id,symbol:t.symbol,stamp:snap.ts})
   }
 }
 return tokens
}
export function walletFlow(before,after,entries,from,date){
 const diffs=new Map()
 for(const k of new Set([...before.keys(),...after.keys()])){
   const a=before.get(k),b=after.get(k),item=b??a
   const delta=(b?.qty??0n)-(a?.qty??0n)
   if(!delta)continue
   const id=item.wallet+'|'+item.symbol
   const q=diffs.get(id)??{qty:0n,price:item.price,first:!a}
   q.qty+=delta;diffs.set(id,q)
 }
 let flow=0n
 for(const [id,diff] of diffs){
   if(!diff.qty)continue
   const [wallet,symbol]=id.split('|')
   const start=from.get(wallet)
   if(!start){
     if(!diff.price)return null
     flow+=mul(diff.qty,diff.price);continue
   }
   const end=[...after.values()].find(x=>x.wallet===wallet)?.stamp??date+'T23:59:59Z'
   const records=entries.filter(e=>e.chainOnly&&e.account===wallet&&e.category===symbol&&
     (e.ts?e.ts>start&&e.ts<=end:e.date>start.slice(0,10)&&e.date<=date))
   let matched=0n
   for(const e of records){
     const sign=e.direction==='out'||e.type==='withdraw'?-1n:1n
     matched+=sign*dec(e.qty)
     if(['deposit','withdraw'].includes(e.type)){
       if(!diff.price)return null
       flow+=sign*mul(e.qty,diff.price)
     }
   }
   if(matched!==diff.qty)return null
 }
 return flow
}
export function canonicalAddress(chain,address){
 if(/^\d+$/.test(chain))return address.toLowerCase()
 if(chain==='BTC'&&/^bc1/i.test(address))return address.toLowerCase()
 if(chain!=='TON')return address
 if(address.includes(':'))return address.toLowerCase()
 const raw=atob(address.replaceAll('-','+').replaceAll('_','/'))
 if(raw.length!==36)throw Error('address')
 return String(raw.charCodeAt(1))+':'+[...raw.slice(2,34)].map(ch=>ch.charCodeAt(0).toString(16).padStart(2,'0')).join('')
}
