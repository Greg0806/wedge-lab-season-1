"""Finite falsification checks, not a proof. Run without -O."""
from fractions import Fraction as F
from itertools import product
from pathlib import Path
import csv,io,math,random
import mpmath as mp
import benchmark_v35 as b
if not __debug__: raise SystemExit("Enable assertions")
# e_j = (c_j,s_j)/d_j, delta=2 atan(1/q)
def grid(q,k):
 c,s,d=1,0,1
 for _ in range(k):
  assert c*c+s*s==d*d
  yield c,s,d
  c,s,d=(q*q-1)*c+2*q*s,(q*q-1)*s-2*q*c,(q*q+1)*d
def cross(a,b):return tuple(a[i-2]*b[i-1]-a[i-1]*b[i-2] for i in range(3))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
rng=random.Random(3701)
edges=points=brackets=0
for q,k in [(3,5),(8,13),(48,64)]:
 E=list(grid(q,k))
 assert all(s<0 for c,s,d in E[1:])
 for trial in range(100):
  # Place endpoints in open adjacent sectors, using scaled integer vectors.
  c,s,d=E[-1]
  x,y,z=rng.randrange(2*q,5*q),1,rng.randint(-20,20)
  h=rng.randrange(2*q,5*q)
  u,v,w=h*c+s,h*s-c,rng.randint(-20,20)*d
  N=y*u-x*v
  if N<=0:continue
  A=(x,y,z);B=(u,v,w);line=cross(A,B);diff=(u-x,v-y,w-z)
  ts=[];coords=[]
  for c,s,d in E:
   a=y*c-x*s;bb=u*s-v*c
   assert a>0 and bb>0
   t=F(a,a+bb);ts.append(t)
   X,Y,Z=[r+t*l for r,l in zip(A,diff)]
   assert X*s==Y*c
   r=(X*c+Y*s)/d
   assert r==F(N*d,a+bb) and Z==F(z*bb+w*a,a+bb)
   coords.append((r,Z,a+bb))
  assert all(l<r for l,r in zip(ts,ts[1:]))
  for P in [-3,0,2]:
   Q,H=rng.randint(-9,9),rng.randint(-12,12)
   if not P and not Q:Q=1
   U=Q*(w*y-z*v)-H*(y-v);V=Q*(z*u-x*w)-H*(u-x)
   g=[];sl=[]
   for (c,s,d),(r,Z,D) in zip(E,coords):
    val=P*N*d+U*c+V*s
    assert val==(P*r+Q*Z-H)*D
    assert val==dot(line,(Q*c,Q*s,-P*d))+dot(diff,(-H*s,H*c,0))
    g.append(F(U*c+V*s,d));sl.append(U*s-V*c);points+=1
   for start,stride in [(0,1),(0,2),(1,2)]:
    J=list(range(start,k,stride));i,j=J[0],J[-1]
    peak=max(g[l] for l in J);edges+=1
    if P>=0:assert (max(g[i],g[j])+P*N<=0)==(peak+P*N<=0)
    if sl[i]>0>sl[j]:
     brackets+=1
     lo,hi=0,len(J)-1
     while hi-lo>1:
      mid=(hi+lo)//2
      if sl[J[mid]]>0:lo=mid
      else:hi=mid
     assert peak==max(g[J[lo]],g[J[hi]])
     c,_,d=E[stride]
     assert peak>=0 and (U*U+V*V)*(d+c)<=2*d*peak*peak
    else: assert peak==max(g[i],g[j])
    if P<0 and U*U+V*V<=(P*N)**2:assert peak<=-P*N
print('exact identities',points,'edge sets',edges,'strict brackets',brackets)
# Scalar support test covers general signed directions, including derivative zeros.
mp.mp.dps=90
tests=0
for q,k in [(3,5),(8,13),(48,64)]:
 E=list(grid(q,k))
 for U,V in list(product(range(-8,9),repeat=2))+[(c,s) for c,s,d in E]:
  g=[F(U*c+V*s,d) for c,s,d in E]
  for i,step in [(0,1),(0,2),(1,2)]:
   J=list(range(i,k,step));c,s,d=E[i]
   phi=mp.atan2(U*s-V*c,U*c+V*s) if U or V else 0
   idx=int(mp.floor(phi/(2*step*mp.atan(mp.mpf(1)/q))+mp.mpf('.5')))
   p=J[max(0,min(len(J)-1,idx))]
   assert max(g[J[0]],g[J[-1]],g[p])==max(g[j] for j in J)
   tests+=1
print('angle proposals checked against rational maxima',tests)
# Adjacent unfolded boundaries y=x, y=0, y=-x, while x=1 and y=2-4t.
assert [F(2-y,4) for y in [1,0,-1]]==[F(1,4),F(1,2),F(3,4)]
# 0, pi/6, ..., 5pi/6. A one-sided local max misses the violation.
vals=[-mp.cos((j-1)*mp.pi/6) for j in range(6)]
assert vals[1]<vals[0]<mp.mpf(".25")<vals[-1]
# Equality in lower bound, peak halfway between two samples.
assert F(1,2)==(1+F(0))/2 # R=1, Delta=pi/2, T^2=1/2
assert (2305**63).bit_length()==704
B=2**24
assert 12*B**2+13*B<2**63 and 2*(211*16*100+23860)*16*10**16<2**95
eps=F(1,2**53)
assert 1600*((1+eps)**16-1)<F(285,10**14)
print('range and boundary checks passed')
# Check host interval endpoints and candidate independence on all labelled rows.
rows=list(csv.DictReader(io.StringIO(b.AUDIT)))
assert len(rows)==946
from collections import Counter
stats=Counter()
for row in rows:
 k,a,r=int(row['k']),float(row['angle']),float(row['inner'])
 for name,j in [('proposal',None),('left',0),('right',k-1)]:
  verdict,p,index=b.decide(k,a,r,j)
  assert verdict in ('unknown',row['expected'])
  stats[name,verdict]+=1
assert stats['proposal','unknown']==0
print('labelled decisions',dict(stats))
for p in (24,53,106):
 for i in range(201):
  turn=F(i,200)
  l,h=b.sine(turn,p)
  v=mp.sin(mp.pi*i/200) if 0<i<200 else 0
  assert mp.mpf(l.numerator)/l.denominator<=v<=mp.mpf(h.numerator)/h.denominator
print('sine enclosure spot checks',603)
# Equality case without irrational data. g=cos(theta)+sin(theta), T=1.
# g on {0,pi/2} is (1,1), derivative (+1,-1).
assert max(1,1)<=1 and (1**2+1**2)*(1+0)==2*1**2
print('all checks passed')
