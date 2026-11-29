/* Local collision sound; unlocked by a user interaction, no audio downloads. */
(function(root){
  'use strict';
  function create(){
    let context=null,enabled=true,lastImpact=-Infinity,lastADAS=-Infinity,played=0;
    async function unlock(){
      if(!enabled)return;
      const Audio=root.AudioContext||root.webkitAudioContext;if(!Audio)return;
      if(!context)context=new Audio();
      if(context.state==='suspended')await context.resume();
    }
    function playCollision(){
      if(!enabled||!context||context.state!=='running'||context.currentTime-lastImpact<.12)return false;
      const now=context.currentTime;lastImpact=now;
      const buffer=context.createBuffer(1,Math.floor(context.sampleRate*.28),context.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
      const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
      source.buffer=buffer;filter.type='lowpass';filter.frequency.value=1300;
      gain.gain.setValueAtTime(.32,now);gain.gain.exponentialRampToValueAtTime(.001,now+.28);
      source.connect(filter);filter.connect(gain);gain.connect(context.destination);source.start(now);source.stop(now+.3);
      const bass=context.createOscillator(),bassGain=context.createGain();bass.frequency.setValueAtTime(110,now);bass.frequency.exponentialRampToValueAtTime(35,now+.22);
      bassGain.gain.setValueAtTime(.2,now);bassGain.gain.exponentialRampToValueAtTime(.001,now+.25);
      bass.connect(bassGain);bassGain.connect(context.destination);bass.start(now);bass.stop(now+.26);
      source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};bass.onended=()=>{bass.disconnect();bassGain.disconnect();};played++;return true;
    }
    function playADAS(level='warning'){
      if(!enabled||!context||context.state!=='running'||context.currentTime-lastADAS<.45)return false;
      const now=context.currentTime;lastADAS=now;
      const oscillator=context.createOscillator(),gain=context.createGain();
      oscillator.type='sine';oscillator.frequency.value=level==='intervention'?880:660;
      gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.12,now+.015);gain.gain.exponentialRampToValueAtTime(.001,now+.16);
      oscillator.connect(gain);gain.connect(context.destination);oscillator.start(now);oscillator.stop(now+.17);
      oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};return true;
    }
    return {unlock,playCollision,playADAS,setEnabled(value){enabled=!!value;},get enabled(){return enabled;},get played(){return played;},get state(){return context?.state||'locked';}};
  }
  root.CityAudio={create};
})(window);
