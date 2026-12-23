"""Build with Python 3, JDK 17+ and Android SDK 35; no Gradle or network required."""
from pathlib import Path
from subprocess import run
from zipfile import ZipFile
import os, secrets, platform
os.chdir(Path(__file__).resolve().parent)
root = Path('.build')
sdk = Path(os.getenv('ANDROID_HOME') or root)
bt = root / 'android-15' if (root / 'android-15/aapt2.exe').exists() else sdk / 'build-tools/35.0.0'
jar = root / 'android-35/android.jar'
if not jar.exists():
    jar = sdk / 'platforms/android-35/android.jar'
out = root / 'out'
# Use fresh class output for each build to avoid including stale inner classes.
import tempfile
out.mkdir(parents=True, exist_ok=True)
classes = Path(tempfile.mkdtemp(dir=out))
def call(*args):
    run(list(map(str, args)), check=True)

def exe(name):
    return bt / (name + ('.exe' if platform.system() == 'Windows' else ''))

call(exe('aapt2'), 'compile', '--dir', 'android/res', '-o', out/'res.zip')
call(exe('aapt2'), 'link', '-I', jar, '--manifest', 'android/AndroidManifest.xml',
     '-A', 'web', '-o', out/'base.apk', out/'res.zip')
call('javac', '-encoding', 'UTF-8', '--release', '8', '-cp', jar, '-d', classes, 'android/MainActivity.java')
call('java','-cp', bt/'lib/d8.jar','com.android.tools.r8.D8','--release','--min-api','26',
     '--lib', jar,'--output',out,*classes.rglob('*.class'))
# Write fresh local and central headers, leaving alignment padding to zipalign.
with ZipFile(out/'base.apk') as base, ZipFile(out/'unsigned.apk','w') as z:
    for item in base.infolist():
        z.writestr(item.filename, base.read(item), compress_type=item.compress_type)
    z.write(out/'classes.dex', 'classes.dex')
call(exe('zipalign'), '-f', '4', out/'unsigned.apk', out/'aligned.apk')
private = Path('.signing')
private.mkdir(exist_ok=True)
key, pwd = private/'yuelian.p12', private/'password.txt'
if not key.exists():
    pwd.write_text(secrets.token_hex(24), encoding='ascii')
    call('keytool','-genkeypair','-keyalg','RSA','-keysize','3072','-validity','10000',
         '-alias','yuelian','-keystore',key,'-storetype','PKCS12','-storepass:file',pwd,
         '-dname','CN=Yuelian, O=Xieke')
apk = Path('YueLian.apk')
sign = ['java','-jar',bt/'lib/apksigner.jar']
call(*sign,'sign','--ks',key,'--ks-pass','file:'+str(pwd),'--v4-signing-enabled','false','--out',apk,out/'aligned.apk')
call(*sign,'verify','--verbose',apk)
call(exe('zipalign'),'-c','4',apk)
print(apk.resolve(), apk.stat().st_size, 'bytes')
