"""Bounded episode-summary evidence; no generated facts or playback URLs."""
import hashlib
import json
import math
import re
import unicodedata
from collections import Counter
from urllib.parse import urlsplit

HEX = re.compile(r'^[a-f0-9]{64}$')
IDENTITY = re.compile(r'^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$')
MODEL = 'amazon.titan-embed-text-v2:0'
DIMENSIONS = 512
MAX_CORPUS_DOCUMENTS = 12000
MAX_CORPUS_BYTES = 16000000
RESERVATION = 10000  # Conservative one-cent allowance per attempted embedding, not a price quote.


def canonical_bytes(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf-8')


def digest(value):
    return hashlib.sha256(value).hexdigest()


def validate_corpus(raw):
    if not isinstance(raw, dict) or raw.get('version') != 1 or not HEX.fullmatch(str(raw.get('catalogRevision', ''))):
        raise ValueError('Invalid evidence corpus')
    docs = raw.get('documents')
    if not isinstance(docs, list) or not 1 <= len(docs) <= MAX_CORPUS_DOCUMENTS:
        raise ValueError('Corpus document bound exceeded')
    seen = set()
    for doc in docs:
        if not isinstance(doc, dict) or not HEX.fullmatch(str(doc.get('evidenceId', ''))) or doc['evidenceId'] in seen:
            raise ValueError('Invalid or duplicate evidence identity')
        seen.add(doc['evidenceId'])
        if doc.get('catalogRevision') != raw['catalogRevision']:
            raise ValueError('Mixed catalog revisions')
        for key in ('showId', 'episodeId', 'sourceId'):
            if not isinstance(doc.get(key), str) or not IDENTITY.fullmatch(doc[key]):
                raise ValueError('Invalid catalog identity')
        if any(type(doc.get(k)) is not int or doc[k] < 1 for k in ('season', 'number')):
            raise ValueError('Unresolved collection')
        for key, maximum in [('showTitle', 500), ('episodeTitle', 1000), ('summary', 3000), ('text', 5000)]:
            if not isinstance(doc.get(key), str) or not 1 <= len(doc[key]) <= maximum:
                raise ValueError('Invalid evidence text')
        if doc['text'] != f"{doc['showTitle']} — {doc['episodeTitle']}\n{doc['summary']}":
            raise ValueError('Inconsistent evidence text')
        url = urlsplit(doc.get('sourceUrl', ''))
        match = doc.get('match', {})
        tvmaze = (doc.get('provider') == 'TVmaze' and doc.get('license') == 'CC BY-SA'
                  and url.scheme == 'https' and url.netloc == 'www.tvmaze.com'
                  and re.fullmatch(r'/episodes/[1-9][0-9]*/[^/]+', url.path)
                  and type(match.get('providerEpisodeId')) is int
                  and url.path.startswith(f"/episodes/{match['providerEpisodeId']}/")
                  and match.get('providerSeason') == doc['season']
                  and type(match.get('providerNumber')) is int and match['providerNumber'] > 0
                  and (match.get('providerNumber') == doc['number'] or match.get('method') == 'canonical-title-numbering-variant'))
        wikipedia = (doc.get('provider') == 'Wikipedia' and doc.get('license') == 'CC BY-SA 4.0'
                     and re.fullmatch(r'https://en\.wikipedia\.org/w/index\.php\?title=List_of_G\.I\._Joe:_A_Real_American_Hero_episodes&oldid=[1-9][0-9]*#ep[1-9][0-9]*', doc.get('sourceUrl', ''))
                     and doc.get('showId') == 'gi-joe' and match.get('method') == 'reviewed-episode-crosswalk'
                     and str(match.get('sourceRevision')) == url.query.split('oldid=')[-1]
                     and match.get('sourceAnchor') == url.fragment
                     and match.get('providerSeason') == doc['season'] and match.get('providerNumber') == doc['number'])
        if not (tvmaze or wikipedia):
            raise ValueError('Unverified provider mapping')
        record = {k: v for k, v in doc.items() if k not in ('evidenceId', 'fetchedAt')}
        if digest(canonical_bytes(record)) != doc['evidenceId']:
            raise ValueError('Evidence content hash mismatch')
    return raw


def validate_query(event):
    if not isinstance(event, dict) or set(event) - {'query', 'limit', 'strategy'}:
        raise ValueError('Unsupported request')
    if event.get('strategy', 'hybrid') not in ['hybrid', 'jev']:
        raise ValueError('Unsupported strategy')
    query, limit = event.get('query'), event.get('limit', 5)
    if not isinstance(query, str) or not 2 <= len(query.strip()) <= 300 or len(query.encode()) > 1200:
        raise ValueError('Use a query of 2–300 characters')
    if any(ord(c) < 32 for c in query) or type(limit) is not int or not 1 <= limit <= 5:
        raise ValueError('Invalid query or result limit')
    return query.strip(), limit


def words(value):
    text = unicodedata.normalize('NFKD', value).encode('ascii', 'ignore').decode().lower()
    text = re.sub(r'\b(?:[a-z]\.){2,}', lambda m: m.group().replace('.', ''), text)
    return re.findall(r'[a-z0-9]+', text)


STOP_WORDS = set('a an and are as at be being by do does episode everyone find for from has have he her his i in into is it its me my of on one or our she that the their them then there these they this those to was were what when where which who with you looking remember'.split())


def lexical_results(documents, query):
    tokens = set(words(query)) - STOP_WORDS
    rows = [(doc, set(words(doc['episodeTitle'])), set(words(doc['summary']))) for doc in documents]
    frequencies = Counter(word for _, title, summary in rows for word in title | summary)
    weights = {word: math.log(1 + len(documents) / (1 + frequencies[word])) for word in tokens}
    ranked = []
    for doc, title, summary in rows:
        score = sum(weights[w] * 2 for w in tokens & title) + sum(weights[w] for w in tokens & summary)
        if score:
            ranked.append((score, doc['evidenceId']))
    return [eid for _, eid in sorted(ranked, key=lambda x: (-x[0], x[1]))]


def exact_titles(documents, query):
    q = ' '.join(words(query))
    if not q:
        return []
    return [d['evidenceId'] for d in documents if q in (' '.join(words(d['episodeTitle'])), ' '.join(words(d['match']['providerEpisodeTitle'])))]


def merge_rankings(lexical, semantic, allowed):
    scores = {}
    for ranking, weight in ((lexical, 1), (semantic, 2)):
        for i, eid in enumerate(dict.fromkeys(ranking)):
            if eid in allowed:
                scores[eid] = scores.get(eid, 0) + weight / (60 + i + 1)
    return sorted(scores, key=lambda eid: (-scores[eid], eid))


def semantic_candidates(raw, documents=None, query=''):
    """Pilot relevance gate, not a calibrated probability or factual-answer check."""
    if not isinstance(raw, list) or len(raw) > 10:
        return []
    rows = [r for r in raw if isinstance(r, dict) and HEX.fullmatch(str(r.get('evidenceId', '')))
            and type(r.get('distance')) in (int, float) and math.isfinite(r['distance']) and 0 <= r['distance'] <= 2]
    documents = documents or {}
    scoped = named_series_documents(list(documents.values()), query) if documents and all('showTitle' in d for d in documents.values()) else []
    if scoped:
        documents = {d['evidenceId']: d for d in scoped}
        rows = [r for r in rows if r['evidenceId'] in documents]
    rows.sort(key=lambda r: r['distance'])
    if not rows or rows[0]['distance'] > 0.85:
        return []
    # Named-series matches and near ties need plot-word corroboration, not just a related title.
    if scoped or (len(rows) > 1 and rows[1]['distance'] - rows[0]['distance'] < 0.035):
        stop = set('a an and are as at be being by do does episode everyone find for from has have he her his i in into is it its me my of on one or our she that the their them then there these they this those to was were what when where which who with you'.split())
        terms = {eid: set(words(doc['text'])) - stop - set(words(doc.get('showTitle', ''))) for eid, doc in documents.items()}
        frequencies = Counter(word for tokens in terms.values() for word in tokens)
        rare = {word for word in set(words(query)) - stop if 0 < frequencies[word] <= max(2, len(documents) // 10)}
        return [r['evidenceId'] for r in rows if r['distance'] <= rows[0]['distance'] + 0.12
                and len(terms.get(r['evidenceId'], set()) & rare) >= 2][:5]
    return [r['evidenceId'] for r in rows if r['distance'] <= rows[0]['distance'] + 0.12][:5]


def validate_embedding(raw):
    vector = raw.get('embedding') if isinstance(raw, dict) else None
    if not isinstance(vector, list) or len(vector) != DIMENSIONS or any(type(v) not in (int, float) or not math.isfinite(v) for v in vector):
        raise ValueError('Invalid embedding response')
    return vector


def public_result(doc):
    return {k: doc[k] for k in ('evidenceId', 'showId', 'episodeId', 'sourceId', 'showTitle', 'episodeTitle', 'season', 'number', 'provider', 'sourceUrl', 'license')} | {
        'excerpt': doc['summary'][:350], 'evidenceType': 'episode-summary', 'spoilerScope': 'whole-episode',
    }


def document_reservation(text):
    """Conservative ingestion-only Titan V2 bound, not a query allowance reduction.

    The published price is $0.02/million tokens. Reserving .025 microUSD per
    UTF-8 byte assumes one token per byte plus a 25% margin. Text is bounded.
    """
    if not isinstance(text, str) or not 1 <= len(text) <= 5000:
        raise ValueError('Invalid embedding text')
    return max(1, math.ceil(len(text.encode('utf-8')) / 40))

def series_aliases(title):
    title = re.sub(r'\s*\(\d{4}[^)]*\)\s*$', '', title)
    title = re.sub(r'^the\s+', '', title, flags=re.I)
    return {' '.join(words(t)) for t in [title, title.split(':', 1)[0]] if len(' '.join(words(t))) >= 4}


def named_series_documents(documents, query):
    """Scope by corpus titles and their subtitle-free primary names; no invented IDs."""
    phrase = ' ' + ' '.join(words(query)) + ' '
    names = {}
    for doc in documents:
        for key in series_aliases(doc['showTitle']):
            if ' ' + key + ' ' in phrase:
                names[doc['showId']] = max(names.get(doc['showId'], 0), len(key))
    if not names:
        return []
    longest = max(names.values())
    return [doc for doc in documents if names.get(doc['showId']) == longest]


def story_query(documents, query):
    """Remove request boilerplate and an explicit series name from vector input."""
    scoped = named_series_documents(documents, query)
    if not scoped:
        return query
    phrase = ' ' + ' '.join(words(query)) + ' '
    for alias in sorted({a for d in scoped for a in series_aliases(d['showTitle'])}, key=len, reverse=True):
        phrase = phrase.replace(' ' + alias + ' ', ' ')
    terms = [w for w in phrase.split() if w not in STOP_WORDS]
    return ' '.join(terms) if len(terms) >= 2 else query


def jev_candidates(documents, query, maximum=40):
    """A bounded shortlist; explicit series are scoped before lexical ranking."""
    scope = named_series_documents(documents, query) or documents
    ranked = lexical_results(scope, query)
    by_id = {doc['evidenceId']: doc for doc in scope}
    ordered = [by_id[eid] for eid in ranked if eid in by_id]
    seen = {doc['evidenceId'] for doc in ordered}
    ordered += [doc for doc in scope if doc['evidenceId'] not in seen]
    # Keep the ranked state within the buddy's latency budget, including named series.
    cap = min(maximum, 40)
    from jev import request_body
    output = []
    for doc in ordered[:cap]:
        proposed = output + [doc]
        try:
            body = request_body(query, proposed)
        except ValueError:
            break
        if len(json.dumps(body, ensure_ascii=False).encode('utf-8')) > 48000:
            break
        output = proposed
    return output
