"""One release per successful Pages deployment, including interrupted publish jobs."""
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
from tempfile import TemporaryFile
from urllib.parse import urlsplit
from zipfile import ZipFile

from pages_artifact import is_public

REPO = 'stwater20/train'
SITE = 'https://train.sectools.tw'
MANIFEST = Path('releases.json')
METADATA = (str(MANIFEST), 'README.md', 'CHANGELOG.md',
            'updates/index.html', 'en/updates/index.html', 'ja/updates/index.html')
SITEMAPS = ('sitemap.xml', 'sitemap-zh-main.xml')
LEVELS = ('patch', 'minor', 'major')
TZ = dt.timezone(dt.timedelta(hours=8))


def git(*args):
    return subprocess.check_output(['git', *args], text=True).rstrip('\n')


def api(path):
    return json.loads(subprocess.check_output(['gh', 'api', f'repos/{REPO}/{path}']))


def require(test, message):
    if not test:
        raise ValueError(message)


def bump(version, level):
    parts = list(map(int, version.removeprefix('v').split('.')))
    i = 2 - LEVELS.index(level)
    parts[i] += 1
    return 'v' + '.'.join(map(str, parts[:i + 1] + [0] * (2 - i)))


def validate_text(value):
    require(isinstance(value, dict) and all(
        isinstance(value.get(lang), str) and value[lang].strip() and '\n' not in value[lang]
        for lang in ('zh', 'en', 'ja')), f'Expected zh/en/ja text: {value!r}')


def fragment(path, sha):
    note = json.loads(git('show', f'{sha}:{path}'))
    require(note['level'] in LEVELS and note['items'], path)
    validate_text(note['title'])
    for item in note['items']:
        validate_text(item['text'])
        require(item['area'] in ('drive', 'game', 'live', 'guide', 'site', 'fix', 'community'), path)
        if 'url' in item:
            url = item['url']
            route = urlsplit(url).path
            require(re.fullmatch(r'/[A-Za-z0-9_?&=/#.%-]*', url) and not url.startswith('//')
                    and '..' not in route and route.endswith('/'), path)
            git('cat-file', '-e', f'{sha}:{route[1:]}index.html')
    return note


def sitemap_date(xml, date):
    return re.sub(r'(<loc>https://train\.sectools\.tw/(?:en/|ja/)?updates/</loc>\s*<lastmod>)'
                  r'\d{4}-\d{2}-\d{2}', lambda m: m[1] + date, xml)


def changed(path, base, sha):
    if not path or path in METADATA or not is_public(path):
        return False
    if path in SITEMAPS and all(git('ls-tree', ref, '--', path) for ref in (base, sha)):
        # Ignore only the dates written by the bot. All other sitemap changes ship.
        return sitemap_date(git('show', f'{base}:{path}'), '') != sitemap_date(git('show', f'{sha}:{path}'), '')
    return True


def entry(previous, sha, date):
    base = previous['sha']
    require(re.fullmatch('[0-9a-f]{40}', sha) and git('merge-base', base, sha) == base,
            f'Cannot deploy {sha} on top of {base}')
    paths = git('diff', '--no-renames', '--name-only', '-z', base, sha).split('\0')
    if not any(changed(p, base, sha) for p in paths):
        return None
    notes = [fragment(p, sha) for p in paths if p.startswith('.github/changes/')
             and p.endswith('.json') and git('ls-tree', '--name-only', sha, '--', p)]
    subjects = git('log', '--format=%s', f'{base}..{sha}').splitlines()
    levels = ['patch'] + [n['level'] for n in notes]
    for subject in subjects:
        if re.match(r'^(?:\w+(?:\([^)]*\))?!:|\[major\])', subject):
            levels.append('major')
        elif re.match(r'^(?:feat(?:\([^)]*\))?:|\[minor\])', subject):
            levels.append('minor')
    level = max(levels, key=LEVELS.index)
    title = max(notes, key=lambda n: LEVELS.index(n['level']))['title'] if notes else {
        'zh': '網站更新', 'en': 'Site update', 'ja': 'サイト更新'}
    items = [item for note in notes for item in note['items']]
    if not notes:
        # Keep private development notes and raw commit subjects out of public copy.
        print('::warning::No release note provided. Linking to the public changes.')
        items.append({'area': 'site', 'text': {
            'zh': '本次更新的變更明細可在 GitHub Release 查看。',
            'en': 'See the GitHub release for a list of changes.',
            'ja': '変更内容は GitHub Release でご確認ください。'}})
    return dict(version=bump(previous['version'], level), date=date, level=level,
                sha=sha, title=title, items=items)


def deployed_manifest(sha, status):
    """For recovery, read the actual Pages upload from the successful deployment's run."""
    match = re.match(rf'https://github.com/{REPO}/actions/runs/(\d+)/', status.get('log_url', ''))
    require(match, 'Expected a GitHub Actions deployment')
    artifacts = api(f'actions/runs/{match[1]}/artifacts?name=github-pages')['artifacts']
    active = [a for a in artifacts if not a['expired'] and a['name'] == 'github-pages']
    if not active:
        print('::warning::Pages artifact expired. Using the successful deployment record.')
        return None
    require(len(active) == 1 and active[0]['workflow_run']['head_sha'] == sha,
            f'Unexpected Pages artifact for {sha}')
    url = f"repos/{REPO}/actions/artifacts/{active[0]['id']}/zip"
    with TemporaryFile() as tmp:
        subprocess.run(['gh', 'api', url], stdout=tmp, check=True)
        with ZipFile(tmp) as archive, archive.open('artifact.tar') as stream:
            with tarfile.open(fileobj=stream, mode='r|') as site:
                for member in site:
                    if member.name in ('releases.json', './releases.json') and member.isfile():
                        raw = site.extractfile(member).read()
                        require(json.loads(raw)['releases'][0]['sha'] == sha, 'Deployed SHA mismatch')
                        return raw
    raise ValueError(f'Missing releases.json in Pages upload for {sha}')


def history(base, artifacts=None):
    """Recover only successful Pages deployments since the last recorded release."""
    found = []
    for page in range(1, 11):
        rows = api(f'deployments?environment=github-pages&per_page=100&page={page}')
        for row in rows:
            if row['sha'] == base:
                return list(reversed(found))
            if row['ref'] not in ('main', 'refs/heads/main', row['sha']):
                continue
            statuses = api(f"deployments/{row['id']}/statuses")
            success = next((s for s in statuses if s['state'] == 'success'), None)
            if success:
                local = dt.datetime.fromisoformat(row['created_at'].replace('Z', '+00:00')).astimezone(TZ)
                date = local.date().isoformat()
                if artifacts is not None and git('ls-tree', row['sha'], '--', str(MANIFEST)):
                    raw = deployed_manifest(row['sha'], success)
                    if raw:
                        date = json.loads(raw)['releases'][0]['date']
                        artifacts[row['sha']] = hashlib.sha256(raw).hexdigest()
                found.append([row['sha'], date])
        if len(rows) < 100:
            break
    raise ValueError(f'Last recorded deployment {base} missing from Pages. Inspect history before retrying.')


def tag_target(version):
    if git('tag', '--list', version):
        return git('rev-parse', f'refs/tags/{version}^{{commit}}')
    return None


def extend(releases, steps):
    added = []
    for sha, date in steps:
        note = entry(releases[0], sha, date)
        if not note:
            continue
        tag = note['version']
        require(tag_target(tag) in (None, sha), f'{tag} already points to another commit')
        added.append(note)
        releases.insert(0, note)
    return added


def save(releases):
    MANIFEST.write_text(json.dumps({'releases': releases}, ensure_ascii=False, indent=2) + '\n')
    return hashlib.sha256(MANIFEST.read_bytes()).hexdigest()


def output(**values):
    for key, value in values.items():
        line = key + '=' + value
        print(line)
        if 'GITHUB_OUTPUT' in os.environ:
            with open(os.environ['GITHUB_OUTPUT'], 'a') as stream:
                print(line, file=stream)


def prepare(releases, prior, head, today, artifacts=None):
    steps = prior + [[head, today]]
    added = []
    for sha, date in prior:
        added.extend(extend(releases, [[sha, date]]))
        if artifacts and sha in artifacts:
            require(save(releases) == artifacts[sha], f'Recovered manifest mismatch for {sha}')
    current = extend(releases, [[head, today]])
    output(pending=json.dumps(steps, separators=(',', ':')), digest=save(releases),
           deploy=str(bool(current)).lower(), publish=str(bool(current or added)).lower(),
           version=releases[0]['version'])


def markdown(text):
    return re.sub(r'([\\\[\]()_*<>!#|\x60@])', r'\\\1', text)


def describe(note, previous):
    sha = note['sha']
    link = f'https://github.com/{REPO}'
    lines = [f"**{markdown(note['title']['zh'])}**", '']
    for item in note['items']:
        text = markdown(item['text']['zh'])
        if item.get('url'):
            text += f" [前往體驗]({SITE}{item['url']})"
        lines.append(f'- {text}')
    lines.extend(['', f"[網站更新紀錄]({SITE}/updates/#{note['version']}) · "
                  f"[本版差異]({link}/compare/{previous}...{note['version']}) · "
                  f"[部署提交 {sha[:9]}]({link}/commit/{sha})"])
    return '\n'.join(lines)


def check_tag(tag, sha):
    obj = api(f'git/ref/tags/{tag}')['object']
    if obj['type'] == 'tag':
        obj = api('git/tags/' + obj['sha'])['object']
    require(obj['type'] == 'commit' and obj['sha'] == sha, f'Remote tag mismatch: {tag}')


def check_release(tag, sha):
    release = api(f'releases/tags/{tag}')
    require(not release['draft'] and not release['prerelease'] and release['tag_name'] == tag,
            f'{tag} must be a published stable release')
    check_tag(tag, sha)
    print(release['html_url'])


def publish_release(note, body):
    tag, sha = note['version'], note['sha']
    payload = dict(tag_name=tag, name=f"{tag} {note['title']['zh']}", body=body,
                   draft=False, prerelease=False, make_latest='true')
    if tag_target(tag):
        # A previous attempt may have created just the tag. Leave all existing releases intact.
        result = subprocess.run(['gh', 'api', f'repos/{REPO}/releases/tags/{tag}'],
                                capture_output=True, text=True)
        if not result.returncode:
            check_release(tag, sha)
            return
        require('HTTP 404' in result.stderr, result.stderr)
        # The remote tag is authoritative. Do not ask GitHub to create it again.
        check_tag(tag, sha)
    else:
        payload['target_commitish'] = sha
    subprocess.run(['gh', 'api', '--method', 'POST', f'repos/{REPO}/releases', '--input', '-', '--silent'],
                   input=json.dumps(payload), check=True, text=True)
    check_release(tag, sha)


def write_docs(latest, sections):
    import release_page
    release_page.generate(Path.cwd(), SITE)
    for name in SITEMAPS:
        path = Path(name)
        path.write_text(sitemap_date(path.read_text(), latest['date']))
    log = Path('CHANGELOG.md')
    before, marker, after = log.read_text().partition('\n## v')
    require(marker, 'No version section in CHANGELOG.md')
    log.write_text(before + '\n' + '\n\n'.join(reversed(sections)) + '\n' + marker + after)
    version = latest['version']
    link = f"[{version}](CHANGELOG.md#{version.replace('.', '')}--{latest['date']})"
    readme = Path('README.md')
    updated, count = re.subn(r'\[v[\d.]+\]\(CHANGELOG\.md#[^)]+\)', link, readme.read_text())
    require(count == 1, 'Expected one version link in README.md')
    readme.write_text(updated)


def publish(releases, steps, digest):
    previous = releases[0]['version']
    notes = extend(releases, steps)
    require(notes and save(releases) == digest, 'Release plan does not match the tested build')
    sections = []
    for note in notes:
        body = describe(note, previous)
        sections.append(f"## {note['version']} · {note['date']}\n\n{body}")
        publish_release(note, body)
        previous = note['version']
    write_docs(releases[0], sections)


def main():
    head = git('rev-parse', 'HEAD')
    releases = json.loads(MANIFEST.read_text())['releases']
    require(os.environ['GITHUB_REPOSITORY'] == REPO and os.environ['GITHUB_REF'] == 'refs/heads/main'
            and head == os.environ['GITHUB_SHA'], 'Expected the approved main branch commit')
    latest = releases[0]
    require(tag_target(latest['version']) == latest['sha'], 'Manifest/tag mismatch')
    if sys.argv[1] == 'prepare':
        # checkout may reset the local remote-tracking ref to the event's SHA.
        if api('git/ref/heads/main')['object']['sha'] != head:
            print('Superseded by a newer main commit. Skipping this deployment.')
            return
        check_release(latest['version'], latest['sha'])
        artifacts = {}
        prior = history(latest['sha'], artifacts)
        prepare(releases, prior, head, dt.datetime.now(TZ).date().isoformat(), artifacts)
    elif sys.argv[1] == 'publish':
        publish(releases, json.loads(os.environ['PENDING']), os.environ['DIGEST'])
    else:
        raise SystemExit('Expected prepare or publish')


if __name__ == '__main__':
    main()
