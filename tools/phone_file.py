"""Export the listening room, chapters and atlas as one portable HTML file."""
import argparse
import json
from pathlib import Path
import re

import atlas_file

ROOT = atlas_file.ROOT


def quoted(value):
    # A literal less-than could terminate the surrounding script element.
    return json.dumps(value, ensure_ascii=False).replace("<", r"\u003c")


def observatory():
    html = (ROOT / "index.html").read_text(encoding="utf8")
    html = html.replace('<link rel="manifest" href="manifest.webmanifest">', '')
    for path in ("icon.svg", "research/assets/mark.svg"):
        html = html.replace('"' + path + '"', '"' + atlas_file.asset(ROOT / path, "image/svg+xml") + '"')
    css = (ROOT / 'research/observatory.css').read_text(encoding='utf8')
    css = re.sub(r'url\((assets/[a-z]+\.woff)\)',
                 lambda m: 'url(' + atlas_file.asset(ROOT / 'research' / m[1], 'font/woff') + ')', css)
    css += (ROOT / 'explore/share.css').read_text(encoding='utf8')
    html = html.replace('<link rel="stylesheet" href="research/observatory.css">', '<style>'+css+'</style>')
    html = html.replace('<link rel="stylesheet" href="explore/share.css">', '')

    # The file already works offline. Never attempt to install a worker from it.
    html = re.sub(r'<div class="action-row"><button id="install-genesis".*?status"></p>', '', html)
    html = re.sub(r'<script>\(\(\)=>\{let promptEvent;.*?</script>', '', html)
    begin = html.index('<section id="offline">')
    end = html.index('</script>', begin) + len('</script>')
    html = html[:begin] + """<section id="offline"><small>PORTABLE RESEARCH</small>
<h2>Phone edition</h2>
<p>This file includes all 20 chapters, the <a href="?atlas">research atlas</a> and the
<a href="?atlas#map">3D map</a>. Links to other sites and papers need a connection.
Share sends the public web address. A new feature may be available here before it is online.</p>
<p>Saved notes and bookmarks depend on browser support for local files.
Export your notes before moving or replacing this file.</p>
<button id="of-journal">Export current journal</button></section>
<script>document.getElementById("of-journal").onclick=()=>{
 const link=document.createElement("a")
 link.href=URL.createObjectURL(new Blob([document.getElementById("journal").value],{type:"text/plain"}))
 link.download="genesis-journal.txt"
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),2500)
}</script>""" + html[end:]

    def script(path):
        code = (ROOT / path).read_text(encoding="utf8")
        if path == 'research/field.js':
            marker = "fetch('./research/genesis-register.json')"
            if code.count(marker) != 1:
                raise ValueError("Check finding loader")
            register = (ROOT/'research/genesis-register.json').read_text(encoding="utf8")
            code = code.replace(marker, 'Promise.resolve(new Response(' + quoted(register) + '))')
            code = code.replace('While online, enable offline access. Reload this page and check the saved files.',
                                'Keep this file on your phone. Export your notes to keep a separate copy.')
        if '</script' in code.lower():
            raise ValueError("Unexpected end of script in " + path)
        return '<script>\n' + code + '\n</script>'

    deferred = re.findall(r'<script defer src="([^"]+)"></script>', html)
    if deferred != ['explore/qr.js','explore/share.js']:
        raise ValueError('Unexpected deferred scripts')
    html = re.sub(r'<script defer src="[^"]+"></script>', '', html)
    html = re.sub(r'<script src="([^"]+)"></script>', lambda m: script(m[1]), html)
    html = html.replace('explore/index.html','?atlas')
    html = html.replace('</body>', '\n'.join(map(script, deferred))+'\n</body>')

    # Keep one copy per downloadable file, including the original source bundle.
    files = set(re.findall(r'href="(research/[^"]+\.(?:zip|json))"', html))
    payload = {}
    for path in sorted(files):
        mime = 'application/zip' if path.endswith('.zip') else 'application/json'
        payload[path] = atlas_file.asset(ROOT / path, mime)
    extras = """<script>
(() => {
 const downloads = """ + quoted(payload) + """
 for (const a of document.links) {
   const path = a.getAttribute('href')
   if (!Object.hasOwn(downloads,path)) continue
   a.download = path.split('/').pop()
   a.href = downloads[path]
 }
})()
</script>"""
    html = html.replace('</body>', extras + '</body>')
    if re.search(r'(?:src|href)="(?!https?://|#|data:|research/|\?)',html):
        raise ValueError('Unbundled local link')
    if 'serviceWorker.register(' in html or 'sound-of-creation-offline.zip' in html:
        raise ValueError('An installation action remains')
    return html


def build():
    # Write exactly one trusted, build-time document as the browser parses the
    # file. The URL only selects an edition. Its values never become markup.
    atlas = atlas_file.build(combined=True)
    home = observatory()
    return ('<!doctype html><meta charset="utf-8"><script>\n'
            'document.write(new URLSearchParams(location.search).has("atlas") ?\n'
            + quoted(atlas) + ' :\n' + quoted(home) + ')\n</script>'
            '<noscript>Open this file in a browser with JavaScript enabled.</noscript>')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    page = build().encode('utf8')
    with parser.parse_args().output.open('xb') as out:
        out.write(page)
    print(f"Created phone edition ({len(page):,} bytes)")
