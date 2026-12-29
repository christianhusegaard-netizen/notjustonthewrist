// Builds one static, search-friendly page per article (articles/<slug>.html),
// plus sitemap.xml and robots.txt, from the articles array in index.html.
// Run from the site folder:  node tools/build-pages.js
const fs = require('fs');
const path = require('path');

const SITE = 'https://notjustonthewrist.com';
const GA_ID = 'G-YYTVXZP9HH';
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const start = src.indexOf('const articles = [');
const end = src.indexOf('\n        ];', start);
if (start < 0 || end < 0) throw new Error('articles array not found');
const articles = eval(src.slice(start + 'const articles = '.length, end + 10).replace(/;\s*$/, ''));

function slugify(str) {
    return String(str).toLowerCase()
        .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u2010-\u2015\u2212]/g, '-')
        .replace(/[''"`]/g, '')
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unEnt = s => String(s).replace(/&amp;/g, '&');
function isoDate(d) { const t = new Date(d + ' 12:00 UTC'); return isNaN(t) ? null : t.toISOString().slice(0, 10); }
function describe(a) {
    const text = unEnt(a.deck || a.body.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    return text.length > 158 ? text.slice(0, 155).replace(/\s+\S*$/, '') + '…' : text;
}
const abs = p => SITE + '/' + String(p).replace(/^\/+/, '');

const outDir = path.join(root, 'articles');
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.html')) { try { fs.unlinkSync(path.join(outDir, f)); } catch (e) { /* no delete permission: pages are overwritten instead */ } }

const pages = articles.map(a => ({ a, slug: slugify(a.title), url: SITE + '/articles/' + slugify(a.title) + '.html' }));

for (const { a, slug, url } of pages) {
    const title = unEnt(a.title);
    const desc = describe(a);
    const img = a.image ? abs(a.image) : '';
    const date = isoDate(a.date);
    const more = pages.filter(p => p.a.id !== a.id).slice(0, 6)
        .map(p => `<li><a href="/articles/${p.slug}.html">${esc(unEnt(p.a.title))}</a><span>${esc(p.a.date)}</span></li>`).join('\n                ');
    const ld = {
        '@context': 'https://schema.org', '@type': 'BlogPosting',
        headline: title, description: desc, image: img || undefined,
        datePublished: date || undefined, mainEntityOfPage: url,
        author: { '@type': 'Organization', name: 'Not Just on the Wrist', url: SITE },
        publisher: { '@type': 'Organization', name: 'Not Just on the Wrist', url: SITE },
        keywords: (a.tags || []).join(', ')
    };
    const body = a.body.replace(/src="(?!https?:|\/)/g, 'src="/');
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(title)} | Not Just On The Wrist</title>
    <meta name="description" content="${esc(desc)}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="Not Just On The Wrist">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(desc)}">
    <meta property="og:url" content="${url}">
    ${img ? `<meta property="og:image" content="${img}">` : ''}
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(desc)}">
    ${img ? `<meta name="twitter:image" content="${img}">` : ''}
    <script type="application/ld+json">${JSON.stringify(ld)}</script>
    <script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');</script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
    <style>
        :root{--bg:#FAF8F5;--text:#1a1a1a;--text-2:#5a5a5a;--text-3:#8a8a8a;--accent:#b8956a;--border:#e5e0da;--serif:'Playfair Display',Georgia,'Times New Roman',serif;--sans:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
        *{box-sizing:border-box}
        body{margin:0;background:var(--bg);color:var(--text);font-family:var(--sans);line-height:1.7}
        header{border-bottom:1px solid var(--border);padding:18px max(5vw,16px);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
        .logo{font-family:var(--serif);font-weight:700;font-size:1.35rem;color:var(--text);text-decoration:none}
        .logo span{color:var(--accent)}
        header nav a{color:var(--text-2);text-decoration:none;font-size:.9rem;margin-left:18px}
        main{max-width:760px;margin:0 auto;padding:40px max(5vw,16px) 64px}
        .tags{font-size:.72rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--accent)}
        h1{font-family:var(--serif);font-size:clamp(1.9rem,4.5vw,2.8rem);line-height:1.15;margin:.3em 0 .4em}
        .deck{font-size:1.15rem;color:var(--text-2);margin:0 0 .8em}
        .meta{font-size:.85rem;color:var(--text-3);margin-bottom:28px}
        .hero{width:100%;height:auto;display:block;border-radius:3px;margin-bottom:36px}
        .article-body p{font-size:1.06rem;margin:0 0 1.3em}
        .pull-quote{font-family:var(--serif);font-size:1.45rem;font-style:italic;color:var(--accent);border-left:3px solid var(--accent);padding:8px 0 8px 28px;margin:40px 0;line-height:1.5}
        .back{display:inline-block;margin:24px 0 0;color:var(--accent);font-weight:600;text-decoration:none}
        aside{border-top:1px solid var(--border);margin-top:48px;padding-top:28px}
        aside h2{font-family:var(--serif);font-size:1.3rem;margin:0 0 14px}
        aside ul{list-style:none;padding:0;margin:0}
        aside li{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid var(--border)}
        aside li a{color:var(--text);text-decoration:none}
        aside li span{color:var(--text-3);font-size:.85rem;white-space:nowrap}
        footer{text-align:center;color:var(--text-3);font-size:.85rem;padding:32px 16px;border-top:1px solid var(--border)}
        @media(max-width:600px){aside li{flex-direction:column;gap:0}.pull-quote{font-size:1.2rem}}
    </style>
</head>
<body>
    <header>
        <a class="logo" href="/">Not Just On The <span>Wrist</span></a>
        <nav><a href="/">All articles</a><a href="/#newsletters">Newsletters</a><a href="/#about">About</a></nav>
    </header>
    <main>
        <article>
            <div class="tags">${esc((a.tags || []).map(unEnt).join(' · '))}</div>
            <h1>${esc(title)}</h1>
            ${a.deck ? `<p class="deck">${esc(unEnt(a.deck))}</p>` : ''}
            <div class="meta">By ${esc(a.author || 'Not Just on the Wrist')} · ${esc(a.date)}</div>
            ${img ? `<img class="hero" src="/${esc(String(a.image).replace(/^\/+/, ''))}" alt="${esc(title)}">` : ''}
            <div class="article-body">
${body}
            </div>
        </article>
        <a class="back" href="/">← Back to the journal</a>
        <aside>
            <h2>More from the journal</h2>
            <ul>
                ${more}
            </ul>
        </aside>
    </main>
    <footer>© Not Just On The Wrist · <a href="/" style="color:inherit">notjustonthewrist.com</a></footer>
</body>
</html>
`;
    fs.writeFileSync(path.join(outDir, slug + '.html'), html);
}

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod></url>`]
    .concat(pages.map(p => `  <url><loc>${p.url}</loc>${isoDate(p.a.date) ? `<lastmod>${isoDate(p.a.date)}</lastmod>` : ''}</url>`));
fs.writeFileSync(path.join(root, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${pages.length} article pages, sitemap.xml and robots.txt`);
