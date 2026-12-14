"""Prepare the reviewed 24-episode addition; never publish or replace the live feed."""
import json, pathlib, re, hashlib, urllib.request

OUT = pathlib.Path('docs/laff-night-court')
base = 'https://doctorew.com/tv/'
def fetch(url):
    with urllib.request.urlopen(url, timeout=30) as response:
        return json.load(response)

manifest = fetch(base + 'data/published-catalog-v3-manifest.json')
catalog = fetch(base + manifest['catalog'])
assert not any(s['id'] == 'laff-a-lympics' for s in catalog['shows']), 'Already present; review instead of duplicating'
files = json.loads((OUT / 'laff-source-checks.json').read_text())
identity = fetch('https://api.tvmaze.com/shows/8715/episodes')
assert len(files) == len(identity) == 24
rows = []
episodes = []
for index, (file, item) in enumerate(zip(files, identity), 1):
    assert file['status'] == 206 and file['mime'] == 'video/mp4' and file['mp4Header'] == 'ftyp'
    assert re.search(r' - (\d\d) ', file['name']).group(1) == f'{index:02}'
    assert (item['season'], item['number']) == ((1, index) if index <= 16 else (2, index - 16))
    duration = float(file['length'])
    assert 1300 < duration < 1500
    episode_id = f'laff-a-lympics-s{item["season"]:02}e{item["number"]:02}'
    source = {'id': 'archive-' + hashlib.sha256(file['url'].encode()).hexdigest()[:20], 'provider': 'archive', 'url': file['url'], 'availability': 'verified'}
    episodes.append({'id': episode_id, 'title': item['name'], 'season': item['season'], 'number': item['number'], 'durationSeconds': duration, 'group': '', 'kind': 'episode', 'sources': [source]})
    rows.append({'episodeId': episode_id, 'title': item['name'], 'season': item['season'], 'number': item['number'], 'identityUrl': item['url'], 'sourceFilename': file['name'], 'playbackUrl': file['url'], 'durationSeconds': duration})
catalog['shows'].append({'id': 'laff-a-lympics', 'title': 'Laff-A-Lympics (1977)', 'channel': 'cartoons', 'imdbUrl': None, 'episodes': episodes})
OUT.joinpath('episode-crosswalk.json').write_text(json.dumps({'baseRevision': manifest['revision'], 'identityProvider': 'TVmaze', 'identityLicense': 'CC BY-SA 4.0', 'sourceCollection': 'https://archive.org/details/scoobys-laff-a-lympics-18-new-york-turkey', 'rows': rows}, indent=2) + '\n')
pathlib.Path('/tmp/laff-candidate.json').write_text(json.dumps(catalog))
print(json.dumps({'baseRevision': manifest['revision'], 'addedShows': 1, 'addedEpisodes': 24}))
