/* Deterministic city simulation, shared by the browser and Node tests. */
(function (root) {
  'use strict';
  const ADAS=typeof module!=='undefined'&&module.exports?require('./city-adas'):root.CityADAS;
  const catalog=typeof module!=='undefined'&&module.exports?require('../../assets/city-assets.json'):root.CityAssets;
  const SIZE = 48, LANE = 2.8, RAIL_Z = 24;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const edgeKey = (a,b) => [a,b].sort((x,y)=>x-y).join('-');
  function findCrossings(points) {
    const result=[];
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      for(const [kind,key,line] of [['train','z',RAIL_Z]]) {
        if((a[key]-line)*(b[key]-line)<0) {
          const t=(line-a[key])/(b[key]-a[key]);
          result.push({kind,at:a.s+(b.s-a.s)*t,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
        }
      }
    }
    return result;
  }
  function createMap() {
    const nodes = Array.from({length:25},(_,id)=>({id,x:(id%5-2)*SIZE,z:(Math.floor(id/5)-2)*SIZE}));
    const edges = [];
    for (const n of nodes) for (const id of [n.id%5<4 ? n.id+1 : -1, n.id<20 ? n.id+5 : -1]) {
      if (id<0) continue;
      // A missing street makes an interior T-junction, rather than a decorative crossing.
      if (edgeKey(n.id,id)==='7-8') continue;
      edges.push({a:n.id,b:id,key:edgeKey(n.id,id),kind:edgeKey(n.id,id)==='11-12'?'construction':edgeKey(n.id,id)==='8-9'?'restricted':'open'});
    }
    return {nodes,edges};
  }
  function route(map,start,end) {
    const costs = new Map([[start,0]]), parents = new Map(), open = [start];
    while(open.length) {
      open.sort((a,b)=>costs.get(a)-costs.get(b)); const a=open.shift();
      if(a===end) { const result=[end]; while(result[0]!==start) result.unshift(parents.get(result[0])); return result; }
      for(const edge of map.edges) {
        if(edge.kind!=='open'||(edge.a!==a&&edge.b!==a)) continue;
        const b=edge.a===a?edge.b:edge.a, cost=costs.get(a)+distance(map.nodes[a],map.nodes[b]);
        if(cost<(costs.get(b)??Infinity)) { costs.set(b,cost); parents.set(b,a); if(!open.includes(b)) open.push(b); }
      }
    }
    return [];
  }
  function makePath(map,ids) {
    const points=[],stops=[],crossings=[]; let length=0;
    function add(p) {
      if(points.length) length+=distance(points.at(-1),p);
      points.push({...p,s:length});
    }
    const dir=(a,b)=>{const d=distance(a,b);return {x:(b.x-a.x)/d,z:(b.z-a.z)/d};};
    const offset=(p,d,t)=>({x:p.x+d.x*t-d.z*LANE,z:p.z+d.z*t+d.x*LANE});
    if(ids.length<2) return {points,stops,crossings,length};
    let d=dir(map.nodes[ids[0]],map.nodes[ids[1]]);
    add(offset(map.nodes[ids[0]],d,11));
    for(let i=1;i<ids.length;i++) {
      const node=map.nodes[ids[i]]; d=dir(map.nodes[ids[i-1]],node);
      const entry=offset(node,d,-11); add(entry);
      if(i===ids.length-1) {add(offset(node,d,-5));continue;}
      const next=dir(node,map.nodes[ids[i+1]]), start=length;
      const end=offset(node,next,11);
      const straight=d.x===next.x&&d.z===next.z;
      const control=straight?offset(node,d,0):{x:node.x-d.z*LANE-next.z*LANE,z:node.z+d.x*LANE+next.x*LANE};
      for(let j=1;j<=12;j++) {
        const t=j/12,u=1-t;
        add({x:u*u*entry.x+2*u*t*control.x+t*t*end.x,z:u*u*entry.z+2*u*t*control.z+t*t*end.z});
      }
      const degree=map.edges.filter(e=>e.a===node.id||e.b===node.id).length;
      stops.push({node:node.id,at:start,clear:length,axis:Math.abs(d.x)>.5?'ew':'ns',signal:degree>=3,turn:Math.abs(d.x-next.x)+Math.abs(d.z-next.z)>.1});
    }
    crossings.push(...findCrossings(points));
    return {points,stops,crossings,length};
  }
  function sample(path,s) {
    const pts=path.points;
    if(!pts.length) return {x:0,z:0,dx:0,dz:-1};
    let i=1; while(i<pts.length-1&&pts[i].s<s) i++;
    const a=pts[i-1]||pts[0],b=pts[i]||a,span=b.s-a.s,t=span?clamp((s-a.s)/span,0,1):0;
    const len=distance(a,b)||1;
    return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len};
  }
  function agent(map,id,ids,kind='sedan') {
    const path=makePath(map,ids),p=sample(path,0);
    const size=catalog.vehicles[kind]||catalog.vehicles.sedan;
    return {id,kind,ids,path,s:0,v:0,a:0,...p,reason:'ready',severity:'normal',arrived:false,ignoreRed:false,
      adasEquipped:id==='ego',...size};
  }
  // Khoảng trống giao thông thuần hình học cho xe nền, không tạo trạng thái ADAS.
  function trafficGap(e,other){
    const points=e.path?.points,width=car=>car.width??catalog.vehicles[car.kind]?.width??1.9;
    if(!points||points.length<2){
      const x=other.x-e.x,z=other.z-e.z,along=x*e.dx+z*e.dz;
      return along>0&&Math.abs(x*e.dz-z*e.dx)<(width(e)+width(other))/2+.3
        ?along-(e.length+(other.length||4.2))/2:Infinity;
    }
    let gap=Infinity;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];if(b.s<e.s)continue;if(a.s>e.s+40)break;
      const span=b.s-a.s;if(span<1e-8)continue;
      const dx=(b.x-a.x)/span,dz=(b.z-a.z)/span,along=(other.x-a.x)*dx+(other.z-a.z)*dz,at=a.s+along;
      if(along<0||along>span||at<=e.s||at>e.s+40)continue;
      const side=Math.abs((other.x-a.x)*dz-(other.z-a.z)*dx);
      const parallel=(other.dx??0)*dx+(other.dz??1)*dz,lateral=-(other.dx??0)*dz+(other.dz??1)*dx;
      const halfSide=width(e)/2+Math.abs(parallel)*width(other)/2+Math.abs(lateral)*(other.length||4.2)/2+.3;
      if(side>=halfSide)continue;
      gap=Math.min(gap,at-e.s-e.length/2-Math.abs(parallel)*(other.length||4.2)/2-Math.abs(lateral)*width(other)/2);
    }
    return gap;
  }
  function avoidTraffic(world,e) {
    const old=e.path,origin=sample(old,e.s);
    if(e.id==='ego'||e.avoiding||e.scripted||e.parked||world.t<(e.overtakeRetryAt||0))return false;
    const objects=[world.ego,...world.traffic,...(world.obstacle?[world.obstacle]:[])].filter(o=>o!==e&&!o.waitingSpawn);
    const blocker=objects.map(other=>({other,gap:trafficGap(e,other)}))
      .filter(item=>item.other!==world.obstacle&&item.gap>=0&&item.gap<22&&(item.other.v||0)<Math.max(.8,e.v+1))
      .sort((a,b)=>a.gap-b.gap)[0];
    if(!blocker)return false;
    // Quãng vượt ngắn cho xe máy, dài hơn cho ô tô; luôn kết thúc trước nút giao và đường ray.
    const motorcycle=e.kind==='motorcycle';
    const desired=motorcycle?16:30;
    const nextMarker=old.stops.find(m=>m.at>e.s);
    // Có thể vượt xuyên qua giao lộ thẳng đang xanh; vẫn cấm vượt khi cua hoặc phải dừng đèn.
    const nextStop=nextMarker&&(nextMarker.turn||nextMarker.signal&&phase(world)!==nextMarker.axis)?nextMarker.at:Infinity;
    const nextRail=Math.min(...old.crossings.filter(m=>m.at>e.s).map(m=>m.at),Infinity);
    const safeEnd=Math.min(e.s+desired,nextStop-(motorcycle ? .8 : 8),nextRail-14,old.length-2);
    if(safeEnd-e.s<(motorcycle?7:16))return false;
    const end=safeEnd;
    const shifts=motorcycle?[-1.15,1.15,-2.35,2.35]:[6-(e.width||1.9)/2-.05-LANE,(e.width||1.9)/2+.05-LANE];
    for(const shift of shifts){
      const raw=[];let safe=true;
      for(let s=e.s;s<=end;s+=.5){
        const p=sample(old,s),t=(s-e.s)/(end-e.s);
        if(p.dx*origin.dx+p.dz*origin.dz<.999){safe=false;break;}
        // Chuyển ngang sớm khi xe trước đang đứng, rồi chỉ nhập làn sau khi đã vượt qua thân xe.
        const offset=shift*Math.min(1,t*5,(1-t)*5);
        const q={...p,x:p.x-p.dz*offset,z:p.z+p.dx*offset};
        if(objects.some(o=>overlapVehicles({...e,...q,width:e.width+.5,length:e.length+1},o))||!safeRailPosition(world,q)){safe=false;break;}
        raw.push(q);
      }
      if(!safe)continue;
      let length=0;
      const points=raw.map((p,i)=>{if(i)length+=distance(raw[i-1],p);return {...p,s:length};});
      const remap=s=>length+s-end;
      points.push(...old.points.filter(p=>p.s>end).map(p=>({...p,s:remap(p.s)})));
      e.path={points,length:remap(old.length),stops:old.stops.filter(m=>m.at>end).map(m=>({...m,at:remap(m.at),clear:remap(m.clear)})),crossings:[]};
      e.path.crossings=findCrossings(points);e.s=0;e.avoiding=true;e.avoidEnd=length;e.overtakeCount=(e.overtakeCount||0)+1;e.stalledTime=0;
      return true;
    }
    return false;
  }
  function createWorld(options={}) {
    const requestedStart=Number.isInteger(options.start)?options.start:20;
    const requestedDestination=Number.isInteger(options.destination)?options.destination:4;
    const map=createMap(), world={map,t:0,signal:'auto',running:true,limit:7,locks:{},events:[],collisionCount:0,emergency:false,
      train:{pos:-132,speed:11,length:34,axis:'x',line:RAIL_Z},
      destination:requestedDestination,obstacle:null,adasMode:'vn',contactIds:new Set(),
      collisionSerial:0,collisionEvents:[],command:'auto',incident:null,
      randomTraffic:{enabled:false,seed:8347,nextAt:7,serial:0,lastKind:null,maxVehicles:36,cooldownIds:[]}};
    const initialRoute=route(map,requestedStart,requestedDestination);
    const start=initialRoute.length>1?requestedStart:20,destination=initialRoute.length>1?requestedDestination:4;
    world.destination=destination;
    world.ego=agent(map,'ego',route(map,start,destination),'sedan-sports');
    // Spread traffic over open streets in both directions, with a clear spawn gap.
    world.traffic=[];
    const streets=map.edges.filter(edge=>edge.kind==='open').flatMap(edge=>[[edge.a,edge.b],[edge.b,edge.a]]);
    // Bốn xe máy cho mỗi ô tô để mô phỏng mật độ giao thông đô thị Việt Nam.
    const roadFleet=catalog.fleet.filter(kind=>kind!=='motorcycle');
    const kinds=roadFleet.flatMap(kind=>['motorcycle','motorcycle',kind]);
    // Giữ tổng mật độ vừa sức bản đồ để hàng chờ không khóa chéo các giao lộ.
    for(let i=0;i<streets.length&&world.traffic.length<16;i++) {
      const [a,b]=streets[(i*17)%streets.length],end=(b+11+i*7)%25,tail=route(map,b,end);
      if(tail.length<2||tail[1]===a)continue;
      const vehicle=agent(map,'npc'+world.traffic.length,[a,...tail],kinds[world.traffic.length%kinds.length]);
      const clear=distance(vehicle,map.nodes[start])>18&&[world.ego,...world.traffic].every(other=>distance(vehicle,other)>vehicle.radius+other.radius+5);
      const offRails=Math.abs(vehicle.z-RAIL_Z)>vehicle.radius+4;
      if(clear&&offRails)world.traffic.push(vehicle);
    }
    world.adas=ADAS.evaluate(world);
    return world;
  }
  function phase(world) {
    if(world.signal!=='auto') return world.signal;
    // Mỗi hướng: xanh 10 giây, vàng 1 giây, rồi tất cả đỏ 3 giây.
    const t=world.t%28;
    return t<10?'ns':t<11?'ns-yellow':t<14?'all-red':t<24?'ew':t<25?'ew-yellow':'all-red';
  }
  function railRisk(world,crossing) {
    const rail=world[crossing.kind], coordinate=rail.axis==='x'?crossing.x:crossing.z;
    // Each crossing opens as soon as the tail clears its own road corridor.
    return rail.pos+rail.length/2>=coordinate-rail.speed*5-12 && rail.pos-rail.length/2<=coordinate+7;
  }
  function railOverlap(rail,p,radius=p.radius||2.1,from=rail.pos,to=rail.pos){
    const along=rail.axis==='x'?p.x:p.z,side=rail.axis==='x'?p.z:p.x;
    const da=rail.axis==='x'?Math.abs(p.dx||0):Math.abs(p.dz||0),ds=rail.axis==='x'?Math.abs(p.dz||0):Math.abs(p.dx||0);
    const halfLong=Math.max(radius,da*(p.length||0)/2+ds*(p.width||0)/2),halfSide=Math.max(radius,ds*(p.length||0)/2+da*(p.width||0)/2);
    return Math.abs(side-rail.line)<halfSide+1.8&&along>Math.min(from,to)-rail.length/2-halfLong&&along<Math.max(from,to)+rail.length/2+halfLong;
  }
  function safeRailPosition(world,p){return !['train'].some(kind=>railOverlap(world[kind],p));}
  function setCommand(world,command){
    if(!['auto','forward','brake','reverse'].includes(command))return false;
    world.command=command;world.emergency=false;
    if(command==='forward'&&world.ego.arrived){
      continueTraffic(world,world.ego);world.destination=world.ego.ids.at(-1);
    }
    if(command!=='reverse')world.ego.v=Math.max(0,world.ego.v);
    world.running=true;return true;
  }
  function reverseAgent(world,e,dt){
    // Change gear only after braking to rest; reverse along the driven route.
    if(e.v>.05){e.a=-5;e.v=Math.max(0,e.v-5*dt);e.reason='braking';e.severity='warning';return;}
    const speed=Math.min(1.8,Math.abs(e.v)+dt*1.5),nextS=Math.max(0,e.s-speed*dt),next={...e,...sample(e.path,nextS)};
    const blocked=!safeRailPosition(world,next)||[...world.traffic,...(world.obstacle?[world.obstacle]:[])].some(other=>!other.waitingSpawn&&distance(next,other)<e.radius+(other.radius||2.1));
    if(blocked||nextS===e.s||!clearVehicleMove(world,e,next)){e.v=0;e.a=0;e.reason='reverse-blocked';e.severity='warning';return;}
    Object.assign(e,next);e.s=nextS;e.v=-speed;e.a=-1.5;e.arrived=false;e.reason='reverse';e.severity='warning';
    world.adas=ADAS.evaluate(world);
  }
  function setDestination(world,id) {
    if(!Number.isInteger(id)||!world.map.nodes[id]) return false;
    const e=world.ego;
    if(e.s<.01&&!e.arrived) {
      const direct=route(world.map,e.ids[0],id);
      if(direct.length>1) {world.ego=agent(world.map,'ego',direct,'sedan-sports');world.destination=id;world.locks={};return true;}
      return false;
    }
    const marker=e.path.stops.find(m=>m.at>e.s+2),next=marker?.node??e.ids.at(-1);
    const ids=route(world.map,next,id);
    if(!ids.length||(ids.length===1&&!marker)) return false;
    const join=marker?.at??e.path.length,entry=sample(e.path,join),node=world.map.nodes[next];
    const points=e.path.points.filter(p=>p.s<join).map(p=>({...p}));
    points.push({x:entry.x,z:entry.z,s:join});let length=join;
    const stops=e.path.stops.filter(m=>m.at<join).map(m=>({...m}));
    if(ids.length>1) {
      const tail=makePath(world.map,ids),exit=sample(tail,0);
      const control={x:node.x-entry.dz*LANE-exit.dz*LANE,z:node.z+entry.dx*LANE+exit.dx*LANE};
      for(let j=1;j<=12;j++) {
        const t=j/12,u=1-t,p={x:u*u*entry.x+2*u*t*control.x+t*t*exit.x,z:u*u*entry.z+2*u*t*control.z+t*t*exit.z};
        length+=distance(points.at(-1),p);points.push({...p,s:length});
      }
      stops.push({node:next,at:join,clear:length,axis:Math.abs(entry.dx)>.5?'ew':'ns',signal:world.map.edges.filter(edge=>edge.a===next||edge.b===next).length>=3,turn:Math.abs(entry.dx-exit.dx)+Math.abs(entry.dz-exit.dz)>.1});
      const shift=length;
      for(const p of tail.points.slice(1))points.push({...p,s:p.s+shift});
      stops.push(...tail.stops.map(m=>({...m,at:m.at+shift,clear:m.clear+shift})));length+=tail.length;
    }
    const index=e.ids.indexOf(next);e.ids=[...e.ids.slice(0,index+1),...ids.slice(1)];
    e.path={points,stops,crossings:findCrossings(points),length};e.arrived=false;world.destination=id;
    log(world,'reroute');
    return true;
  }
  function log(world,text) {
    if(world.events[0]?.text===text) return;
    world.events.unshift({t:world.t,text}); world.events.length=Math.min(world.events.length,8);
  }
  function manageLocks(world) {
    const agents=[world.ego,...world.traffic], committed=new Set();
    for(const [node,id] of Object.entries(world.locks)) {
      const owner=agents.find(e=>e.id===id);
      const marker=owner?.path.stops.find(m=>m.node===Number(node)&&owner.s>=m.at-.5&&owner.s<=m.clear);
      if(marker&&!owner.arrived) committed.add(Number(node));
      else delete world.locks[node];
    }
    const candidates=[];
    for(const e of agents) if(!e.arrived)for(const marker of e.path.stops) {
      const gap=marker.at-e.s;
      if(gap>=-.5&&gap<20&&(!marker.signal||phase(world)===marker.axis))candidates.push({e,marker,gap});
    }
    candidates.sort((a,b)=>a.gap-b.gap);
    for(const {e,marker} of candidates) if(!committed.has(marker.node)&&!world.locks[marker.node])world.locks[marker.node]=e.id;
  }
  function continueTraffic(world,e){
    if(e.scripted||e.path.length-e.s>22)return;
    const end=e.ids.at(-1),previous=e.ids.at(-2),node=world.map.nodes[end];
    const options=world.map.edges.filter(edge=>edge.kind==='open'&&(edge.a===end||edge.b===end))
      .map(edge=>edge.a===end?edge.b:edge.a).filter(id=>id!==previous);
    if(!options.length)return;
    // Continue forward through the final junction, without stopping or reversing.
    e.visits=e.visits||{};
    options.sort((a,b)=>(e.visits[a]||0)-(e.visits[b]||0)||a-b);
    const load=id=>world.traffic.filter(other=>other!==e&&distance(other,world.map.nodes[id])<30).length;
    options.sort((a,b)=>load(a)-load(b)||(e.visits[a]||0)-(e.visits[b]||0)||((a*17+Number(e.id.slice(3))*7)%29)-((b*17+Number(e.id.slice(3))*7)%29));
    const next=options[0];e.visits[next]=(e.visits[next]||0)+1;
    const old=e.path, original=makePath(world.map,e.ids), join=original.length-6;
    // An arrived ego has already driven past the normal extension splice.
    // Join from its terminal position instead of rewriting the travelled bend.
    if(e.id==='ego'&&e.s>old.length-6){setDestination(world,next);return;}
    e.ids=[...e.ids,next];
    const extended=makePath(world.map,e.ids),shift=old.length-original.length;
    e.path={points:[...old.points.filter(p=>p.s<=join+shift),...extended.points.filter(p=>p.s>join).map(p=>({...p,s:p.s+shift}))],
      stops:[...old.stops,...extended.stops.filter(m=>m.at>=join).map(m=>({...m,at:m.at+shift,clear:m.clear+shift}))],
      crossings:[],length:extended.length+shift};
    e.path.crossings=findCrossings(e.path.points);e.arrived=false;
  }
  function clearanceBody(e,relaxed=false){
    if(relaxed)return {...e};
    const motorcycle=e.kind==='motorcycle';
    return {...e,length:(e.length||4.2)+(motorcycle?.8:.35),width:(e.width||1.9)+(motorcycle?.5:.35)};
  }
  function clearVehicleMove(world,e,next,relaxed=false){
    const travel=distance(e,next),angle=Math.abs(Math.atan2(e.dx*next.dz-e.dz*next.dx,e.dx*next.dx+e.dz*next.dz));
    const steps=Math.max(1,Math.ceil(travel/.2),Math.ceil(angle/.05));
    const objects=[world.ego,...world.traffic,...(world.obstacle?[world.obstacle]:[])];
    const extent=((e.length||4.2)+(e.width||1.9))/2;
    for(const other of objects){
      if(other===e||other.waitingSpawn)continue;
      const reach=extent+((other.length||4.2)+(other.width||1.9))/2+.6+travel;
      const separationX=e.x-other.x,separationZ=e.z-other.z;
      if(separationX*separationX+separationZ*separationZ>reach*reach)continue;
      const padded=clearanceBody(other,relaxed);
      for(let i=1;i<=steps;i++){
        const t=i/steps,dx=e.dx+(next.dx-e.dx)*t,dz=e.dz+(next.dz-e.dz)*t,n=Math.hypot(dx,dz)||1;
        const p={...e,x:e.x+(next.x-e.x)*t,z:e.z+(next.z-e.z)*t,dx:dx/n,dz:dz/n};
        if(!overlapVehicles(clearanceBody(p,relaxed),padded))continue;
        // A vehicle already inside the clearance margin can move away, never through.
        if(!overlapVehicles(p,other)&&distance(p,other)>distance(e,other)+1e-6)continue;
        return false;
      }
    }
    return true;
  }
  function junctionConflict(a,aMarker,b,bMarker){
    aMarker.conflicts??=new WeakMap();
    if(aMarker.conflicts.has(bMarker))return aMarker.conflicts.get(bMarker);
    const aEnd=aMarker.clear+(a.length||4.2)/2,bEnd=bMarker.clear+(b.length||4.2)/2;
    for(let sa=aMarker.at;sa<=aEnd;sa+=1){
      const ap={...a,...sample(a.path,sa)};
      for(let sb=bMarker.at;sb<=bEnd;sb+=1){
        const bp={...b,...sample(b.path,sb)};
        if(overlapVehicles(ap,bp)){aMarker.conflicts.set(bMarker,true);return true;}
      }
    }
    aMarker.conflicts.set(bMarker,false);return false;
  }
  function updateAgent(world,e,dt) {
    if(e.id==='ego'&&world.command==='reverse'){reverseAgent(world,e,dt);return;}
    if(e.arrived) return;
    // Xe nền chỉ dùng khoảng trống hình học; ADAS chỉ được đánh giá cho xe chính.
    const mustAvoid=other=>e.id!=='ego'||(world.adasMode!=='off'&&!(world.adasMode==='base'&&other.kind==='motorcycle'));
    let target=e.id==='ego'?world.limit:Math.min(e.parking?1.5:5.5,world.limit),reason='cruise',severity='normal',stopDistance=Infinity;
    if(e.adasEquipped){
      world.adas=ADAS.evaluate(world);
      target=Math.min(target,world.adas.accTarget);
    }
    const stop=(gap,why,level='warning')=>{if(gap<stopDistance){stopDistance=gap;reason=why;severity=level;}};
    if(e.adasEquipped&&world.adasMode!=='off'&&world.adas.ttc<1.8)stop(Math.max(0,e.v*(world.adas.ttc-.6)/2),'vehicle','danger');
    if(e.adasEquipped&&world.emergency) stop(0,'emergency','danger');
    if(e.adasEquipped&&world.command==='brake'){target=0;reason=e.v>.1?'braking':'stopped';severity='warning';}
    for(const crossing of e.path.crossings) {
      const gap=crossing.at-e.s-10;
      const approach=Math.max(18,e.v*e.v/(2*3)+e.v+3);
      if(gap>=-1&&gap<approach&&railRisk(world,crossing)) stop(Math.max(0,gap),crossing.kind,'danger');
      // Do not queue on the railway: reserve enough clear road on its far side.
      if(gap>=-1&&gap<35){
        const exit=sample(e.path,crossing.at+8);
        const queued=[world.ego,...world.traffic,...(world.obstacle?[world.obstacle]:[])].some(other=>{
          if(other===e||other.waitingSpawn)return false;
          const dx=other.x-exit.x,dz=other.z-exit.z,along=dx*exit.dx+dz*exit.dz,lateral=Math.abs(dx*exit.dz-dz*exit.dx);
          return along>-4&&along<12&&lateral<(e.width+(other.width||1.9))/2+.4;
        });
        if(queued&&gap<approach)stop(Math.max(0,gap),'rail-queue','warning');
      }
    }
    for(const marker of e.path.stops) {
      const gap=marker.at-e.s;
      const junctionClearance=(e.length||4.2)/2+.6;
      if(marker.turn&&gap>-18&&gap<20) {target=Math.min(target,3);if(reason==='cruise'){reason='turn';severity='warning';}}
      if(gap<-1||gap>45) continue;
      // Dừng theo đầu xe; nếu đầu xe đã qua vạch thì đi hết giao lộ, không đứng giữa nút giao.
      if(marker.signal&&!e.ignoreRed&&phase(world)!==marker.axis&&gap>junctionClearance)
        stop(Math.max(0,gap-junctionClearance),'red-light');
      // Nhường xe đối diện đang chạy trong cua, rồi đi tiếp ngay khi cua trống.
      const movingInside=[world.ego,...world.traffic].some(other=>{
        if(other===e||other.waitingSpawn||other.arrived||Math.abs(other.v)<=.25)return false;
        return other.path.stops.some(otherMarker=>otherMarker.node===marker.node&&
          other.s>=otherMarker.at+.5&&other.s<=otherMarker.clear+(other.length||4.2)/2+1&&
          junctionConflict(e,marker,other,otherMarker));
      });
      if(gap>junctionClearance&&movingInside)stop(Math.max(0,gap-junctionClearance),'yield');
      const lockOwner=world.locks[marker.node]&&[world.ego,...world.traffic].find(other=>other.id===world.locks[marker.node]);
      const ownerMarker=lockOwner?.path.stops.find(m=>m.node===marker.node&&lockOwner.s<=m.clear&&lockOwner.s>=m.at-20);
      const sameApproach=lockOwner&&ownerMarker&&marker.axis===ownerMarker.axis&&
        (lockOwner.x-e.x)*e.dx+(lockOwner.z-e.z)*e.dz>0&&
        sample(lockOwner.path,ownerMarker.at).dx*sample(e.path,marker.at).dx+
        sample(lockOwner.path,ownerMarker.at).dz*sample(e.path,marker.at).dz>.8;
      const lockConflict=lockOwner&&ownerMarker&&junctionConflict(e,marker,lockOwner,ownerMarker);
      if(gap>junctionClearance&&world.locks[marker.node]&&world.locks[marker.node]!==e.id&&!sameApproach&&lockConflict)
        stop(Math.max(0,gap-junctionClearance),'yield');
    }
    const objects=[world.ego,...world.traffic,...(world.obstacle?[world.obstacle]:[])].filter(other=>!other.waitingSpawn);
    for(const other of objects) {
      if(other===e) continue;
      if(!mustAvoid(other))continue;
      const rawGap=e.adasEquipped?ADAS.leadGap(e,other):trafficGap(e,other);
      const followingGap=e.adasEquipped?2.5:(e.parking ? .4 : e.kind==='motorcycle' ? .65 : .9);
      const gap=rawGap-followingGap;
      if(e.adasEquipped){
        const parallel=(other.dx??0)*e.dx+(other.dz??1)*e.dz;
        const active=world.demo||world.incident;
        const suddenBrake=(other.a??0)<-3||Boolean(other.scripted&&active?.kind==='lead_brake'&&world.t-active.start>.8);
        // ACC tự điều chỉnh tốc độ khi bám xe đang chạy; chỉ lập điểm dừng khi xe trước phanh gấp hoặc đã dừng.
        if(!other.scripted&&parallel>.7&&(other.v||0)>.2&&!suddenBrake)continue;
      }
      if(rawGap<(e.adasEquipped?35:22))stop(Math.max(0,gap),'vehicle',gap<6?'danger':'warning');
    }
    const remaining=e.path.length-e.s;
    if(remaining<18) stop(Math.max(0,remaining),'destination','normal');
    if(Number.isFinite(stopDistance)) target=Math.min(target,Math.sqrt(2*3*Math.max(0,stopDistance-(reason==='destination'?0:.5))));
    const desired=clamp((target-e.v)*2,-7,2),jerk=dt*12;
    e.a=clamp(desired,e.a-jerk,e.a+jerk);
    e.v=clamp(e.v+e.a*dt,0,target+1);
    if(target<.01&&e.v<.05) {e.v=0;e.a=0;}
    let movement=e.v*dt;
    if(Number.isFinite(stopDistance)) movement=Math.min(movement,Math.max(0,stopDistance));
    const next=sample(e.path,e.s+movement);
    const collisionDemo=e.id==='ego'&&world.adasMode==='off'&&world.demo;
    // Last-resort swept safety gate: never move the ego into an occupied footprint.
    for(const other of objects) if(!collisionDemo&&other!==e&&mustAvoid(other)&&distance(next,other)<e.radius+(other.radius||2.1)) {
      const current=distance(e,other);
      if(!overlapVehicles({...e,...next},other))continue;
      if(distance(next,other)<current) {movement=0;e.v=0;e.a=0;reason='vehicle';severity='danger';break;}
    }
    // Test the physical railway even on paths without crossing markers.
    const actualNext={...e,...sample(e.path,e.s+movement)};
    if(!collisionDemo&&movement>0&&!clearVehicleMove(world,e,actualNext,e.tightClearance)){movement=0;e.v=0;e.a=0;reason='vehicle';severity='danger';}
    for(const kind of ['train'])if(railOverlap(world[kind],actualNext)){movement=0;e.v=0;e.a=0;reason=kind;severity='danger';}
    e.s=Math.min(e.path.length,e.s+movement);Object.assign(e,sample(e.path,e.s));
    e.reason=reason;e.severity=severity;
    if(e.adasEquipped){
      world.adas.aeb=world.adasMode!=='off'&&severity==='danger'&&reason==='vehicle'?(e.a<-4||stopDistance<3?2:1):0;
      if(world.adas.fcw&&severity==='normal'){e.reason=world.adas.crossTraffic?'cross-traffic':'collision-risk';e.severity='warning';}
    }
    // manageLocks releases the current visit, without old visits clearing later reservations.
    if(remaining<.2) {e.arrived=true;e.v=0;e.reason='arrived';e.severity='normal';}
  }
  function step(world,dt=1/60) {
    dt=clamp(dt,0,.05);world.t+=dt;
    // Lưu tư thế gần nhất để có thể tách xe nền nếu hai thân xe vô tình chồng lên nhau.
    for(const e of world.traffic)if(!e.waitingSpawn)e.previousPose={x:e.x,z:e.z,dx:e.dx,dz:e.dz,s:e.s};
    updateRandomTraffic(world);
    updateDemoTraffic(world,dt);
    for(const kind of ['train']) {
      const r=world[kind];
      const nextPos=r.pos+r.speed*dt;
      const occupied=[world.ego,...world.traffic,...(world.obstacle?[world.obstacle]:[])].some(e=>!e.waitingSpawn&&railOverlap(r,e,e.radius||2.1,r.pos,nextPos));
      r.waiting=occupied;
      if(!r.waiting)r.pos=nextPos;
      if(r.pos>160+r.length)r.pos=-160-r.length;
    }
    const before=world.ego.reason;
    manageLocks(world);
    updateAgent(world,world.ego,dt);
    for(const e of world.traffic) {
      if(e.scripted||e.parked)continue;
      continueTraffic(world,e);
      updateAgent(world,e,dt);
      const unexplained=e.v<.08&&(e.reason==='cruise'||e.reason==='turn');
      e.unexplainedIdle=unexplained?(e.unexplainedIdle||0)+dt:0;
      e.tightClearance=e.unexplainedIdle>2;
      if(e.avoiding&&e.s>(e.avoidEnd||0)+1){delete e.avoiding;delete e.avoidEnd;}
      // Chuẩn bị vượt khi phải bò lâu phía sau xe chậm, không chờ đến lúc đứng hẳn.
      e.stalledTime=e.v<4.5&&e.reason==='vehicle'?(e.stalledTime||0)+dt:0;
      if(e.stalledTime>(e.kind==='motorcycle'?.4:.75)){
        const passed=avoidTraffic(world,e);e.overtakeRetryAt=world.t+(passed?6:3);e.stalledTime=0;
      }
    }
    if(world.ego.arrived&&world.pendingDestination!==undefined) {
      const ids=route(world.map,world.ego.ids.at(-1),world.pendingDestination);
      delete world.pendingDestination;
      if(ids.length>1) world.ego=agent(world.map,'ego',ids,'sedan-sports');
    }
    if(before!==world.ego.reason) log(world,world.ego.reason);
    detectContacts(world);
  }
  function overlapVehicles(a,b){
    const ax=a.dx??0,az=a.dz??1,bx=b.dx??0,bz=b.dz??1,dx=b.x-a.x,dz=b.z-a.z;
    for(const [ux,uz] of [[ax,az],[-az,ax],[bx,bz],[-bz,bx]]){
      const extent=e=>Math.abs((e.dx??0)*ux+(e.dz??1)*uz)*(e.length||4.2)/2+Math.abs(-(e.dz??1)*ux+(e.dx??0)*uz)*(e.width||catalog.vehicles[e.kind]?.width||1.9)/2;
      if(Math.abs(dx*ux+dz*uz)>=extent(a)+extent(b)-.02)return false;
    }
    return true;
  }
  function separateContact(world,a,b,agents){
    // Xe chính không bị dịch chuyển; chỉ xe giao thông nền lùi về tư thế an toàn gần nhất.
    const candidates=[a,b].filter(e=>e.id!=='ego'&&!e.parked).sort((x,y)=>(x.v||0)-(y.v||0));
    for(const e of candidates){
      const others=agents.filter(other=>other!==e);
      const clear=pose=>safeRailPosition(world,pose)&&others.every(other=>!overlapVehicles(pose,other));
      if(e.previousPose){
        const pose={...e,...e.previousPose};
        if(clear(pose)){Object.assign(e,e.previousPose);e.v=Math.max(e.v||0,1.2);e.reason='cruise';return true;}
      }
      if(e.scripted||!e.path?.points?.length)continue;
      for(let back=.25;back<=4;back+=.25){
        const s=Math.max(0,e.s-back),pose={...e,...sample(e.path,s)};
        if(!clear(pose))continue;
        e.s=s;Object.assign(e,sample(e.path,s));e.v=Math.max(e.v||0,1.2);e.reason='cruise';return true;
      }
    }
    return false;
  }
  function detectContacts(world){
    const contacts=new Set(),cells=new Map();
    const agents=[world.ego,...world.traffic,...(world.obstacle?[world.obstacle]:[])].filter(e=>!e.waitingSpawn);
    for(const a of agents){
      const cx=Math.floor(a.x/12),cz=Math.floor(a.z/12);
      for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)for(const b of cells.get(`${x},${z}`)||[]){
        if(distance(a,b)>(a.length||4.2)+(b.length||4.2))continue;
        if(!overlapVehicles(a,b))continue;
        // Xe tình huống ngẫu nhiên ưu tiên lùi về tư thế trước đó khi gặp xe nền,
        // tránh ghi nhận va chạm do hai luồng cập nhật đi vào cùng một khoảng trống.
        const incidentMerge=world.incident&&a.id!=='ego'&&b.id!=='ego'&&Boolean(a.scripted)!==Boolean(b.scripted);
        if(incidentMerge&&separateContact(world,a,b,agents)&&!overlapVehicles(a,b))continue;
        if(incidentMerge){
          const scripted=a.scripted?a:b,sign=(scripted.scriptSpeed||0)<0?-1:1;
          for(let back=.5;back<=12;back+=.5){
            const pose={...scripted,x:scripted.x-scripted.dx*back,z:scripted.z-scripted.dz*back};
            if(!safeRailPosition(world,pose)||agents.some(other=>other!==scripted&&overlapVehicles(pose,other)))continue;
            scripted.x=pose.x;scripted.z=pose.z;scripted.originLong-=sign*back;
            scripted.v=Math.max(1.2,Math.abs(scripted.scriptSpeed||0));
            scripted.reason='cruise';break;
          }
          if(!overlapVehicles(a,b))continue;
        }
        const key=[a.id,b.id].sort().join(':');contacts.add(key);
        if(!world.contactIds.has(key)){
          world.collisionCount++;
          world.collisionEvents.unshift({id:++world.collisionSerial,t:world.t,a:a.id,b:b.id,x:(a.x+b.x)/2,z:(a.z+b.z)/2});
          world.collisionEvents.length=Math.min(world.collisionEvents.length,20);log(world,'collision');
        }
        separateContact(world,a,b,agents);
      }
      const key=`${cx},${cz}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(a);
    }
    world.contactIds=contacts;
  }
  const scenarioKinds=['lead_brake','cutin','weave','passby','blind','squeeze','oncoming_edge','overtake','left_edge','reckless','side_by_side'];
  function scenarioSpecs(kind){
    return kind==='lead_brake'?[['sedan',19,0,5]]
      :kind==='weave'?[['motorcycle',14,-2,4],['motorcycle',23,2,4],['motorcycle',32,-1,4]]
      :kind==='squeeze'?[['sedan',21,-3,3],['sedan',21,3,3],['motorcycle',12,0,5]]
      :kind==='blind'?[['motorcycle',-3,-3,7]]
      :kind==='oncoming_edge'?[['motorcycle',38,2,-6]]
      :kind==='passby'?[['motorcycle',10,3.5,5]]
      :kind==='overtake'?[['motorcycle',-12,2.1,10],['motorcycle',-24,-.8,9]]
      :kind==='left_edge'?[['motorcycle',24,2.4,7],['motorcycle',38,2.1,8]]
      :kind==='reckless'?[['motorcycle',18,-1.8,8],['motorcycle',31,1.8,7]]
      :kind==='side_by_side'?[['motorcycle',24,-1.35,6],['motorcycle',24,1.35,6]]
      :[['motorcycle',18,5,3]];
  }
  function randomValue(world){const r=world.randomTraffic;r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;return r.seed/4294967296;}
  function enableRandom(world,enabled){world.randomTraffic.enabled=!!enabled;world.randomTraffic.nextAt=world.t+4+randomValue(world)*5;}
  function spawnIncident(world,requested,fromFar=false){
    if(requested&&!scenarioKinds.includes(requested))return false;
    if(world.demo||world.incident||world.ego.arrived||world.ego.s<1||world.command==='reverse')return false;
    // Không bơm thêm xe vào một hàng ùn; xe tình huống cũ vẫn ở lại và chạy như xe thường.
    if(!requested&&(world.ego.v<1||world.traffic.length>=world.randomTraffic.maxVehicles))return false;
    if(!requested&&world.randomTraffic.cooldownIds.length){
      const prior=world.traffic.filter(vehicle=>world.randomTraffic.cooldownIds.includes(vehicle.id));
      const cleared=prior.every(vehicle=>vehicle.v>.5&&distance(vehicle,world.ego)>32);
      if(!cleared)return false;
      world.randomTraffic.cooldownIds=[];
    }
    const e=world.ego,origin=sample(e.path,e.s);let maxLong=0;
    for(let s=e.s+2;s<Math.min(e.path.length,e.s+90);s+=2){const p=sample(e.path,s);if(p.dx*origin.dx+p.dz*origin.dz<.98)break;maxLong=s-e.s;}
    if(maxLong<24)return false;
    const index=Math.floor(randomValue(world)*scenarioKinds.length);
    for(let j=0;j<scenarioKinds.length;j++){
      const kind=requested||scenarioKinds[(index+j)%scenarioKinds.length];
      if(!requested&&kind===world.randomTraffic.lastKind)continue;
      const baseSpecs=scenarioSpecs(kind);
      // Tình huống tự động sinh từ xa; tình huống kiểm tra thủ công giữ nguyên vị trí.
      const longs=baseSpecs.map(([,long])=>long),minLong=Math.min(...longs),maxBase=Math.max(...longs);
      const room=Math.max(0,maxLong-3-maxBase),target=28+randomValue(world)*8;
      const rearOvertake=kind==='overtake';
      const shift=rearOvertake||requested&&!fromFar?0:Math.max(0,Math.min(room,target-minLong));
      if(rearOvertake&&e.s+minLong<3)continue;
      if(!rearOvertake&&(!requested||fromFar)&&minLong+shift<24)continue;
      const specs=baseSpecs.map(([vehicle,long,lat,v])=>[vehicle,long+shift,lat,requested&&!fromFar||kind!=='blind'?v:4]);
      if(!requested&&world.traffic.length+specs.length>world.randomTraffic.maxVehicles)continue;
      if(specs.some(([,long])=>long>maxLong-3))continue;
      const id=world.randomTraffic.serial+1;
      const vehicles=specs.map(([vehicle,long,lat,v],i)=>{
        const car=agent(world.map,`incident-${id}-${i}`,e.ids,vehicle);
        return {...car,scripted:true,continuationPath:e.path,originS:e.s,originLong:long,originLat:lat,scriptSpeed:v,x:origin.x+origin.dx*long-origin.dz*lat,z:origin.z+origin.dz*long+origin.dx*lat,dx:origin.dx,dz:origin.dz};
      });
      const occupied=[e,...world.traffic].filter(other=>!other.waitingSpawn);
      const crowded=vehicles.some(car=>!safeRailPosition(world,car)||occupied.some(other=>overlapVehicles(clearanceBody(car),clearanceBody(other))))||
        vehicles.some((car,i)=>vehicles.slice(i+1).some(other=>overlapVehicles(clearanceBody(car),clearanceBody(other))));
      if(crowded)continue;
      world.incident={kind,start:world.t,origin,maxLong,duration:requested&&!fromFar?9:14,ids:vehicles.map(car=>car.id)};
      world.randomTraffic.serial=id;world.randomTraffic.lastKind=kind;world.traffic.push(...vehicles);
      updateDemoTraffic(world);world.adas=ADAS.evaluate(world);log(world,'random-'+kind);return true;
    }
    return false;
  }
  function updateRandomTraffic(world){
    if(world.incident&&(world.t-world.incident.start>world.incident.duration||world.ego.arrived)){
      const ids=new Set(world.incident.ids);
      for(const e of world.traffic)if(ids.has(e.id)){
        const path=e.continuationPath;
        let at=e.originS,best=Infinity;
        for(let s=e.originS;s<path.length;s+=1){const p=sample(path,s),d=distance(e,p);if(d<best){best=d;at=s;}}
        const join=Math.min(path.length,at+8),p=sample(path,join),span=distance(e,p);
        e.path={points:[{x:e.x,z:e.z,s:0},{x:p.x,z:p.z,s:span},...path.points.filter(q=>q.s>join).map(q=>({...q,s:span+q.s-join}))],length:span+path.length-join,
          stops:path.stops.filter(m=>m.at>join).map(m=>({...m,at:span+m.at-join,clear:span+m.clear-join})),crossings:[]};
        e.path.crossings=findCrossings(e.path.points);e.s=0;e.arrived=false;e.waitingSpawn=false;
        delete e.scripted;delete e.continuationPath;
      }
      world.randomTraffic.cooldownIds=[...ids];
      world.incident=null;world.laneChangeBlocked=false;
      world.randomTraffic.nextAt=world.t+6+randomValue(world)*8;
    }
    if(world.randomTraffic.enabled&&!world.incident&&!world.demo&&world.t>=world.randomTraffic.nextAt){
      if(!spawnIncident(world))world.randomTraffic.nextAt=world.t+4+randomValue(world)*4;
    }
  }
  function guidance(world){
    const e=world.ego;
    if(world.collisionEvents[0]&&world.t-world.collisionEvents[0].t<1.8)return {action:'collision',title:'Va chạm · đạp thắng, dừng xe',level:'danger'};
    if(e.reason==='train')return {action:'stop',title:Math.abs(e.v)>.1?'Đạp thắng · dừng trước đường ray':'Dừng xe · chờ tàu đi qua',level:'danger'};
    if(e.reason==='rail-queue')return {action:'stop',title:Math.abs(e.v)>.1?'Giảm tốc · phía bên kia ray đang ùn xe':'Chờ đường phía bên kia ray thông thoáng',level:'warning'};
    if(world.command==='reverse')return {action:'reverse',title:e.reason==='reverse-blocked'?'Dừng lùi · có vật cản hoặc đã hết đường':e.v>.05?'Đạp thắng trước khi vào số lùi':'Đang lùi · kiểm tra phía sau',level:'warning'};
    if(world.emergency||world.command==='brake'||['red-light','yield','arrived'].includes(e.reason))return {action:'stop',title:Math.abs(e.v)>.1?'Đạp thắng · giảm tốc để dừng':'Dừng xe',level:world.emergency?'danger':'warning'};
    if(e.a<-1||world.adas.aeb)return {action:'brake',title:'Đạp thắng · giảm tốc tránh va chạm',level:'danger'};
    if(world.laneChangeBlocked)return {action:'hold-lane',title:'Giữ làn · xe máy ở điểm mù',level:'warning'};
    if(world.adas.fcw)return {action:'brake',title:'Cảnh báo nguy hiểm · chuẩn bị đạp thắng',level:'warning'};
    const ahead=sample(e.path,e.s+6),turn=e.dx*ahead.dz-e.dz*ahead.dx;
    if(Math.abs(turn)>.07)return {action:turn>0?'right':'left',title:turn>0?'Ôm cua phải · giữ tốc độ thấp':'Ôm cua trái · giữ tốc độ thấp',level:'normal'};
    if(e.a>.2)return {action:'forward',title:'Tiến lên · tăng tốc nhẹ',level:'normal'};
    return {action:e.v>.1?'forward':'stop',title:e.v>.1?'Tiến thẳng · giữ khoảng cách':'Dừng xe · chờ đường trống',level:e.severity};
  }
  function setADASMode(world,mode){
    if(!['off','base','vn'].includes(mode))return false;
    world.adasMode=mode;world.adas=ADAS.evaluate(world);
    if(mode==='off'){
      world.laneChangeBlocked=false;
      if(['vehicle','collision-risk','cross-traffic'].includes(world.ego.reason)){world.ego.reason='cruise';world.ego.severity='normal';}
    }
    return true;
  }
  function adasScenario(world,kind){
    if(!['lead_brake','cutin','weave','passby','blind','squeeze','oncoming_edge'].includes(kind))return false;
    scenario(world,'adas');world.demo={kind,start:world.t};world.limit=9;world.ego.v=7;
    world.train.pos=-190;
    const e=world.ego;
    const specs=scenarioSpecs(kind);
    world.traffic=specs.map(([vehicle,long,lat,v],i)=>({...agent(world.map,'npc'+i,e.ids,vehicle),scripted:true,originLong:long,originLat:lat,scriptSpeed:v}));
    updateDemoTraffic(world);world.adas=ADAS.evaluate(world);return true;
  }
  function updateDemoTraffic(world,dt=0){
    const active=world.demo||world.incident;if(!active)return;
    const elapsed=world.t-active.start,kind=active.kind,path=world.ego.path,origin=active.origin||sample(path,0);
    for(const e of world.traffic)if(e.scripted){
      // Kịch bản thủ công dừng ở cuối vùng quan sát để xe không chạy khỏi bản đồ.
      const rawT=elapsed-(e.railDelay||0),t=world.demo?Math.min(rawT,10):rawT;
      let long=e.originLong+e.scriptSpeed*t,lat=e.originLat,vl=e.scriptSpeed,vlat=0;
      if(kind==='lead_brake'){long=e.originLong+5*Math.min(t,1);vl=t<1?5:0;}
      if(kind==='cutin'){lat=5-Math.min(8,Math.max(0,t-.5)*2.8);vlat=t>.5&&t<.5+8/2.8?-2.8:0;}
      if(kind==='weave'){lat=2*Math.sin(t*1.3+e.originLat);vlat=2.6*Math.cos(t*1.3+e.originLat);}
      if(kind==='passby'){lat=-3.8-.45*Math.sin(t*2);vlat=-.9*Math.cos(t*2);}
      if(kind==='oncoming_edge'){lat=Math.max(.7,2-t*.3);vlat=lat>.7?-.3:0;}
      if(kind==='overtake'){
        // Xe máy tăng tốc từ phía sau, vượt bên trái rồi nhập lại làn.
        const merge=clamp((t-2.8)/1.4,0,1),side=e.originLat>0?2.5:-1.2;
        lat=side*(1-merge)+.25*merge;vlat=merge>0&&merge<1?-side/1.4:0;
      }
      if(kind==='left_edge'){
        // Bám mép trái và đảo nhẹ tay lái nhưng vẫn nằm trong phần đường.
        lat=e.originLat+.28*Math.sin(t*2.8+e.originLong);vlat=.784*Math.cos(t*2.8+e.originLong);
      }
      if(kind==='reckless'){
        // Luồn lách nhanh qua hai phía để tạo nguy cơ cắt mặt xe ego.
        lat=2.45*Math.sin(t*1.9+e.originLat);vlat=4.655*Math.cos(t*1.9+e.originLat);
      }
      if(kind==='side_by_side'){
        // Hai xe giữ đội hình hàng hai và dao động nhẹ trong phần đường.
        lat=e.originLat+.12*Math.sin(t*1.4+(e.originLat>0?0:Math.PI));
        vlat=.168*Math.cos(t*1.4+(e.originLat>0?0:Math.PI));
      }
      // Scripted traffic follows the road, including bends and the route end.
      // Keep the whole vehicle inside the 12-metre carriageway.
      const roadPath=e.continuationPath||path;
      const at=clamp((e.originS||0)+long,0,roadPath.length);
      const road=sample(roadPath,at),ahead=sample(roadPath,Math.min(roadPath.length,at+5));
      const margin=(e.width||1.9)/2+.35;
      const boundedLat=clamp(lat,-6+margin-LANE,6-margin-LANE);
      const turning=road.dx*ahead.dx+road.dz*ahead.dz<.99;
      if(boundedLat!==lat){lat=boundedLat;vlat=0;}
      if(turning){lat=0;vlat=0;}
      if(at===0||at===roadPath.length){vl=0;vlat=0;}
      const vx=road.dx*vl-road.dz*vlat,vz=road.dz*vl+road.dx*vlat,speed=Math.hypot(vx,vz);
      const next={...e,x:road.x-road.dz*lat,z:road.z+road.dx*lat,dx:speed?vx/speed:road.dx,dz:speed?vz/speed:road.dz};
      if(!safeRailPosition(world,next)){e.railDelay=(e.railDelay||0)+dt;e.v=0;continue;}
      // Mọi xe kịch bản đều phải qua cổng va chạm vật lý, kể cả khi chạy thủ công.
      if(dt>0&&!clearVehicleMove(world,e,next)){
        e.scriptBlockedTime=(e.scriptBlockedTime||0)+dt;e.railDelay=(e.railDelay||0)+dt;e.v=0;continue;
      }
      e.scriptBlockedTime=0;
      Object.assign(e,{...next,v:speed,dx:speed?vx/speed:origin.dx,dz:speed?vz/speed:origin.dz,waitingSpawn:false});
      // Render scripted motion through the same interpolation path as ordinary traffic.
      e.path={points:[{x:e.x,z:e.z,s:0},{x:e.x+e.dx,z:e.z+e.dz,s:1}],stops:[],crossings:[],length:1};e.s=0;
    }
    if(kind==='blind'){
      const blocked=world.adasMode!=='off'&&ADAS.evaluate(world).blindLeft;
      world.laneChangeBlocked=blocked;
      if(blocked)log(world,'blind-blocked');
      else if(elapsed>1&&!active.changed&&!world.incident){
        active.changed=true;
        // Shift the remaining lane gradually over 16 metres.
        for(const s of [world.ego.s,Math.min(path.length,world.ego.s+16)])if(!path.points.some(p=>Math.abs(p.s-s)<.001))path.points.push({...sample(path,s),s});
        path.points.sort((a,b)=>a.s-b.s);
        for(const p of path.points){const shift=-3*clamp((p.s-world.ego.s)/16,0,1);p.x-=origin.dz*shift;p.z+=origin.dx*shift;}
      }
    }
  }
  function scenario(world,kind) {
    world.incident=null;world.randomTraffic.enabled=false;world.command='auto';
    world.demo=null;world.laneChangeBlocked=false;world.contactIds=new Set();world.collisionCount=0;
    world.locks={};world.obstacle=null;world.emergency=false;world.pendingDestination=undefined;
    world.traffic=[];world.signal='ns';world.running=true;
    let ids;
    if(kind==='train') {ids=[15,10,5];world.train.pos=-155;world.train.speed=11;}
    else if(kind==='red') {ids=[20,15,10];world.signal='all-red';}
    else {ids=[20,15,10];world.signal='ns';}
    world.ego=agent(world.map,'ego',ids,'sedan-sports');world.destination=ids.at(-1);
    if(kind==='vehicle') {const p=sample(world.ego.path,16);world.obstacle={...p,id:'obstacle',kind:'delivery',v:0,length:4.2,radius:2.1};}
    log(world,'scenario-'+kind);
  }
  const api={SIZE,LANE,RAIL_Z,createMap,route,makePath,sample,createWorld,step,phase,railRisk,railOverlap,safeRailPosition,setDestination,scenario,adasScenario,setADASMode,setCommand,enableRandom,spawnIncident,avoidTraffic,overlapVehicles,guidance,edgeKey};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CitySim=api;
})(typeof window!=='undefined'?window:globalThis);
