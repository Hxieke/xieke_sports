"""Fetch licensed offline demonstrations. Cache originals locally; never request assets on device."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run
from PIL import Image, ImageSequence
import json, re, sys
base=Path('.build/media')
base.mkdir(exist_ok=True)
target=Path('web/media')
target.mkdir(exist_ok=True)
rows=json.loads(Path('.build/zh-Hans.json').read_text('utf8'))['exercises']
def prepare(row):
    slug=row['id']
    if not re.fullmatch('[a-z0-9-]+',slug): raise ValueError(slug)
    file=base/(slug+'.webp')
    demo=target/file.name
    thumb=target/(slug+'-preview.webp')
    if demo.exists() and thumb.exists():return True
    try:
        if not file.exists():
            url='https://laurentwu.github.io/open-exercises-dataset/media/'+file.name
            tmp=file.with_suffix('.part')
            run(['curl.exe','-sSfL','--max-time','35','--retry','2',url,'-o',tmp],check=True,capture_output=True)
            tmp.replace(file)
        with Image.open(file) as im:
            assert im.is_animated and im.n_frames>=2
            frames=[];times=[]
            for frame in ImageSequence.Iterator(im):
                frame.load()
                times.append(frame.info.get('duration',110))
                f=frame.convert('RGBA')
                f.thumbnail((328,260),Image.Resampling.LANCZOS)
                bg=Image.new('RGB',f.size,'white')
                bg.paste(f,mask=f.getchannel('A'))
                frames.append(bg)
            frames[0].save(demo,format='WEBP',save_all=True,append_images=frames[1:],duration=times,loop=0,quality=71,method=2)
            still=frames[len(frames)//4]
            still.thumbnail((144,108),Image.Resampling.LANCZOS)
            still.save(thumb,quality=83,method=3)
        return True
    except Exception as err:
        print(slug,str(err)[:110],flush=True)
        return False
if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=6) as pool:
        done=0
        for i,ok in enumerate(pool.map(prepare,rows),1):
            done+=ok
            if i%100==0:print(done,'/',i,flush=True)
        print('Prepared:',done,'/',len(rows))
        sys.exit(done!=len(rows))
