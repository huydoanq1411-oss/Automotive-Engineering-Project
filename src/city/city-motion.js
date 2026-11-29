/* Visual motion only: never changes the physics path or collision checks. */
(function(root){
  'use strict';
  const C=typeof module!=='undefined'&&module.exports?require('./city-core'):root.CitySim;
  function pose(path,s){
    const position=C.sample(path,s);
    // A short chord across adjacent path segments gives a continuous heading.
    const behind=C.sample(path,Math.max(0,s-.8));
    const ahead=C.sample(path,Math.min(path.length,s+.8));
    const dx=ahead.x-behind.x,dz=ahead.z-behind.z;
    return {...position,heading:Math.hypot(dx,dz)>.0001?Math.atan2(dx,dz):Math.atan2(position.dx,position.dz)};
  }
  function dampAngle(current,target,dt,response=.09){
    const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));
    return current+delta*(1-Math.exp(-Math.max(0,dt)/response));
  }
  function interpolate(previous,current,alpha){
    return previous+(current-previous)*Math.max(0,Math.min(1,alpha));
  }
  const api={pose,dampAngle,interpolate};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityMotion=api;
})(typeof window!=='undefined'?window:globalThis);
