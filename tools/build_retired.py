"""Keep old bookmarks useful without shipping archived game files."""
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
RETIRED = json.loads((ROOT / "tools/retired-games.json").read_text(encoding="utf-8"))


def notices():
    games = ROOT / "games"
    entries = json.loads((games / "manifest.json").read_text(encoding="utf-8"))
    active = {game["id"]: game for game in entries}
    if len(active) != len(entries) or active.keys() & RETIRED.keys():
        raise ValueError("Duplicate or retired ID in the public game catalogue")
    for game_id, old in RETIRED.items():
        if not re.fullmatch(r"[a-z0-9_-]+", game_id):
            raise ValueError(f"Invalid retired ID {game_id}")
        game = active[old["alternative"]]
        title = escape(game["title"])
        yield games / game_id / "index.html", f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>游戏已下架 · 软软游戏屋</title>
<link rel="stylesheet" href="../../assets/css/retired.css">
</head>
<body>
<main>
  <h1>《{escape(old["title"])}》已下架</h1>
  <p>下架不会删除已有的本机存档。喜欢类似的玩法，可以试试这款游戏。</p>
  <a class="game" href="../../{escape(game["entry"])}"><img src="../../{escape(game["cover"])}" alt="">玩《{title}》</a>
  <a href="../../index.html">回游戏大厅</a>
</main>
</body>
</html>
"""


if __name__ == "__main__":
    for page, html in notices():
        page.parent.mkdir(exist_ok=True)
        if page.exists() and 'href="../../assets/css/retired.css"' not in page.read_text(encoding="utf-8"):
            raise SystemExit(f"Archive the playable page first: {page}")
        page.write_bytes(html.encode())
