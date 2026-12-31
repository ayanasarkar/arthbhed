// opposite-twin sound check: log-mel cepstra + time warping, 16 kHz mono in, no network
const SR=16000,N=400,H=200,NF=24,NC=12,FFT=512;
const HAM=Float32Array.from({length:N},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/(N-1)));
const mel=f=>2595*Math.log10(1+f/700),hz=m=>700*(10**(m/2595)-1);
const PT=Array.from({length:NF+2},(_,i)=>Math.floor((FFT+1)*hz(mel(100)+(mel(7000)-mel(100))*i/(NF+1))/SR));
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let L=2;L<=n;L<<=1){const a=-2*Math.PI/L,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=L){let cr=1,ci=0;for(let k=0;k<L/2;k++){const p=i+k,q=p+L/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
function feat(x){const F=[];for(let s=0;s+N<=x.length;s+=H){const re=new Float64Array(FFT),im=new Float64Array(FFT);for(let i=0;i<N;i++)re[i]=(x[s+i]-.97*(x[s+i-1]||0))*HAM[i];fft(re,im);
  const e=[];for(let b=0;b<NF;b++){let v=0;for(let k=PT[b];k<PT[b+2];k++){const w=k<PT[b+1]?(k-PT[b])/Math.max(1,PT[b+1]-PT[b]):(PT[b+2]-k)/Math.max(1,PT[b+2]-PT[b+1]);v+=w*(re[k]*re[k]+im[k]*im[k])}e.push(Math.log(v+1e-3))}
  const c=[];for(let q=1;q<=NC;q++){let v=0;for(let j=0;j<NF;j++)v+=e[j]*Math.cos(Math.PI*q*(j+.5)/NF);c.push(v)}F.push(c)}
 const T=F.length;for(let q=0;q<NC;q++){let m=0,s=0;for(const f of F)m+=f[q];m/=T;for(const f of F)s+=(f[q]-m)**2;s=Math.sqrt(s/T)+1e-6;for(const f of F)f[q]=(f[q]-m)/s}
 return F.map((f,t)=>{const a=F[Math.max(0,t-1)],b=F[Math.min(T-1,t+1)];return Float32Array.from([...f,...f.map((_,q)=>(b[q]-a[q]))])})}
function warp(X,Y){const n=X.length,m=Y.length;let p=new Float64Array(m+1).fill(1e9);p[0]=0;for(let i=0;i<n;i++){const c=new Float64Array(m+1).fill(1e9),x=X[i];for(let j=1;j<=m;j++){const y=Y[j-1];let d=0;for(let k=0;k<x.length;k++){const z=x[k]-y[k];d+=z*z}d=Math.sqrt(d);c[j]=Math.min(p[j]+d,c[j-1]+d,p[j-1]+2*d)}p=c}return p[m]/(n+m)}
// refs: [{with,without}] spoken by several voices; >0 means the recording fits the sentence WITH the risky word
function lean(x,refs){const f=feat(x);return refs.map(r=>{const a=warp(f,r.with),b=warp(f,r.without);return(b-a)/(a+b)}).reduce((s,v)=>s+v,0)/refs.length}
function hiss(x,snr,rnd){let p=0;for(const v of x)p+=v*v;p/=x.length;const n=new Float32Array(x.length);let a=0,q=0;for(let i=0;i<n.length;i++){a=.75*a+(rnd()+rnd()+rnd()-1.5);n[i]=a;q+=a*a}const g=Math.sqrt(p/(q/n.length)/10**(snr/10));return x.map((v,i)=>v+n[i]*g)}
