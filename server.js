const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const pool = [
["Virat Kohli","BAT",9],["Rohit Sharma","BAT",8],["Sachin Tendulkar","BAT",9],
["Chris Gayle","BAT",8],["AB de Villiers","WK",9],["MS Dhoni","WK",9],
["Adam Gilchrist","WK",8],["Jos Buttler","WK",8],["Shubman Gill","BAT",7],
["Babar Azam","BAT",8],["Brian Lara","BAT",8],["Kane Williamson","BAT",7],
["Suryakumar Yadav","BAT",8],["Ricky Ponting","BAT",8],["David Warner","BAT",8],
["Yuvraj Singh","AR",8],["Jacques Kallis","AR",9],["Ben Stokes","AR",8],
["Hardik Pandya","AR",8],["Andre Russell","AR",9],["Kieron Pollard","AR",8],
["Ravindra Jadeja","AR",8],["Shakib Al Hasan","AR",8],["Sunil Narine","AR",8],
["Kapil Dev","AR",8],["Wasim Akram","BOWL",9],["Jasprit Bumrah","BOWL",9],
["Muttiah Muralitharan","BOWL",9],["Shane Warne","BOWL",9],["Glenn McGrath","BOWL",8],
["Dale Steyn","BOWL",8],["Lasith Malinga","BOWL",8],["Rashid Khan","BOWL",9],
["Mitchell Starc","BOWL",8],["James Anderson","BOWL",8],["Anil Kumble","BOWL",8],
["Bhuvneshwar Kumar","BOWL",7],["Shaheen Afridi","BOWL",7],["Kumar Sangakkara","WK",9],
["Rahul Dravid","BAT",8],["Virender Sehwag","BAT",8],["Shane Watson","AR",8],
["Dwayne Bravo","AR",8],["Ravichandran Ashwin","AR",8],["Trent Boult","BOWL",8],
["Pat Cummins","BOWL",8],["Kagiso Rabada","BOWL",8],["Harry Brook","BAT",7],
["Rishabh Pant","WK",8],["Faf du Plessis","BAT",7],["Suresh Raina","BAT",8],
["Zaheer Khan","BOWL",8],["Matthew Hayden","BAT",8],["Dinesh Karthik","WK",7],
["Yusuf Pathan","AR",7],["Axar Patel","AR",7],["Irfan Pathan","AR",7],
["Brett Lee","BOWL",8],["Shoaib Akhtar","BOWL",8],["Mitchell Johnson","BOWL",8]
].map((p,i)=>({id:i,name:p[0],role:p[1],base:p[2]}));

const rooms = new Map();
function code(){let s=""; do {s=Math.random().toString(36).slice(2,6).toUpperCase()} while(rooms.has(s)); return s;}
function pub(r){
 return {code:r.code,format:r.format,host:r.host,started:r.started,players:r.players.map(p=>({id:p.id,name:p.name,team:p.team,money:p.money,squad:p.squad})),
 current:r.current?{id:r.current.id,name:r.current.name,role:r.current.role,base:r.current.base,bid:r.bid,bidder:r.bidder,bidderName:r.bidderName,endsAt:r.endsAt}:null,
 available:r.available.map(p=>({id:p.id,name:p.name,role:p.role,base:p.base})),log:r.log.slice(-15),finished:r.finished};
}
function emit(r){io.to(r.code).emit("state",pub(r));}
function timer(r){
 clearTimeout(r.timer);
 if(!r.bidder) return;
 r.endsAt=Date.now()+15000;
 r.timer=setTimeout(()=>{if(!rooms.has(r.code)||!r.current)return;
  if(r.bidder){let t=r.players.find(x=>x.id===r.bidder);if(t&&t.squad.length<11&&t.money>=r.bid){t.money=+(t.money-r.bid).toFixed(1);t.squad.push({...r.current,price:r.bid});r.log.push(`${r.current.name} sold to ${t.name} for ₹${r.bid} Cr`);}else r.log.push(`${r.current.name} went unsold`);}
  else r.log.push(`${r.current.name} went unsold`);
  r.current=null;r.bidder=null;r.bid=0;r.bidderName=null;r.endsAt=null;
  r.finished=r.players.every(p=>p.squad.length===11);
  emit(r);
 },15000);
}
io.on("connection",socket=>{
 socket.on("create",({name,format},cb)=>{
  name=String(name||"").trim().slice(0,20);
  if(!name)return cb({error:"Enter your name."});
  const c=code(),r={code:c,format:["T20","ODI","Test","IPL"].includes(format)?format:"T20",host:socket.id,started:false,players:[{id:socket.id,name,team:name,money:80,squad:[]}],available:pool.map(p=>({...p})),current:null,bid:0,bidder:null,bidderName:null,endsAt:null,log:[],finished:false,timer:null};
  rooms.set(c,r);socket.join(c);cb({code:c});emit(r);
 });
 socket.on("join",({code:c,name},cb)=>{
  c=String(c||"").trim().toUpperCase();name=String(name||"").trim().slice(0,20);
  const r=rooms.get(c);if(!r)return cb({error:"Room not found."});
  if(!name)return cb({error:"Enter your name."});
  if(r.started)return cb({error:"Auction already started."});
  if(r.players.length>=7)return cb({error:"Room is full (maximum 7)."});
  if(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))return cb({error:"Name already used in this room."});
  r.players.push({id:socket.id,name,team:name,money:80,squad:[]});socket.join(c);cb({code:c});emit(r);
 });
 socket.on("start",({code:c},cb)=>{
  const r=rooms.get(String(c||"").toUpperCase());if(!r)return cb({error:"Room not found."});
  if(socket.id!==r.host)return cb({error:"Only the host can start."});
  if(r.players.length<4)return cb({error:"At least 4 players must join."});
  r.started=true;r.log.push("Auction started! Host can nominate the first player.");emit(r);cb({ok:true});
 });
 socket.on("nominate",({code:c,playerId},cb)=>{
  const r=rooms.get(String(c||"").toUpperCase());if(!r)return cb({error:"Room not found."});
  if(socket.id!==r.host)return cb({error:"Only host can nominate players."});
  if(!r.started||r.current||r.finished)return cb({error:"Cannot nominate right now."});
  const p=r.available.find(x=>x.id===Number(playerId));if(!p)return cb({error:"Player unavailable."});
  r.available=r.available.filter(x=>x.id!==p.id);r.current=p;r.bid=p.base;r.bidder=null;r.bidderName=null;r.endsAt=null;r.log.push(`${p.name} is up for auction. Base price ₹${p.base} Cr.`);emit(r);cb({ok:true});
 });
 socket.on("bid",({code:c,amount},cb)=>{
  const r=rooms.get(String(c||"").toUpperCase());if(!r)return cb({error:"Room not found."});
  if(!r.current)return cb({error:"No player is up for auction."});
  const t=r.players.find(p=>p.id===socket.id);if(!t)return cb({error:"Join this room first."});
  if(t.squad.length>=11)return cb({error:"Your XI is complete."});
  if(t.money<Number(amount))return cb({error:"Not enough budget."});
  amount=Number(amount);
  const min=r.bidder?r.bid+0.5:r.current.base;
  if(!Number.isFinite(amount)||amount<min||amount>t.money)return cb({error:`Minimum next bid is ₹${min} Cr.`});
  r.bid=+amount.toFixed(1);r.bidder=socket.id;r.bidderName=t.name;r.log.push(`${t.name} bids ₹${r.bid} Cr for ${r.current.name}`);timer(r);emit(r);cb({ok:true});
 });
 socket.on("disconnect",()=>{
  for(const r of rooms.values()){
   const p=r.players.find(x=>x.id===socket.id);
   if(p){p.connected=false; if(r.current&&r.bidder===socket.id){r.log.push(`${p.name} disconnected; current bid remains open.`);}emit(r);}
  }
 });
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("Cricket Auction running on "+PORT));
