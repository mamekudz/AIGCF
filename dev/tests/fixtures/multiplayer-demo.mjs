import {room,verifyMatch} from "../../../src/multiplayer.mjs";

// Extension fixture only. Reach separate switches, then press together.
export const switches={
    game:"fixture/switches@1", modes:["coop","race"],
    init:()=>[2,4],
    view:(world,i)=>({remaining:world[i]}),
    valid:a=>["move","wait","press"].includes(a),
    step(world,actions,mode) {
        const next=world.map((d,i)=>Math.max(0,d-Number(actions[i]==="move")));
        const pressed=actions.map((a,i)=>a==="press" && world[i]===0);
        const outcome=pressed.every(Boolean) ? (mode==="coop"?"solved":"tie")
            : mode==="race" && pressed.some(Boolean) ? "seat-"+pressed.indexOf(true) : null;
        return {world:next,outcome};
    }
};
export const bots=["scout","partner"].map(id=>({
    id,kind:"bot",revision:1,games:[switches.game],play:true,share:true
}));

export function scout({tick,channel,view}) {
    if (view.remaining) return {tick,action:"move"};
    if (channel==="off") return {tick,action:"press"};
    if (tick===2) return {tick,action:"wait",message:{type:"sync",at:5}};
    return {tick,action:tick>=5?"press":"wait"};
}
export function partner() {
    let at=0;
    return ({tick,view,messages})=>{
        for (const m of messages) if (m.type==="sync") at=m.at;
        return {tick,action:view.remaining?"move":tick<at?"wait":"press"};
    };
}
export function demo(channel="team") {
    const match=room(switches,bots,{channel,start:10});
    const [a,b]=bots.map(p=>match.register(p.id));
    a.auto();
    b.auto();
    match.advance(10);
    const follow=partner();
    while (!match.finished) {
        a.submit(scout(a.observe()));
        b.submit(follow(b.observe()));
    }
    const record=match.record();
    return {record,digest:verifyMatch(switches,record)};
}
if (import.meta.main) console.log(JSON.stringify(demo(),null,2));
