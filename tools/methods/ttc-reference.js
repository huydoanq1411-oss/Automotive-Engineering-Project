const {DT,sensorObjects}=require('../../src/adas/sim');
const COMMON={margin:0.1,confirmation_s:0.1,horizon_s:4,fcw_s:2.4,aeb1_s:1.5,aeb2_s:1,drac_fcw:2.5,drac_aeb1:3.5,drac_aeb2:5.5,hold_s:1,bsw_predict_s:1};
function ttc1d(e,o,margin=COMMON.margin){
  if(o.y<=e.y||Math.abs(o.x-e.x)>=(e.w+o.w)/2+margin)return Infinity;
  const gap=o.y-e.y-(e.l+o.l)/2,closing=e.v-o.v;
  return gap<=0?0:closing>0?gap/closing:Infinity;
}
function axisInterval(position,velocity,extent){
  if(Math.abs(velocity)<1e-12)return Math.abs(position)<extent?[-Infinity,Infinity]:null;
  const a=(-extent-position)/velocity,b=(extent-position)/velocity;return [Math.min(a,b),Math.max(a,b)];
}
function ttc2d(e,o,margin=COMMON.margin,horizon=COMMON.horizon_s){
  const x=axisInterval(o.x-e.x,o.vx-e.vx,(e.w+o.w)/2+margin);
  const y=axisInterval(o.y-e.y,o.v-e.v,(e.l+o.l)/2);
  if(!x||!y)return Infinity;
  const enter=Math.max(0,x[0],y[0]),exit=Math.min(x[1],y[1]);
  return enter<exit&&enter<=horizon?enter:Infinity;
}
function blindSpot(e,objects){
  const sides=[false,false];
  for(const o of objects)for(let k=0;k<2;k++)for(const t of [0,COMMON.bsw_predict_s]){
    const dx=(o.x+o.vx*t-e.x)*(k===0?-1:1),dy=o.y+o.v*t-e.y-e.v*t;
    if(dx>e.w/2+0.1&&dx<e.w/2+3.5&&dy>-(e.l/2+6)&&dy<1)sides[k]=true;
  }
  return sides;
}
function makeController(method){
  if(!['ttc1d_drac','ttc2d_drac'].includes(method))throw new Error('Unknown method');
  return S=>{
    const objects=sensorObjects(S),e=S.ego,out={fcw:false,aeb:0,bsw:blindSpot(e,objects),ttc:Infinity,areq:0};
    for(const [i,o]of objects.entries()){
      let ttc=o.y>e.y?(method==='ttc1d_drac'?ttc1d(e,o):ttc2d(e,o)):Infinity;
      if(ttc>COMMON.horizon_s)ttc=Infinity;
      o.conf=Number.isFinite(ttc)?o.conf+DT:0;S.others[i].conf=o.conf;
      if(o.conf>=COMMON.confirmation_s)out.ttc=Math.min(out.ttc,ttc);
      const gap=o.y-e.y-(e.l+o.l)/2,closing=e.v-o.v;
      if(o.y>e.y&&closing>0&&Math.abs(o.x-e.x)<(e.w+o.w)/2+COMMON.margin&&o.conf>=COMMON.confirmation_s)out.areq=Math.max(out.areq,closing*closing/(2*Math.max(gap,0.1)));
    }
    out.fcw=out.ttc<COMMON.fcw_s||out.areq>COMMON.drac_fcw;
    out.aeb=out.ttc<COMMON.aeb2_s||out.areq>COMMON.drac_aeb2?2:out.ttc<COMMON.aeb1_s||out.areq>COMMON.drac_aeb1?1:0;
    if(out.aeb){S.hold.level=Math.max(S.hold.level,out.aeb);S.hold.until=S.t+COMMON.hold_s;}
    else if(S.t<S.hold.until)out.aeb=S.hold.level;else S.hold.level=0;
    return out;
  };
}
module.exports={COMMON,ttc1d,ttc2d,axisInterval,blindSpot,makeController};
