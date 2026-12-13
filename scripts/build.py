"""Build and audit the self-contained edition. Run with Python 3.9+."""
import argparse
from datetime import date, datetime, timedelta, timezone
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / "docs"
LANGS = ("zh", "en")


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def run_build(root):
    for name in ("plan", "site"):
        subprocess.run([sys.executable, str(root / "scripts" / (name + ".py"))],
                       cwd=root, check=True, stdout=subprocess.DEVNULL)


def compare():
    # Copy only inputs, not generated pages, to catch missing and extra outputs.
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        for source in ("site", "content", "assets", "curriculum", "scripts", "docs/art"):
            shutil.copytree(ROOT / source, work / source,
                            ignore=shutil.ignore_patterns("__pycache__", ".DS_Store"))
        (work / "docs/audio").mkdir()
        for path in (DOC / "audio").iterdir():
            if path.suffix in (".wav", ".json"):
                shutil.copyfile(path, work / "docs/audio" / path.name)
        run_build(work)
        def tree(root):
            return {f.relative_to(root): digest(f) for f in root.rglob("*")
                    if f.is_file() and f.name not in {".DS_Store", ".nojekyll"}}
        a, b = tree(DOC), tree(work / "docs")
        diff = [str(k) for k in a.keys() | b.keys() if a.get(k) != b.get(k)]
        assert not diff, "Stale or missing files in docs/: " + ", ".join(sorted(diff))


class Links(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path

    def handle_starttag(self, tag, attrs):
        for k, value in attrs:
            if k not in ("src", "href") or not value:
                continue
            dest = urlsplit(value)
            if dest.scheme in ("data", "https", "http") or not dest.path:
                continue
            target = (self.path.parent / unquote(dest.path)).resolve()
            assert DOC in target.parents and target.is_file(), (self.path, value)


def check_edition():
    book = read("curriculum/blueprint.json")
    rel = read("curriculum/releases.json")
    ordered = [k for s in book["seasons"] for k in s["units"]]
    units = {u["id"]: u for t in book["tracks"] for u in t["units"]}
    assert [u["id"] for u in rel["units"]] == ordered
    assert len(rel["seasons"]) == 6
    assert all(len(s["lessons"]) == 12 for s in rel["seasons"])
    ids = [k for s in rel["seasons"] for k in s["lessons"]]
    assert ids == [f"{n:02d}" for n in range(1, 73)]
    records = []
    for n, u in enumerate(rel["units"], 1):
        src = units[u["id"]]
        assert all(u[f] == src[f] for f in ("title", "prerequisites", "sequence")), u
        if n > len(ids):
            assert u["lesson"] is None and u["status"] == "planned"
            continue
        k = ids[n - 1]
        d = read("content/lessons/" + k + ".json")
        assert u["status"] == d["status"] == "published" and d["id"] == u["lesson"] == k
        assert d["unit"] == u["id"] and d["number"] == n and d["season"] == src["season"]
        assert k in rel["seasons"][d["season"] - 1]["lessons"]
        assert d["prerequisites"] == src["prerequisites"] and d["zh"]["title"] == u["title"]
        assert set(d["math"]) == set(src["math_cards"])
        for lang in LANGS:
            assert all(d[lang][f] for f in ("title", "question", "steps", "gist", "mechanism",
                                            "example", "boundary", "application")), (k, lang)
            assert (DOC / lang / "lessons" / ("0" + k) / "index.html").is_file()
            art = DOC / "art" / f"{k}-{lang}.webp"
            assert art.read_bytes()[8:12] == b"WEBP", art
            assert (ROOT / "visual-assets" / f"{k}-{lang}.txt").stat().st_size > 100
        records.append(d)
    assert len({digest(x) for x in (DOC / "art").glob("*.webp")}) == len(ids) * 2
    assert len(list(DOC.rglob("*.vtt"))) == 114
    for path in DOC.rglob("*.html"):
        parser = Links(path)
        parser.feed(path.read_text(encoding="utf-8"))
        parser.close()
    return book, records


def audio(records):
    clips = read("docs/audio/catalog.json")
    assert len(clips) == 57 and set(clips) == {c for d in records for c in d["clips"]}
    for key, c in clips.items():
        for a, b, zh, en in c["spans"]:
            assert 0 <= a < b <= c["samples"] and zh and en, key
        for lang in LANGS:
            vtt = DOC / "audio" / f"{key}.{lang}.vtt"
            assert vtt.read_text(encoding="utf-8").count(" --> ") == len(c["spans"])
    def gap(k):
        a, b = clips[k]["spans"]
        return (b[0] - a[1]) * 1000 / clips[k]["sr"]
    assert gap("reminder") == 600 and gap("over") == -320
    assert digest(ROOT / "assets/reminder.wav") == digest(DOC / "audio/reminder.wav")
    assert gap("change") == 450 and gap("hesitate") == 1250
    for k in ("back", "barge"):
        assert clips[k]["spans"][1][0] == 12800
    for group in (("dry","drop","closemic","faraway","onlyfan","faint","rounded"),
                  ("numbers","gust","gate"),("echoin","echoleft")):
        assert len({clips[k]["samples"] for k in group}) == 1
    assert len(list(DOC.glob("*/lessons/*/index.html"))) == 144
    def cue(k):
        return clips[k]["spans"][1][0] * 1000 / clips[k]["sr"]
    assert round(cue("warn") - cue("warnen")) == 261
    for key, frames in (("one", 98), ("slow", 93), ("fast", 49)):
        assert clips[key]["sr"] == 16000
        assert 1 + (clips[key]["samples"] - 400) // 160 == frames


def review(book, records, when):
    sources = read("content/sources/foundation.json")
    radar = read("content/sources/radar.json")
    entries = []
    for d in records:
        assert d["evidence"] in radar and set(d["sources"]) <= set(sources)
    for k, r in radar.items():
        ids = [d["id"] for d in records if d["evidence"] == k]
        assert r["lessons"] == ids
        entries.append((k, r, ids or r["units"]))
    for k, r in sources.items():
        entries.append((k, r, [d["id"] for d in records if k in d["sources"]]))
    for r in book["sources"]:
        entries.append((r["school"], r, r["units"]))
    due = []
    for key, r, used in entries:
        checked = date.fromisoformat(r["verified_at"])
        next_date = date.fromisoformat(r["review_on"])
        assert checked < next_date and r["url"].startswith("https://")
        if r.get("date"):
            assert date.fromisoformat(r["date"]) <= checked
        if next_date <= when:
            due.append(f"{next_date} | {key} | {', '.join(used)} | {r['url']}")
    print(f"{len(entries)} source entries, {len(due)} due as of {when}.")
    for item in sorted(due):
        print(item)
    return due


def main():
    if not __debug__:
        sys.exit("Run with assertions enabled.")
    today = datetime.now(timezone(timedelta(hours=8))).date()
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="rebuild separately and compare")
    parser.add_argument("--due", action="store_true", help="exit 2 if any sources are due")
    parser.add_argument("--as-of", type=date.fromisoformat, default=today)
    args = parser.parse_args()
    if args.check:
        compare()
    else:
        run_build(ROOT)
    book, records = check_edition()
    audio(records)
    print("OK: 6 series, 72 lessons, 144 bilingual pages and posters, 57 clips, 114 captions.")
    due = review(book, records, args.as_of)
    if args.due and due:
        sys.exit(2)


if __name__ == "__main__":
    main()
