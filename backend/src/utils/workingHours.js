export function calcHours(cin,cout){
  if(!cin||!cout) return 0;
  const [h1,m1]=cin.split(':').map(Number);
  const [h2,m2]=cout.split(':').map(Number);
  if(isNaN(h1)||isNaN(h2)) return 0;
  let d=(h2*60+m2)-(h1*60+m1);
  if(d<0) d+=24*60;
  return parseFloat((d/60).toFixed(2));
}