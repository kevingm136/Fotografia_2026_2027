import numpy as np, wave, sys
SR=48000; DUR=22.5; N=int(SR*DUR); t=np.arange(N)/SR
L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(3)
def add(sig,start,pan=0.0,g=1.0):
    i=int(start*SR); n=min(len(sig),N-i)
    if n<=0: return
    L[i:i+n]+=sig[:n]*g*np.sqrt(0.5*(1-pan)); R[i:i+n]+=sig[:n]*g*np.sqrt(0.5*(1+pan))
def lp(x,a):  # one-pole lowpass, a in (0,1)
    y=np.empty_like(x); s=0.0
    for i in range(len(x)): s+=a*(x[i]-s); y[i]=s
    return y
def env(n,a,r):
    e=np.ones(n); ai=int(a*SR); ri=int(r*SR)
    if ai>0: e[:ai]=np.linspace(0,1,ai)
    if ri>0: e[-ri:]*=np.linspace(1,0,ri)
    return e
mtof=lambda m:440*2**((m-69)/12)
# chord progression (2 bars = 4 s each): Dmaj9, Bm9, Gmaj7#11, A6sus
chords=[[50,57,61,64,66,69],[47,54,57,61,62,66],[43,50,54,57,61,64],[45,52,54,57,59,64]]
def pad(notes,dur,amp=0.06):
    n=int(dur*SR); tt=np.arange(n)/SR; s=np.zeros(n)
    for m in notes:
        for d in (-0.08,0,0.07):
            f=mtof(m+d*0.1)*(1+d*0.004)
            s+=np.sin(2*np.pi*f*tt+rng.random()*6)+0.3*np.sin(4*np.pi*f*tt)
    s*=env(n,1.2,1.5)*(1+0.15*np.sin(2*np.pi*0.25*tt))
    return s/len(notes)*amp
segs=[(0,chords[0]),(4,chords[1]),(8,chords[2]),(12,chords[3]),(16,chords[0]),(19,chords[2])]
for i,(st,ch) in enumerate(segs):
    end=segs[i+1][0] if i+1<len(segs) else DUR
    d=end-st+1.2
    add(pad(ch,d,0.07 if st<19 else 0.09),st,pan=(-0.2 if i%2 else 0.2))
# kick
def kick(amp=0.9):
    n=int(0.45*SR); tt=np.arange(n)/SR
    f=45+110*np.exp(-tt*28); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-tt*7)*amp
def hat(amp=0.12):
    n=int(0.06*SR); x=rng.standard_normal(n); x=x-lp(x,0.5)
    return x*np.exp(-np.arange(n)/SR*70)*amp
def clap(amp=0.25):
    n=int(0.25*SR); x=rng.standard_normal(n); x=lp(x,0.35)-lp(x,0.05)
    e=np.exp(-np.arange(n)/SR*18); return x*e*amp
beat=0.5
for b in np.arange(3.0,18.5,beat):
    if 9.5<=b<12.5: continue
    add(kick(0.75),b)
for b in np.arange(6.0,18.5,beat/2):
    if 9.5<=b<12.5: continue
    add(hat(0.10 if (b*4)%2 else 0.06),b,pan=0.3)
for b in np.arange(3.5,18.5,1.0):
    if 9.5<=b<12.5: continue
    add(clap(0.18),b,pan=-0.1)
# bass on roots, 8ths
roots={0:38,4:35,8:31,12:33,16:38}
for b in np.arange(3.0,18.5,0.5):
    if 9.5<=b<12.5: continue
    r=roots[max(k for k in roots if k<=b)]
    n=int(0.45*SR); tt=np.arange(n)/SR; f=mtof(r)
    s=(np.sin(2*np.pi*f*tt)+0.25*np.sin(4*np.pi*f*tt))*np.exp(-tt*5)*0.22
    add(s,b)
# SFX
def whoosh(d=0.5,amp=0.35,up=True):
    n=int(d*SR); x=rng.standard_normal(n); tt=np.linspace(0,1,n)
    # sweep via time-varying lowpass coeff
    a=(0.02+0.5*tt**2) if up else (0.5-0.48*tt)
    y=np.empty(n); s=0.0
    for i in range(n): s+=a[i]*(x[i]-s); y[i]=s
    e=np.sin(np.pi*tt)**1.5
    return y*e*amp*3
for c in [3.0,6.0,12.5,16.5,19.0]:
    w=whoosh(0.5,0.3); add(w,c-0.3,pan=-0.5); add(whoosh(0.5,0.25)[::-1]*0.6,c-0.05,pan=0.5)
add(whoosh(0.45,0.25),0.0,pan=0)
# riser into screen 8.6-9.5
n=int(0.95*SR); tt=np.arange(n)/SR; f=200+1800*(tt/0.95)**2
ris=np.sin(2*np.pi*np.cumsum(f)/SR)*0.05*(tt/0.95)**2 + whoosh(0.95,0.25)
add(ris,8.6)
def hit(amp=1.0):
    n=int(1.6*SR); tt=np.arange(n)/SR
    sub=np.sin(2*np.pi*np.cumsum(38+80*np.exp(-tt*20))/SR)*np.exp(-tt*2.2)
    nz=rng.standard_normal(n); nz=lp(nz,0.25)*np.exp(-tt*12)*0.3
    return (sub*0.8+nz)*amp
add(hit(0.7),9.5-0.03); add(hit(1.0),19.0-0.05); add(hit(0.45),0.33)
# shimmer on screen-on
n=int(1.8*SR); tt=np.arange(n)/SR; sh=np.zeros(n)
for k,m in enumerate([74,78,81,86,90]):
    sh+=np.sin(2*np.pi*mtof(m)*tt)*np.exp(-tt*2.5)*np.clip((tt-k*0.06)*20,0,1)
add(sh*0.035,7.35,pan=0.2); add(sh*0.03,10.1,pan=-0.2)
# UI clicks (lead 2 frames)
def click(amp=0.25):
    n=int(0.03*SR); tt=np.arange(n)/SR
    return (np.sin(2*np.pi*2400*tt)*np.exp(-tt*300)+np.sin(2*np.pi*900*tt)*np.exp(-tt*200))*amp
for c in [13.25,14.25,15.25,20.6]: add(click(0.3),c-0.06,pan=0.2)
# word pops S1
for c in [0.35,0.67,0.99]: add(click(0.12),c,pan=-0.2)
# master: fade & soft clip
fo=np.ones(N); i0=int(21.3*SR); fo[i0:]=np.linspace(1,0,N-i0)**1.5
L*=fo; R*=fo
m=max(np.abs(L).max(),np.abs(R).max()); L=np.tanh(L/m*1.2)/np.tanh(1.2)*0.9; R=np.tanh(R/m*1.2)/np.tanh(1.2)*0.9
st=(np.stack([L,R],1)*32767).astype(np.int16)
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
