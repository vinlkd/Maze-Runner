import test from 'node:test';
import assert from 'node:assert/strict';
import {CLIMATES,createWeatherTransition} from '../src/weather-transition.js';

test('clouds precede rain, and drizzle precedes thunderstorm intensity',()=>{
  const weather=createWeatherTransition();weather.select('storm');
  weather.update(15);
  assert.ok(weather.state.cloud>CLIMATES.clear.cloud);
  assert.equal(weather.state.rain,0);assert.equal(weather.state.storm,0);
  weather.update(11);
  assert.equal(weather.state.cloud,.85);assert.equal(weather.state.rain,0);
  weather.update(18);
  assert.equal(weather.state.rain,1400);assert.equal(weather.state.storm,0);
  weather.update(32);
  assert.deepEqual(weather.state,CLIMATES.storm);assert.equal(weather.phase,'stable');
});

test('rain ends under cloud cover before the sky clears or heats up',()=>{
  for(const next of ['clear','heat']){
    const weather=createWeatherTransition('storm');weather.select(next);weather.update(10);
    assert.ok(weather.state.rain>0&&weather.state.rain<11000);
    assert.equal(weather.state.cloud,CLIMATES.storm.cloud);assert.equal(weather.state.heat,0);
    weather.update(10);assert.equal(weather.state.rain,0);assert.equal(weather.state.cloud,.98);
    weather.update(38);assert.deepEqual(weather.state,CLIMATES[next]);
  }
});

test('changing a forecast mid-transition preserves the current atmosphere',()=>{
  const weather=createWeatherTransition();weather.select('storm');weather.update(35);
  const before=weather.state;weather.select('heat');
  assert.deepEqual(weather.state,before);
  weather.update(.01);
  assert.ok(Math.abs(weather.state.rain-before.rain)<1);
  weather.update(100);assert.deepEqual(weather.state,CLIMATES.heat);
});

test('all climate pairs transition continuously and finish at the chosen conditions',()=>{
  for(const from of Object.keys(CLIMATES))for(const to of Object.keys(CLIMATES)){
    const weather=createWeatherTransition(from);weather.select(to);
    assert.deepEqual(weather.state,CLIMATES[from]);
    for(let i=0;i<1200;i++){
      weather.update(.1);const state=weather.state;
      assert.ok(state.rain>=0&&state.rain<=11000);
      assert.ok(state.cloud>=0&&state.cloud<=1);
      if(state.rain>1)assert.ok(state.cloud>=.75);
    }
    assert.deepEqual(weather.state,CLIMATES[to]);assert.equal(weather.phase,'stable');
  }
});

test('transition duration is independent of frame rate and zero delta pauses it',()=>{
  const a=createWeatherTransition(),b=createWeatherTransition();a.select('storm');b.select('storm');
  for(let i=0;i<3600;i++)a.update(1/60);
  for(let i=0;i<600;i++)b.update(.1);
  for(const key of ['rain','cloud','sun','wind','storm'])assert.ok(Math.abs(a.state[key]-b.state[key])<.00001);
  const before=a.state;a.update(0);assert.deepEqual(a.state,before);
});
