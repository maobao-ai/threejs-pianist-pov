const start=.300, snap=11/30, release=.414, stop=1194/30;
const turn=2*Math.PI*27, phase=.24, k=1.43/(stop-release);
// Follow the original contact until F11 and spread the remaining push across 47 ms.
const smooth=x=>x*x*(3-2*x), area=x=>x**3*(1-.5*x);
const wind=t=>10.755*.114*area((t-start)/.114);
const initial=10.755*smooth((snap-start)/.114),pulse=release-snap;
// Dry bearing friction + quadratic air drag: w' = -k*A - (k/A)*w*w.
const coast=u=>-Math.log(Math.cos(k*u))/k;
const A=(turn-wind(snap)-initial*pulse/2)/(coast(stop-release)+Math.tan(k*(stop-release))*pulse/2);
const peak=A*Math.tan(k*(stop-release));
// Preserve the angle and speed at 30s. Integrate the new decreasing speed
// profile exactly, including the short final friction ramp into rest.
const tail=stop-30, ramp=.18, power=3.3, slope=.15;
const v=A*Math.tan(k*tail), mean=A*coast(tail)/(tail*v);
const glide=(mean-slope/2-(1-slope)/(power+1))/(1-ramp/(2*tail)-1/(power+1));
const drag=1-slope-glide;
export function spin(t){
  if(t<=start)return {angle:phase+turn,speed:0};
  if(t>=stop)return {angle:phase,speed:0};
  if(t<snap)return {angle:phase+turn-wind(t),speed:10.755*smooth((t-start)/.114)};
  if(t<release){
    const x=(t-snap)/pulse;
    return {angle:phase+turn-wind(snap)-pulse*(initial*x+(peak-initial)*area(x)),speed:initial+(peak-initial)*smooth(x)};
  }
  if(t<30)return {angle:phase+A*coast(stop-t),speed:A*Math.tan(k*(stop-t))};
  const u=stop-t, x=u/tail, g=u<ramp?ramp*area(u/ramp):u-ramp/2;
  return {
    angle:phase+v*(glide*g+u*(slope*x/2+drag*x**power/(power+1))),
    speed:v*(glide*smooth(Math.min(1,u/ramp))+slope*x+drag*x**power)
  };
}
