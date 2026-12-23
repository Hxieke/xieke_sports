"""Verify distributable vs source assets, include every catalog demo and preview."""
import json, io, zipfile
from pathlib import Path
from PIL import Image
web=Path('web')
catalog=json.loads((web/'catalog.js').read_text('utf8').split('const exercises=',1)[1])
with zipfile.ZipFile('YueLian.apk') as apk:
    assets={x[7:] for x in apk.namelist() if x.startswith('assets/')}
    local={f.relative_to(web).as_posix() for f in web.rglob('*') if f.is_file()}
    assert assets==local, (assets-local,local-assets)
    for f in assets:
        assert apk.read('assets/'+f)==(web/f).read_bytes(), f
    for row in catalog:
        assert row['steps'] and row['tips'] and row['gear']
        for suffix in ('.webp','-preview.webp'):
            name='assets/media/'+row['slug']+suffix
            with Image.open(io.BytesIO(apk.read(name))) as im:
                assert im.is_animated==(suffix=='.webp'), name
                im.seek(im.n_frames-1)
                im.load()
    print('Verified',len(catalog),'demonstrations, thumbnails and instructions;',len(assets),'APK assets match.')
