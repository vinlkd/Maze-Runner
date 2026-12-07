// Values describe the atmosphere that is visible now, rather than a preset
// applied immediately when a menu selection changes.
export const CLIMATES=Object.freeze({
  clear:{sun:3.8,fog:.00065,sky:0xc2cdbb,rain:0,wind:1,exposure:1.03,cloud:.08,cloudColor:0xc0c9ce,heat:0,storm:0,turbidity:5,rayleigh:1.6},
  heat:{sun:5.6,fog:.00095,sky:0xd4c49f,rain:0,wind:.4,exposure:1.2,cloud:.025,cloudColor:0xc9c8bf,heat:1,storm:0,turbidity:12,rayleigh:.9},
  cloudy:{sun:.65,fog:.0012,sky:0x9aa6a5,rain:0,wind:1.5,exposure:.95,cloud:.82,cloudColor:0xa4adb0,heat:0,storm:0,turbidity:20,rayleigh:.35},
  drizzle:{sun:.45,fog:.0018,sky:0x819393,rain:1400,wind:1.9,exposure:.94,cloud:.88,cloudColor:0x8e9a9f,heat:0,storm:0,turbidity:20,rayleigh:.35},
  storm:{sun:.15,fog:.0032,sky:0x414f59,rain:11000,wind:4.5,exposure:.84,cloud:.98,cloudColor:0x39434d,heat:0,storm:1,turbidity:20,rayleigh:.35},
});

function colorMix(a,b,t){
  let color=0;
  for(const shift of [16,8,0])color|=Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t)<<shift;
  return color;
}
const ease=t=>t*t*(3-2*t);

export function createWeatherTransition(initial='clear'){
  let target=initial,current={...CLIMATES[initial]},stages=[],start={...current},elapsed=0;
  function stage(values,duration,name){stages.push({values:{...values},duration,name});}
  function select(next){
    if(!CLIMATES[next]||next===target)return false;
    target=next;stages=[];start={...current};elapsed=0;
    const destination=CLIMATES[next];
    if(destination.rain>0&&current.cloud<.75){
      // Clouds and wind arrive before any precipitation or lightning.
      stage({...CLIMATES.cloudy,cloud:.85,wind:Math.min(2.2,destination.wind)},26,'forming-clouds');
      if(next==='storm')stage({...CLIMATES.drizzle},18,'first-rain');
      stage(destination,next==='storm'?32:24,'rain-building');
    }else if(destination.rain===0&&current.rain>0){
      // Rain dies away beneath an overcast sky before the sun comes back.
      stage({...current,rain:0,storm:0,heat:0,cloud:Math.max(.8,current.cloud)},20,'rain-easing');
      stage(destination,38,next==='heat'?'warming':'clearing');
    }else{
      stage(destination,36,next==='heat'?'warming':destination.rain>current.rain?'rain-building':destination.rain>0?'rain-easing':'sky-changing');
    }
    return true;
  }
  function update(dt){
    let remaining=Math.max(0,dt);
    while(stages.length&&remaining>0){
      const step=stages[0],amount=Math.min(remaining,step.duration-elapsed);elapsed+=amount;remaining-=amount;
      const t=ease(Math.min(1,elapsed/step.duration));
      for(const key of Object.keys(step.values))current[key]=key==='sky'||key==='cloudColor'?colorMix(start[key],step.values[key],t):start[key]+(step.values[key]-start[key])*t;
      if(elapsed>=step.duration){current={...step.values};stages.shift();start={...current};elapsed=0;}
    }
    return current;
  }
  return {select,update,get target(){return target;},get state(){return {...current};},get phase(){return stages[0]?.name||'stable';},get remaining(){return stages.reduce((sum,s)=>sum+s.duration,0)-elapsed;}};
}
