import test from "node:test";
import assert from "node:assert/strict";
import {room,verifyMatch} from "../../src/multiplayer.mjs";
import {bots,switches,demo} from "./fixtures/multiplayer-demo.mjs";

function setup(options={}) {
    const m=room(switches,bots,options);
    const [a,b]=bots.map(p=>m.register(p.id));
    a.auto();
    b.auto();
    return {m,a,b};
}
const move={tick:0,action:"move"};
test("autonomous rendezvous and silent control replay without agents",()=>{
    for (const channel of ["team","off"]) {
        const {record,digest}=demo(channel);
        assert.equal(record.end.reason,"solved");
        assert.equal(record.end.tick,channel==="team"?6:5);
        if (channel==="team") assert.equal(record.events[4].inputs[1].action,"wait");
        assert.equal(record.events.flatMap(e=>e.messages).length,Number(channel==="team"));
        assert.equal(verifyMatch(switches,JSON.parse(JSON.stringify(record))),digest);
        assert.equal(demo(channel).digest,digest);
        record.events[0].inputs[1].action="wait";
        assert.throws(()=>verifyMatch(switches,record),/replay/);
    }
});
test("grants, private challenge, terms and scheduled start",()=>{
    const m=room(switches,[...bots,{...bots[0],id:"guest"},{...bots[0],id:"old",games:["fixture/switches@0"]}],{start:10});
    for (const id of ["old","unknown"]) assert.throws(()=>m.register(id),/unauthorized/);
    const a=m.register("scout"), b=m.register("partner"), c=m.register("guest");
    assert.throws(()=>m.register("scout"));
    a.offer("partner");
    assert.deepEqual(c.search(),[]);
    const [offer]=b.search();
    offer.rules.start=0;
    assert.throws(()=>b.accept(offer),/offer/);
    b.accept(b.search()[0]);
    m.advance(9);
    assert.throws(()=>a.observe(),/inactive/);
    m.advance(10);
    assert.throws(()=>c.observe(),/inactive/);
    assert.deepEqual(a.observe().view,{remaining:2});
    assert.deepEqual(b.observe().view,{remaining:4});
    b.disconnect();
    assert.throws(()=>a.submit(move),/inactive/);
    verifyMatch(switches,m.record());
});
test("lockstep, delayed messages, sender binding and quota",()=>{
    const {a,b,m}=setup({channel:"team",messages:1});
    const message={type:"sync",at:3};
    assert.throws(()=>a.submit({...move,message:{...message,from:"partner"}}));
    a.submit({...move,message});
    message.at=9;
    assert.throws(()=>a.submit(move),/tick/);
    assert.deepEqual(b.observe().messages,[]);
    b.submit(move);
    assert.deepEqual(b.observe().messages,[{from:"scout",tick:0,type:"sync",at:3}]);
    assert.deepEqual(a.observe().messages,[]);
    assert.throws(()=>a.submit(move),/tick/);
    assert.throws(()=>a.submit({...move,tick:1,message}),/communication/);
    m.stop();
    assert.throws(()=>b.observe(),/inactive/);
    verifyMatch(switches,m.record());
});
test("silence, consent, timeout and tick limit",()=>{
    const denied=room(switches,[{...bots[0],share:false}],{channel:"team"});
    assert.throws(()=>denied.register("scout"),/consent/);
    const {a,m}=setup();
    assert.throws(()=>a.submit({...move,message:{type:"sync",at:2}}),/communication/);
    a.submit(move);
    m.timeout();
    assert.equal(m.record().events.length,0);
    verifyMatch(switches,m.record());
    const limited=setup({ticks:1});
    limited.b.submit(move);
    limited.a.submit(move);
    assert.equal(limited.m.record().end.reason,"limit");
    verifyMatch(switches,limited.m.record());
});
test("race respects seat order regardless of arrival order",()=>{
    const {a,b,m}=setup({mode:"race"});
    for (let tick=0;tick<3;tick++) {
        b.submit({tick,action:"move"});
        a.submit({tick,action:tick===2?"press":"move"});
    }
    assert.equal(m.record().end.reason,"seat-0");
    verifyMatch(switches,m.record());
});

test("revoked handles cannot act after re-registration",()=>{
    const m=room(switches,bots);
    const old=m.register("scout");
    old.offer();
    old.disconnect();
    const a=m.register("scout"), b=m.register("partner");
    assert.deepEqual(b.search(),[]);
    assert.throws(()=>old.offer(),/unavailable/);
    a.auto();
    b.auto();
    for (const op of [old.observe,old.disconnect,()=>old.submit(move)])
        assert.throws(op,/inactive/);
    a.submit(move);
    b.submit(move);
    assert.equal(a.observe().tick,1);
});

test("three seats, mixed participants, independent counter adapter and ordered team messages",()=>{
    const counter={
        game:"fixture/counter@1",seats:3,modes:["coop"],init:()=>0,
        view:(total,seat)=>({total,seat}),valid:a=>a===1,
        step:(total,actions)=>({world:total+actions.length,outcome:total===3?"solved":null})
    };
    const people=[...bots,{...bots[0],id:"human",kind:"human"}].map(p=>({...p,games:[counter.game]}));
    const m=room(counter,people,{channel:"team"});
    const [a,b,c]=people.map(p=>m.register(p.id));
    assert.throws(()=>a.offer("partner"),/reservation/);
    a.auto();
    b.auto();
    assert.throws(a.observe,/inactive/);
    c.auto();
    assert.deepEqual(c.observe().view,{total:0,seat:2});
    const messages=[
        {type:"plan",plan:"p",steps:["left","right"]},
        {type:"intent",subject:"left",until:2},
        {type:"warning",subject:"ice",until:1},
        {type:"assign",plan:"p",role:"lead",task:"left"},
        {type:"ack",plan:"p",accepted:true},
        {type:"observation",subject:"clear",until:2}
    ];
    for (let tick=0;tick<2;tick++) {
        c.submit({tick,action:1,message:messages[tick*3+2]});
        b.submit({tick,action:1,message:messages[tick*3+1]});
        if (!tick) assert.equal(a.observe().view.total,0);
        a.submit({tick,action:1,message:messages[tick*3]});
        if (!tick) assert.deepEqual(c.observe().messages.map(m=>m.from),["scout","partner"]);
    }
    const log=JSON.parse(JSON.stringify(m.record()));
    assert.equal(log.end.reason,"solved");
    verifyMatch(counter,log);
    log.events[1].messages[1].accepted=false;
    assert.throws(()=>verifyMatch(counter,log),/replay/);
});

test("text needs unanimous opt-in, byte limits and strict message schemas",()=>{
    const options={channel:"team",text:true,ticks:2};
    assert.throws(()=>room(switches,bots,options).register("partner"),/consent/);
    const {a}=setup({channel:"team"});
    assert.throws(()=>a.submit({...move,message:{type:"text",text:"hi"}}),/text/);
    const m=room(switches,bots.map(p=>({...p,text:true})),options);
    const [host,guest]=bots.map(p=>m.register(p.id));
    host.auto();
    guest.auto();
    for (const message of [{type:"text",text:"ä".repeat(129)},{type:"plan",plan:"p",steps:[]},
        {type:"warning",subject:"ice",until:0},{type:"ack",plan:"p",accepted:1},{type:"unknown"}])
        assert.throws(()=>host.submit({...move,message}));
    const text="ä".repeat(128);
    host.submit({...move,message:{type:"text",text}});
    guest.submit(move);
    assert.equal(guest.observe().messages[0].text,text);
    m.stop();
    verifyMatch(switches,m.record());
});
