import React,{useEffect,useMemo,useState} from 'react';

import {createRoot} from 'react-dom/client';

import './styles.css';

const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n||0));

const dateLabel=d=>{if(!d)return 'No date';
const date=new Date(d+'T12:00:00');
return date.toLocaleDateString('en-IN',{day:'numeric',month:'short'})};

const dayWordToDate=(word)=>{const today=new Date();
if(!word)return '';
if(/today/i.test(word))return today.toISOString().slice(0,10);
if(/tomorrow/i.test(word)){today.setDate(today.getDate()+1);
return today.toISOString().slice(0,10)}
const weekday=word.toLowerCase().match(/(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/)?.[1];
if(weekday){const names=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
let delta=(names.indexOf(weekday)-today.getDay()+7)%7||7;
today.setDate(today.getDate()+delta);
return today.toISOString().slice(0,10)}
return word;
};



function parseCommand(raw,business){
const s=raw.trim();
const out={business,customer:'',phone:'',address:'',item:'',details:'',due:'',total:0,advance:0,status:'Pending'};

function spokenNumber(value){
  if(!value)return 0;
  const clean=value.toLowerCase().replace(/,/g,'').trim();
  if(/^\d+(\.\d+)?$/.test(clean))return Number(clean);

  const words={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};

  let total=0;
  let current=0;

  for(const word of clean.split(/\s+/)){
    if(words[word]!==undefined)current+=words[word];
    else if(word==='hundred')current=(current||1)*100;
    else if(word==='thousand'){
      total+=(current||1)*1000;
      current=0;
    }
  }
  return total+current;
}

const customerMatch=s.match(/\b(?:customer\s+(?:name\s+)?(?:is\s+)?|for\s+|order\s+(?:for|from)\s+)([a-z]+(?:\s+[a-z]+)?)(?=\s+(?:item|delivery|deliver|due|on|total|price|cost|advance|paid|phone|mobile|number|address)\b|$)/i);
if(customerMatch)out.customer=customerMatch[1].trim();

const phone=s.match(/(?:phone|number|mobile)\s*(?:is|:)?\s*(\d{10})/i);
if(phone)out.phone=phone[1];

const addr=s.match(/(?:\baddress\b|\bat\b)\s*(?:is|:)?\s*(.+?)(?=\s+(?:delivery|due|total|advance|phone)|$)/i);
if(addr)out.address=addr[1].trim();

// First try an explicitly mentioned item.
const explicitItem=s.match(/\bitem\s+(?:is\s+)?(.+?)(?=\s+(?:on|delivery|due|total|price|cost|advance|paid|phone|address)|$)/i);

if(explicitItem){
  out.item=explicitItem[1].trim();
}else if(customerMatch){
  // Otherwise, take the words after the customer name
  // and stop before delivery, date or payment details.
  const customerEnd=customerMatch.index+customerMatch[0].length;
  let itemText=s.slice(customerEnd);
  const stop=itemText.match(/\s+(?:delivery|deliver|collect|due|on|total|price|cost|advance|paid|phone|mobile|number|address)\b/i);
  if(stop)itemText=itemText.slice(0,stop.index);
  out.item=itemText.trim().replace(/^[,.\s]+|[,.\s]+$/g,'');
}

const amount=(keyword)=>{
  const pattern=new RegExp('(?:'+keyword+')\\s*(?:is|of|:)?\\s*(?:₹|rs\\.?\\s*)?(.+?)(?=\\s+(?:rupees?|rs\\.?|advance|paid|total|delivery|phone|address|on)\\b|$)','i');
  const match=s.match(pattern);
  return match?spokenNumber(match[1]):0;
};

out.total=amount('total|price|cost');
out.advance=amount('advance|paid');

const due=s.match(/(?:delivery|deliver|collect|due|on)\s*(?:on|by|is)?\s*(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i);
if(due)out.due=dayWordToDate(due[1]);

if(/snack|food|murukku|mixture|packet|sweets|food order/i.test(s))out.business='food';

return out;
}

function App(){const [data,setData]=useState({orders:[],customers:[],reminders:[]});
const [business,setBusiness]=useState('tailoring');
const [section,setSection]=useState('Home');
const [listening,setListening]=useState(false);
const [transcript,setTranscript]=useState('');
const [status,setStatus]=useState('Ready to listen');
const [draft,setDraft]=useState(null);
const [caption,setCaption]=useState('');
const [showModal,setShowModal]=useState(false);
const [manual,setManual]=useState(false);
const [form,setForm]=useState({customer:'',item:'',business:'tailoring',due:'',total:'',advance:'',phone:'',address:''});

const refresh=async()=>{try{const r=await fetch('/api/data');
setData(await r.json())}catch(e){setStatus('Could not connect to local data service')}};
useEffect(()=>{refresh()},[]);

const orders=data.orders||[];
const visible=orders.filter(o=>section==='Orders'?true:section==='Food'?o.business==='food':section==='Tailoring'?o.business==='tailoring':true);

const pending=orders.filter(o=>!['Ready','Delivered','Completed'].includes(o.status));
const outstanding=orders.reduce((sum,o)=>sum+Number(o.balance||Math.max(0,(o.total||0)-(o.advance||0))),0);
const weekSales=orders.reduce((sum,o)=>sum+Number(o.total||0),0);

const speak=(msg)=>{if(!('speechSynthesis'in window))return;
window.speechSynthesis.cancel();
const utter=new SpeechSynthesisUtterance(msg);
utter.lang='en-IN';
window.speechSynthesis.speak(utter)};

const saveOrder=async(o)=>{if(!o.customer||!o.item){setStatus('Please add customer and order details');
return}
const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});
if(!response.ok){setStatus('Order could not be saved');
return}
const saved=await response.json();
setData(prev=>({...prev,orders:[saved,...prev.orders]}));
setDraft(null);
setTranscript('');
setStatus('Order saved successfully');
speak(`Saved ${saved.customer}'s order. Balance ${saved.balance} rupees.`)};

const action=async(text)=>{const lower=text.toLowerCase();
if(/caption|status|post|promot|market/i.test(lower)){const product=text.replace(/.*(?:caption|status|post|promotion|promote)\s*(?:for|about)?/i,'').trim()||'our new product';
const c=`✨ ${product.charAt(0).toUpperCase()+product.slice(1)}\nMade with care and love. Message us to order!`;
setCaption(c);
setSection('Marketing');
setStatus('Caption draft created');
speak('I created a promotional caption. You can review and copy it.');
return}
if(/show|list|pending|orders|payment|balance|collect/i.test(lower)&&!/add|create|new/i.test(lower)){if(/payment|balance|collect/i.test(lower)){const who=orders.filter(o=>Number(o.balance)>0).map(o=>`${o.customer}: ${money(o.balance)}`).join('. ');
speak(who||'No pending payments');
setSection('Payments')}else {setSection('Orders');
speak(`You have ${pending.length} pending orders.`)}
return}
if(/remind|reminder/i.test(lower)){const r=await fetch('/api/reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:text,date:dayWordToDate(lower.match(/today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday/)?.[0]||'' )})});
const reminder=await r.json();
setData(prev=>({...prev,reminders:[...prev.reminders,reminder]}));
speak('Reminder saved');
setStatus('Reminder saved');
return}
const o=parseCommand(text,business);
if(!o.customer)o.customer='';
setDraft(o);
setStatus('Please review the details');
if(o.item){
speak(`I heard ${o.customer||'a customer'} and ${o.item}. Please check the details on screen before saving.`);
}else{
speak(`I heard ${o.customer||'a customer'}, but I could not identify the item. Please add the item name before saving.`);
}};

const startListening=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){setManual(true);
setStatus('Voice recognition is not available in this browser. Try Chrome or use the fallback.');
return}
const rec=new SR();
rec.lang='en-IN';
rec.interimResults=false;
rec.maxAlternatives=2;
rec.onstart=()=>{setListening(true);
setStatus('Listening…')};
rec.onresult=e=>{const heard=e.results[0][0].transcript;
setTranscript(heard);
setStatus('I heard: '+heard);
action(heard)};
rec.onerror=e=>{setStatus(e.error==='no-speech'?'No speech detected. Try again.':'Voice input had a problem. Try again.');
setListening(false)};
rec.onend=()=>setListening(false);
rec.start()};

const addReminder=async(title,date)=>{const r=await fetch('/api/reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,date})});
const x=await r.json();
setData(p=>({...p,reminders:[...p.reminders,x]}))};

const nav=['Home','Orders','Tailoring','Food','Customers','Payments','Marketing'];

return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">S</div><div><strong>SakhiVoice</strong><small>Your business companion</small></div></div><div className="nav-label">WORKSPACE</div>{nav.map((n,i)=><button key={n} className={`nav-item ${section===n?'active':''}`} onClick={()=>setSection(n)}><span className="nav-icon">{['⌂','▤','✂','♨','♙','₹','✦'][i]}</span>{n}</button>)}<div className="sidebar-bottom"><span className="side-chip">Tailoring + Homemade food</span><p>One conversation at a time.</p><small>Voice-first business helper</small></div></aside>
<main className="main"><header className="topbar"><div><p className="eyebrow">SUNDAY · YOUR BUSINESS SNAPSHOT</p><h1>Good evening, Amma <span>👋</span></h1><p className="sub">A little help to keep everything running smoothly.</p></div><div className="profile">A</div></header>
<section className="hero"><div className="hero-text"><span className="hero-kicker">YOUR VOICE IS ENOUGH</span><h2>Your hands are busy.<br/>Just speak.</h2><p>Tell Sakhi what happened — she’ll organize your business for you.</p><div className="example">Try: “Add Priya’s red churidar for Friday. ₹400 advance.”</div></div><div className="voice-wrap"><button className={`voice-btn ${listening?'listen':''}`} onClick={startListening} aria-label="Speak to Sakhi"><span className="mic">{listening?'◉':'🎙'}</span></button><strong>{listening?'Listening…':'TALK TO SAKHI'}</strong><span className="voice-note">{status}</span></div></section>
{transcript&&<div className="heard"><span>What I heard</span><p>“{transcript}”</p></div>}
{draft&&<section className="draft-card"><div className="draft-head"><div><span className="eyebrow">CHECK BEFORE SAVING</span><h2>New order details</h2></div><button className="icon-btn" onClick={()=>setDraft(null)}>×</button></div><div className="draft-grid">{[['Business',draft.business],['Customer',draft.customer||'Missing'],['Item',draft.item],['Delivery date',draft.due||'Missing'],['Total price',draft.total?money(draft.total):'Missing'],['Advance',money(draft.advance)],['Phone',draft.phone||'Missing'],['Address',draft.address||'Missing']].map(([label,value])=><div className="draft-field" key={label}><label>{label}</label><strong className={value==='Missing'?'missing':''}>{value}</strong></div>)}</div><div className="draft-actions"><button className="btn-secondary" onClick={()=>{setForm({...draft,total:String(draft.total||''),advance:String(draft.advance||''),business:draft.business});
setManual(true);
setShowModal(true)}}>Edit details</button><button className="btn-primary" onClick={()=>saveOrder(draft)}>Save order</button></div></section>}
<section className="stats-grid"><Stat label="Orders to finish" value={pending.length} hint="Still in progress" icon="▤" color="green"/><Stat label="Payments to collect" value={money(outstanding)} hint="Across customers" icon="₹" color="rose"/><Stat label="Recorded sales" value={money(weekSales)} hint="All saved orders" icon="↗" color="amber"/><Stat label="Customers" value={data.customers.length} hint="In your customer book" icon="♙" color="violet"/></section>
<div className="content-grid"><section className="panel orders-panel"><div className="panel-head"><div><h2>{section==='Home'?'Recent orders':section==='Payments'?'Payments due':section==='Customers'?'Customer book':section==='Marketing'?'Marketing helper':section+' orders'}</h2><p>{section==='Home'?'A quick glance at what needs your attention.':'Your business records at a glance.'}</p></div><button className="text-btn" onClick={()=>setSection('Orders')}>View all →</button></div>{section==='Marketing'?<Marketing caption={caption} setCaption={setCaption} speak={speak}/>:section==='Customers'?<CustomerList customers={data.customers}/>:section==='Payments'?<PaymentList orders={orders}/>:<OrderList orders={visible} onStatus={async(o,status)=>{await fetch('/api/orders/'+o.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});
refresh()}}/>}</section>
<section className="panel attention"><div className="panel-head"><div><h2>Need attention</h2><p>Gentle reminders, not worries.</p></div><span className="spark">✦</span></div><div className="attention-item"><div className="alert-icon">!</div><div><strong>Missing customer details</strong><p>{orders.filter(o=>!o.phone||!o.address).length} order(s) need contact details</p><button className="text-btn" onClick={()=>setSection('Orders')}>Check orders →</button></div></div><div className="attention-item"><div className="calendar-icon">◷</div><div><strong>Upcoming deliveries</strong><p>{pending.filter(o=>o.due).length} order(s) with dates to prepare</p><button className="text-btn" onClick={()=>setSection('Orders')}>View delivery list →</button></div></div></section></div>
<section className="panel reminders-panel"><div className="panel-head"><div><h2>Little things to remember</h2><p>Saved reminders for your day</p></div><button className="text-btn" onClick={()=>{const t=prompt('What should Sakhi remind you?');
if(t)addReminder(t,'')}}>+ Add reminder</button></div><div className="reminder-list">{(data.reminders||[]).filter(r=>!r.done).map(r=><div className="reminder" key={r.id}><button className="check" onClick={async()=>{await fetch('/api/reminders/'+r.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({done:true})});
refresh()}}>✓</button><span>{r.title}</span>{r.date&&<small>{dateLabel(r.date)}</small>}</div>)}{!(data.reminders||[]).some(r=>!r.done)&&<p className="empty">Nothing pending. Enjoy your day!</p>}</div></section>
<footer>Made with care for small businesses <span>♡ SakhiVoice</span></footer></main>
{showModal&&<div className="modal-backdrop" onClick={()=>setShowModal(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Add order manually</h2><button onClick={()=>setShowModal(false)}>×</button></div><div className="form-grid">{['customer','item','due','total','advance','phone','address'].map(key=><label key={key}>{key[0].toUpperCase()+key.slice(1)}<input placeholder={key==='due'?'YYYY-MM-DD':''} value={form[key]||''} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}<label>Business<select value={form.business} onChange={e=>setForm({...form,business:e.target.value})}><option value="tailoring">Tailoring</option><option value="food">Homemade food</option></select></label></div><button className="btn-primary full" onClick={()=>saveOrder({...form,total:Number(form.total||0),advance:Number(form.advance||0),due:form.due||''})}>Save order</button></div></div>}
{manual&&<div className="fallback-bar">
  <span>Voice input isn't available? Try a text command.</span>
  <input
    placeholder="e.g. Add order for Priya, red churidar, Friday, total 1200, advance 400"
    onKeyDown={e=>{
      if(e.key==='Enter'){
        setTranscript(e.target.value);
        action(e.target.value);
        e.target.value='';
      }
    }}
  />
  <button onClick={()=>setManual(false)}>×</button>
</div>}
</div>
}
function Stat({label,value,hint,icon,color}){return <div className="stat-card"><div className={`stat-icon ${color}`}>{icon}</div><label>{label}</label><strong>{value}</strong><small>{hint}</small></div>}
function OrderList({orders,onStatus}){if(!orders.length)return <div className="empty">No orders found yet. Speak to Sakhi to add your first order.</div>;
return <div className="order-list">{orders.slice(0,8).map(o=><div className="order-row" key={o.id}><div className="customer-avatar">{(o.customer||'?').slice(0,1).toUpperCase()}</div><div className="order-main"><strong>{o.customer||'Unknown customer'}</strong><small>{o.item} · {o.business==='food'?'Food':'Tailoring'}</small></div><div className="order-date"><strong>{dateLabel(o.due)}</strong><small>Due date</small></div><select className={`status status-${o.status.toLowerCase().replace(/ /g,'-')}`} value={o.status} onChange={e=>onStatus(o,e.target.value)}><option>Pending</option><option>In progress</option><option>Ready</option><option>Delivered</option></select><strong className="order-balance">{money(o.balance||0)}</strong></div>)}</div>}
function CustomerList({customers}){return <div className="customer-list">{customers.map(c=><div className="customer" key={c.id}><div className="customer-avatar">{c.name.slice(0,1)}</div><div><strong>{c.name}</strong><small>{c.phone||'No phone saved'} · {c.address||'Address missing'}</small></div><span>{c.orders?.length||0} orders</span></div>)}</div>}
function PaymentList({orders}){const due=orders.filter(o=>Number(o.balance)>0);
return <div className="customer-list">{due.map(o=><div className="customer" key={o.id}><div className="customer-avatar">₹</div><div><strong>{o.customer}</strong><small>{o.item} · {money(o.total)} total</small></div><b>{money(o.balance)} due</b></div>)}{!due.length&&<div className="empty">All payments are settled!</div>}</div>}
function Marketing({caption,setCaption,speak}){return <div className="marketing"><label>Describe your product or special offer</label><textarea value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Fresh homemade murukku, crispy and made with care…"/><div className="marketing-actions"><button className="btn-secondary" onClick={()=>{const input=document.querySelector('.marketing textarea').value;
setCaption(`✨ ${input}\nFreshly made with care! Message us to order today. 🛍️`)}}>Create caption</button><button className="btn-primary" onClick={()=>speak(caption||'Describe your product in the box to create a caption.')}>Read aloud</button><button className="btn-secondary" onClick={()=>navigator.clipboard?.writeText(caption)}>Copy caption</button></div></div>}
createRoot(document.getElementById('root')).render(<App/>);

