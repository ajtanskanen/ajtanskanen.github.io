#!/usr/bin/env python3
"""Build the Talouspelit WordPress plugin from the blog's game posts.

Each game's markup is taken from its post, so the plugin always matches the blog.
Output: wordpress/build/talouspelit/ and wordpress/talouspelit.zip

    python3 wordpress/build_plugin.py
"""
import html
import pathlib
import re
import shutil
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'wordpress' / 'plugin-src'
BUILD = ROOT / 'wordpress' / 'build'
PLUGIN = BUILD / 'talouspelit'
ZIP = ROOT / 'wordpress' / 'talouspelit.zip'
SITE = 'https://ajtanskanen.github.io'

# slug -> post file; the order matches the plugin's game list
GAMES = {
    'fipo-palikat': '2026-12-03-fipo-palikat.md',
    'fipo-palikat-pro': '2026-12-03-fipo-palikat-pro.md',
    'vm-invaders': '2026-12-03-vm-invaders.md',
    'vaalirata': '2026-12-03-vaalirata.md',
    'tuottavuusloikka': '2026-12-03-tuottavuusloikka.md',
    'tupo-tykit': '2026-12-03-tupo-tykit.md',
    'elakejahti': '2026-12-03-elakejahti.md',
    'elakelinna': '2026-12-03-elakelinna.md',
    'elakelinna-3d': '2026-12-03-elakelinna-3d.md',
}

PAGE = '''<!doctype html>
<html lang="fi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="stylesheet" href="assets/base.css">
<link rel="stylesheet" href="assets/games.css">
</head>
<body>
<div class="post-full-content">
{markup}
</div>
<p class="game-credit">Peli: <a href="{url}" target="_blank" rel="noopener">{short} – Antti Tanskanen</a></p>
<script src="assets/embed.js"></script>
<script src="assets/js/{script}"></script>
</body>
</html>
'''


def front_matter(text, key):
    m = re.search(r'^%s:\s*(.+)$' % key, text, re.M)
    return m.group(1).strip().strip('\'"') if m else ''


def extract(text, post):
    """Return (game markup, script file name) from a post."""
    start = re.search(r'^<div id="[\w-]+" class="[^"]*(?:fipo|vmi)-game[^"]*"', text, re.M)
    script = re.search(r'^<script src="/assets/js/([\w.-]+\.js)"[^>]*></script>', text, re.M)
    if not start or not script or script.start() < start.start():
        raise SystemExit('Game markup not found in ' + post)
    markup = text[start.start():script.start()].rstrip()
    markup = markup.replace(' markdown="0"', '')
    return markup, script.group(1)


def main():
    if BUILD.exists():
        shutil.rmtree(BUILD)
    games_dir = PLUGIN / 'games'
    (games_dir / 'assets' / 'js').mkdir(parents=True)

    shutil.copy(SRC / 'talouspelit.php', PLUGIN)
    shutil.copy(SRC / 'host.js', PLUGIN)
    shutil.copy(SRC / 'readme.txt', PLUGIN)
    shutil.copy(SRC / 'assets' / 'base.css', games_dir / 'assets')
    shutil.copy(SRC / 'assets' / 'embed.js', games_dir / 'assets')
    shutil.copy(ROOT / 'assets' / 'css' / 'custom.css', games_dir / 'assets' / 'games.css')

    php = (SRC / 'talouspelit.php').read_text(encoding='utf-8')
    for slug, post in GAMES.items():
        if "'%s'" % slug not in php:
            raise SystemExit('Game %s is missing from talouspelit.php' % slug)
        text = (ROOT / '_posts' / post).read_text(encoding='utf-8')
        markup, script = extract(text, post)
        title = front_matter(text, 'title')
        url = SITE + front_matter(text, 'permalink')
        shutil.copy(ROOT / 'assets' / 'js' / script, games_dir / 'assets' / 'js')
        page = PAGE.format(title=html.escape(title), markup=markup, url=html.escape(url),
                           short=html.escape(title.split(':')[0]), script=script)
        (games_dir / (slug + '.html')).write_text(page, encoding='utf-8')
        print('  %-18s %s' % (slug, script))

    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(PLUGIN.rglob('*')):
            if f.is_file():
                z.write(f, f.relative_to(BUILD).as_posix())
    print('Wrote', ZIP.relative_to(ROOT), '(%d kB)' % (ZIP.stat().st_size // 1024))


if __name__ == '__main__':
    main()
