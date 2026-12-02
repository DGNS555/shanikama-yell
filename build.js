// build.js — data.js から次のものを自動生成します。
//   ・曲ごとの静的ページ  songs/<slug>.html（OGP / Twitter Card / JSON-LD つき）
//   ・index.html の曲一覧（クローラーが読めるHTMLリンク）と、トップのOGP / JSON-LD
//   ・sitemap.xml
// 使い方: node build.js
const fs = require("fs");
const path = require("path");

const BASE = "https://dgns555.github.io/shanikama-yell/"; // 独自ドメインにしたらここを書き換える（末尾は /）
const ARTIST = "シャニカマエール";
const SITE_IMAGE = "images/sky.png";

const root = __dirname;
const file = (f) => path.join(root, f);
const read = (f) => fs.readFileSync(file(f), "utf8");
const write = (f, s) => {
  fs.mkdirSync(path.dirname(file(f)), { recursive: true });
  fs.writeFileSync(file(f), s);
};
const esc = (s) =>
  String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const ld = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
const abs = (p) => BASE + p;
const short = (s, n) => String(s).replace(/\s+/g, " ").trim().slice(0, n);

// ---- data.js を読み込む ----
const SONGS = new Function(read("data.js") + ";return SONGS;")();

// ---- チェック ----
const seen = new Set();
SONGS.forEach((s) => {
  if (!/^[a-z0-9-]+$/.test(s.slug || "")) {
    console.error("エラー: slug は英小文字・数字・ハイフンだけにしてください →", s.slug);
    process.exit(1);
  }
  if (seen.has(s.slug)) {
    console.error("エラー: slug が重複しています →", s.slug);
    process.exit(1);
  }
  seen.add(s.slug);
  if (!fs.existsSync(file(s.jacket))) console.warn("注意: ジャケット画像が見つかりません →", s.jacket);
});

const FONTS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  '<link href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Titan+One&family=Zen+Maru+Gothic:wght@500;700;900&display=swap" rel="stylesheet">';

// ---- 曲ページ ----
function songPage(s, i) {
  const url = abs("songs/" + s.slug + ".html");
  const title = s.title + " | " + ARTIST;
  const desc = short(s.description || "「" + s.title + "」は、" + ARTIST + "の楽曲。笑顔の裏側を、音楽に。", 120);
  const image = abs(s.jacket);
  const links = [["YouTube", s.youtube], ["Spotify", s.spotify], ["Apple Music", s.apple]].filter((x) => x[1]);
  const yt = ((s.youtube || "").match(/(?:v=|youtu\.be\/)([\w-]{11})/) || [])[1];

  const jsonld = {
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    name: s.title,
    url: url,
    image: image,
    description: desc,
    inLanguage: "ja",
    byArtist: { "@type": "MusicGroup", name: ARTIST, url: BASE },
  };
  if (links.length) jsonld.sameAs = links.map((x) => x[1]);

  const prev = SONGS[i - 1];
  const next = SONGS[i + 1];
  const navLink = (song, label) => '<a class="btn alt" href="' + esc(song.slug) + '.html">' + label + "：" + esc(song.title) + "</a>";

  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="music.song">
<meta property="og:site_name" content="${esc(ARTIST)}">
<meta property="og:locale" content="ja_JP">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<script type="application/ld+json">${ld(jsonld)}</script>
${FONTS}
<link rel="stylesheet" href="../style.css">
</head>
<body>
<header class="site-header"><div class="wrap">
  <a class="logo" href="../index.html">シャニカマ<b>エール</b></a>
  <nav><a href="../index.html#about">About</a><a href="../index.html#releases">Releases</a><a href="../index.html#listen">Listen</a></nav>
</div></header>
<main class="song-page"><div class="wrap">
  <div class="song-top">
    <div class="art"><img src="../${esc(s.jacket)}" alt="${esc(s.title)} ジャケット"></div>
    <div class="song-info">
      <h1 class="song-title">${esc(s.title)}</h1>
${s.description ? '      <p class="song-desc">' + esc(s.description) + "</p>\n" : ""}      ${
    links.length
      ? '<div class="song-links">' +
        links.map((x) => '<a class="btn" href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + x[0] + "</a>").join("") +
        "</div>"
      : '<p class="soon">配信準備中です。</p>'
  }
    </div>
  </div>
${
  yt
    ? '  <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/' +
      yt +
      '" title="' +
      esc(s.title) +
      ' 動画" loading="lazy" allowfullscreen></iframe></div>\n'
    : ""
}${s.lyrics ? '  <h2 class="sec-title">Lyrics</h2>\n  <div class="lyrics">' + esc(s.lyrics) + "</div>\n" : ""}  <div class="song-nav">
    ${prev ? navLink(prev, "← 前の曲") : "<span></span>"}
    ${next ? navLink(next, "次の曲 →") : "<span></span>"}
  </div>
  <p class="back"><a href="../index.html#releases">← 曲一覧へ戻る</a></p>
</div></main>
<footer><p><b>シャニカマエール</b> SHANIKAMA YELL</p><p>© 2026 SHANIKAMA YELL</p></footer>
</body>
</html>
`;
}

SONGS.forEach((s, i) => write("songs/" + s.slug + ".html", songPage(s, i)));

// data.js から消した曲のページを掃除
const keep = new Set(SONGS.map((s) => s.slug + ".html"));
fs.readdirSync(file("songs")).forEach((f) => {
  if (f.endsWith(".html") && !keep.has(f)) {
    fs.unlinkSync(file("songs/" + f));
    console.log("削除:", "songs/" + f);
  }
});

// ---- index.html（曲一覧とSEO）----
let h = read("index.html");

const items = SONGS.map(
  (s) =>
    '    <li class="jacket"><a href="songs/' +
    esc(s.slug) +
    '.html"><div class="art"><img src="' +
    esc(s.jacket) +
    '" alt="' +
    esc(s.title) +
    ' ジャケット" loading="lazy"></div><h3>' +
    esc(s.title) +
    "</h3></a></li>"
).join("\n");
const gridBlock = '<ul class="grid">\n<!-- SONGS:START -->\n' + items + "\n<!-- SONGS:END -->\n  </ul>";
const gridRe = /<ul class="grid"[^>]*>[\s\S]*?<\/ul>/;
if (!gridRe.test(h)) {
  console.error('エラー: index.html に <ul class="grid"> が見つかりません');
  process.exit(1);
}
h = h.replace(gridRe, () => gridBlock);

const siteTitle = (h.match(/<title>([^<]*)<\/title>/) || [, ARTIST])[1];
const siteDescEsc = (h.match(/<meta name="description" content="([^"]*)"/) || [, ""])[1];
const siteImage = abs(SITE_IMAGE);
const siteLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: ARTIST, url: BASE, inLanguage: "ja" },
    { "@type": "MusicGroup", name: ARTIST, url: BASE, image: siteImage, description: unesc(siteDescEsc) },
  ],
};
const seoBlock = `<!-- SEO:START -->
<link rel="canonical" href="${esc(BASE)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(ARTIST)}">
<meta property="og:locale" content="ja_JP">
<meta property="og:title" content="${siteTitle}">
<meta property="og:description" content="${siteDescEsc}">
<meta property="og:url" content="${esc(BASE)}">
<meta property="og:image" content="${esc(siteImage)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${siteTitle}">
<meta name="twitter:description" content="${siteDescEsc}">
<meta name="twitter:image" content="${esc(siteImage)}">
<script type="application/ld+json">${ld(siteLd)}</script>
<!-- SEO:END -->`;
const seoRe = /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/;
h = seoRe.test(h) ? h.replace(seoRe, () => seoBlock) : h.replace("</head>", () => seoBlock + "\n</head>");

write("index.html", h);

// ---- sitemap.xml ----
const today = new Date().toISOString().slice(0, 10);
const urls = [BASE].concat(SONGS.map((s) => abs("songs/" + s.slug + ".html")));
write(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => "  <url><loc>" + esc(u) + "</loc><lastmod>" + today + "</lastmod></url>").join("\n") +
    "\n</urlset>\n"
);

console.log("完了: 曲ページ " + SONGS.length + " 件 / index.html / sitemap.xml を生成しました");
