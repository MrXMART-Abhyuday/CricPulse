"""Reproducible browser packages from an explicit file list. Python 3.10+."""
import json, hashlib, shutil, zipfile
from pathlib import Path
from chime import wav

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'extension'
OUTPUT = ROOT / 'dist'
COMMON = """16.png 32.png 48.png 128.png stadium.svg styles.css popup.html
app.js alert.html alert.js worker.js feed.js detail-store.js rules.js players.json
preferences.js render.js platform.js audio.js NOTICE.txt""".split()


def build(browser):
    manifest = json.loads((SOURCE / 'manifest.json').read_text())
    out = OUTPUT / browser.lower()
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    files = COMMON.copy()
    if browser == 'Firefox':
        del manifest['minimum_chrome_version']
        manifest['permissions'].remove('offscreen')
        manifest['background'] = dict(scripts=['worker.js'], type='module')
        manifest['browser_specific_settings'] = dict(gecko={
            'id': '{d1ce7527-a3cf-4a57-86ec-a980cfaa9a87}',
            'strict_min_version': '148.0',
            'data_collection_permissions': {'required': ['none']}
        })
        manifest['content_security_policy']['extension_pages'] += "; media-src 'self'"
        shutil.copyfile(ROOT / 'tools' / 'firefox-ping.js', out / 'ping.js')
        (out / 'chime.wav').write_bytes(wav())
    else:
        files.extend(['ping.js', 'sound.html', 'sound.js'])
    for file in files:
        shutil.copyfile(SOURCE / file, out / file)
    (out / 'manifest.json').write_bytes((json.dumps(manifest, indent=2, ensure_ascii=False)+'\n').encode())
    target = OUTPUT / f"CricPulse-{browser}-{manifest['version']}.zip"
    with zipfile.ZipFile(target, 'w') as archive:
        for item in sorted(out.iterdir()):
            info = zipfile.ZipInfo(item.name, (2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, item.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return hashlib.sha256(target.read_bytes()).hexdigest() + '  ' + target.name


if __name__ == '__main__':
    checks = [build(name) for name in ['Chrome','Firefox']]
    (OUTPUT/'SHA256SUMS').write_text('\n'.join(checks)+'\n')
    print(*checks, sep='\n')
