"""Round 35 | Wedge Lab | GPU by default, --cpu for a Linux correctness check."""
import argparse
import base64
import csv
import ctypes as ct
import hashlib
import io
import json
import platform
import subprocess
import tempfile
from time import perf_counter
import zipfile
import zlib
from datetime import datetime
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
METHODS = ['adaptive','compact','iid','warp']
GATED = ['select_stage','collect32_gate','dense64_gate']
STAGES = ['screen32','collect32','dense64','pilot33']+GATED
KERNELS = ['adaptive']+STAGES
SEED = 3501
BUNDLE = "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"  # replaced only in the portable download
SOURCE, AUDIT = json.loads(zlib.decompress(base64.b64decode(BUNDLE)))
SOURCE += r"""
// One complete warp per stratum. count[0] is the queue tail, count[1]
// stores (affected warps << 16) | retries. Only the pilot writes count[1].
FN int sample_index(int w,int n){
    unsigned size=(unsigned(n)+31u)/32u;
    unsigned bins=size<128u?size:128u;
    unsigned lo=w*size/bins,hi=(w+1)*size/bins;
    unsigned u=unsigned(w)+0x9e3779b9u;
    u^=u>>16; u*=0x7feb352du; u^=u>>15; u*=0x846ca68bu; u^=u>>16;
    return int(lo+u%(hi-lo));
}
FN bool retry33(int k,double a,double r){
    Path<float> p;
    p.init(k,float(a),float(r));
    return p.three(true,64.f*1.1920928955078125e-7f)==2;
}
KERNEL void pilot33(BUFFERS){
#ifdef HOST_TEST
    for(int w=0;w<128 && 32*w<n;w++){
        int lo=32*sample_index(w,n),hits=0;
        for(int i=lo;i<lo+32 && i<n;i++) hits+=retry33(k[i],a[i],r[i]);
        count[1]+=hits+(hits?65536:0);
    }
#else
    int lane=threadIdx.x&31,w=(blockIdx.x*blockDim.x+threadIdx.x)/32;
    if(w>=128 || 32*w>=n) return;
    int i=32*sample_index(w,n)+lane;
    unsigned bits=__ballot_sync(0xffffffffu,i<n && retry33(k[i],a[i],r[i]));
    if(lane==0 && bits) atomicAdd(count+1,65536+__popc(bits));
#endif
}
FN bool select33(int packed,int n,int policy){
    int warps=n<4096?(n+31)/32:128;
    float p=float(packed&65535)/float(n<4096?n:4096);
    float q=float(packed>>16)/float(warps);
    if(policy==0){
        float t=1.f-p;
        for(int j=0;j<5;++j) t*=t;
        q=1.f-t;
    }
    return 17.824508f+428.789935f*q > 18.995109f+478.162100f*p;
}
KERNEL void select_stage(BUFFERS,int policy){
    bool use_queue=select33(count[1],n,policy);
#ifndef HOST_TEST
    if(blockIdx.x==0 && threadIdx.x==0)
#endif
    count[2]=int(use_queue);
    if(use_queue){
        EACH {Path<float> p; p.init(k[i],float(a[i]),float(r[i])); out[i]=p.three(true,64.f*1.1920928955078125e-7f);}
    }else{
        EACH {out[i]=query<4>(k[i],a[i],r[i]);}
    }
}
KERNEL void collect32_gate(BUFFERS,int policy){
    if(!select33(count[1],n,policy)) return;
#ifdef HOST_TEST
    for(int i=0;i<n;i++) if(out[i]==2) ids[(*count)++]=i;
#else
    // Always launch whole warps. Inactive tail rows still join the vote.
    int i=blockDim.x*blockIdx.x+threadIdx.x;
    int lane=threadIdx.x&31;
    bool retry=i<n && out[i]==2;
    unsigned bits=__ballot_sync(0xffffffffu,retry);
    if(!bits) return;
    int base=0;
    if(lane==0) base=atomicAdd(count,__popc(bits));
    base=__shfl_sync(0xffffffffu,base,0);
    if(retry) ids[base+__popc(bits&((1u<<lane)-1u))]=i;
#endif
}
KERNEL void dense64_gate(BUFFERS,int policy){
    if(!select33(count[1],n,policy)) return;
    EACH {
        if(i<*count){
            int j=ids[i];
            out[j]=double_query(k[j],a[j],r[j]);
        }
    }
}
"""

# Reuse the queue size for Compact. For Adaptive, count retries without writing ids.
SOURCE += r"""
KERNEL void update35(BUFFERS,int mode){
#ifndef HOST_TEST
    if(blockIdx.x || threadIdx.x) return;
#endif
    int hits=count[0], delta=hits-count[3];
    bool refresh=mode==1 || 100LL*(delta<0?-delta:delta)>n;
    if(refresh) count[1]=int((4096LL*hits+n/2)/n);
    count[3]=hits;
    count[4]=int(refresh);
    count[0]=0;
}
KERNEL void collect35(BUFFERS,int policy){
    bool compact=select33(count[1],n,0);
#ifdef HOST_TEST
    for(int i=0;i<n;i++){
        if(compact){if(out[i]==2) ids[(*count)++]=i;}
        else if(out[i]&4) ++count[0];
    }
#else
    int i=blockDim.x*blockIdx.x+threadIdx.x;
    int lane=threadIdx.x&31;
    bool retry=i<n && (compact ? out[i]==2 : (out[i]&4)!=0);
    unsigned bits=__ballot_sync(0xffffffffu,retry);
    if(!bits) return;
    int base=0;
    if(lane==0) base=atomicAdd(count,__popc(bits));
    if(!compact) return;
    base=__shfl_sync(0xffffffffu,base,0);
    if(retry) ids[base+__popc(bits&((1u<<lane)-1u))]=i;
#endif
}
"""
STAGES=STAGES+["update35","collect35"]
KERNELS=KERNELS+["update35","collect35"]
"""Three-sample inner-edge certificate. Pure Python, exact directed rounding."""
from fractions import Fraction as Q
from functools import lru_cache
from math import atan2, cos, sin, radians, isfinite

# Machin identity. Each arctan lies between successive partial sums.
def atan_bounds(q):
    a = sum((Q((-1)**j, (2*j+1)*q**(2*j+1)) for j in range(40)), Q(0))
    return a, a+Q(1,81*q**81)

a,b = atan_bounds(5)
c,d = atan_bounds(239)
PI = (16*a-4*d, 16*b-4*c)
TIERS = (24, 53, 106)
TAU = Q(1,10**10)

def directed(x, p, up):
    """Round a rational outwards on a p-significant-bit binary grid."""
    if not x:
        return Q(0)
    n,m = abs(x.numerator),x.denominator
    e = n.bit_length()-m.bit_length()
    if (n << max(0,-e)) < (m << max(0,e)):
        e -= 1
    if e > (127 if p==24 else 1023):
        raise OverflowError
    shift = max(e, -126 if p==24 else -1022) - p + 1
    unit = Q(1 << max(0,shift),1 << max(0,-shift))
    result = (-((-x)//unit) if up else x//unit)*unit
    if abs(result) >= 1 << (128 if p==24 else 1024):
        raise OverflowError
    return result

def box(lo, hi, p):
    return directed(lo,p,False),directed(hi,p,True)

def sine(turn, p):
    """turn is a rational multiple of pi in [0,1]. Reduce before rounding."""
    t = min(turn,1-turn)
    if not 0<=t<=Q(1,2):
        raise ValueError('angle outside sector')
    l,h = box(t*PI[0],t*PI[1],p)
    # Taylor at the lower endpoint. |sin(x)-sin(l)| <= h-l.
    term = total = l
    for j in range(1,{24:8,53:13,106:20}[p]+1):
        term *= -l*l/((2*j)*(2*j+1))
        total += term
    return box(min(total,total-term)-(h-l),max(total,total-term)+(h-l),p)

def propose(k, angle):
    # A bad guess can cost a retry but cannot justify a certificate.
    d = radians(angle)
    s = (k-.22)*d
    offset = atan2(.7*cos(s/2),15.7*sin(s/2))
    return min(k-1,max(0,round((k-1)/2+offset/d)))

@lru_cache(maxsize=1024)
def geometry(k, angle, j, p):
    step = Q(angle)/180
    span = (k-Q(22,100))*step
    n = box(*(Q(123,2)*v for v in sine(span,p)),p)
    values = {}
    for i in range(max(0,j-1),min(k,j+2)):
        x = (i+Q(39,100))*step
        left,right = sine(x,p),sine(span-x,p)
        values[i] = box(*(Q(41,5)*u+Q(15,2)*v for u,v in zip(left,right)),p)
    peak = all(values[j][0] >= pair[1] for i,pair in values.items() if i!=j)
    return n,values,peak

def decide(k, angle, inner, candidate=None):
    """Angle in degrees. All inputs refer to the represented binary values."""
    if (type(k) is not int or not 2<=k<=2**31-1 or
        not isfinite(angle) or not isfinite(inner) or not 0<=inner<=10 or
        not 0<Q(angle)*(100*k-22)<18000):
        return 'invalid',0,None
    threshold = Q(inner)-TAU
    if threshold<=0:
        return 'pass',0,None
    if angle < 1e-35:
        return 'unknown',0,None
    j = propose(k,angle) if candidate is None else candidate
    if type(j) is not int or not 0<=j<k:
        raise ValueError('candidate index')
    for p in TIERS:
        n,values,peak = geometry(k,angle,j,p)
        for i,(lo,hi) in values.items():
            if directed(threshold*lo,p,False)>n[1]:
                return 'fail',p,i
        if peak and directed(threshold*values[j][1],p,True)<=n[0]:
            return 'pass',p,j
    return 'unknown',TIERS[-1],None

def resolve(rows):
    if not BUNDLE:
        import sys
        sys.path.insert(0,str(ROOT.parent/'30'))
        from certify import decide as resolver
    else:
        resolver = decide
    resolved = []
    start = perf_counter()
    for row in rows:
        if row['method']!='adaptive' or row['actual']!='unknown':
            continue
        result,bits,index = resolver(int(row['k']),float(row['angle']),float(row['inner']))
        resolved.append(dict(row,certificate=result,precision=bits,
                             witness=None if index is None else index+1))
    seconds = perf_counter()-start
    wrong = sum(r['certificate'] not in ('unknown',r['expected']) for r in resolved)
    unknown = sum(r['certificate']=='unknown' for r in resolved)
    print('Audit fallback only:',len(resolved),'wrong:',wrong,'unresolved:',unknown,
          'host seconds:',round(seconds,4),flush=True)
    return resolved,dict(fallback_seconds=seconds,fallback_n=len(resolved),
                         fallback_wrong=wrong,fallback_unknown=unknown)


def table(rows):
    stream = io.StringIO(newline='')
    writer = csv.DictWriter(stream, fieldnames=rows[0].keys(),lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    return stream.getvalue()


class Host:
    def __init__(self, directory):
        src = Path(directory)/'core.cpp'
        src.write_text(SOURCE,encoding='utf8')
        lib = src.with_suffix('.so')
        subprocess.run(['g++','-O3','-std=c++17','-ffp-contract=off','-DHOST_TEST',
                        '-shared','-fPIC',str(src),'-o',str(lib)],check=True)
        self.lib = ct.CDLL(str(lib))
        self.info = dict(backend='CPU correctness only',arch=platform.machine())

class Device:
    def __init__(self):
        import cupy as cp
        self.cp = cp
        gpu = cp.cuda.Device()
        props = cp.cuda.runtime.getDeviceProperties(gpu.id)
        name = props['name']
        self.info = dict(backend='CUDA',gpu=name.decode() if isinstance(name,bytes) else name,
                         compute=gpu.compute_capability,cupy=cp.__version__,
                         runtime=cp.cuda.runtime.runtimeGetVersion(),
                         driver=cp.cuda.runtime.driverGetVersion(),threads=128)
        module = cp.RawModule(code=SOURCE,options=('-std=c++17','--fmad=false'))
        self.kernels = {m:module.get_function(m) for m in KERNELS}
        self.stats = {m:{k:int(f.attributes.get(k,-1)) for k in ('num_regs','local_size_bytes')}
                      for m,f in self.kernels.items()}

def masks(raw):
    if not np.isin(raw,[0,1,2,4,5,6]).all():
        raise ValueError('Unexpected device output')
    return raw & 3, (raw & 4)!=0


def validate(backend):
    rows = list(csv.DictReader(io.StringIO(AUDIT)))
    if len(rows)!=946:
        raise ValueError('Incomplete reference file')
    inputs = tuple(np.array([x[key] for x in rows],dtype=dtype)
                   for key,dtype in [('k',np.int32),('angle',np.float64),('inner',np.float64)])
    expected = np.array([int(x['expected']=='pass') for x in rows])
    calls,read,_,verify = prepare(backend,inputs)
    verify()
    details,summary = [],[]
    for m,call in calls.items():
        call()
        code,retry = masks(read())
        badpass = (code==1)&(expected==0)
        badfail = (code==0)&(expected==1)
        for group in ['all',*sorted(set(r['group'] for r in rows))]:
            keep = np.array([group=='all' or r['group']==group for r in rows])
            item = dict(method=m,group=group,n=int(keep.sum()),
                        correct=int((keep&(code==expected)).sum()),
                        false_pass=int((keep&badpass).sum()),false_reject=int((keep&badfail).sum()),
                        unresolved=int((keep&(code==2)).sum()),retry=int((keep&retry).sum()))
            summary.append(item)
            if group=='all':
                print(item,flush=True)
        for j,row in enumerate(rows):
            details.append(dict(row,method=m,actual=['fail','pass','unknown'][code[j]],
                                retry=int(retry[j]),wrong=int(badpass[j] or badfail[j])))
    return summary,details


def pilot_indices(n):
    size=(n+31)//32
    bins=min(128,size)
    result=[]
    for w in range(bins):
        lo,hi=w*size//bins,(w+1)*size//bins
        u=w+0x9e3779b9
        u=((u^(u>>16))*0x7feb352d)&0xffffffff
        u=((u^(u>>15))*0x846ca68b)&0xffffffff
        result.append(lo+(u^(u>>16))%(hi-lo))
    return np.array(result)


def prepare(device,arrays,shared=None):
    xp=getattr(device,'cp',np)
    n=len(arrays[0])
    out=xp.empty(n,np.int32)
    ids=xp.empty(n,np.int32)
    count=xp.zeros(3,np.int32) if shared is None else shared
    basic=tuple(xp.asarray(x) for x in arrays)+(out,)

    def bind(name,policy=None):
        buf=basic+(ids,count) if name in STAGES else basic
        scalars=(np.int32(n),) if policy is None else (np.int32(n),np.int32(policy))
        if xp is np:
            fn=getattr(device.lib,name)
            fn.argtypes=[ct.c_void_p]*len(buf)+[ct.c_int]*len(scalars)
            fn.restype=None
            return lambda:fn(*(x.ctypes.data for x in buf),*scalars)
        fn=device.kernels[name]
        blocks=32 if name=='pilot33' else (1 if name=='update35' else (n+127)//128)
        args=buf+scalars
        return lambda:fn((blocks,),(128,),args)

    def get(x):
        return x.copy() if xp is np else x.get()

    first,collect,dense,pilot=[bind(key) for key in STAGES[:4]]
    def compact():
        first()
        count.fill(0)
        collect()
        dense()

    def selector(policy):
        run,pack,scatter=[bind(key,policy) for key in GATED]
        tail=count[:1]
        def call(refresh=True):
            if refresh:
                count.fill(0)
                pilot()
            else:
                # Keep the last pilot statistics, reset only the queue tail.
                tail.fill(0)
            run()
            pack()
            scatter()
        return call

    calls=dict(adaptive=bind('adaptive'),compact=compact,iid=selector(0),warp=selector(1))
    def verify():
        calls['adaptive']()
        baseline=get(out)
        _,retry=masks(baseline)
        target=np.flatnonzero(retry)
        sample=np.pad(retry,(0,(-n)%32)).reshape(-1,32)[pilot_indices(n)]
        selected={}
        for method in ['compact','iid','warp']:
            out.fill(-1)
            calls[method]()
            raw=get(out)
            if not np.array_equal(raw,baseline):
                raise RuntimeError(f'{method} differs from inline in {np.sum(raw!=baseline)} rows')
            queued,packed,choice=map(int,get(count)[:3])
            if method!='compact':
                if packed!=int(sample.sum())+65536*int(sample.any(axis=1).sum()):
                    raise RuntimeError('Pilot count mismatch')
                selected[method]='compact' if choice else 'adaptive'
            expected=target if method=='compact' or choice else np.array([],int)
            if queued!=len(expected) or not np.array_equal(np.sort(get(ids[:queued])),expected):
                raise RuntimeError('Queue mismatch')
        return baseline,selected
    if shared is not None:
        if n<4096: raise ValueError("Feedback requires n >= 4096")
        def feedback(mode):
            update=bind("update35",mode)
            run,pack,scatter=[bind(key,0) for key in ("select_stage","collect35","dense64_gate")]
            def call():
                if mode==0:
                    count.fill(0)
                    pilot()
                else:
                    update()
                run()
                pack()
                scatter()
            return call
        calls.update(reset=feedback(0),lag=feedback(1),delta=feedback(2))
        calls['reuse']=lambda:calls['iid'](False)
        calls['poison']=lambda:out.fill(-1)
    return calls,lambda:get(out),count,verify

def generate(k,n,scene,rng):
    span = rng.uniform(1,179.9,n)
    if scene.startswith('mix'):
        span = rng.uniform(60,150,n)
    angle = span/(k-.22)
    if scene=='ordinary':
        inner = rng.uniform(.1,9,n)
    else:
        d = np.deg2rad(angle)
        s = (k-.22)*d
        j = np.clip(np.rint((k-1)/2+np.arctan2(.7*np.cos(s/2),15.7*np.sin(s/2))/d),0,k-1)
        den = 8.2*np.sin((j+.39)*d)+7.5*np.sin((k-1-j+.39)*d)
        inner = 61.5*np.sin(s)/den+1e-10+rng.uniform(-1e-6,1e-6,n)
        if scene.startswith('mix'):
            # Same angle distribution for both subgroups. Far rows fail clearly.
            inner[rng.permutation(n)[round(n*int(scene[3:])/100):]]=9.
    return np.full(n,k,np.int32),angle,inner


def digest(*arrays):
    h = hashlib.sha256()
    for x in arrays:
        h.update(x.tobytes())
    return h.hexdigest()


POLICIES=['adaptive','compact','iid','cut8','cut8_copy','lag','delta','blind']
def schedules():
    # Explicit cut timestamps only. No access to the current pilot or timings.
    return dict(stable08=([8]*24,[]),stable100=([100]*24,[]),
                cut_early=([100]*9+[8]*10+[100]*5,[9,19]),
                cut_reverse=([8]*7+[100]*10+[8]*7,[7,17]),
                drift=(list(range(78,101,2))+list(range(100,77,-2)),[]),
                rapid=(([100]*3+[8]*3)*4,list(range(3,24,3))))

def plan(policy,cuts):
    if policy=='cut8_copy': policy='cut8'
    last=-100
    for i in range(24):
        if policy in ('compact','adaptive'):
            yield policy
            continue
        if policy in ('lag','delta','blind'):
            if i==0 or (i in cuts and policy!='blind'):
                yield 'reset'
            else:
                yield 'delta' if policy=='delta' and i-last>1 else 'lag'
            if i==0 or (i in cuts and policy!='blind'): last=i
            continue
        period=1 if policy=='iid' else int(policy[-1])
        if i-last>=period or (policy=='cut8' and i in cuts):
            last=i
            yield 'iid'
        else:
            yield 'reuse'

def prediction(est):
    f=np.float32
    p=f(est)/f(4096)
    t=f(1)-p
    for j in range(5): t=t*t
    return 'compact' if f(17.824508)+f(428.789935)*(f(1)-t)>f(18.995109)+f(478.162100)*p else 'adaptive'

def experiment(device,args,files):
    xp=getattr(device,'cp',np)
    gpu=xp is not np
    n=262144 if gpu else 4129
    uncertain=[]
    order=np.random.default_rng(3599)
    traces,records,checks,summary=[],[],[],[]
    for index,(scene,(levels,cuts)) in enumerate(schedules().items()):
        if args.quick and scene not in ('stable100','cut_early','drift'): continue
        for seed in ([SEED] if args.quick else [SEED,SEED+1,SEED+2]):
            print(scene,seed,flush=True)
            def stream():
                # Only five state words persist across frames. Inputs are resident.
                shared=xp.zeros(5,np.int32)
                frames=[]
                for i,level in enumerate(levels):
                    rng=np.random.default_rng([seed,index,i])
                    arrays=generate(64,n,'mix'+str(level),rng)
                    calls,read,_,verify=prepare(device,arrays,shared)
                    base,selected=verify()
                    code,retry=masks(base)
                    for j in np.flatnonzero(code==2):
                        k,angle,inner=[a[j].item() for a in arrays]
                        cert,bits,witness=decide(k,angle,inner)
                        uncertain.append(dict(scene=scene,seed=seed,frame=i,index=int(j),k=k,
                            angle_hex=angle.hex(),inner_hex=inner.hex(),certificate=cert,bits=bits,witness=witness))
                    checks.append(dict(scene=scene,seed=seed,frame=i,mix=level,cut=int(i in cuts),
                        n=n,retries=int(retry.sum()),unknown=int((code==2).sum()),
                        fresh=selected['iid'],input_sha256=digest(*arrays),output_sha256=digest(base)))
                    frames.append((calls,read,base,selected['iid']))
                runs={}
                for method in POLICIES:
                    ops=list(plan(method,cuts))
                    sequence=[]
                    for i,(op,(calls,read,base,fresh)) in enumerate(zip(ops,frames)):
                        calls['poison']()
                        calls[op]()
                        if not np.array_equal(read(),base):
                            raise RuntimeError(f'Output mismatch {scene} {seed} {method} {i}')
                        changed=False
                        if op in ('lag','reset','delta'):
                            hits,packed,choice,prior,flag=map(int,shared.tolist() if not gpu else shared.get().tolist())
                            if hits!=int(((base&4)!=0).sum()): raise RuntimeError('Feedback counter mismatch')
                            if op=='reset':
                                origin=i
                                expected=fresh
                            else:
                                changed=op=='lag' or 100*abs(prev-prev2)>n
                                if prior!=prev or flag!=int(changed): raise RuntimeError('Feedback state mismatch')
                                if changed:
                                    origin=i-1
                                    est=(4096*prev+n//2)//n
                                    if packed!=est: raise RuntimeError('Feedback scaling mismatch')
                                    expected=prediction(est)
                            if op=='reset': prev2=0
                            else: prev2=prev
                            prev=hits
                            actual='compact' if choice else 'adaptive'
                        else:
                            if op!='reuse':
                                expected=fresh if op=='iid' else op
                                origin=i
                            actual=op
                            if op in ('iid','reuse'):
                                actual='compact' if int(shared[2].item()) else 'adaptive'
                        if actual!=expected: raise RuntimeError('Policy disagreement')
                        traces.append(dict(scene=scene,seed=seed,method=method,frame=i,op=op,
                            age=i-origin,updated=int(changed),choice=actual,fresh=fresh,disagree=int(actual!=fresh)))
                        sequence.append(calls[op])
                    runs[method]=sequence
                if not gpu: return
                start,end=xp.cuda.Event(),xp.cuda.Event()
                for seq in runs.values():
                    for call in seq: call()
                xp.cuda.get_current_stream().synchronize()
                values={m:[] for m in POLICIES}
                for rep in range(5 if args.quick else 15):
                    for slot,method in enumerate(order.permutation(POLICIES).tolist()):
                        seq=runs[method]
                        start.record()
                        for call in seq: call()
                        end.record()
                        end.synchronize()
                        us=float(xp.cuda.get_elapsed_time(start,end))*1000
                        if not 0<us<float('inf'): raise RuntimeError('Invalid timing')
                        values[method].append(us)
                        records.append(dict(scene=scene,seed=seed,rep=rep,slot=slot,method=method,stream_us=us))
                        if rep==(4 if args.quick else 14):
                            for _,reader,ref,_ in frames:
                                if not np.array_equal(reader(),ref): raise RuntimeError('Timed output mismatch')
                for m,v in values.items():
                    med=float(np.median(v))
                    summary.append(dict(scene=scene,seed=seed,method=m,median_us=med,
                        mean_us=float(np.mean(v)),frame_us=med/24,
                        vs_compact_pct=100*(1-med/np.median(values['compact'])),
                        vs_iid_pct=100*(1-med/np.median(values['iid']))))
            stream()
            # release closures before allocating a new stream
            import gc
            gc.collect()
    if uncertain: files['uncertain.csv']=table(uncertain)
    print('Stream unknowns:',len(uncertain),'still unresolved:',sum(x['certificate'] not in ('pass','fail') for x in uncertain))
    files['frames.csv']=table(checks)
    files['trace.csv']=table(traces)
    if records:
        files['rounds.csv']=table(records)
        files['summary.csv']=table(summary)
        totals={m:sum(r['median_us'] for r in summary if r['method']==m) for m in POLICIES}
        for m,t in totals.items():
            print(f"{m:10s} {t/1000:9.3f} ms   savings vs Compact {100*(1-t/totals['compact']):+.2f}%")


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--cpu',action='store_true',help='Linux g++ checks only')
    parser.add_argument('--quick',action='store_true',help='fewer cases and rounds, same GPU batch')
    parser.add_argument('--check-only',action='store_true')
    args=parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        device=Host(tmp) if args.cpu else Device()
        print(device.info,flush=True)
        summary,details=validate(device)
        if any(d["wrong"] for d in details): raise RuntimeError("Label mismatch")
        resolved,extra=resolve(details)
        if extra["fallback_wrong"] or extra["fallback_unknown"]: raise RuntimeError("Label fallback failed")
        files={'accuracy.csv':table(summary),'decisions.csv':table(details)}
        if resolved:
            files['fallback.csv']=table(resolved)
        if not args.check_only:
            experiment(device,args,files)
        meta=dict(device.info,**extra,seed=SEED,options=vars(args),
                  numpy=np.__version__,python=platform.python_version(),os=platform.system(),
                  kernel_stats=getattr(device,'stats',{}),pilot_warps=128,
                  source_sha256=hashlib.sha256(SOURCE.encode()).hexdigest(),
                  audit_sha256=hashlib.sha256(AUDIT.encode()).hexdigest(),
                  script_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                  repeats=1,rounds=0 if args.cpu or args.check_only else (5 if args.quick else 15),frames=24,policies=POLICIES)
        files['metadata.json']=json.dumps(meta,indent=2)
        tag='cpu' if args.cpu else 'gpu'
        path=ROOT/('reflection_v35_'+tag+datetime.now().strftime('_%Y%m%d_%H%M%S_%f.zip'))
        with zipfile.ZipFile(path,'x',zipfile.ZIP_DEFLATED) as archive:
            for name,data in files.items():
                archive.writestr(name,data)
        print('Saved:',path)


if __name__=='__main__':
    main()
