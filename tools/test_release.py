"""Offline release and recovery checks against a throwaway Git history."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import release
from release import git


TODAY = '2027-01-03'
TEXT = {'zh': '更新', 'en': 'Update', 'ja': '更新'}


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(tmp.name)
        env = patch.dict(os.environ, PATH=os.environ['PATH'], HOME=tmp.name, TMPDIR=tmp.name,
                         GIT_CONFIG_NOSYSTEM='1', clear=True)
        env.start()
        self.addCleanup(env.stop)
        # Keep expected fallback-note warnings out of the Actions annotations.
        messages = patch.object(release, 'print', create=True)
        messages.start()
        self.addCleanup(messages.stop)
        git('init', '-q')
        git('config', 'user.name', 'Release Test')
        git('config', 'user.email', 'test@example.invalid')
        self.base = {'version': 'v3.2.4', 'sha': self.commit('base')}

    def commit(self, subject, path='index.html', content=None):
        file = Path(path)
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(content or subject, encoding='utf-8')
        git('add', '--', path)
        git('commit', '-qm', subject)
        return git('rev-parse', 'HEAD')

    def prepare(self, records, head, prior=None):
        with patch.object(release, 'output') as output:
            release.prepare(records, prior or [], head, TODAY)
        return output.call_args.kwargs

    def test_commit_levels(self):
        for subject, version in [('fix: typo', 'v3.2.5'), ('feat: map', 'v3.3.0'),
                                 ('[minor] route', 'v3.3.0'), ('feat(ui)!: redesign', 'v4.0.0')]:
            with self.subTest(subject=subject):
                head = self.commit(subject)
                note = release.entry(self.base, head, TODAY)
                self.assertEqual(note['version'], version)
                self.assertNotIn(subject, json.dumps(note))
                self.base['sha'] = head

    def test_docs_and_generated_metadata_do_not_deploy(self):
        for path in ('docs/reference.md', 'AGENTS.md', *release.METADATA):
            head = self.commit('docs: sync version', path)
        result = self.prepare([self.base], head)
        self.assertEqual((result['deploy'], result['publish']), ('false', 'false'))

    def test_generated_dates_do_not_trigger_a_second_deployment(self):
        xml = '<loc>https://train.sectools.tw/ja/updates/</loc>\n<lastmod>2027-01-02</lastmod>'
        initial = self.commit('feat: page', 'sitemap.xml', xml)
        new = release.sitemap_date(xml, TODAY)
        self.assertIn(TODAY, new)
        synced = self.commit('docs: record release', 'sitemap.xml', new)
        self.assertFalse(release.changed('sitemap.xml', initial, synced))
        updated = self.commit('fix: station link', 'sitemap.xml', new.replace('updates/', 'metro/'))
        self.assertTrue(release.changed('sitemap.xml', initial, updated))

    def test_highest_level_once_and_repeat(self):
        self.commit('feat(game): route')
        for level in ('major', 'patch'):
            item = dict(area='game', text=TEXT, url='/')
            note = dict(level=level, title=TEXT, items=[item])
            sha = self.commit('notes', f'.github/changes/{level}.json', json.dumps(note))
        records = [self.base]
        result = self.prepare(records, sha)
        self.assertEqual((result['deploy'], result['publish']), ('true', 'true'))
        self.assertEqual([n['version'] for n in records], ['v4.0.0', 'v3.2.4'])
        self.assertEqual(len(records[0]['items']), 2)
        again = self.prepare(records, sha)
        self.assertEqual((again['deploy'], again['publish']), ('false', 'false'))
        self.assertEqual(again['digest'], result['digest'])

    def test_backfill_prior_success_without_redeploy(self):
        first = self.commit('fix: illustration')
        second = self.commit('feat: add view')
        head = self.commit('docs: update', 'README.md')

        def row(i, sha):
            return dict(id=i, sha=sha, ref='main', created_at='2027-01-01T17:00:00Z')

        responses = {
            'deployments?environment=github-pages&per_page=100&page=1': [
                row(4, second), row(3, second), row(2, first), row(1, self.base['sha'])],
            'deployments/4/statuses': [{'state': 'success'}],
            'deployments/3/statuses': [{'state': 'error', 'description': 'Canceled'}],
            'deployments/2/statuses': [{'state': 'inactive'}, {'state': 'success'}],
        }
        with patch.object(release, 'api', side_effect=responses.__getitem__):
            prior = release.history(self.base['sha'])
        self.assertEqual(prior, [[first, '2027-01-02'], [second, '2027-01-02']])
        git('tag', 'v3.2.5', first)
        records = [self.base]
        result = self.prepare(records, head, prior)
        self.assertEqual((result['deploy'], result['publish']), ('false', 'true'))
        self.assertEqual([(n['version'], n['sha']) for n in records[:2]],
                         [('v3.3.0', second), ('v3.2.5', first)])
        with patch.object(release, 'publish_release') as publish, patch.object(release, 'write_docs'):
            steps = json.loads(result['pending'])
            with self.assertRaises(ValueError):
                release.publish([self.base], steps, 'wrong digest')
            publish.assert_not_called()
            release.publish([self.base], steps, result['digest'])
            self.assertEqual([c.args[0]['sha'] for c in publish.call_args_list], [first, second])

    def test_invalid_history_and_tag_conflict(self):
        head = self.commit('fix: layout')
        with patch.object(release, 'api', return_value=[]), self.assertRaises(ValueError):
            release.history(self.base['sha'])
        git('tag', 'v3.2.5', self.base['sha'])
        with self.assertRaises(ValueError):
            self.prepare([self.base], head)
        git('checkout', '-qb', 'other', self.base['sha'])
        other = self.commit('fix: different branch')
        with self.assertRaises(ValueError):
            release.entry(dict(self.base, sha=head), other, TODAY)

    def test_new_release_targets_sha_but_existing_tag_is_verified_and_reused(self):
        note = dict(self.base, title=TEXT)
        with patch.object(release, 'check_release'), patch.object(release, 'check_tag') as verify, \
                patch.object(release, 'tag_target', side_effect=[None, note['sha']]), \
                patch.object(release.subprocess, 'run') as request:
            release.publish_release(note, 'First attempt')
            self.assertEqual(json.loads(request.call_args.kwargs['input'])['target_commitish'], note['sha'])
            request.return_value.returncode = 1
            request.return_value.stderr = 'gh: Not Found (HTTP 404)'
            release.publish_release(note, 'Recovery')
            verify.assert_called_once_with(note['version'], note['sha'])
            payload = json.loads(request.call_args.kwargs['input'])
            self.assertEqual(payload['tag_name'], note['version'])
            self.assertNotIn('target_commitish', payload)

    def test_recovery_must_match_uploaded_manifest(self):
        deployed = self.commit('feat: page')
        head = self.commit('docs: notes', 'README.md')
        prior = [[deployed, TODAY]]
        digest = self.prepare([self.base], deployed)['digest']
        with patch.object(release, 'output') as result:
            release.prepare([self.base], prior, head, '2027-01-04', {deployed: digest})
            self.assertEqual(result.call_args.kwargs['digest'], digest)
            self.assertEqual(result.call_args.kwargs['deploy'], 'false')
            self.assertEqual(result.call_args.kwargs['publish'], 'true')
        with self.assertRaises(ValueError):
            release.prepare([self.base], prior, head, TODAY, {deployed: 'wrong'})

    def test_fragment_validation(self):
        path = '.github/changes/note.json'
        for bad in [dict(area='unknown'), dict(text={'zh': 'only'}),
                    dict(text=dict(TEXT, en='line\nbreak')), dict(url='//external.test/'),
                    dict(url='/../'), dict(url='https://external.test/')]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                item = dict(area='site', text=TEXT)
                item.update(bad)
                note = dict(level='patch', title=TEXT, items=[item])
                release.fragment(path, self.commit('notes', path, json.dumps(note)))


if __name__ == '__main__':
    unittest.main()
