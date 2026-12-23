from PIL import Image, ImageDraw
from pathlib import Path
folder=Path('android/res/drawable-nodpi')
folder.mkdir(parents=True,exist_ok=True)
im=Image.new('RGB',(1024,1024),'#105c4d')
d=ImageDraw.Draw(im)
for i,color in enumerate(['#ffffff','#ffffff','#a9dbc7']):
    x=215+178*i
    y=374 if i!=1 else 290
    d.polygon([(x+137,y),(x+274,y),(x+117,744),(x-20,744)],fill=color)
im.resize((192,192),Image.Resampling.LANCZOS).save(folder/'icon.png')
