"""Offline smoke test for the public, multilingual release history."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

from release_page import generate


def test_updates():
    site = 'https://train.example'
    releases = [{
        'version': 'v3.10.1', 'date': '2027-01-02', 'level': 'patch',
        'title': 'Updates <&> </script>',
        'items': [
            {'area': 'fix', 'text': {'zh': '手機畫面'}, 'url': '/hualien/?extended=1'},
            {'area': 'community', 'text': 'Suggestion', 'url': '/live/play/#model'},
            {'area': 'fix', 'text': 'More fixes', 'url': '//example.com/'},
        ],
    }, {
        'version': 'v3.10.0', 'githubRelease': True, 'date': '2027-01-01', 'level': 'minor',
        'title': {'zh': '列車', 'en': 'Train', 'ja': '列車'},
        'items': [{'area': 'drive', 'text': 'Train test'}],
    }]
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / 'releases.json').write_text(json.dumps({'releases': releases}))
        for path in ('hualien', 'en/hualien', 'ja/hualien', 'live/play'):
            (root / path).mkdir(parents=True)
            (root / path / 'index.html').touch()
        xml = generate(root, site)
        sitemap = ElementTree.fromstring(f'<urls xmlns:xhtml="http://www.w3.org/1999/xhtml">{xml}</urls>')
        assert len(sitemap) == 3
        for prefix, label in (('', '問題修正'), ('/en', 'Bug fixes'), ('/ja', '不具合の修正')):
            html = (root / prefix.strip('/') / 'updates/index.html').read_text()
            assert f'<loc>{site}{prefix}/updates/</loc>' in xml
            assert html.index('id="v3.10.1"') < html.index('id="v3.10.0"')
            assert 'data-version=' not in html and '2027-01-02' in html
            assert 'Updates &lt;&amp;&gt; &lt;/script&gt;' in html
            assert '手機畫面' in html and 'More fixes' in html and html.count(f'<h3>{label}</h3>') == 1
            assert 'href="/live/play/#model"' in html and '//example.com/' not in html
            assert f'href="{prefix}/hualien/?extended=1"' in html
            assert f'href="{prefix}/updates/scenery/"' in html
            assert html.count('data-support-invite="updates"') == 1
            assert f'href="{prefix}/support/"' in html.split('</article>')[0]
            assert 'https://github.com/stwater20/train/releases/tag/v3.10.1' not in html
            assert 'https://github.com/stwater20/train/releases/tag/v3.10.0' in html


if __name__ == '__main__':
    test_updates()
