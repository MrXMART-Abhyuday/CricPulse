"""Build Android using SDK 35, a JDK and Python, without remote dependencies."""
import os, shutil, subprocess, zipfile, hashlib, sys
from pathlib import Path
from chime import wav

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'extension'
SRC=ROOT/'android'
WORK=ROOT/'build'/'android'
WEB=WORK/'web'
OUT=ROOT/'dist'
def replace(s,a,b):
    if s.count(a)!=1: raise ValueError('Unexpected template '+a)
    return s.replace(a,b)

def assets():
    WEB.mkdir(parents=True,exist_ok=True)
    for name in '48.png styles.css stadium.svg rules.js preferences.js render.js players.json detail-store.js NOTICE.txt'.split():
        shutil.copyfile(SOURCE/name, WEB/name)
    for name in ['platform.js','background.html','phone.css']:
        shutil.copyfile(SRC/'web'/name,WEB/name)
    html=(SOURCE/'popup.html').read_text().replace('</head>','<link rel="stylesheet" href="phone.css"></head>')
    (WEB/'popup.html').write_text(html)
    feed=replace((SOURCE/'feed.js').read_text(),'await fetch(url,',"await fetch('/data/'+url.slice(8),")
    (WEB/'feed.js').write_text(feed)
    ui=(SOURCE/'app.js').read_text()
    a=ui.index(" if(cmd==='export')")
    b=ui.index(" await save();",a)
    ui=ui[:a]+""" if(cmd==='export')return PulseDevice.backup(JSON.stringify(p,null,2));
 if(cmd==='import')return PulseDevice.restore();
"""+ui[b:]
    ui=ui.replace('Top-right alert window','Heads-up notifications').replace('An 11-second extension window. Works without access to websites.','Show banners using Android notifications. Your phone controls placement.').replace('Desktop notifications','Keep in notification shade').replace('this browser profile','this app on your phone').replace('Reload the extension','Reopen CricPulse').replace('No banner? Check system notifications and Do not disturb.','Check Android notifications and Do Not Disturb if the alert is hidden.')
    ui=replace(ui,"if(event.detail>=2)","if(event.detail>=2||Date.now()-(volumeClickHandler.at||0)<320)")
    ui=replace(ui,'volumeClick=setTimeout','volumeClickHandler.at=Date.now();volumeClick=setTimeout')
    ui=ui.replace('Your system controls desktop alert placement and may play a sound.', 'Keep alerts until dismissed. Otherwise heads-up alerts expire after 11 seconds.').replace('Feed delays and browser sleep can extend this.', 'Feed delays and Android power saving can extend this.')
    ui=ui.replace("const status=!p.on?'Paused':b.error?", "const status=!p.on?'Paused':PulseDevice.blocked()?'Monitoring blocked':b.error?")
    ui=ui.replace("section('Local settings',", "section('Phone alerts','<p>Keep notifications and background activity enabled for CricPulse. Your favourite teams appear in the ongoing scoreboard. Tap it to open the match.</p>'+btn('phoneSettings','Android notification settings','outline'))+section('Local settings',")
    ui=replace(ui," if(cmd==='export')", " if(cmd==='phoneSettings')return PulseDevice.settings();\n if(cmd==='export')")

    (WEB/'app.js').write_text(ui+'\n'+(SRC/'web'/'hooks.js').read_text())
    worker=(SOURCE/'worker.js').read_text()
    worker=replace(worker,"import {ping} from './ping.js';","import {deliver as notify} from './platform.js';\nimport {pinned,title} from './rules.js';")
    worker=worker[:worker.index('async function showMatch')]+'function badge(){}\n'+worker[worker.index('const pausedRequests='):worker.index('let pending,timer;')]
    (WEB/'worker.js').write_text(worker+'\n'+(SRC/'web'/'monitor.js').read_text())

def run(*args):
    subprocess.run([str(a) for a in args],check=True,cwd=WORK)

def main():
    if WORK.exists():shutil.rmtree(WORK)
    OUT.mkdir(exist_ok=True)
    assets()
    if '--assets-only' in sys.argv:return
    sdk=Path(os.environ.get('ANDROID_HOME',os.environ.get('ANDROID_SDK_ROOT','/opt/android-sdk')))
    bt=Path(os.environ.get('CP_BUILD_TOOLS',sdk/'build-tools'/'35.0.0')).resolve()
    jar=Path(os.environ.get('CP_ANDROID_JAR',sdk/'platforms'/'android-35'/'android.jar')).resolve()
    for d in ['gen','classes','dex']:(WORK/d).mkdir()
    shutil.copytree(SRC/'res',WORK/'res')
    (WORK/'res'/'raw').mkdir(exist_ok=True)
    (WORK/'res'/'raw'/'chime.wav').write_bytes(wav())
    shutil.copyfile(SOURCE/'128.png',WORK/'res'/'drawable'/'logo.png')
    aapt=bt/'aapt2'
    run(aapt,'compile','--dir','res','-o','res.zip')
    run(aapt,'link','-I',jar,'--manifest',SRC/'AndroidManifest.xml','-A','web','--java','gen','-0','wav','-o','base.apk','res.zip')
    run('javac','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',jar,'-classpath',bt/'core-lambda-stubs.jar','-d','classes',*sorted((SRC/'src').glob('*.java')),*sorted((WORK/'gen').rglob('*.java')))
    run(bt/'d8','--release','--min-api','29','--lib',jar,'--output','dex',*sorted((WORK/'classes').rglob('*.class')))
    with zipfile.ZipFile(WORK/'base.apk','a') as z:
        for d in sorted((WORK/'dex').glob('*.dex')):z.write(d,d.name,compress_type=zipfile.ZIP_STORED)
    run(bt/'zipalign','-f','4','base.apk','aligned.apk')
    key=Path(os.environ.get('CP_KEYSTORE',ROOT/'build'/'local-test.p12')).resolve()
    if 'CP_KEYSTORE' in os.environ and not os.environ.get('CP_PASSWORD'):raise SystemExit('CP_PASSWORD required')
    if 'CP_KEYSTORE' not in os.environ:
        os.environ['CP_PASSWORD']='android'
    if not key.exists():
        run('keytool','-genkeypair','-keystore',key,'-storetype','PKCS12','-alias','cricpulse','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=CricPulse Personal','-storepass:env','CP_PASSWORD')
        key.chmod(0o600)
    target=OUT/'CricPulse-Android-2.1.0.apk'
    run(bt/'apksigner','sign','--ks',key,'--ks-pass','env:CP_PASSWORD','--ks-key-alias','cricpulse','--v4-signing-enabled','false','--out',target,'aligned.apk')
    run(bt/'apksigner','verify','--verbose','--print-certs',target)
    run(bt/'zipalign','-c','4',target)
    print(hashlib.sha256(target.read_bytes()).hexdigest(),target.name)
if __name__=='__main__':main()
