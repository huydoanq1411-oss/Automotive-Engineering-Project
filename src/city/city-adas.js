/* Model-based assistance from simulation state; not camera perception. */
(function(root){
  'use strict';
  const catalog=typeof module!=='undefined'&&module.exports?require('../../assets/city-assets.json'):root.CityAssets;
  function width(car){return car.width??catalog.vehicles[car.kind]?.width??1.9;}
  function collisionTime(long,lat,vl,vlat,halfLong,halfLat){
    let enter=0,exit=4;
    for(const [p,v,half] of [[long,vl,halfLong],[lat,vlat,halfLat]]){
      if(Math.abs(v)<1e-8){if(Math.abs(p)>half)return Infinity;continue;}
      const a=(-half-p)/v,b=(half-p)/v;
      enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
      if(enter>exit)return Infinity;
    }
    return exit>=0?enter:Infinity;
  }
  // Measure the lead gap on the road curve, rather than its straight tangent.
  function leadGap(e,other){
    const points=e.path?.points;
    if(!points||points.length<2){
      const x=other.x-e.x,z=other.z-e.z,along=x*e.dx+z*e.dz;
      return along>0&&Math.abs(x*e.dz-z*e.dx)<(width(e)+width(other))/2+.3
        ?along-(e.length+(other.length||4.2))/2:Infinity;
    }
    let gap=Infinity;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if(b.s<e.s)continue;
      if(a.s>e.s+40)break;
      const span=b.s-a.s;if(span<1e-8)continue;
      const dx=(b.x-a.x)/span,dz=(b.z-a.z)/span;
      const along=(other.x-a.x)*dx+(other.z-a.z)*dz,at=a.s+along;
      if(along<0||along>span||at<=e.s||at>e.s+40)continue;
      const side=Math.abs((other.x-a.x)*dz-(other.z-a.z)*dx);
      const parallel=(other.dx??0)*dx+(other.dz??1)*dz;
      const lateral=-(other.dx??0)*dz+(other.dz??1)*dx;
      const halfSide=width(e)/2+Math.abs(parallel)*width(other)/2+Math.abs(lateral)*(other.length||4.2)/2+.3;
      if(side>=halfSide)continue;
      gap=Math.min(gap,at-e.s-e.length/2-Math.abs(parallel)*(other.length||4.2)/2-Math.abs(lateral)*width(other)/2);
    }
    return gap;
  }
  function evaluate(world){
    const e=world.ego,limit=world.limit;
    const result={ttc:Infinity,fcw:false,aeb:0,blindLeft:false,blindRight:false,crossTraffic:false,
      gap:Infinity,headway:Infinity,accTarget:limit,frontSpeed:0};
    if(world.adasMode==='off')return result;
    const objects=[...world.traffic,...(world.obstacle?[world.obstacle]:[])];
    for(const other of objects){
      if(other.waitingSpawn)continue;
      if(world.adasMode==='base'&&other.kind==='motorcycle')continue;
      const dx=other.x-e.x,dz=other.z-e.z;
      const long=dx*e.dx+dz*e.dz,lat=-dx*e.dz+dz*e.dx;
      if(Math.abs(long)>75||Math.abs(lat)>18)continue;
      const ox=other.dx??0,oz=other.dz??1,v=other.v||0;
      const parallel=ox*e.dx+oz*e.dz,sideways=-ox*e.dz+oz*e.dx;
      const halfLong=e.length/2+Math.abs(parallel)*(other.length||4.2)/2+Math.abs(sideways)*width(other)/2+.3;
      const halfLat=width(e)/2+Math.abs(sideways)*(other.length||4.2)/2+Math.abs(parallel)*width(other)/2+.25;
      const ttc=collisionTime(long,lat,v*parallel-e.v,v*sideways,halfLong,halfLat);
      if(long>-e.length/2&&Math.abs(long)>0.01)result.ttc=Math.min(result.ttc,ttc);
      if(ttc<3&&Math.abs(sideways)>.5)result.crossTraffic=true;
      if(long>-10&&long<4&&Math.abs(lat)>1.4&&Math.abs(lat)<5){
        if(lat<0)result.blindLeft=true;else result.blindRight=true;
      }
      if(long>0&&Math.abs(lat)<(width(e)+width(other))/2+.3&&parallel>.7){
        const gap=leadGap(e,other);
        if(gap<result.gap){result.gap=gap;result.frontSpeed=Math.max(0,v*parallel);}
      }
    }
    if(Number.isFinite(result.gap)){
      result.headway=e.v>.1?result.gap/e.v:Infinity;
      const standstillGap=2.5;
      // Khi xe trước dừng, khoảng bám giảm dần về 2,5 m; khi đang chạy vẫn giữ khoảng thời gian an toàn.
      const desiredGap=standstillGap+Math.max(result.frontSpeed,e.v*.7);
      const followTarget=Math.min(limit,result.frontSpeed+(result.gap-desiredGap)/1.1);
      // Xe trước vẫn chạy: giữ tốc độ bò tối thiểu thay vì dừng hẳn vì ACC.
      const crawlTarget=result.frontSpeed>.2?Math.min(result.frontSpeed,1.2):0;
      result.accTarget=Math.max(crawlTarget,Math.min(limit,followTarget));
      if(result.frontSpeed<.2&&result.gap<=standstillGap+.25)result.accTarget=0;
    }
    result.fcw=result.ttc<3;
    return result;
  }
  const api={evaluate,collisionTime,leadGap};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityADAS=api;
})(typeof window!=='undefined'?window:globalThis);
