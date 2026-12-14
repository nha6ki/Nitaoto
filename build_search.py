"""Build the static index from the Android S09 evaluation package. No browser inference."""
import sys, os, json, hashlib, multiprocessing as mp, base64
from pathlib import Path
import numpy as np
DIST=Path(__file__).resolve().parent/'dist'
android=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(android/'evaluation'))
os.environ['NITA_ASSETS']=str(android/'app/src/debug/assets')
from evidence import describe
from focus import init, e, levels, focus, METHODS, normalized, compact
from reliability import steady
from config import CAT, ID, AUTHOR, BASE, LABEL
def read(file):
    return json.loads((DIST/file).read_text().split('=',1)[1].strip().rstrip(';'))
rows=read('catalog.js')
pairs=read('pair-data.js')
extra=pairs['initial']
ids=list(ID)+[a['id'] for a in extra]
def clean(s):return ' '.join(s.casefold().split())
def extract(i):
    item=(rows+extra)[i]
    path=DIST/(item['src'] if i<len(rows) else item['audio'])
    if i<len(rows):assert path.read_bytes()==(BASE/CAT[i][3]).read_bytes()
    a=e.decode(path)
    v,q=describe(a)
    assert not q[3] and v.any()
    x=np.rint(a*32768).astype('int16')
    l,h=focus(levels(x),len(x),METHODS['group'])
    if i<len(rows):return v,q,l,h,len(x),None
    from noise_features import e as model
    def ref(x):
        y=np.rint(np.clip(x*32768,-32768,32767)).astype('f')/32768
        return compact(model.ai(model.downsample(y))[None])[0]
    return v,q,l,h,len(x),[ref(a),ref(e.pink(a,8,i+200000))]
def build():
    assert [r['clip_id'] for r in rows]==list(ID)
    assert [clean(r['creator']) for r in rows]==list(AUTHOR)
    for f,digest in [('matches.tsv','5ebe8b8126f4532f34b7c01d7e620ae6ddc35fe1ca7b4dd80bdf6e7ec3b71069'),('yamnet-u8.bin','c06681738700f09231db53d99608637369dff9c09a97d9c5768e8fef9795b022'),('yamnet-pink8.bin','1f1baed449c23f1ad1bb3e11bb1b1473458fadcf0a645d666495dcb75b128eca')]:
        assert hashlib.sha256((BASE/f).read_bytes()).hexdigest()==digest
    with mp.Pool(8,initializer=init) as workers:
        result=list(workers.imap(extract,range(len(ids)),chunksize=8))
    query=normalized(np.array([x[0] for x in result],float))
    raw,pink=[normalized(np.fromfile(BASE/f,np.uint8).reshape(len(ID),1024).astype(float)) for f in ['yamnet-u8.bin','yamnet-pink8.bin']]
    allowed=np.array([x in pairs['pool'] for x in ID])
    order=np.argsort(ID)
    labels=np.array([r['label_id'] for r in rows])
    assert len(set(zip(labels,LABEL)))==len(set(labels))==1260
    def rank(s,mask):
        seq=order[mask[order]]
        seq=seq[np.argsort(-s[seq],kind='stable')]
        return seq[np.sort(np.unique(labels[seq],return_index=True)[1])[:50]]
    def points(x):return max(0,min(100,int(x*100+.5)))
    def encode(s,seq):
        return base64.b64encode(b''.join(int(j).to_bytes(2,'big')+bytes([points(s[j])]) for j in seq)).decode()
    data={}
    # Check both modes against S09's saved clean-condition results before Web exclusions.
    z=np.load(android/'evaluation/results/evidence_test.npz')
    checks=dict(zip(z['idx'],zip(z['best'][:,0],z['scores'][:,0])))
    for i,key in enumerate(ids):
        if i<len(ID) and not allowed[i]:continue
        a=raw@query[i];b=np.maximum(a,pink@query[i])
        if i in checks:
            for mode,s in enumerate([a,b]):
                seq=rank(s,AUTHOR!=AUTHOR[i])
                best,scores=checks[i]
                assert np.array_equal(seq[:5],best[mode]) and np.allclose(s[seq],scores[mode],atol=1e-10,rtol=0)
        label,creator=(labels[i],AUTHOR[i]) if i<len(ID) else (extra[i-len(ID)]['label'],clean(extra[i-len(ID)]['author']))
        valid=allowed&(labels!=label)&(AUTHOR!=creator)
        _,quality,l,h,n,_=result[i]
        item=[[] if (l,h)==(0,n) else [int(l),int(h)],bool(steady(np.array(quality)))]
        for mode,s in enumerate([a,b]):
            seq=rank(s,valid)
            top,last=s[seq[0]],s[seq[49]]
            weak=top-last<.0968 if mode else top+4*(top-last)<1.3113
            item.extend([encode(s,seq[:32 if mode else 5]),bool(weak)])
        if i>=len(ID) and (i-len(ID))%2==0:
            item.append(points(max(normalized(np.array(result[i+1][-1],float))@query[i])))
        data[key]=item
    assert len(checks)==1080 and len(data)==len(pairs['pool'])+len(extra)
    print('S09 parity checked before Web exclusions. Web entries:',len(data))
    out='const yamIndex='+json.dumps([list(ID),data],separators=(',',':'))+';\n'
    (DIST/'yam-index.js').write_text(out)
if __name__=='__main__':build()
