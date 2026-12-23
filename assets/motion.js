// Closed-form damped spring: seek-safe, with exact endpoints and no running simulation.
// Damping .67 gives a small visible overshoot; .75 keeps dense photo rows separated.
window.RecapMotion = {
  spring(progress, damping = 0.67) {
    const p = Math.max(0, Math.min(1, progress));
    if (p === 0 || p === 1) return p;
    const frequency = 14;
    const decay = damping * frequency;
    const oscillation = frequency * Math.sqrt(1 - damping * damping);
    const position = t => 1 - Math.exp(-decay * t) *
      (Math.cos(oscillation * t) + decay / oscillation * Math.sin(oscillation * t));
    return position(p) + p * (1 - position(1));
  }
};

// Music clock: source starts at 00:50. All placements quantized to 60fps.
window.RecapTiming=(()=>{
 const anchors=[[0, 0], [0.32, 0.45], [1, 0.95], [1.68, 1.45], [2.36, 1.95], [3.01, 2.45], [4.6, 2.6], [5.48, 3.183333333333333], [6.18, 4.166666666666667], [6.3, 4.283333333333333], [6.35, 4.333333333333333], [8.1, 4.6], [15.92, 12.6], [16.75, 13.266666666666667], [18.3, 13.933333333333334], [19.3, 14.6], [20.6, 15.266666666666667], [20.72, 15.433333333333334], [21.6, 15.933333333333334], [22, 16.266666666666666], [22.85, 17.266666666666666], [23.45, 17.933333333333334], [23.8, 18.266666666666666], [24.3, 18.6], [24.7, 18.933333333333334], [25.9, 20.266666666666666], [26.15, 20.6], [27.15, 21.266666666666666], [28.5, 22.266666666666666], [28.8, 22.6], [29, 22.933333333333334], [29.95, 23.6], [30, 23.666666666666668]];
 function map(t,from,to){
  for(let i=1;i<anchors.length;i++)if(t<=anchors[i][from]){const a=anchors[i-1],b=anchors[i];return a[to]+(b[to]-a[to])*(t-a[from])/(b[from]-a[from]);}
  return anchors[anchors.length-1][to];
 }
 return {duration:36,handoffSpring:t=>{const p=Math.max(0,Math.min(1,(t-3.183333333333333)/1.7));return window.RecapMotion.spring(Math.pow(p,1.8),.68)},handoff:t=>{const p=Math.max(0,Math.min(1,(t-3.183333333333333)/1.7));return p*p*p*(p*(p*6-15)+10)},toDesign:t=>map(t,1,0),toTime:t=>map(t,0,1)};
})();
