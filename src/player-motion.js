export function createPlayerMotion({gravity=26,jumpSpeed=10.5}={}){
  const state={feetY:0,groundY:0,verticalSpeed:0,grounded:true,velocityX:0,velocityZ:0};
  let jumpBuffer=0,coyoteTime=.1;
  return {
    state,
    reset(groundY=0){Object.assign(state,{feetY:groundY,groundY,verticalSpeed:0,grounded:true,velocityX:0,velocityZ:0});jumpBuffer=0;coyoteTime=.1;},
    requestJump(){jumpBuffer=.12;},
    horizontal(dt,targetX,targetZ){const braking=targetX===0&&targetZ===0,blend=1-Math.exp(-(braking?22:15)*dt);state.velocityX+=(targetX-state.velocityX)*blend;state.velocityZ+=(targetZ-state.velocityZ)*blend;return {dx:state.velocityX*dt,dz:state.velocityZ*dt};},
    vertical(dt,groundY,maxFeetY=Infinity){
      state.groundY=groundY;
      if(state.grounded&&groundY>=state.feetY-.05){state.feetY=groundY;state.verticalSpeed=0;}else if(groundY<state.feetY-.05)state.grounded=false;
      coyoteTime=state.grounded?.1:Math.max(0,coyoteTime-dt);
      if(jumpBuffer>0&&(state.grounded||coyoteTime>0)){state.verticalSpeed=jumpSpeed;state.grounded=false;jumpBuffer=0;coyoteTime=0;}
      jumpBuffer=Math.max(0,jumpBuffer-dt);
      if(!state.grounded){state.feetY+=state.verticalSpeed*dt-.5*gravity*dt*dt;state.verticalSpeed-=gravity*dt;
        if(state.feetY>maxFeetY){state.feetY=maxFeetY;state.verticalSpeed=Math.min(0,state.verticalSpeed);}
        if(state.feetY<=groundY){state.feetY=groundY;state.verticalSpeed=0;state.grounded=true;}
      }
      return state.feetY;
    },
  };
}
