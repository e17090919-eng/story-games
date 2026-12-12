#!/usr/bin/env python3
"""把录好的配音接进动画片。
用法：python3 add_voice.py <录音文件夹>
录音文件夹里放 01、02 … 20 开头的音频文件（m4a、mp3、wav、aiff 都行），每个文件对应一条字幕。
脚本会：去掉首尾的空白、统一音量、必要时略微加快以放进字幕时长，输出 ../voice/NN.mp3 和 ../voice/voice.json。
"""
import sys,os,json,glob,subprocess,struct,math
SLOTS=[3.2,4.8,3.4,4.1,5.2,5.3,6.5,4.7,3.8,5.0,2.5,4.0,3.5,7.6,3.9,4.4,3.6,3.5,4.2,4.3]
here=os.path.dirname(os.path.abspath(__file__)); out=os.path.join(here,'..','voice'); os.makedirs(out,exist_ok=True)
src=sys.argv[1]
def run(a): return subprocess.run(a,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
def pcm(path,af):
    r=run(['ffmpeg','-v','error','-i',path,'-af',af,'-ac','1','-ar','44100','-f','s16le','-'])
    return r.stdout
meta={}; warn=[]
for n in range(1,21):
    tag='%02d'%n
    cands=[f for f in sorted(glob.glob(os.path.join(src,tag+'*'))) if os.path.isfile(f)]
    if not cands: warn.append('缺少第 %s 条'%tag); continue
    trim='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
    raw=pcm(cands[0],trim); dur=len(raw)/2/44100
    if dur<0.2: warn.append('第 %s 条几乎没有声音'%tag); continue
    slot=SLOTS[n-1]-0.1; tempo=1.0
    if dur>slot:
        tempo=min(1.3,dur/slot)
        if dur/slot>1.3: warn.append('第 %s 条太长：%.1f 秒，字幕只有 %.1f 秒，加快到 1.3 倍后仍会被截掉结尾'%(tag,dur,slot+0.1))
        else: warn.append('第 %s 条略长，已加快到 %.2f 倍'%(tag,tempo))
    af=trim+(',atempo=%.3f'%tempo if tempo>1 else '')+',loudnorm=I=-16:TP=-1.5:LRA=11'
    dst=os.path.join(out,tag+'.mp3')
    r=run(['ffmpeg','-v','error','-y','-i',cands[0],'-af',af,'-ac','1','-ar','44100','-c:a','libmp3lame','-b:a','128k',dst])
    if r.returncode: warn.append('第 %s 条转换失败：%s'%(tag,r.stderr.decode()[:120])); continue
    d=pcm(dst,'anull'); smp=struct.unpack('<%dh'%(len(d)//2),d); step=44100//12; env=[]
    for i in range(0,len(smp),step):
        seg=smp[i:i+step]; env.append(math.sqrt(sum(x*x for x in seg)/max(1,len(seg)))/32768)
    pk=max(env) or 1
    meta[str(n)]={'dur':round(len(smp)/44100,2),'env':[round(min(1,e/pk),2) for e in env]}
json.dump(meta,open(os.path.join(out,'voice.json'),'w'))
print('已处理 %d 条，输出到 %s'%(len(meta),os.path.normpath(out)))
for w in warn: print('注意：'+w)
