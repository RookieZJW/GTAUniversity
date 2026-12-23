"""Original synth cue, cartoon voice and foley. Requires Python + NumPy."""
from pathlib import Path
import sys, wave
import numpy as np

R=48000
out=Path(sys.argv[1] if len(sys.argv)>1 else 'score.wav')
rng=np.random.default_rng(519)
music=np.zeros((30*R,2)); fx=np.zeros_like(music); lead=np.zeros_like(music)
pi=np.pi; sin=np.sin; exp=np.exp
def times(d):return np.arange(round(R*d))/R
def hz(n):return 440*2**((n-69)/12)
def phase(f):return (2*pi/R)*np.cumsum(f)
def ramp(t,a,b):return np.clip((t-a)/(b-a),0,1)
def env(t,a=.01,r=.03):return ramp(t,0,a)*ramp(t,t[-1],t[-1]-r)
def put(bus,when,w,gain=1,pan=0):
 i=int(round(when*R));n=min(len(w),len(bus)-i)
 if n<=0:return
 w=w[:n]*gain
 bus[i:i+n,0]+=w*(1-pan)**.5
 bus[i:i+n,1]+=w*(1+pan)**.5
def noise(t,lo,hi):
 n=1<<(len(t)-1).bit_length()
 f=np.fft.rfftfreq(n,1/R)
 w=np.fft.rfft(rng.normal(size=n))
 w*=1/(1+(lo/(f+1))**5)/(1+(f/hi)**6)
 y=np.fft.irfft(w)[:len(t)]
 return y/(np.std(y)+1e-7)
def key(t0,n,d,g,pan=0,style='pluck'):
 t=times(d);p=2*pi*hz(n)*t
 if style=='bass':
  s=np.tanh(1.33*sin(p-.39*exp(-45*t))+.38*sin(2*p)+.21*sin(3*p)*exp(-9*t))
  s*=env(t,.005,.045)*(.45+.55*exp(-6*t))
 elif style=='pad':
  s=(sin(p)+sin(p*1.003)+.48*sin(p*2.007))*.48*env(t,.13,.26)
 elif style=='horn':
  p*=1-.024*exp(-44*t)+.0011*sin(31*t)
  s=np.tanh(1.7*sin(p)+.6*sin(2*p)+.33*sin(3*p)+.26*sin(4*p))*env(t,.021,.065)*(.66+.34*exp(-11*t))
 elif style=='bell':
  s=(sin(p)+.43*sin(2.01*p)+.26*sin(3.046*p))*env(t,.002,.16)*exp(-4*t)
 else:
  s=sin(p+1.4*exp(-13*t)*sin(2*p))+.38*sin(p*2.002)+.18*sin(p*4.01)
  s*=env(t,.004,.064)*exp(-6.8*t)
 put(music,t0,s,g,pan)
 if style in ('horn','pluck','bell'):
  put(music,t0+.1875,s,g*.15,-pan*.9)
  put(music,t0+.375,s,g*.08,pan*.4)
def kick(b,g=1):
 t=times(.43)
 s=sin(2*pi*(48*t+2.55*(1-exp(-54*t))))*exp(-10*t)
 s+=.11*noise(t,600,4800)*exp(-127*t)
 put(music,b,s*env(t,.001,.05),.39*g)
def snare(b,g=1):
 t=times(.34)
 s=sin(2*pi*(191*t+.65*(1-exp(-65*t))))*exp(-23*t)*.65
 s+=noise(t,900,9700)*(.32*exp(-15*t)+.19*exp(-((t-.021)/.006)**2))
 put(music,b,s*env(t,.001,.02),.27*g)
def hat(b,g=1,open=False):
 t=times(.24 if open else .085)
 put(music,b,noise(t,6700,13900)*env(t,.001,.019)*exp(-(16 if open else 49)*t),.045*g,rng.uniform(-.48,.48))
def sweep(center,d,g=1,pan=0):
 t=times(d)
 s=noise(t,160,3300)*np.sin(pi*t/d)**3*env(t)
 put(fx,center-d*.62,s,g*.084,pan)
 put(fx,center-d*.62+.037,s,g*.036,-pan)
# Two bars of introduction, then a bouncing minor-seventh motif.
chords=[(38,[57,60,65,69]),(34,[53,57,62,65]),(41,[57,60,64,67]),(36,[55,60,62,64])]
for bar in range(15):
 b=2*bar
 root,ch=chords[bar%4]
 if bar==14:root,ch=chords[0]
 if bar in (11,12,13):
  if bar==11:continue
  for j,n in enumerate(ch):key(b+.02*j,n,1.53,.021,(j-1.5)*.33,'pad')
  for u in [0,.75,1.5]:key(b+u,root+12,.31,.044,-.33,'pluck')
  continue
 if bar==14:
  kick(b+.25)
  for j,n in enumerate([50,57,62,65,69,74]):key(b+.22+j*.035,n,1.44,.087,(j-2.5)*.17,'bell')
  key(b+.24,38,1.16,.26,0,'bass')
  continue
 tension=bar in [8,9,10]
 for j,n in enumerate(ch):
  key(b+.014*j,n,2.08,.032 if not tension else .023,(j-1.5)*.43,'pad')
 for u in ([0,.75,1.375] if not tension else [0,1]):
  for j,n in enumerate(ch):key(b+u+j*.008,n,.39,.054 if not tension else .03,(j-1.6)*.32)
 for u,n in enumerate(([0,2,3,1,2,1,0,1] if bar%2==0 else [3,2,0,1,3,2,1,2])):
  if not tension:key(b+u*.25,ch[n]+12,.27,.031 if u%2==0 else .021,.55*(-1)**u)
 for u,n,d in [(0,0,.41),(.625,12,.19),(.875,0,.32),(1.25,7,.22),(1.625,12,.26)]:
  if bar==0 or tension and u not in (0,.875):continue
  key(b+u,root+n,d,.18 if not tension else .11,0,'bass')
 if bar==0:continue
 for u in ([0,1] if tension else [0,.75,1,1.68] if bar%2==0 else [0,.875,1.25]):
  kick(b+u,.78 if tension else 1)
 for u in [.5,1.5]:snare(b+u,.55 if tension else 1)
 for j in range(8):
  hat(b+.25*j,.92 if j%2 else .46,j==7)
  if j%3==0:hat(b+.25*j+.13,.43)
for a in [4,12]:
 for u,n,d in [(0,69,.3),(.36,72,.18),(.625,74,.55),(1.32,77,.19),(1.61,76,.27),(2,74,.32),(2.5,69,.21),(2.82,67,.19),(3.16,65,.22),(3.42,67,.48)]:
  key(a+u,n,d,.085,-.21,'horn')
  key(a+u+.002,n-12,d,.056,.24,'horn')
for u,n in [(0,69),(.25,72),(.5,74),(1.4,69),(1.75,67),(2,65),(2.36,62),(3.25,60),(3.5,62),(10.5,81),(11,77),(11.43,74)]:
 key(u,n,.66,.073,.05,'bell')
for t0 in [3.5,7.75,15.5]:
 for j in range(4):snare(t0+.0625*j,.14+.1*j)
for t0 in [.49,3.94,8,10.47,14.46,16.52,18.5,20.5,22.45,28.35]:
 sweep(t0,.62,.76,-.38 if t0%2>1 else .44)
# Rotor beats, wind and turbine whine, then a two-stroke freewheel bell.
t=times(8.45);r=phase(19.7+.39*sin(t*1.9)+1.22*sin(.48*t))
rot=(.24+.76*((1+sin(r))*.5)**3)
s=(.43*noise(t,40,350)+.11*noise(t,400,3800)+.32*sin(4*r)+.17*sin(8*r)+.089*sin(17*r)+.048*sin(44*r))*rot
s+=.12*noise(t,100,1450)+.037*sin(phase(712+20*sin(1.88*t)))
s*=env(t,1.32,.7)
put(fx,2.84,s,.27,-.34)
put(fx,2.869,s,.165,.57)
t=times(6.46)
put(fx,10.36,noise(t,160,2900)*env(t,.39,.5)*(.54+.12*sin(11*t)),.057,.25)
for a in np.arange(10.61,16.48,.042):
 t=times(.021)
 put(fx,a,noise(t,1800,6800)*exp(-215*t)*env(t,.001,.003),.031,-.3)
for a,h in [(10.86,1397),(11.103,1397),(14.67,1568)]:
 t=times(.9)
 s=sum(sin(2*pi*h*k*t)*g*exp(-dec*t) for k,g,dec in [(1,1,5.2),(1.011,.64,5.2),(2.18,.38,8),(3.23,.17,18)])
 put(fx,a,env(t,.002,.07)*s,.081,.29)
# Firework launches and the trailer's four impact cuts.
for a,b,pan in [(416,431,-.18),(440,457,.32),(464,479,-.42),(490,508,0)]:
 a/=24;b/=24
 t=times(b-a+.04)
 motor=sin(phase(330*exp(-3*t)+85))*.47+noise(t,150,4200)*.43
 put(fx,a,motor*env(t,.006,.08)*exp(-2*t),.26,pan)
 t=times(1.66)
 rumble=noise(t,24,154)*.56+noise(t,160,590)*.235
 report=noise(t,690,9200)*.45*exp(-11*t)+sin(2*pi*(39*t+3*(1-exp(-26*t))))*.76*exp(-5*t)
 hit=(rumble*exp(-3.51*t)+report)*env(t,.003,.18)
 g=.57 if b>21 else .42
 put(fx,b,hit,g,pan);put(fx,b+.096,hit,.11,-pan)
 for _ in range(26):
  t=times(.109);f=rng.uniform(480,3850)
  z=(.75*sin(2*pi*f*t)+.5*noise(t,750,6500))*exp(-64*t)*env(t,.001,.012)
  put(fx,b+rng.uniform(.09,.88),z,rng.uniform(.017,.058),rng.uniform(-.85,.85))
# Laugh made from a pitched harmonic source and changing vowel resonances.
def laugh(start,f0,d,volume,pan):
 t=times(d);u=t/d
 f=f0*(.8+.34*exp(-((u-.31)/.27)**2)-.25*u+.037*sin(2*pi*u*1.3))
 ph=phase(f+.9*sin(43*t))
 s=np.zeros_like(t)
 for k in range(1,24):
  harmonic=k*f
  energy=.43/k+.81*exp(-((harmonic-(859+98*sin(pi*u)))/166)**2)+.56*exp(-((harmonic-1420)/219)**2)+.18*exp(-((harmonic-2740)/280)**2)
  s+=sin(ph*k+.15*k/(k+1))*energy/(k**.4)
 breath=noise(t,680,4300)
 voiced=env(t,.043,.102)*(.96-.29*u)
 sigh=.13*breath*(.23+.77*exp(-((u-.1)/.13)**2))*env(t,.013,.06)
 s=(s*voiced+sigh)
 put(lead,start,s,volume,pan)
 put(lead,start+.09,s,volume*.105,-.56)
 put(lead,start+.152,s,volume*.073,.5)
for start,scale in [(23.16,1),(25.52,1.06)]:
 for n,(offset,f,d,g) in enumerate([(0,336,.225,.32),(.222,289,.19,.32),(.415,262,.188,.26),(.617,239,.201,.27),(.81,215,.206,.21),(1.286,369,.32,.36),(1.59,330,.234,.3),(1.808,291,.211,.31),(2.024,235,.239,.24)]):
  laugh(start+offset,f*scale,d,g,(-1)**n*.081)
 t=times(.34)
 put(lead,start+1.012,noise(t,810,2900)*sin(pi*t/.34)**2,.046,.12)
t=times(30)
mix=music*(1-.46*ramp(t,16.6,17.45)*ramp(t,28.33,27.87))[:,None]+fx+lead
# Short room reflections. Soft limiter and a clean tail.
for lag,g in [(.033,.055),(.076,.033),(.17,.025)]:
 k=int(lag*R);mix[k:]+=mix[:-k,::-1]*g
mix=.94*np.tanh(mix*1.52)*env(t,.045,.31)[:,None]
print('Stereo peak / RMS',abs(mix).max(),np.mean(mix**2)**.5)
with wave.open(str(out),'wb') as w:
 w.setnchannels(2);w.setsampwidth(2);w.setframerate(R)
 w.writeframes((mix*32767).astype('<i2').tobytes())

