import {encrypt,decrypt} from './crypto.js'
import {blank,merge,migrate,validate} from '../core/user.js'

export function openDB() {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('portfolio-os-v3:'+new URL('./',location.href).pathname,1)
    req.onupgradeneeded=()=>req.result.createObjectStore('private')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
    req.onblocked=()=>reject(Error('blocked'))
  })
}

export function read(db,key) {
  return new Promise((resolve,reject)=>{
    const req=db.transaction('private').objectStore('private').get(key)
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
}

function commit(db,entries,expected) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('private','readwrite')
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(Error('transaction'))
    const store=tx.objectStore('private')
    const save=()=>{ for(const [k,v] of entries) store.put(v,k) }
    if(!expected) return save()
    const req=store.get('user')
    req.onsuccess=()=>{
      if(JSON.stringify(req.result??blank())!==JSON.stringify(expected)) tx.abort()
      else save()
    }
  })
}

export function write(db,key,value) {
  if(key==='user') validate(value)
  return commit(db,[[key,value]])
}

export async function restore(db,envelope,password,mode) {
  try {
    if(!['merge','replace'].includes(mode)) throw Error()
    const incoming=migrate(await decrypt(envelope,password))
    const current=(await read(db,'user'))??blank()
    const next=mode==='merge'?merge(current,incoming):incoming
    const previous=await encrypt(current,password)
    await commit(db,[['preImport',previous],['user',next]],current)
    return next
  } catch { throw Error('backup') }
}

export async function persist() {
  try { return await navigator.storage?.persist?.()??false } catch { return false }
}
