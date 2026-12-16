import test from "node:test";
import assert from "node:assert/strict";
import {aggregate,heatmap} from "../../src/heatmap.mjs";
const point=(tick,x,vx=0,death=null,floor=1)=>({tick,x,y:12,vx,vy:0,death,floor});
const attempts=[
    {attempt:1,status:"lost",samples:[point(1,2),point(2,3,1),point(3,34,2,"fall"),
        point(4,36,0,null,2),point(5,2),point(6,5,0,"hit")]},
    {attempt:2,status:"won",samples:[point(1,2),point(2,2)]},
    {attempt:3,status:"running",samples:[point(1,4)]}
];
test("entries, dwell, outcomes and death location before respawn",()=>{
    const [a,b]=aggregate(attempts,10);
    assert.deepEqual([a.visits,a.ticks,a.seconds,a.wins,a.losses,a.deaths],[4,7,0.7,1,2,1]);
    assert.deepEqual([b.visits,b.ticks,b.risk,b.causes.fall],[2,2,0.5,1]);
    assert.deepEqual(b.events,[{attempt:1,tick:3,onset:3,cause:"fall",before:[3,12]}]);
    assert.deepEqual(b.groundTicks,{1:1,2:1});
    assert.equal(b.maxSpeed,20);
    assert.equal(b.meanAcceleration,100);
    assert.equal(b.braking,0);
    assert.equal(a.risk,0.25);
    assert.deepEqual(aggregate([],10),[]);
});
test("Wilson interval shrinks with independent repetitions, no fabricated empty cells",()=>{
    const width=rs=>{const [lo,hi]=aggregate(rs,10)[1].wilson95;return hi-lo};
    assert.ok(width(attempts)>width(Array(20).fill(attempts).flat()));
    assert.equal(aggregate([attempts[1]],10)[0].risk,0);
});
test("fall keeps pre-fall position even when death is delayed",()=>{
    const samples=[point(1,28),{...point(2,34),fallStart:true},point(3,34),point(4,34,0,"fall")];
    const event=aggregate([{attempt:1,status:"lost",samples}],10)[1].events[0];
    assert.deepEqual(event.before,[28,12]);
    assert.equal(event.onset,2);
    assert.equal(event.tick,4);
});
test("reject failed verification, ambiguous ball and missing ticks",()=>{
    assert.throws(()=>heatmap({},{valid:false},{}),/replay_mismatch/);
    assert.throws(()=>heatmap({},{valid:true},{frame:{balls:4}}),/multiple_balls/);
    assert.throws(()=>heatmap({},{valid:true,computed:{metrics:{},history:[{ticks:1}]}},
        {frame:{balls:1},attempts:[[]]}),/trace_mismatch/);
});
