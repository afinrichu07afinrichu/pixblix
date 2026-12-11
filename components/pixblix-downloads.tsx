'use client'

import { useEffect, useState } from 'react'

type SavedItem={name:string;size:number;type:string;added:number;url:string}
export default function PixblixDownloads(){
 const [items,setItems]=useState<SavedItem[]>([])
 const [ready,setReady]=useState(false)
 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem('pixblix-download-items')||'[]'))}catch{setItems([])}setReady(true)},[])
 function persist(next:SavedItem[]){setItems(next);localStorage.setItem('pixblix-download-items',JSON.stringify(next))}
 function addFiles(files:FileList|null){if(!files)return;const next=[...items,...Array.from(files).map(f=>({name:f.name,size:f.size,type:f.type||'File',added:Date.now(),url:URL.createObjectURL(f)}))];persist(next)}
 function remove(index:number){const next=[...items];const item=next.splice(index,1)[0];if(item?.url.startsWith('blob:'))URL.revokeObjectURL(item.url);persist(next)}
 const size=(n:number)=>n<1024? n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB'
 return <main className="app-shell"><header className="site-header"><a className="nav-link" href="/">← Pixblix Home</a><strong>PIXBLIX DOWNLOADS</strong><a className="nav-link" href="/games">Games</a></header><section className="games-wrap"><p className="games-kicker">YOUR OFFLINE LIBRARY</p><h1>Pixblix Downloads</h1><p className="games-lead">Keep a list of files saved through Pixblix. Downloaded files are handled by your browser and usually appear in your phone’s Downloads folder.</p><label className="download-picker">＋ Add files to Pixblix list<input type="file" multiple onChange={e=>addFiles(e.target.files)}/></label><div className="download-list">{ready&&!items.length&&<p className="empty-note">No files saved here yet. Add files to keep them listed in Pixblix.</p>}{items.map((item,i)=><article className="download-item" key={item.name+'-'+item.added}><span className="download-file-icon">📄</span><div><strong>{item.name}</strong><small>{item.type} · {size(item.size)}</small></div><a href={item.url} download={item.name}>Download</a><button onClick={()=>remove(i)}>Remove</button></article>)}</div><p className="games-footnote">Note: browsers restrict websites from silently creating folders in phone storage. Use Download to save a copy through Android’s download manager. The Pixblix list is stored in this browser on this device.</p></section></main>
}
