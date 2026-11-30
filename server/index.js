const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(express.json());
const storeDir = path.join(__dirname,'storage');
fs.mkdirSync(storeDir,{recursive:true});
const storePath = path.join(storeDir,'data.json');
const initial = {customers:[],orders:[],reminders:[],settings:{tailoring:{},food:{}}};
function readStore(){try{return JSON.parse(fs.readFileSync(storePath,'utf8'))}catch{return structuredClone(initial)}}
function writeStore(data){fs.writeFileSync(storePath,JSON.stringify(data,null,2))}
function uid(){return Math.random().toString(36).slice(2,10)}
app.get('/api/data',(req,res)=>res.json(readStore()));
app.post('/api/orders',(req,res)=>{const data=readStore();const o={id:uid(),createdAt:new Date().toISOString(),business:req.body.business||'tailoring',customer:req.body.customer||'',phone:req.body.phone||'',address:req.body.address||'',item:req.body.item||'',details:req.body.details||'',due:req.body.due||'',total:Number(req.body.total||0),advance:Number(req.body.advance||0),status:req.body.status||'Pending',...req.body};o.balance=Math.max(0,o.total-o.advance);data.orders.unshift(o);if(o.customer){let c=data.customers.find(x=>x.name.toLowerCase()===o.customer.toLowerCase());if(!c){c={id:uid(),name:o.customer,phone:o.phone,address:o.address,orders:[]};data.customers.push(c)}else{if(o.phone)c.phone=o.phone;if(o.address)c.address=o.address}c.orders.unshift(o.id)}writeStore(data);res.status(201).json(o)});
app.patch('/api/orders/:id',(req,res)=>{const data=readStore(),o=data.orders.find(x=>x.id===req.params.id);if(!o)return res.status(404).json({error:'Order not found'});Object.assign(o,req.body);o.balance=Math.max(0,Number(o.total||0)-Number(o.advance||0));writeStore(data);res.json(o)});
app.delete('/api/orders/:id',(req,res)=>{const data=readStore();data.orders=data.orders.filter(o=>o.id!==req.params.id);writeStore(data);res.json({ok:true})});
app.post('/api/reminders',(req,res)=>{const data=readStore(),r={id:uid(),createdAt:new Date().toISOString(),done:false,...req.body};data.reminders.push(r);writeStore(data);res.status(201).json(r)});
app.patch('/api/reminders/:id',(req,res)=>{const data=readStore(),r=data.reminders.find(x=>x.id===req.params.id);if(!r)return res.status(404).json({error:'Reminder not found'});Object.assign(r,req.body);writeStore(data);res.json(r)});
app.get('/api/health',(req,res)=>res.json({ok:true,name:'SakhiVoice API'}));
app.get('/api/customers',(req,res)=>res.json(readStore().customers));
app.get('/api/summary',(req,res)=>{const {orders,reminders}=readStore();const today=new Date().toISOString().slice(0,10);const todays=orders.filter(o=>o.createdAt?.slice(0,10)===today);res.json({ordersToday:todays.length,pending:orders.filter(o=>!['Ready','Delivered','Completed'].includes(o.status)).length,collect:orders.reduce((s,o)=>s+Number(o.balance||0),0),sales:orders.reduce((s,o)=>s+Number(o.total||0),0),reminders:reminders.filter(r=>!r.done).length})});
const port=process.env.PORT||3000;
const distPath=path.join(__dirname,'../client/dist');
if(fs.existsSync(distPath)){app.use(express.static(distPath));app.get('/{*splat}',(req,res)=>res.sendFile(path.join(distPath,'index.html')))}
app.listen(port,'0.0.0.0',()=>console.log('SakhiVoice API listening on '+port));
