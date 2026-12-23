"""Original layered mountain panorama for the daily summary."""
from PIL import Image, ImageDraw, ImageFilter
from random import Random
from math import sin
rng=Random(71)
w,h=1440,680
def rgb(s): return bytes.fromhex(s)
def mix(a,b,t):return tuple(int(x+(y-x)*max(0,min(1,t))) for x,y in zip(a,b))
im=Image.new('RGB',(w,h))
d=ImageDraw.Draw(im)
for y in range(h):
    d.line((0,y,w,y),mix(rgb('cde3dc'),rgb('fdf3d7'),y/510))
d.ellipse((940,88,1170,318),'#fff7d6')
def mountain(points,color,fog,trees=0):
    global d
    def split(x,y,u,v):
        if u-x<4:return [(x,y)]
        z=(x+u)//2
        mid=(y+v)/2+rng.uniform(-1,1)*(u-x)**.76*.85
        return split(x,y,z,mid)+split(z,mid,u,v)
    edge=sum([split(*p,*q) for p,q in zip(points,points[1:])],[])+[points[-1]]
    layer=Image.new('RGBA',im.size)
    b=ImageDraw.Draw(layer)
    b.polygon(edge+[(w,h),(0,h)],'#'+color)
    if trees:
        for x,y in edge:
            ht=rng.uniform(.22,1)*trees
            b.line((x,y+4,x,y-ht),'#'+color,2)
            for j in range(1,int(ht),3):
                t=y-ht+j
                width=j*rng.uniform(.085,.19)
                b.polygon([(x,t-7),(x-width,t+4),(x+width,t+3)],'#'+color)
    footprint=layer.getchannel('A')
    for y in range(h):
        if y>fog:
            alpha=int(min(1,(y-fog)/(h-fog))*.64*255)
            b.line((0,y,w,y),mix(rgb(color),rgb('f6f7de'),alpha/255))
    im.paste(layer,mask=footprint)
mountain([(0,300),(490,300),(740,231),(855,284),(1000,223),(1050,265),(1295,134),(1440,197)],'a1bfaf',248)
mountain([(0,380),(480,411),(780,274),(1045,369),(1240,288),(1440,240)],'79a597',325)
mountain([(0,520),(540,391),(661,347),(963,425),(1160,345),(1440,271)],'498779',392,14)
mountain([(0,560),(410,486),(700,412),(1100,497),(1440,388)],'34695f',453,28)
mountain([(0,620),(780,590),(1040,523),(1220,487),(1440,335)],'184c43',503,62)
mountain([(0,695),(940,690),(1170,598),(1340,555),(1440,494)],'0d3934',721,120)
for x,y,z in [(829,164,18),(888,142,13),(901,183,8)]:
    d.line([(x-z,y-z*.4),(x-z*.4,y-z*.3),(x,y),(x+z*.4,y-z*.52),(x+z,y-z*.8)],'#325e54',max(2,z//5))
mask=Image.new('L',im.size)
m=ImageDraw.Draw(mask)
for x in range(w):
    t=min(1,max(0,(x-274)/780))
    m.line((x,0,x,h),int(255*(1-t*t*(3-2*t))))
im.paste((233,241,233),(0,0,w,h),mask)
noise=Image.effect_noise(im.size,19).convert('RGB')
im=Image.blend(im,noise,.075)
im.resize((1080,510),Image.Resampling.LANCZOS).save('web/ridge.webp',quality=90)
