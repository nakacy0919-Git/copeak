#!/usr/bin/env python3
"""Build labelled synthetic reference audio with Flite's word/segment relations.
Run in a Linux environment with libflite and the listed voices; no external service.
Output source PCM and exact synthesizer timestamps for the JS feature builder.
"""
import ctypes as c, json, pathlib, re, sys
f=c.CDLL('libflite.so.1',mode=c.RTLD_GLOBAL)
P=c.c_void_p; S=c.c_char_p; F=c.c_float
def sig(name,ret,*args):
    z=getattr(f,name);z.restype=ret;z.argtypes=args;return z
sig('flite_init',c.c_int)()
synth=sig('flite_synth_text',P,S,P)
rel=sig('utt_relation',P,P,S);head=sig('relation_head',P,P);nxt=sig('item_next',P,P);name=sig('item_feat_string',S,P,S);feat=sig('item_feat_float',F,P,S);asr=sig('item_as',P,P,S);parent=sig('item_parent',P,P)
wave=sig('utt_wave',P,P);save=sig('cst_wave_save_riff',c.c_int,P,S);delete=sig('delete_utterance',None,P)
words=json.loads(pathlib.Path(sys.argv[1]).read_text());out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True)
meta=[]
for vn in ('slt','rms','awb','kal16'):
    v=c.CDLL(f'libflite_cmu_us_{vn}.so.1');reg=getattr(v,'register_cmu_us_'+vn);reg.argtypes=[S];reg.restype=P
    voice=reg(None)
    for k,ws in enumerate(words):
        text=' '.join(ws).replace('’',"'")
        u=synth(text.encode(),voice)
        i=head(rel(u,b'Segment'));last=0;spans=[];wp=None
        while i:
            end=feat(i,b'end');link=asr(i,b'SylStructure');syl=parent(link) if link else None;word=parent(syl) if syl else None
            if word:
                if word!=wp:spans.append([last,end,name(word,b'name').decode()]);wp=word
                else:spans[-1][1]=end
            else:wp=None
            last=end;i=nxt(i)
        # Merge synthesizer's split contractions back into exercise word indices.
        merged=[];j=0
        for w in ws:
            target=re.sub("[^a-z]", "", w.lower().replace('’',"'"))
            if j>=len(spans):raise ValueError((vn,text,spans))
            start=spans[j][0];label=''
            while j<len(spans) and len(label)<len(target):
                label+=spans[j][2].replace("'","");end=spans[j][1];j+=1
            if label!=target:raise ValueError((vn,text,target,label,spans))
            merged.append([start,end])
        if j!=len(spans):raise ValueError((vn,text,spans))
        spans=merged
        p=out/f'{vn}-{k}.wav';save(wave(u),str(p).encode());delete(u)
        meta.append(dict(voice=vn,index=k,words=ws,spans=spans,file=str(p)))
(out/'metadata.json').write_text(json.dumps(meta))
