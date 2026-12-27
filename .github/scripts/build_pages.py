from __future__ import annotations

import json
import re
import shutil
import sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "_site"
REPOSITORY = "mobin-heydari/chasban-shop"
OWNER, REPO_NAME = REPOSITORY.split("/", 1)
BASE_URL = f"https://{OWNER}.github.io/{REPO_NAME}"


class PageInspector(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.references: list[str] = []
        self.ids: set[str] = set()
        self.fragments: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = {key.lower(): value for key, value in attrs if value is not None}

        element_id = values.get("id") or values.get("name")
        if element_id:
            self.ids.add(element_id)

        for attr in ("href", "src", "poster"):
            value = values.get(attr)
            if value:
                self.references.append(value)

        href = values.get("href")
        if href and href.startswith("#") and len(href) > 1:
            self.fragments.append(unquote(urlsplit(href).fragment))

        if tag.lower() == "meta" and values.get("property", "").lower() == "og:image":
            image_url = values.get("content")
            if image_url:
                self.references.append(image_url)


def replace_canonical(document: str, canonical_url: str) -> str:
    pattern = re.compile(
        r'(<link\b(?=[^>]*\brel=["\']canonical["\'])[^>]*\bhref=["\'])([^"\']*)(["\'][^>]*>)',
        re.IGNORECASE,
    )
    updated, count = pattern.subn(lambda match: match.group(1) + canonical_url + match.group(3), document, count=1)
    if count != 1:
        raise RuntimeError("Canonical link was not found or could not be updated.")
    return updated


def replace_og_image(document: str, image_url: str) -> str:
    pattern = re.compile(
        r'(<meta\b(?=[^>]*\bproperty=["\']og:image["\'])[^>]*\bcontent=["\'])([^"\']*)(["\'][^>]*>)',
        re.IGNORECASE,
    )
    updated, count = pattern.subn(lambda match: match.group(1) + image_url + match.group(3), document, count=1)
    if count != 1:
        raise RuntimeError("Open Graph image metadata was not found or could not be updated.")
    return updated


def prepare_v1(document: str) -> str:
    # V1 has a flat image directory and a Vazir font package; fix references
    # in the root-level v1.html so it can be served without moving the source.
    document = document.replace(
        'href="templates/v1/assets/images/brand/favicon.svg"',
        'href="templates/v1/assets/images/favicon.svg"',
    )
    document = replace_og_image(
        document,
        f"{BASE_URL}/templates/v1/assets/images/hero-products.svg",
    )

    # Remove stale preloads left over from an older V2 font path.
    document = re.sub(
        r'\s*<link\b(?=[^>]*\brel=["\']preload["\'])(?=[^>]*\bhref=["\']assets/fonts/vazirmatn/)[^>]*>',
        "",
        document,
        flags=re.IGNORECASE,
    )

    local_fonts = """
  <link rel="preload" href="templates/v1/assets/fonts/vazir-font-v16.1.0/Vazir.woff2" as="font" type="font/woff2" crossorigin>
  <style id="chasban-v1-local-fonts">
    @font-face {
      font-family: "Vazirmatn";
      src: url("templates/v1/assets/fonts/vazir-font-v16.1.0/Vazir.woff2") format("woff2");
      font-style: normal;
      font-weight: 100 600;
      font-display: swap;
    }
    @font-face {
      font-family: "Vazirmatn";
      src: url("templates/v1/assets/fonts/vazir-font-v16.1.0/Vazir-Bold.woff2") format("woff2");
      font-style: normal;
      font-weight: 700 900;
      font-display: swap;
    }
  </style>
"""
    if 'id="chasban-v1-local-fonts"' not in document:
        document = document.replace("</head>", local_fonts + "\n</head>", 1)

    return replace_canonical(document, f"{BASE_URL}/v1.html")


def prepare_v2(document: str) -> str:
    document = replace_og_image(
        document,
        f"{BASE_URL}/templates/v2/assets/images/hero/hero-products.svg",
    )
    return replace_canonical(document, f"{BASE_URL}/v2.html")


def make_homepage() -> str:
    return f"""<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f4c51b">
  <meta name="description" content="وب‌سایت شرکت چسبان؛ مشاهده نسخه‌های طراحی و راهکارهای تأمین و فروش عمده انواع چسب صنعتی، ساختمانی و بسته‌بندی.">
  <meta name="robots" content="index,follow">
  <title>چسبان | فروش عمده انواع چسب</title>
  <link rel="canonical" href="{BASE_URL}/">
  <meta property="og:title" content="چسبان | فروش عمده انواع چسب">
  <meta property="og:description" content="راهکار تأمین و فروش عمده انواع چسب برای کسب‌وکارها، فروشگاه‌ها و مجموعه‌های تولیدی.">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:url" content="{BASE_URL}/">
  <meta property="og:image" content="{BASE_URL}/templates/v2/assets/images/hero/hero-products.svg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="templates/v2/assets/images/brand/favicon.svg">
  <style>
    :root {{ color-scheme: light; --yellow:#f4c51b; --ink:#171817; --paper:#f8f7f1; --muted:#77796f; }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; min-height:100vh; display:grid; place-items:center; padding:32px 18px; background:radial-gradient(circle at 15% 10%,#fff2b0 0,transparent 28%),var(--paper); color:var(--ink); font-family:Tahoma,Arial,sans-serif; }}
    .wrap {{ width:min(940px,100%); }}
    .topline {{ display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:30px; }}
    .brand {{ display:flex; align-items:center; gap:12px; font-size:25px; font-weight:900; }}
    .mark {{ width:44px; height:44px; display:grid; place-items:center; border-radius:14px; background:var(--yellow); font:900 18px Arial,sans-serif; }}
    .tag {{ padding:8px 13px; border:1px solid #e6e2d5; border-radius:999px; color:var(--muted); font-size:12px; }}
    .intro {{ margin-bottom:28px; }}
    .eyebrow {{ color:#8a6b00; font-size:12px; font-weight:800; letter-spacing:.04em; }}
    h1 {{ margin:12px 0; font-size:clamp(34px,6vw,58px); line-height:1.35; letter-spacing:-1.5px; }}
    .intro p {{ max-width:650px; color:var(--muted); line-height:2; font-size:15px; }}
    .cards {{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; }}
    .card {{ position:relative; min-height:260px; display:flex; flex-direction:column; justify-content:space-between; padding:27px; overflow:hidden; border:1px solid #e9e5d9; border-radius:22px; background:#fff; text-decoration:none; color:inherit; transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease; }}
    .card:hover,.card:focus-visible {{ transform:translateY(-5px); border-color:#e3bd24; box-shadow:0 22px 55px #17181712; outline:none; }}
    .card--v1 {{ background:linear-gradient(145deg,#fff8d8,#fff 75%); }}
    .card--v2 {{ background:linear-gradient(145deg,#20221f,#171817 72%); color:#fff; }}
    .number {{ color:#9b8a52; font:800 12px Arial,sans-serif; letter-spacing:.12em; }}
    .card--v2 .number {{ color:var(--yellow); }}
    h2 {{ margin:20px 0 8px; font-size:26px; }}
    .card p {{ margin:0; color:var(--muted); font-size:13px; line-height:1.9; }}
    .card--v2 p {{ color:#c2c3bd; }}
    .cta {{ align-self:flex-start; margin-top:25px; padding:12px 17px; border-radius:10px; background:var(--ink); color:#fff; font-size:12px; font-weight:800; }}
    .card--v2 .cta {{ background:var(--yellow); color:var(--ink); }}
    footer {{ margin-top:26px; color:var(--muted); font-size:11px; }}
    @media(max-width:650px) {{ .cards {{ grid-template-columns:1fr; }} .card {{ min-height:220px; }} .tag {{ display:none; }} }}
    @media(prefers-reduced-motion:reduce) {{ *,*::before,*::after {{ scroll-behavior:auto!important; transition:none!important; }} }}
  </style>
</head>
<body>
  <main class="wrap">
    <div class="topline">
      <div class="brand"><span class="mark">CH</span><span>چسبان</span></div>
      <span class="tag">CHASBAN · WHOLESALE ADHESIVES</span>
    </div>
    <section class="intro">
      <div class="eyebrow">وب‌سایت رسمی · انتخاب نسخه</div>
      <h1>راهکار تأمین چسب،<br>با تجربه‌ای حرفه‌ای‌تر.</h1>
      <p>نسخه موردنظر وب‌سایت چسبان را مشاهده کنید. هر دو نسخه مستقل هستند و فایل‌های استایل، اسکریپت، فونت و تصاویر آن‌ها از مسیر اختصاصی خود بارگذاری می‌شود.</p>
    </section>
    <nav class="cards" aria-label="انتخاب نسخه وب‌سایت">
      <a class="card card--v1" href="v1.html">
        <div><span class="number">VERSION 01</span><h2>نسخه اول چسبان</h2><p>نسخه اولیه طراحی وب‌سایت با هویت بصری زرد و ساختار معرفی و استعلام خرید عمده.</p></div>
        <span class="cta">مشاهده نسخه اول <span aria-hidden="true">↗</span></span>
      </a>
      <a class="card card--v2" href="v2.html">
        <div><span class="number">VERSION 02 · ADVANCED</span><h2>نسخه دوم چسبان</h2><p>نسخه پیشرفته‌تر با سیستم طراحی ماژولار، انیمیشن‌ها و تجربه کاربری تکامل‌یافته.</p></div>
        <span class="cta">مشاهده نسخه دوم <span aria-hidden="true">↗</span></span>
      </a>
    </nav>
    <footer>© {datetime.now(timezone.utc).year} شرکت چسبان · تمامی حقوق محفوظ است.</footer>
  </main>
</body>
</html>
"""


def make_404() -> str:
    return """<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>صفحه پیدا نشد | چسبان</title>
  <style>
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f8f7f1;color:#171817;font-family:Tahoma,Arial,sans-serif;text-align:center}
    main{max-width:560px}strong{display:inline-grid;place-items:center;width:68px;height:68px;border-radius:20px;background:#f4c51b;font:900 22px Arial}h1{font-size:clamp(30px,5vw,46px)}p{color:#77796f;line-height:2}a{display:inline-block;margin-top:12px;padding:13px 22px;border-radius:10px;background:#171817;color:#fff;text-decoration:none;font-weight:bold}
  </style>
</head>
<body><main><strong>CH</strong><h1>این صفحه پیدا نشد</h1><p>نشانی واردشده معتبر نیست یا صفحه جابه‌جا شده است.</p><a href="./">بازگشت به صفحه اصلی چسبان</a></main></body>
</html>
"""


def local_file_for(url: str, base_dir: Path) -> Path | None:
    url = url.strip()
    if not url or url.startswith(("#", "//")):
        return None

    parsed = urlsplit(url)
    if parsed.scheme or parsed.netloc:
        return None

    path = unquote(parsed.path)
    if not path:
        return None

    if path.startswith("/"):
        raise RuntimeError(
            f"Root-absolute local URL is not safe for a GitHub project site: {url}"
        )

    target = (base_dir / path).resolve()
    site_root = SITE.resolve()
    if target != site_root and site_root not in target.parents:
        raise RuntimeError(f"Path escapes the published site directory: {url}")
    return target


def validate_html(path: Path) -> tuple[int, list[str]]:
    parser = PageInspector()
    parser.feed(path.read_text(encoding="utf-8"))
    errors: list[str] = []
    checked = 0

    for url in parser.references:
        try:
            target = local_file_for(url, SITE)
        except RuntimeError as error:
            errors.append(f"{path.name}: {error}")
            continue

        if target is None:
            continue

        checked += 1
        if target.is_dir():
            target = target / "index.html"
        if not target.exists():
            errors.append(f"{path.name}: missing local asset/link: {url}")

    for fragment in parser.fragments:
        if fragment not in parser.ids:
            errors.append(f"{path.name}: missing fragment target: #{fragment}")

    return checked, errors


def validate_css() -> tuple[int, list[str]]:
    pattern = re.compile(r"url\(\s*(['\"]?)(.*?)\1\s*\)", re.IGNORECASE)
    errors: list[str] = []
    checked = 0

    for css_file in SITE.rglob("*.css"):
        source = css_file.read_text(encoding="utf-8")
        for raw_url in pattern.findall(source):
            url = raw_url[1].strip()
            if not url or url.startswith("#"):
                continue
            try:
                target = local_file_for(url, css_file.parent)
            except RuntimeError as error:
                errors.append(f"{css_file.relative_to(SITE)}: {error}")
                continue
            if target is None:
                continue
            checked += 1
            if not target.exists():
                errors.append(f"{css_file.relative_to(SITE)}: missing CSS asset: {url}")

    return checked, errors


def main() -> int:
    required = [
        ROOT / "v1.html",
        ROOT / "v2.html",
        ROOT / "templates" / "v1",
        ROOT / "templates" / "v2",
    ]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.exists()]
    if missing:
        print("ERROR: Required source files/directories are missing:")
        for item in missing:
            print(f"  - {item}")
        return 1

    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir(parents=True)

    # Publish only runtime assets. Keep source documentation and template
    # index files out of the public website.
    ignore = shutil.ignore_patterns(
        ".git", "__pycache__", "*.pyc", ".DS_Store", "Thumbs.db",
        "README.md", "AGENT_BRIEF.md", ".gitignore",
    )
    for version in ("v1", "v2"):
        source_version = ROOT / "templates" / version
        target_version = SITE / "templates" / version
        target_version.mkdir(parents=True, exist_ok=True)

        for folder_name in ("assets", "css", "js"):
            source_folder = source_version / folder_name
            if source_folder.exists():
                shutil.copytree(
                    source_folder,
                    target_version / folder_name,
                    ignore=ignore,
                )

    v1_html = prepare_v1((ROOT / "v1.html").read_text(encoding="utf-8"))
    v2_html = prepare_v2((ROOT / "v2.html").read_text(encoding="utf-8"))

    (SITE / "v1.html").write_text(v1_html, encoding="utf-8", newline="\n")
    (SITE / "v2.html").write_text(v2_html, encoding="utf-8", newline="\n")
    (SITE / "index.html").write_text(make_homepage(), encoding="utf-8", newline="\n")
    (SITE / "404.html").write_text(make_404(), encoding="utf-8", newline="\n")
    (SITE / ".nojekyll").write_text("", encoding="utf-8")

    (SITE / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nSitemap: {BASE_URL}/sitemap.xml\n",
        encoding="utf-8",
        newline="\n",
    )
    (SITE / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"  <url><loc>{BASE_URL}/</loc></url>\n"
        f"  <url><loc>{BASE_URL}/v1.html</loc></url>\n"
        f"  <url><loc>{BASE_URL}/v2.html</loc></url>\n"
        "</urlset>\n",
        encoding="utf-8",
        newline="\n",
    )

    errors: list[str] = []
    total_html_refs = 0
    for page_name in ("index.html", "v1.html", "v2.html", "404.html"):
        checked, page_errors = validate_html(SITE / page_name)
        total_html_refs += checked
        errors.extend(page_errors)

    total_css_refs, css_errors = validate_css()
    errors.extend(css_errors)

    if errors:
        print("ERROR: Static-site validation failed:")
        for error in errors:
            print(f"  - {error}")
        return 1

    file_count = sum(1 for path in SITE.rglob("*") if path.is_file())
    report = {
        "repository": REPOSITORY,
        "base_url": BASE_URL,
        "pages": {
            "home": f"{BASE_URL}/",
            "v1": f"{BASE_URL}/v1.html",
            "v2": f"{BASE_URL}/v2.html",
        },
        "file_count": file_count,
        "html_local_references_checked": total_html_refs,
        "css_local_references_checked": total_css_refs,
        "built_at_utc": datetime.now(timezone.utc).isoformat(),
        "status": "passed",
    }
    (SITE / "deployment-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )

    print("CHASBAN static site built successfully.")
    print(f"Published files: {file_count}")
    print(f"HTML local references checked: {total_html_refs}")
    print(f"CSS local references checked: {total_css_refs}")
    print(f"V1: {BASE_URL}/v1.html")
    print(f"V2: {BASE_URL}/v2.html")
    return 0


if __name__ == "__main__":
    sys.exit(main())
