// Frozen practice baseline tuned on public stage 1, seed 7.
// No engine imports, hidden matrix, future observations or level-specific move list.
export const agent={
    model:"Bolo tracking baseline",modelVersion:"1.0",method:"classical",
    botVersion:"1.0.0",rulesVersion:"tracking-1",study:"retry",
    knowledge:"Tuned on original stage 1 seed 7. Public practice only.",
    trainingSet:"original/1/7",checkpoint:"tracking-1"
};
const clamp=n=>Math.max(-16,Math.min(16,Math.round(n)));
export function steer({tick,research:{ball:b,paddle:p}},swing=23){
    // Lead horizontally. Vary contact along the paddle and alternate attack and retreat.
    const offset=Math.sin((tick+58)/10)*swing;
    return {ticks:4,dx:clamp((b.x-p.x+offset+b.vx*3)/6),
        dy:clamp((b.y-p.y+(tick%48<24?10:48))/6)};
}

