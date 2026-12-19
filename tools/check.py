"""Offline checks on release archives. Never open untrusted ZIP files here."""
from pathlib import Path
import json, zipfile, subprocess, re, hashlib
root = Path(__file__).resolve().parents[1]
dist = root/'dist'
version = json.loads((root/'package.json').read_text())['version']
for browser in ('Firefox','Chrome'):
    path = dist/f'CricPulse-{browser}-{version}.zip'
    assert hashlib.sha256(path.read_bytes()).hexdigest()+'  '+path.name in (dist/'SHA256SUMS').read_text()
    with zipfile.ZipFile(path) as z:
        assert not z.testzip()
        m=json.loads(z.read('manifest.json'))
        assert m['manifest_version']==3 and m['version']==version
        assert set(m['permissions'])=={'storage','alarms','notifications'}|({'offscreen'} if browser=='Chrome' else set())
        assert set(m['host_permissions'])=={'https://site.api.espn.com/*','https://site.web.api.espn.com/*'}
        assert not any(m.get(k) for k in ['content_scripts','optional_host_permissions','externally_connectable','web_accessible_resources'])
        if browser=='Firefox':
            assert m['background']['scripts']==['worker.js'] and 'chime.wav' in z.namelist()
        else:
            assert m['background']['service_worker']=='worker.js' and 'sound.html' in z.namelist()
        for f in z.namelist():
            assert '/' not in f and not f.startswith('.') and Path(f).suffix in {'.txt','.js','.html','.json','.svg','.css','.png','.wav'}
            if f.endswith('.js'):
                s=z.read(f).decode()
                assert not re.search(r'\b(eval|Function)\s*\(|\.innerHTML\s*=|executeScript\(',s)
                for mod in re.findall(r"""from ['"]\./([^'"]+)['"]""",s):
                    assert mod in z.namelist(),mod
                subprocess.run(['node','--check','--input-type=module'],input=s.encode(),check=True)
    print(browser, version, 'validated')
