from PIL import Image
from pathlib import Path
frames=[Image.open(p).convert("RGB") for p in sorted(Path('.build/frames').glob('*.png'))]
palette=frames[0].quantize(colors=240)
gif=[f.quantize(palette=palette,dither=Image.Dither.NONE) for f in frames]
times=[95]*len(gif)
for i in [0,11,17,35]:
    times[i]=1000
gif[0].save('Preview.gif',save_all=True,append_images=gif[1:],duration=times,loop=0,optimize=True)
