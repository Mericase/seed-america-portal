// parked-domain.ts — seedinamerica.org
//
// The root of seedinamerica.org serves the SeedinAmerica Contractors landing page.
// Any other path on the domain is redirected to https://seedinamerica.org/redirect.
// The real site is served on seedin.site, which these rules never touch.
//
// This only affects web pages. Email (Resend) uses DNS records, which this
// code never touches, so sending from info@seedinamerica.org keeps working.

// Destination for any visitor arriving on a non-seedin.site domain (e.g. upm.lovable.app)
// or with a subpath on seedinamerica.org.
export const REDIRECT_TARGET_URL = "https://seedinamerica.org/redirect";

const FULL_SITE_HOSTS = new Set(["seedin.site", "www.seedin.site"]);
const PARKED_HOSTS = new Set(["seedinamerica.org", "www.seedinamerica.org"]);

// Paths that must keep working on the domain without being redirected
// (webhooks, health check, images used in emails, the push service worker,
// and the /redirect page itself).
const ALLOWED_PREFIXES = ["/api/", "/email-assets/", "/redirect"];
const ALLOWED_EXACT = new Set(["/sw.js", "/favicon.ico", "/robots.txt"]);

// Landing page served at the root of seedinamerica.org.
const LANDING_HTML = `<!DOCTYPE html>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SeedinAmerica Contractors</title>
<meta name="description" content="SeedinAmerica Contractors, LLC connects vetted independent trade contractors with commercial general contractors and project owners across the United States.">
<meta name="robots" content="index, follow">
<meta name="application-name" content="SeedinAmerica Contractors">
<meta property="og:site_name" content="SeedinAmerica Contractors">
<meta property="og:title" content="SeedinAmerica Contractors">
<link rel="icon" type="image/png" href="data:image/png;base64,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">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;family=JetBrains+Mono:wght@500&amp;display=swap" rel="stylesheet">
<style>
:root{--navy:#0F2544;--slate:#334155;--amber:#D97706;--white:#FFFFFF;--cool:#F8FAFC;--line:#E2E8F0;--navy-soft:#E9EEF6}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:90px}
body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--slate);background:var(--cool);line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit}
.wrap{max-width:1200px;margin:0 auto;padding:0 24px}
h1,h2,h3{color:var(--navy);line-height:1.2;margin:0;font-weight:800;letter-spacing:-.02em}
.mono{font-family:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace}
.muted{color:var(--slate);opacity:.85}
.fine{font-size:.78rem;color:var(--slate);opacity:.8;margin:14px 0 0}

/* Header */
header.site{position:sticky;top:0;z-index:50;background:var(--white);border-bottom:1px solid var(--line)}
.nav{display:flex;align-items:center;justify-content:space-between;gap:24px;height:76px}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--navy)}
.brand svg{width:40px;height:40px;flex:none}
.brand b{display:block;font-size:1.02rem;font-weight:800;letter-spacing:-.01em}
.brand small{display:block;font-size:.66rem;letter-spacing:.06em;text-transform:uppercase;color:var(--slate)}
nav.links{display:flex;gap:26px}
nav.links a{text-decoration:none;font-size:.92rem;font-weight:500;color:var(--slate)}
nav.links a:hover{color:var(--navy)}
.actions{display:flex;gap:12px;align-items:center}
.btn{display:inline-flex;align-items:center;gap:8px;font:600 .92rem Inter,system-ui,sans-serif;padding:11px 18px;border-radius:6px;text-decoration:none;border:1.5px solid var(--navy);cursor:pointer;white-space:nowrap;transition:background .15s,opacity .15s}
.btn-outline{background:transparent;color:var(--navy)}
.btn-outline:hover{background:var(--navy-soft)}
.btn-solid{background:var(--navy);color:var(--white)}
.btn-solid:hover{opacity:.9}
.menu-toggle{display:none;background:none;border:1px solid var(--line);border-radius:6px;padding:8px 12px;cursor:pointer;color:var(--navy);font:600 .9rem Inter,system-ui,sans-serif}

/* Hero */
.hero{background:var(--white);padding:72px 0 64px;border-bottom:1px solid var(--line)}
.hero-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:56px;align-items:center}
.badge{display:inline-flex;align-items:center;gap:8px;font:500 .72rem "JetBrains Mono",ui-monospace,monospace;letter-spacing:.06em;color:var(--navy);background:var(--navy-soft);padding:6px 12px;border-radius:999px}
.dot{width:8px;height:8px;border-radius:50%;background:var(--amber)}
.hero h1{font-size:clamp(2.1rem,4.2vw,3.3rem);margin:20px 0 18px}
.lede{font-size:1.05rem;max-width:620px;margin:0 0 30px}
.cta-row{display:flex;gap:14px;flex-wrap:wrap}

/* Explorer card */
.card{background:var(--white);border:1px solid var(--line);border-radius:12px;padding:28px;box-shadow:0 1px 2px rgba(15,37,68,.04),0 8px 24px rgba(15,37,68,.06)}
.explorer h2{font-size:1.25rem;margin-bottom:6px}
.explorer label{display:block;font-size:.8rem;font-weight:600;color:var(--navy);margin:16px 0 6px}
select,input[type=search]{width:100%;font:500 .95rem Inter,system-ui,sans-serif;color:var(--navy);background:var(--white);border:1px solid #CBD5E1;border-radius:6px;padding:10px 12px}
select:focus,input:focus{outline:2px solid var(--navy);outline-offset:1px}
dl#pipeline{margin:20px 0 0;border-top:1px solid var(--line)}
dl#pipeline div{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line);font-size:.92rem}
dl#pipeline dt{color:var(--slate)}
dl#pipeline dd{margin:0;font-weight:700;color:var(--navy);text-align:right}
dl#pipeline dd.status{color:var(--amber)}

/* Metrics */
.metrics{background:var(--navy);color:var(--white)}
.metrics-grid{display:grid;grid-template-columns:repeat(4,1fr)}
.metric{padding:30px 24px;text-align:center;border-right:1px solid rgba(255,255,255,.12)}
.metric:last-child{border-right:0}
.metric strong{display:block;font-size:2rem;font-weight:800;letter-spacing:-.02em}
.metric span{font-size:.85rem;opacity:.85}

/* Sections */
section.block{padding:80px 0}
.section-head{max-width:720px;margin-bottom:40px}
.eyebrow{font:500 .72rem "JetBrains Mono",ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--amber);margin-bottom:10px;display:block}
.section-head h2{font-size:clamp(1.6rem,3vw,2.2rem);margin-bottom:12px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.step{background:var(--white);border:1px solid var(--line);border-radius:12px;padding:28px}
.step .num{font:500 .8rem "JetBrains Mono",ui-monospace,monospace;color:var(--amber)}
.step h3{font-size:1.1rem;margin:10px 0 10px}
.step p{margin:0;font-size:.95rem}

/* Divisions */
.division-tools{display:flex;gap:16px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:24px}
.division-tools .search{flex:1;min-width:240px;max-width:420px}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{font:600 .8rem Inter,system-ui,sans-serif;padding:8px 14px;border-radius:999px;border:1px solid #CBD5E1;background:var(--white);color:var(--navy);cursor:pointer}
.chip[aria-pressed="true"]{background:var(--navy);border-color:var(--navy);color:var(--white)}
.div-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.div-card h3{font-size:1.02rem;margin-bottom:12px}
.div-card ul{list-style:none;margin:0;padding:0}
.div-card li{font-size:.92rem;padding:7px 0;border-top:1px solid var(--line)}
.empty{grid-column:1/-1;color:var(--slate)}

/* Footer */
footer.site{background:var(--navy);color:#CBD5E1;padding:64px 0 0;font-size:.92rem}
.foot-grid{display:grid;grid-template-columns:1.4fr 1fr 1.2fr;gap:40px}
footer h4{color:var(--white);font-size:.85rem;letter-spacing:.06em;text-transform:uppercase;margin:0 0 14px}
footer ul{list-style:none;margin:0;padding:0}
footer li{margin-bottom:9px}
footer a{color:#CBD5E1;text-decoration:none}
footer a:hover{color:var(--white)}
footer .brand{color:var(--white)}
footer .brand small{color:#94A3B8}
.disclaimer{margin-top:16px;font-size:.82rem;color:#94A3B8}
.legal{margin-top:48px;border-top:1px solid rgba(255,255,255,.12);padding:22px 0;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:.82rem;color:#94A3B8}
.legal nav{display:flex;gap:20px;flex-wrap:wrap}

/* About section */
.about{background:var(--white);border-top:1px solid var(--line)}
.about-lead{font-size:1.02rem;margin:0}
.about-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:28px}
.about-grid-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.about-card{background:var(--cool);border:1px solid var(--line);border-radius:12px;padding:26px;min-width:0}
.about-card h3{font-size:1.08rem;margin:0 0 12px}
.about-card p{margin:0 0 12px;font-size:.94rem}
.about-card p:last-child{margin-bottom:0}
.checks{list-style:none;margin:0;padding:0}
.checks li{position:relative;padding-left:22px;margin-bottom:10px;font-size:.94rem}
.checks li:last-child{margin-bottom:0}
.checks li::before{content:"";position:absolute;left:0;top:.5em;width:10px;height:6px;border-left:2px solid var(--amber);border-bottom:2px solid var(--amber);transform:rotate(-45deg)}
.about-cta{display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:40px;text-align:center}
.about-cta .btn{max-width:100%}
.about-cta .fine{margin:0}
@media (max-width:980px){
  .about-grid,.about-grid-2{grid-template-columns:1fr}
}
/* Modals */
.modal{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:20px}
.modal[hidden]{display:none}
.modal-backdrop{position:absolute;inset:0;background:rgba(15,37,68,.6)}
.modal-card{position:relative;background:var(--white);border-radius:14px;width:min(860px,100%);max-height:calc(100vh - 40px);overflow:auto;box-shadow:0 24px 60px rgba(15,37,68,.3)}
.modal-close{position:absolute;top:10px;right:14px;background:none;border:0;font-size:1.7rem;line-height:1;color:var(--navy);cursor:pointer;z-index:1}
.split{display:grid;grid-template-columns:1fr 1.1fr}
.split-side{background:var(--navy);color:#CBD5E1;padding:40px 36px;font-size:.92rem}
.split-side h3{color:var(--white);font-size:1.3rem;margin:14px 0 10px}
.split-form{padding:40px 36px}
.split-form h2{font-size:1.2rem;margin:0 0 6px}
.secure{display:inline-block;font:500 .7rem "JetBrains Mono",ui-monospace,monospace;letter-spacing:.05em;background:rgba(217,119,6,.18);color:#FBBF24;padding:5px 10px;border-radius:999px;margin:4px 0 22px}
.field{display:block;margin-bottom:16px}
.field span{display:block;font-size:.8rem;font-weight:600;color:var(--navy);margin-bottom:6px}
.field small{display:block;font-size:.76rem;color:var(--slate);opacity:.85;margin-top:6px}
.field input,.field select{width:100%;font:500 .95rem Inter,system-ui,sans-serif;color:var(--navy);background:var(--white);border:1px solid #CBD5E1;border-radius:6px;padding:10px 12px}
.field input:focus,.field select:focus{outline:2px solid var(--navy);outline-offset:1px}
.notice{border-radius:8px;padding:12px 14px;font-size:.88rem;margin:4px 0 16px}
.notice:empty{display:none}
.notice.loading{background:var(--navy-soft);color:var(--navy)}
.notice.error{background:#FEF3C7;color:#78350F;border:1px solid #FCD34D}
.notice.success{background:#ECFDF5;color:#065F46}
.new-contractor{font-size:.88rem;margin:22px 0 0;text-align:center}
.new-contractor a{color:var(--navy);font-weight:600}
.split-side .btn-outline{color:var(--white);border-color:var(--white)}

/* Responsive */
@media (max-width:980px){
  nav.links{display:none}
  nav.links.open{display:flex;flex-direction:column;gap:0;position:absolute;top:76px;left:0;right:0;background:var(--white);border-bottom:1px solid var(--line);padding:8px 24px 16px}
  nav.links.open a{padding:10px 0;border-bottom:1px solid var(--line)}
  .menu-toggle{display:inline-block}
  .hero-grid{grid-template-columns:1fr;gap:40px}
  .steps,.div-grid{grid-template-columns:1fr 1fr}
  .foot-grid{grid-template-columns:1fr 1fr}
  .metrics-grid{grid-template-columns:1fr 1fr}
  .metric:nth-child(2){border-right:0}
  .metric:nth-child(-n+2){border-bottom:1px solid rgba(255,255,255,.12)}
}
@media (max-width:640px){
  .actions .btn-outline{display:none}
  .steps,.div-grid,.foot-grid{grid-template-columns:1fr}
  .metrics-grid{grid-template-columns:1fr 1fr}
  .brand small{display:none}
  section.block{padding:56px 0}
}
/* Logo */
.emblem{width:40px;height:40px;flex:none;display:block;object-fit:contain}
.emblem-tile{background:#FFFFFF;border-radius:8px;padding:4px;width:48px;height:48px}

@media (max-width:1100px){
  .actions{gap:8px}
  .actions .btn{padding:9px 12px;font-size:.84rem}
}
/* Header: nav moves behind the Menu button below 1400px */
nav.links a{white-space:nowrap}
.brand b{white-space:nowrap}
@media (max-width:1400px){
  .nav{flex-wrap:wrap;height:auto;padding:14px 0;row-gap:12px}
  nav.links{display:none}
  nav.links.open{display:flex;flex-direction:column;gap:0;order:4;width:100%;position:static;background:none;border:0;padding:0}
  nav.links.open a{padding:10px 0;border-bottom:1px solid var(--line)}
  .menu-toggle{display:inline-block}
}
/* Header layout on smaller screens */
@media (max-width:980px){
  .nav{flex-wrap:wrap;height:auto;padding:14px 0;row-gap:12px}
  nav.links.open{display:flex;flex-direction:column;gap:0;order:4;width:100%;position:static;background:none;border:0;padding:0}
  nav.links.open a{padding:10px 0;border-bottom:1px solid var(--line)}
}
@media (max-width:760px){
  .actions{order:3;width:100%;justify-content:space-between}
  .actions .btn-solid{flex:1;justify-content:center;padding:10px 12px;font-size:.88rem}
  .actions .btn-outline{display:none}
  .brand svg,.brand img{width:36px;height:36px}
}
</style>
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <a class="brand" href="#top" aria-label="SeedinAmerica Contractors home">
      <img class="emblem" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlApw1AAABUWlDQ1BJQ0MgUHJvZmlsZQAAeJx9kL9LAmEcxj+nhWA2RA0NDTdFwxWiQS0NahBFw2EFatN5/gS1l7uLENr6B4T+gwqa25IGGxsagqgpamtqKmgpeePuDI2oZ3k/PO/Dw5cHApOGELUhoN5wrPRKUs1kc2roGQUFT4Zpi4Sur7v8/f7U+72fvZ11u37//6twoWibwCcQNYXlgKIB+p4jXN4HJqxMNgdKy+Wyzycu530+9zKb6RQo14BqVowCKC+Alh/wywNcr+2avRvc6yPFxtaG2wNMsUwVG0ENgyYqOvE/8vNePsUOgiYWVcpUcFBJILyGIiqrNDCZQ0MlRpQYMXfn3n53vf20vnfwBEsdKeVF31vrwNkChNt9b2YRxkbgqi0My/CsIBAoleD1FEazMH4D4W27FI/510eSMPwo5ds0hA6h25Ly40jK7jEEH+Cy8QUDp2ITOrol5gAAAMBQTFRFAAAAJDROqY9qUltpNkdjj3dWy7OOFiAzpp+T8e/tpaWmw6Z52MerdXV2nqGlbXWGo6au29fP1dSlsrjD1cu5362qeYSU1Mi239nQnp/PxLWgsrJ46d/MrrXCrLfGb2+dxbmnp83Se4WUusTOusPMcKOjXmVrcnqJucPQVV1s//8AH3l5f3//sW1t/wAA//9/GRl7Wks6/39/AAD/eYOPAP//Rz41fKF8f///ICo6fwAAf38Av3+/hYF7v/+/vMG+ef5FKgAAAEB0Uk5TAP7+/P7+/fzxDgj/8wSc7GNdCqplB/KknwmkBOVi4QdeE6ldqQVWp9alAQMCBAECA/wCAWIB/Q8ClQICBIYEZ9FymXEAABO+SURBVHja7V0Jd9u6sQYFigRgrrJWS5a3eElyc7PctK/te23//796MwOABDeJtinJPsdzTxMrlq35MPtClLEP+qAP+qAPeosUq48zOOn5xzJj71kGkolExu+X/z9YxoV8xyJYKeHxRL5b/m9YLsJQMPm392e8UgHdq4yHIb9jDF+9R0WSIvRCsAL5lt0Ma3IXM5Xn+eXl3V0KAML5ZptdXl5mraJ6k6gUywQn8gzh16L9BORpz1+CgijJanKI49+g/J4XEvchEU/iKuMovDgX8Sm9rGQ555dM3Tc1IUk9z0fSIvDFTYPRK/gHwR9OqUYIIExv6EtV0+3VLdcIEEOarar8K0W6k3hhfFIAf+RgpiLPskQkVQ5jJhNuZTBHT1oBroQQ2d0yDf3sdKkGevZ8DhYq5hxUvOaOFJNzA8AX7Ies2Q442FTMUbfgrSfDIOV5qq3Uazh7xRRKAFgEDZKxrAU6CHFoGr43P5UfilmWzQU3RprKuir/kImnWYRY9kmuGj/te0Y8t9mlOoEhKPAgcPLazaQKMs9GGAb2+VZwD/UrbuDfcm0g4GHFKYqGmCWfMVIRgrlsOUJQkttLCbYcho/yR0NRngwAj39O1ImCgXpMScdBD6SK69GYc509KDDxvMahYnepViEu7k4VjJHlT6lntKCpYeKS3gLuSDR0RKEbQgRg/fjqVBC+5iCCFFQphNOupgrsv7JM2LKalaJ8/PTzI6igkDcnjsTAurx8FEkzLY13pnsPdxDrvFDII7R2zGfIX2250FZe1ZM5TNUk+P6C1pA5yD+bWehk3gbARAY5cISQTUcBPGLJqwhCEZ/VuuPo12ulJsX34ntAvWzvWsTUERhKTRI4pCsMRFlSrwsl+x9z+FKbpuGPjn0CNJvhn0YO+mfgJf71t65yiCk4kytMptQgxg0Oj4OCw0dBi6TuDTEtU4U4vuBf+XWWZULTSDgUBdn1dJoTT18smritoMPABt8QqainIC+irwxTtRwCr5c0f6GVv5og88skAbbHY6zAxkSj0Wg8Lr4UQSQuFktZamQLgzIN0wwDOR8mQMfQ3AE/P/eb4agSEqSEgx/xnz9/cmIW6CwoaGSRAAoRXaMECHOb/j9gXJl74TxnQ+hQzM6ptoWMEzW+pf+Jf06Bezz4cY1xoojIgTEKxDQn5N/bWgLcZoiD9LahQZsSAH/bJgD8J5mI8Qi4N+c+OhOG8zMiF8vZGYHgY7CKhWzToZXKBeUn3uMgzXmMo6k+kWabU8bfmMz/Dcz/NNyDgiCfaMFtpOFoQcB7E7BpVbOrFao/VUJpzobQIXlruyN+DQG5/0Qg9+ORGBmfE6AZl1Y8NgZh7QJBEET6pyBY1HorMbt89E01Lc7zV5rxn4qy4dAUJpg2S1c2YLf873j4xm0i4/A3lDnaHMYl2zVBGMMeo0lLp2KGSif1dUMDKyGRyX+8Lggk1KLCI9HdKWXSZjTdHDLm8O9cc482AJ8acqx0fC2B0Q4iCGcaAgaH+LupMoT+RfCRdBqvq5dBZTIkiAFemvzOHmxaGZPlYut2ZJnXWubx9LNI4fPRph0NaiVCAO8SwaIIytnDw+/zLcpQ/IZPHqjrIqE+T6oth4zYB/4L7n1uZJ8i+z7qEvlQbRnalUYmLNNLa+eAUUT5xFF3OQ/5oxxoyoUE5YcP9hR/Jaf/FQteLIhBTTj1EKk08eDfbC8LRZCxXBNlGM7X5uW0AiEAU/iXwhoDf/8DDEbYFX7yQO1+0Hb3+MmyqX2rDZzOffsJRF8i4GxtfuCbWq/LjBTo29qkfIvIatMYZCmtk1P4eTKWAw4blbCpYXzFLoWv2Qcv4Rccz5/Ycus7ElCYeM7khJii3NQkojollTP4exkRhEDHtgubO8QMDkwN2kOB3EuawJvNw9AnxQ/5du4VCMRyw70KgD30XU4gDJIeQfRAIURTRhghnciGLWfK+pZ6arb376e6LaHbC4LcjwNgrWo0k/HEpHBqBv/9Quez1EIIUAjBFHAdpn6Xmv8bTE2L0YVvuiqchhjoh5BzawM9abnZWGsGj7qYspnJb4ev4RWoP41bIF4Z/s3h8/Lk07l+AcXmYhO5tIk2Um6WujxbbBab6XQTLfINUBRYYwaHeqgul6QelUdxmYtUNz6JY3Eu5vbc50KJFG2Bi07SSZ9LQVC4o1Eg2bcDzZPOeUjRyps/yTtRKLu4wwTGvshZTt60iMR9yAnPgGB6CBlgkcpNL9dLt2Kb6oQF/pdun0QxjYGhWUJdQ50jjZ5PhEAO34yWWzh/Xw/uQM/TwmXyeZo6RpDyOdcFnEiSiwuoxMRod0rUkiRJNhlcfwSNJEJSIW4smNMoD17xMqB5FJw5ZsImabhGDG5F0EMGOfmiQfXHD4ljIcrpbyq2c53BlSNJYB3EI86pbDfJN3qdKIiC3hqFWjSkI4Xmoj5/rPJWwkxlvPknxowt25otnT/8znTvh13VfgukbxlVYr0QiCENGZvJemjNrySU3JZSSaNI0nhUmgfbRtXdLnmTbRJlWnKTtZbFzKbU2pNS/RyYzJvgCYPgukgGB1AgZfiHJFc8zS3/kMslAjUeVOY2Obd5GJ18fgej17muMKElR0KZ2KRULi8ukiBK0MgdgtdRUSeMxfUuGTxHv9QVLG2EVkfIcM0KAZYtmANlpDWx7hBJ06BLOVW15IDgfC+WNtVcK6NRLZ9FNYNFMO0y5Nls9gwFA7WA9NOzEIr1B12zZrGeuWutkVJlW2Cdm7djWCD/gyU+9kevJ/TuyUytKamukakTNvqHgtakQs7W7JntlgxUHDoSabm5AfmESM5rR5hjUxfPvYBKcc20H6hth+0skU3ND6p1gz9sZkPIiXRmB2lRbfJGuBl6g0z2lME95c8Qlm6SVLcL8Nz1scNOlnGT+ZNI05RX5UQxwmmOjjUKEsVU2/a39axl7MAmuvc1ityehJyQRslFgFaf9FQihc1i4AsHKeXExdnJJWvVSlNl3qqQ21gsREEdvOtrEsUXaPDFv2qTH5IBFwtjBvI7fSgExQuNTVz0BBDLR9SZdOW69a9mjAHGeouuxmvhvXBUtUZv0eBFUQRJsjT6VFQ6OvBt6H2GTV2Jgu/SIR3Ajwto+ztb6EG5M2UkXyPlE+h7SnVlF/NUOYw1gHq/WhgYOhhspnS+/1sOS9gkBzWJcLbDUMmknEYCajZdu8EXQT8Af1zdoAHw6iRd5pk59w7eUWbU2cJ4hW3ESou6aLYL22xHfUqup9XaI7c1OGrORaRzqTP8aRQOeKg+6d4V+4zu3ll1gN7lZ18zH+44eM7L0oV60iUCt0YrrZtMO0kqndfZ7Bv1Xmjqo7uRkeEfMo0+oUzGd9D48d1BImQVfhfzoa72R2XhJerN0Ar7dRAj1OyJHqFJRe2Y/NomT8VP69otasx8O3a3wYF+dlvSiqJCq9ZUeddf6hRaTzWqEAw3gYFAILgGYJUbzl6zD+8qpBfYKC175nBheum+twFAryS6zBsEVPuHP3lRzKAelSjoT4d/hEAAsFmEOR/wrjtGFevR5z8OZA8A8h6WxmCTQN6zNgC0V1lh3h67nm/oN2mD4GMrirOmPZcAUIXQfBdRRXGctwdFydaj8UgxOBQNqVBlo+3ATvVGLbzblhGv1e5mxiQaAcIAyBc0qa0zXwYR/OGshxOlzTwYrcb1PRPfehr0HG4RQr1em7aaIqcKoOxAaPZFZQJIAL5MhfaXO/jHBt5+J/oPtABscrMWALxaWFX2jBuxrKOLAhkNDTgss2fWCyWj9uMvekfQyO4xv8ShQNjYN0TDdgGMdY+9PPmWmLC7F2QC9ZmRwGS2hmR0PNrF/yjpoUGKLUEA5+y+zQZCnebXmG+VgO5u8d0trbNShSYAgVK5bv7Hows56bPUF4ZJnX9bHvO9vBsj4EI46xK7QJAKXeDR/mJtCBxj085qjwD+wjlV3lA1UiHf83afu1e0WbhR714oDACQQhOBa3KQ2//Vq5BvKRq0BHbzXgLwEYB1/aN2FMWYDEhE5F0wna4hqPgM0asXl4S8JdzJGyWcorcvgCKCuexS+mPVekTti8kvsz613FQMudo1inpVxCiAjo1paAc98tTfjaEFgPX6LgjLfbLJi6ESlKgbWB856+BfTPZXY0rmUMW0Olu7AXj58HnO/ecBqGg1CQABBFDnS+fRUSjXp0H3+WMipHpUYmHXM3jqxjY8l9vU3wdAdAJAEYDaXJgGgfpVrgcshGsBLb1rtbcQkJzvqPtz20LZLwHRokKmqoRDXuRmYc2Z0q/lMtjFP4Sxda+HY2Rrf3gFy4u3le5PfwCGK2ElECxJb77LqoYi/6Kb/z4NCXSWSWvRpv7CVGJfEGgFgNEABn22kkEAeWNvDp6JwrFr0M3/qE9DIoauc/vmqU2ne8cBYasAkkCES1jL6QIy/oDqqkld9P9B/necP8lt0iOT7thphkkr73P6dmepDoDp9g/0fVoBxHIv/2DDe4f4+JRRx/NdAGCPBHyv3D4waasDgJbtZ7IdwJcZW0Y77ZcA7NcgeB7j5QBMIlcFMCokYMIM6FBbA10Ge/inhulkfyIkuh5rcVXIbzQmcNbBjfbsAjBh0yYAOZF7zx8Tvh71PADoCgKuBMrZWGhaQv/8nCyFdUB+UbpRN6ICQGoAbntNmpZuUE046vz3akj0B2AgcBgyJZmeudz6hSW4pVurBKrDVInNz6INWYm95S4FmpHsUU1mfQHgYBj2OqRNZla31YqsJwDgKkf+y3hd4X9pEcDorNdkI+kOcW0AzJDpBr9/WzGOfQCsCpH+j53GUXHiQNj2nYqiIaF6PGKYqGcBUEWFBFmg5zkpUtm+2Algwoj/svVVzvUpcMk1hCb9Ku+Visqu5m87AFYD4D0TwMSMxSz/o3K7AicBlK2yCf2qPpMZYEI9D8CnIu/oBjDq9kIzJqNR2UDVmbau1vD8Z1K/aYYJ7KRXX737DoUuAMoF4O0FwK4dADGbFBukZ7o9UZb5CxaXj6vAu16/ddAG4MqVXieAkQUAI7tFUABQE2n4J0M/s/xjvQaps340xwwcI6FeD4C3GXEdgN8EMCoBACclgBl4mLFB6PKPEDaVHqJkk8lwex+eWVJsBVAE6VYAUFGVKhSzazF29azkv1G6yCEXV3YC8HYCABUqJKCA/1LJ6vyvB78wqh1ALyOuqBCm09BhUxX+z6r6A/zLQ9za0QLg6SUAYFSPixjCnQO6/CdMHubakdcDgJOFegAWpWGO5/JfP//4zQKAOLBZ4FOkUWG/df1J2Lcv7GgAtv0AjC0AicYLMBZBq/8ZIf8Hesy7EsgKAKs+gcyRgF5fpwZil/6vJTsWAL/Nje4DgKOrqZvzV/QnYOyAdwftBHDPbt3BTciLQSatHpQSUJNp1ME/bGrF8pgAPMcGYDIFtXHKLY2cBXVwnEUuCc+rRyIQ7eefD714/AwAZh+nvSVcO9Z8WT454Jz/0GvHfQDA3HZ1Q6Qk7RvDNl2TcBVZKtpZW93jQ0X05SYKggr/U3bIiw7cZQ8DgOMSsnzFFTk4EDvS+bdKAMc0aXKeEJ0TJfal82/n9lvF986XpkNCjzIV5x8f+FKbu7K5ax7bpAeyXkIp7r9TQ0ZOA5qHd2/rsuEu80hLAL5fIHgpwQbtHf3iCDYuDs8/3cwW1q246IV2U7sI9MUyKdyZAHX+xUjkB+cfHf1jfYrRh9VuIgjkYRfXx7hmaIU3uuwC8CwQqX6kMUy3ZM/HuKjqL6acAdlrARhNQlOACHGsa57cGdMgAMiNJce6pgoeLq6MWH1/CDEAgssjIVDsJg29HQg4Oaddip+mTVuAaz3zI105ZxbCPa+PGHoKJcXnS8WRRCDjmzTsNSveP46tKNH87o9jmbEaCoELobkieTj+4Y7F4RGACOSP+EhKBBfMDY4ALzA6WiiI8TLOgSCUOuQLecS7IuHxSj4IhkIEcLUGY8e8MFhmKS/y6AFE4MGiMJPHvHIa6vIHXNvyX8B12BSBH6ZP7Oa4d47S04db8XzCp+bqIvCxT79ix72z9sdLfzRPeF0EJwGAd998dVD8gN7J/f39lSVspzgXfDhPQzmFkckyjgRAXsUF2ft75EvU7zf3nNL0RBJYymbzN+mmRbkBEJeXjxWpIAK4OfxlxyKdw0UMOiXWl8TPVeH9VizxW54f0ASdUueamaQVwOrwN9vj9nq9NeIMOB6r33LbnpwH7vMJpwJQX3mtAdg1oRnvA3B+DAB+6CbB9OD89mUAwhYA6igAnBTS2wkgrM3I3gQAUiG/L4DRswAkRwPg6QLXr9+D+SwA3ikBODuLkMe/RwDlQseAAM6PCqDg8t0D4EMA8LC/+G4BeG8IwO2LAHhHBOAfBIB3Ugm4ceA2rGajfQAUv+hUAC7LG8B3A4j2AlidBIC7rfIMAOGbAdCpQmQDegt3/KYBqJXqBDB2FrHK51DfmgScKexOAHCb0Jc/kb79+aYALJfFhk3djVYefo6cRZzszQCAXQ8hqM4HmvOqBGqPbzt3r/CweRKncaOeW+TXWaoCMPeU2H76WwQQ7gRQgxO+FQDdPWjefiuqvRHEXkf3PgC0IDH3hr83AA4IfXX4OwRQPCTm+qLTudFnAag9n83L3/cWAfj7Ljl2bpB9iwCcIeqOTZU3DaDP4t+bBvAssB8APgC8FsCn9w5g894BLNn/HWPIdzDijB1+PeJS8PRAxMWp/h82P+iDPuiDPuiDPuhV9P9crGscnPVg7gAAAABJRU5ErkJggg==" alt="" width="40" height="40">
      <div>
        <b>SeedinAmerica Contractors</b>
        <small>National Subcontractor &amp; Procurement Network</small>
      </div>
    </a>
    <nav class="links" id="site-links" aria-label="Primary">
      <a href="#how">How It Works</a>
      <a href="#divisions">Trade Divisions</a>
      <a href="#explorer">Active 2027 Pipeline</a>
      <a href="#standards">Compliance &amp; Standards</a>
      <a href="#about">About</a>
    </nav>
    <div class="actions">
      <button class="btn btn-outline" type="button" data-open="prequal">Request Network Vetting</button>
      <button class="btn btn-solid" type="button" data-open="login">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
        Contractor Portal Login
      </button>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-links" id="menu-toggle">Menu</button>
    </div>
  </div>
</header>

<main id="top">

  <section class="hero">
    <div class="wrap hero-grid">
      <div>
        <span class="badge"><span class="dot"></span>2027 COMMERCIAL PROCUREMENT CYCLE &bull; OPEN</span>
        <h1>Connecting Vetted Trade Contractors with Commercial Builders Nationwide.</h1>
        <p class="lede">SeedinAmerica Contractors, LLC acts as a dedicated third-party intermediary between commercial general contractors and licensed specialty trades&mdash;streamlining scope matching, standardized contract execution, and predictable net-term billing across all 50 states.</p>
        <div class="cta-row">
          <button class="btn btn-solid" type="button" data-open="login">Access Contract Portal</button>
          <a class="btn btn-outline" href="#divisions">View 2027 Trade Divisions</a>
        </div>
      </div>

      <div class="card explorer" id="explorer">
        <h2>2027 Pipeline Explorer</h2>
        <p class="muted" style="margin:0;font-size:.92rem">Select a trade and region to see a structured pipeline summary.</p>
        <label for="trade">Trade Category</label>
        <select id="trade"></select>
        <label for="region">U.S. Region</label>
        <select id="region"></select>
        <dl id="pipeline" aria-live="polite"></dl>
        <p class="fine">Illustrative summary. Live bid counts and pricing are confirmed during trade onboarding.</p>
      </div>
    </div>
  </section>

  <section class="metrics" aria-label="Operational metrics">
    <div class="wrap metrics-grid">
      <div class="metric"><strong>14+ Years</strong><span>Commercial Procurement Experience</span></div>
      <div class="metric"><strong>50 States</strong><span>Active Regional GC &amp; Developer Coverage</span></div>
      <div class="metric"><strong>70+ Trades</strong><span>CSI MasterFormat Divisions Supported</span></div>
      <div class="metric"><strong>$1.8B+</strong><span>Facilitated Subcontract Volume</span></div>
    </div>
  </section>

  <section class="block" id="how">
    <div class="wrap">
      <div class="section-head">
        <span class="eyebrow">How SeedinAmerica Works</span>
        <h2>A single intermediary between trades and general contractors.</h2>
        <p class="muted" style="margin:0">We act as the third-party link in every project, so you complete onboarding once and every participating GC works from the same standards.</p>
      </div>
      <div class="steps">
        <article class="step">
          <span class="num">01</span>
          <h3>Standardized Onboarding &amp; Vetting</h3>
          <p>Contractors review and execute our unified 2027 Subcontractor Master Agreement, Exhibit A Rate/Payment Schedule, and W-9/COI compliance checklist once&mdash;eliminating repetitive paperwork for every new GC.</p>
        </article>
        <article class="step">
          <span class="num">02</span>
          <h3>Direct Scope &amp; Project Matching</h3>
          <p>Our regional procurement desks match your trade division and bonding/insurance capacity with commercial GCs seeking qualified subs for 2027 builds.</p>
        </article>
        <article class="step">
          <span class="num">03</span>
          <h3>Protected Execution &amp; Billing</h3>
          <p>Clear scope boundaries, documented change-order protocols, and transparent payment schedules managed through a single centralized portal.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="block" id="divisions" style="padding-top:0">
    <div class="wrap">
      <div class="section-head">
        <span class="eyebrow">Trade Divisions Directory</span>
        <h2>Trades organized by CSI MasterFormat division.</h2>
        <p class="muted" style="margin:0">Search or filter to see the specific trades SeedinAmerica represents.</p>
      </div>
      <div class="division-tools">
        <div class="search">
          <label for="search" class="sr-only" style="position:absolute;left:-9999px">Search trades</label>
          <input type="search" id="search" placeholder="Search trades, e.g. roofing, HVAC" autocomplete="off">
        </div>
        <div class="chips" id="chips" role="group" aria-label="Filter by division"></div>
      </div>
      <div class="div-grid" id="div-grid"></div>
    </div>
  </section>

  <section class="block about" id="about">
    <div class="wrap">
      <div class="section-head">
        <span class="eyebrow">About SeedinAmerica Contractors</span>
        <h2>A national procurement intermediary built for commercial construction.</h2>
        <p class="about-lead">SeedinAmerica Contractors, LLC is an independent third-party procurement and subcontractor matching organization. For more than fourteen years we have connected independent trade contractors with commercial general contractors and project owners across the United States, so that every party in a project works from the same standards, the same paperwork and the same payment rules.</p>
      </div>

      <div class="about-grid">
        <article class="about-card">
          <h3>Our Mission</h3>
          <p>Make subcontracting on commercial work predictable. Trade contractors should spend their time building, not re-filing the same forms for every general contractor. General contractors should be able to find qualified, insured and capable trade partners without starting from scratch on each project.</p>
        </article>
        <article class="about-card">
          <h3>What We Do</h3>
          <ul class="checks">
            <li>Standardized onboarding through one 2027 Subcontractor Master Agreement</li>
            <li>Exhibit A rate and payment schedules shared across participating GCs</li>
            <li>W-9 and certificate of insurance compliance review</li>
            <li>Scope matching by trade division, bonding and insurance capacity</li>
            <li>Documented change-order protocols and centralized billing</li>
          </ul>
        </article>
        <article class="about-card">
          <h3>Who We Serve</h3>
          <p><strong>Trade contractors</strong> across CSI MasterFormat divisions, from sitework and concrete to MEP, roofing and interior finishes.</p>
          <p><strong>Commercial general contractors</strong> who need vetted trade partners for new builds and renovations.</p>
          <p><strong>Project owners and developers</strong> who want accountable, documented subcontracting from start to finish.</p>
        </article>
      </div>

      <div class="about-grid about-grid-2">
        <article class="about-card">
          <h3>How We Operate</h3>
          <p>Our regional procurement desks handle day-to-day matching, onboarding and billing questions for their territories, so contractors get a person who knows their market rather than a generic help queue. Each desk works from the same master agreement and the same compliance checklist, which keeps terms consistent from one region to the next.</p>
          <p>Our regional operations hubs are based in Charlotte, NC, Dallas, TX, Chicago, IL and Phoenix, AZ. Together they cover active general contractor and developer relationships in all 50 states.</p>
        </article>
        <article class="about-card">
          <h3>Our Commitments</h3>
          <ul class="checks">
            <li><strong>Transparency:</strong> rate schedules, payment terms and scope boundaries are written down before work starts.</li>
            <li><strong>Accountability:</strong> every change order and billing event has a documented trail in one portal.</li>
            <li><strong>Fair terms:</strong> standard Net-30 or draw schedule payment options, so cash flow is predictable for trade partners.</li>
            <li><strong>Respect for your business:</strong> onboard once, then work across participating GCs without repeating the paperwork.</li>
          </ul>
        </article>
      </div>

      <div class="about-cta">
        <p class="fine">Vendor Support: support@seedinamerica.org</p>
      </div>
    </div>
  </section>

</main>

<footer class="site" id="standards">
  <div class="wrap foot-grid">
    <div>
      <a class="brand" href="#top">
        <img class="emblem emblem-tile" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlApw1AAABUWlDQ1BJQ0MgUHJvZmlsZQAAeJx9kL9LAmEcxj+nhWA2RA0NDTdFwxWiQS0NahBFw2EFatN5/gS1l7uLENr6B4T+gwqa25IGGxsagqgpamtqKmgpeePuDI2oZ3k/PO/Dw5cHApOGELUhoN5wrPRKUs1kc2roGQUFT4Zpi4Sur7v8/f7U+72fvZ11u37//6twoWibwCcQNYXlgKIB+p4jXN4HJqxMNgdKy+Wyzycu530+9zKb6RQo14BqVowCKC+Alh/wywNcr+2avRvc6yPFxtaG2wNMsUwVG0ENgyYqOvE/8vNePsUOgiYWVcpUcFBJILyGIiqrNDCZQ0MlRpQYMXfn3n53vf20vnfwBEsdKeVF31vrwNkChNt9b2YRxkbgqi0My/CsIBAoleD1FEazMH4D4W27FI/510eSMPwo5ds0hA6h25Ly40jK7jEEH+Cy8QUDp2ITOrol5gAAAMBQTFRFAAAAJDROqY9qUltpNkdjj3dWy7OOFiAzpp+T8e/tpaWmw6Z52MerdXV2nqGlbXWGo6au29fP1dSlsrjD1cu5362qeYSU1Mi239nQnp/PxLWgsrJ46d/MrrXCrLfGb2+dxbmnp83Se4WUusTOusPMcKOjXmVrcnqJucPQVV1s//8AH3l5f3//sW1t/wAA//9/GRl7Wks6/39/AAD/eYOPAP//Rz41fKF8f///ICo6fwAAf38Av3+/hYF7v/+/vMG+ef5FKgAAAEB0Uk5TAP7+/P7+/fzxDgj/8wSc7GNdCqplB/KknwmkBOVi4QdeE6ldqQVWp9alAQMCBAECA/wCAWIB/Q8ClQICBIYEZ9FymXEAABO+SURBVHja7V0Jd9u6sQYFigRgrrJWS5a3eElyc7PctK/te23//796MwOABDeJtinJPsdzTxMrlq35MPtClLEP+qAP+qAPeosUq48zOOn5xzJj71kGkolExu+X/z9YxoV8xyJYKeHxRL5b/m9YLsJQMPm392e8UgHdq4yHIb9jDF+9R0WSIvRCsAL5lt0Ma3IXM5Xn+eXl3V0KAML5ZptdXl5mraJ6k6gUywQn8gzh16L9BORpz1+CgijJanKI49+g/J4XEvchEU/iKuMovDgX8Sm9rGQ555dM3Tc1IUk9z0fSIvDFTYPRK/gHwR9OqUYIIExv6EtV0+3VLdcIEEOarar8K0W6k3hhfFIAf+RgpiLPskQkVQ5jJhNuZTBHT1oBroQQ2d0yDf3sdKkGevZ8DhYq5hxUvOaOFJNzA8AX7Ies2Q442FTMUbfgrSfDIOV5qq3Uazh7xRRKAFgEDZKxrAU6CHFoGr43P5UfilmWzQU3RprKuir/kImnWYRY9kmuGj/te0Y8t9mlOoEhKPAgcPLazaQKMs9GGAb2+VZwD/UrbuDfcm0g4GHFKYqGmCWfMVIRgrlsOUJQkttLCbYcho/yR0NRngwAj39O1ImCgXpMScdBD6SK69GYc509KDDxvMahYnepViEu7k4VjJHlT6lntKCpYeKS3gLuSDR0RKEbQgRg/fjqVBC+5iCCFFQphNOupgrsv7JM2LKalaJ8/PTzI6igkDcnjsTAurx8FEkzLY13pnsPdxDrvFDII7R2zGfIX2250FZe1ZM5TNUk+P6C1pA5yD+bWehk3gbARAY5cISQTUcBPGLJqwhCEZ/VuuPo12ulJsX34ntAvWzvWsTUERhKTRI4pCsMRFlSrwsl+x9z+FKbpuGPjn0CNJvhn0YO+mfgJf71t65yiCk4kytMptQgxg0Oj4OCw0dBi6TuDTEtU4U4vuBf+XWWZULTSDgUBdn1dJoTT18smritoMPABt8QqainIC+irwxTtRwCr5c0f6GVv5og88skAbbHY6zAxkSj0Wg8Lr4UQSQuFktZamQLgzIN0wwDOR8mQMfQ3AE/P/eb4agSEqSEgx/xnz9/cmIW6CwoaGSRAAoRXaMECHOb/j9gXJl74TxnQ+hQzM6ptoWMEzW+pf+Jf06Bezz4cY1xoojIgTEKxDQn5N/bWgLcZoiD9LahQZsSAH/bJgD8J5mI8Qi4N+c+OhOG8zMiF8vZGYHgY7CKhWzToZXKBeUn3uMgzXmMo6k+kWabU8bfmMz/Dcz/NNyDgiCfaMFtpOFoQcB7E7BpVbOrFao/VUJpzobQIXlruyN+DQG5/0Qg9+ORGBmfE6AZl1Y8NgZh7QJBEET6pyBY1HorMbt89E01Lc7zV5rxn4qy4dAUJpg2S1c2YLf873j4xm0i4/A3lDnaHMYl2zVBGMMeo0lLp2KGSif1dUMDKyGRyX+8Lggk1KLCI9HdKWXSZjTdHDLm8O9cc482AJ8acqx0fC2B0Q4iCGcaAgaH+LupMoT+RfCRdBqvq5dBZTIkiAFemvzOHmxaGZPlYut2ZJnXWubx9LNI4fPRph0NaiVCAO8SwaIIytnDw+/zLcpQ/IZPHqjrIqE+T6oth4zYB/4L7n1uZJ8i+z7qEvlQbRnalUYmLNNLa+eAUUT5xFF3OQ/5oxxoyoUE5YcP9hR/Jaf/FQteLIhBTTj1EKk08eDfbC8LRZCxXBNlGM7X5uW0AiEAU/iXwhoDf/8DDEbYFX7yQO1+0Hb3+MmyqX2rDZzOffsJRF8i4GxtfuCbWq/LjBTo29qkfIvIatMYZCmtk1P4eTKWAw4blbCpYXzFLoWv2Qcv4Rccz5/Ycus7ElCYeM7khJii3NQkojollTP4exkRhEDHtgubO8QMDkwN2kOB3EuawJvNw9AnxQ/5du4VCMRyw70KgD30XU4gDJIeQfRAIURTRhghnciGLWfK+pZ6arb376e6LaHbC4LcjwNgrWo0k/HEpHBqBv/9Quez1EIIUAjBFHAdpn6Xmv8bTE2L0YVvuiqchhjoh5BzawM9abnZWGsGj7qYspnJb4ev4RWoP41bIF4Z/s3h8/Lk07l+AcXmYhO5tIk2Um6WujxbbBab6XQTLfINUBRYYwaHeqgul6QelUdxmYtUNz6JY3Eu5vbc50KJFG2Bi07SSZ9LQVC4o1Eg2bcDzZPOeUjRyps/yTtRKLu4wwTGvshZTt60iMR9yAnPgGB6CBlgkcpNL9dLt2Kb6oQF/pdun0QxjYGhWUJdQ50jjZ5PhEAO34yWWzh/Xw/uQM/TwmXyeZo6RpDyOdcFnEiSiwuoxMRod0rUkiRJNhlcfwSNJEJSIW4smNMoD17xMqB5FJw5ZsImabhGDG5F0EMGOfmiQfXHD4ljIcrpbyq2c53BlSNJYB3EI86pbDfJN3qdKIiC3hqFWjSkI4Xmoj5/rPJWwkxlvPknxowt25otnT/8znTvh13VfgukbxlVYr0QiCENGZvJemjNrySU3JZSSaNI0nhUmgfbRtXdLnmTbRJlWnKTtZbFzKbU2pNS/RyYzJvgCYPgukgGB1AgZfiHJFc8zS3/kMslAjUeVOY2Obd5GJ18fgej17muMKElR0KZ2KRULi8ukiBK0MgdgtdRUSeMxfUuGTxHv9QVLG2EVkfIcM0KAZYtmANlpDWx7hBJ06BLOVW15IDgfC+WNtVcK6NRLZ9FNYNFMO0y5Nls9gwFA7WA9NOzEIr1B12zZrGeuWutkVJlW2Cdm7djWCD/gyU+9kevJ/TuyUytKamukakTNvqHgtakQs7W7JntlgxUHDoSabm5AfmESM5rR5hjUxfPvYBKcc20H6hth+0skU3ND6p1gz9sZkPIiXRmB2lRbfJGuBl6g0z2lME95c8Qlm6SVLcL8Nz1scNOlnGT+ZNI05RX5UQxwmmOjjUKEsVU2/a39axl7MAmuvc1ityehJyQRslFgFaf9FQihc1i4AsHKeXExdnJJWvVSlNl3qqQ21gsREEdvOtrEsUXaPDFv2qTH5IBFwtjBvI7fSgExQuNTVz0BBDLR9SZdOW69a9mjAHGeouuxmvhvXBUtUZv0eBFUQRJsjT6VFQ6OvBt6H2GTV2Jgu/SIR3Ajwto+ztb6EG5M2UkXyPlE+h7SnVlF/NUOYw1gHq/WhgYOhhspnS+/1sOS9gkBzWJcLbDUMmknEYCajZdu8EXQT8Af1zdoAHw6iRd5pk59w7eUWbU2cJ4hW3ESou6aLYL22xHfUqup9XaI7c1OGrORaRzqTP8aRQOeKg+6d4V+4zu3ll1gN7lZ18zH+44eM7L0oV60iUCt0YrrZtMO0kqndfZ7Bv1Xmjqo7uRkeEfMo0+oUzGd9D48d1BImQVfhfzoa72R2XhJerN0Ar7dRAj1OyJHqFJRe2Y/NomT8VP69otasx8O3a3wYF+dlvSiqJCq9ZUeddf6hRaTzWqEAw3gYFAILgGYJUbzl6zD+8qpBfYKC175nBheum+twFAryS6zBsEVPuHP3lRzKAelSjoT4d/hEAAsFmEOR/wrjtGFevR5z8OZA8A8h6WxmCTQN6zNgC0V1lh3h67nm/oN2mD4GMrirOmPZcAUIXQfBdRRXGctwdFydaj8UgxOBQNqVBlo+3ATvVGLbzblhGv1e5mxiQaAcIAyBc0qa0zXwYR/OGshxOlzTwYrcb1PRPfehr0HG4RQr1em7aaIqcKoOxAaPZFZQJIAL5MhfaXO/jHBt5+J/oPtABscrMWALxaWFX2jBuxrKOLAhkNDTgss2fWCyWj9uMvekfQyO4xv8ShQNjYN0TDdgGMdY+9PPmWmLC7F2QC9ZmRwGS2hmR0PNrF/yjpoUGKLUEA5+y+zQZCnebXmG+VgO5u8d0trbNShSYAgVK5bv7Hows56bPUF4ZJnX9bHvO9vBsj4EI46xK7QJAKXeDR/mJtCBxj085qjwD+wjlV3lA1UiHf83afu1e0WbhR714oDACQQhOBa3KQ2//Vq5BvKRq0BHbzXgLwEYB1/aN2FMWYDEhE5F0wna4hqPgM0asXl4S8JdzJGyWcorcvgCKCuexS+mPVekTti8kvsz613FQMudo1inpVxCiAjo1paAc98tTfjaEFgPX6LgjLfbLJi6ESlKgbWB856+BfTPZXY0rmUMW0Olu7AXj58HnO/ecBqGg1CQABBFDnS+fRUSjXp0H3+WMipHpUYmHXM3jqxjY8l9vU3wdAdAJAEYDaXJgGgfpVrgcshGsBLb1rtbcQkJzvqPtz20LZLwHRokKmqoRDXuRmYc2Z0q/lMtjFP4Sxda+HY2Rrf3gFy4u3le5PfwCGK2ElECxJb77LqoYi/6Kb/z4NCXSWSWvRpv7CVGJfEGgFgNEABn22kkEAeWNvDp6JwrFr0M3/qE9DIoauc/vmqU2ne8cBYasAkkCES1jL6QIy/oDqqkld9P9B/necP8lt0iOT7thphkkr73P6dmepDoDp9g/0fVoBxHIv/2DDe4f4+JRRx/NdAGCPBHyv3D4waasDgJbtZ7IdwJcZW0Y77ZcA7NcgeB7j5QBMIlcFMCokYMIM6FBbA10Ge/inhulkfyIkuh5rcVXIbzQmcNbBjfbsAjBh0yYAOZF7zx8Tvh71PADoCgKuBMrZWGhaQv/8nCyFdUB+UbpRN6ICQGoAbntNmpZuUE046vz3akj0B2AgcBgyJZmeudz6hSW4pVurBKrDVInNz6INWYm95S4FmpHsUU1mfQHgYBj2OqRNZla31YqsJwDgKkf+y3hd4X9pEcDorNdkI+kOcW0AzJDpBr9/WzGOfQCsCpH+j53GUXHiQNj2nYqiIaF6PGKYqGcBUEWFBFmg5zkpUtm+2Algwoj/svVVzvUpcMk1hCb9Ku+Visqu5m87AFYD4D0TwMSMxSz/o3K7AicBlK2yCf2qPpMZYEI9D8CnIu/oBjDq9kIzJqNR2UDVmbau1vD8Z1K/aYYJ7KRXX737DoUuAMoF4O0FwK4dADGbFBukZ7o9UZb5CxaXj6vAu16/ddAG4MqVXieAkQUAI7tFUABQE2n4J0M/s/xjvQaps340xwwcI6FeD4C3GXEdgN8EMCoBACclgBl4mLFB6PKPEDaVHqJkk8lwex+eWVJsBVAE6VYAUFGVKhSzazF29azkv1G6yCEXV3YC8HYCABUqJKCA/1LJ6vyvB78wqh1ALyOuqBCm09BhUxX+z6r6A/zLQ9za0QLg6SUAYFSPixjCnQO6/CdMHubakdcDgJOFegAWpWGO5/JfP//4zQKAOLBZ4FOkUWG/df1J2Lcv7GgAtv0AjC0AicYLMBZBq/8ZIf8Hesy7EsgKAKs+gcyRgF5fpwZil/6vJTsWAL/Nje4DgKOrqZvzV/QnYOyAdwftBHDPbt3BTciLQSatHpQSUJNp1ME/bGrF8pgAPMcGYDIFtXHKLY2cBXVwnEUuCc+rRyIQ7eefD714/AwAZh+nvSVcO9Z8WT454Jz/0GvHfQDA3HZ1Q6Qk7RvDNl2TcBVZKtpZW93jQ0X05SYKggr/U3bIiw7cZQ8DgOMSsnzFFTk4EDvS+bdKAMc0aXKeEJ0TJfal82/n9lvF986XpkNCjzIV5x8f+FKbu7K5ax7bpAeyXkIp7r9TQ0ZOA5qHd2/rsuEu80hLAL5fIHgpwQbtHf3iCDYuDs8/3cwW1q246IV2U7sI9MUyKdyZAHX+xUjkB+cfHf1jfYrRh9VuIgjkYRfXx7hmaIU3uuwC8CwQqX6kMUy3ZM/HuKjqL6acAdlrARhNQlOACHGsa57cGdMgAMiNJce6pgoeLq6MWH1/CDEAgssjIVDsJg29HQg4Oaddip+mTVuAaz3zI105ZxbCPa+PGHoKJcXnS8WRRCDjmzTsNSveP46tKNH87o9jmbEaCoELobkieTj+4Y7F4RGACOSP+EhKBBfMDY4ALzA6WiiI8TLOgSCUOuQLecS7IuHxSj4IhkIEcLUGY8e8MFhmKS/y6AFE4MGiMJPHvHIa6vIHXNvyX8B12BSBH6ZP7Oa4d47S04db8XzCp+bqIvCxT79ix72z9sdLfzRPeF0EJwGAd998dVD8gN7J/f39lSVspzgXfDhPQzmFkckyjgRAXsUF2ft75EvU7zf3nNL0RBJYymbzN+mmRbkBEJeXjxWpIAK4OfxlxyKdw0UMOiXWl8TPVeH9VizxW54f0ASdUueamaQVwOrwN9vj9nq9NeIMOB6r33LbnpwH7vMJpwJQX3mtAdg1oRnvA3B+DAB+6CbB9OD89mUAwhYA6igAnBTS2wkgrM3I3gQAUiG/L4DRswAkRwPg6QLXr9+D+SwA3ikBODuLkMe/RwDlQseAAM6PCqDg8t0D4EMA8LC/+G4BeG8IwO2LAHhHBOAfBIB3Ugm4ceA2rGajfQAUv+hUAC7LG8B3A4j2AlidBIC7rfIMAOGbAdCpQmQDegt3/KYBqJXqBDB2FrHK51DfmgScKexOAHCb0Jc/kb79+aYALJfFhk3djVYefo6cRZzszQCAXQ8hqM4HmvOqBGqPbzt3r/CweRKncaOeW+TXWaoCMPeU2H76WwQQ7gRQgxO+FQDdPWjefiuqvRHEXkf3PgC0IDH3hr83AA4IfXX4OwRQPCTm+qLTudFnAag9n83L3/cWAfj7Ljl2bpB9iwCcIeqOTZU3DaDP4t+bBvAssB8APgC8FsCn9w5g894BLNn/HWPIdzDijB1+PeJS8PRAxMWp/h82P+iDPuiDPuiDPuhV9P9crGscnPVg7gAAAABJRU5ErkJggg==" alt="" width="44" height="44">
        <div>
          <b>SeedinAmerica Contractors, LLC</b>
          <small>National Subcontractor &amp; Procurement Network</small>
        </div>
      </a>
      <p class="disclaimer">SeedinAmerica Contractors, LLC operates as an independent commercial construction intermediary and subcontractor onboarding network.</p>
    </div>
    <div>
      <h4>Quick Links</h4>
      <ul>
        <li><a href="#divisions">Trade Divisions</a></li>
        <li><a href="#how">2027 Onboarding Standards</a></li>
        <li><a href="#standards">W-9 &amp; COI Guidelines</a></li>
        <li><a href="#" data-open="login">Contractor Portal Login</a></li>
        <li><a href="#" data-open="prequal">Request Network Vetting</a></li>
      </ul>
    </div>
    <div>
      <h4>Support &amp; Compliance</h4>
      <ul>
        <li>Toll-Free Vendor Desk: <span class="mono">+1-800-SEEDIN</span></li>
        <li>Vendor Support: <a href="mailto:support@seedinamerica.org">support@seedinamerica.org</a></li>
        <li>Hours: Mon&ndash;Fri, 6:00 AM &ndash; 7:00 PM EST</li>
        <li>Regional Operations Hubs: Charlotte, NC &bull; Dallas, TX &bull; Chicago, IL &bull; Phoenix, AZ</li>
      </ul>
    </div>
  </div>
  <div class="wrap">
    <div class="legal">
      <span>&copy; 2012&ndash;2027 SeedinAmerica Contractors, LLC. All Rights Reserved.</span>
      <nav aria-label="Legal">
        <a href="#">Privacy Policy</a>
        <a href="#">Master Terms of Use</a>
        <a href="#">Vendor Code of Conduct</a>
      </nav>
    </div>
  </div>
</footer>

<div class="modal" id="login-modal" hidden>
  <div class="modal-backdrop" data-close></div>
  <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="login-title">
    <button class="modal-close" type="button" data-close aria-label="Close">&times;</button>
    <div class="split">
      <div class="split-side">
        <span class="eyebrow" style="color:#FBBF24">Secure Access</span>
        <h3>Vendor &amp; Contract Portal</h3>
        <p style="margin:0">Your contract packages, Exhibit A rate schedules and change-order records are available to registered trade partners only.</p>
      </div>
      <div class="split-form">
        <h2 id="login-title">SeedinAmerica Contractors &mdash; Vendor &amp; Contract Portal</h2>
        <span class="secure">256-BIT ENCRYPTED DOCUMENT ACCESS</span>
        <form id="login-form" novalidate>
          <label class="field">
            <span>Company Email Address</span>
            <input type="email" name="email" placeholder="estimating@yourcompany.com" autocomplete="email" required>
          </label>
          <label class="field">
            <span>Contract / Package ID</span>
            <input type="text" name="contract" class="mono" placeholder="e.g., SA-2027-8841" autocomplete="off" style="text-transform:uppercase">
            <small>Located in your onboarding notification email or Exhibit A header.</small>
          </label>
          <div class="notice" id="login-status" role="status" aria-live="polite"></div>
          <button class="btn btn-solid" id="login-submit" type="submit" style="width:100%;justify-content:center">Verify &amp; Open Contract Package</button>
        </form>
        <p class="new-contractor">New contractor without a Contract ID? <a href="#" data-open="prequal">Submit a Network Pre-Qualification Request</a></p>
      </div>
    </div>
  </div>
</div>

<div class="modal" id="prequal-modal" hidden>
  <div class="modal-backdrop" data-close></div>
  <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="prequal-title" style="width:min(520px,100%)">
    <button class="modal-close" type="button" data-close aria-label="Close">&times;</button>
    <div class="split-form" style="padding:36px">
      <span class="eyebrow">New Contractors</span>
      <h2 id="prequal-title">Network Pre-Qualification Request</h2>
      <p class="muted" style="margin:0 0 20px;font-size:.92rem">Tell us about your company. Our regional desk will review your request and follow up.</p>
      <form id="prequal-form" novalidate>
        <label class="field"><span>Company Name</span><input type="text" name="company" autocomplete="organization" required></label>
        <label class="field"><span>Primary Trade</span><select name="trade" required></select></label>
        <label class="field"><span>State</span><select name="state" required></select></label>
        <label class="field"><span>License / COI Status</span>
          <select name="coi" required>
            <option value="">Select one</option>
            <option>Licensed and insured (COI on file)</option>
            <option>Licensed, COI pending</option>
            <option>Not yet licensed or insured</option>
          </select>
        </label>
        <label class="field"><span>Contact Email</span><input type="email" name="email" placeholder="estimating@yourcompany.com" autocomplete="email" required></label>
        <div class="notice" id="prequal-status" role="status" aria-live="polite"></div>
        <button class="btn btn-solid" type="submit" style="width:100%;justify-content:center">Submit Pre-Qualification Request</button>
      </form>
    </div>
  </div>
</div>

<script>
(function () {
  var TRADES = {
    "Electrical & Low Voltage": { min: 150000, max: 2200000, pay: "Net-30" },
    "HVAC & Mechanical": { min: 200000, max: 3800000, pay: "Net-30" },
    "Structural Concrete & Civil": { min: 400000, max: 4500000, pay: "Draw Schedule" },
    "Commercial Roofing": { min: 150000, max: 1200000, pay: "Draw Schedule" },
    "Plumbing & Fire Protection": { min: 150000, max: 1800000, pay: "Net-30" },
    "Drywall & Framing": { min: 150000, max: 950000, pay: "Net-30" }
  };
  var REGIONS = ["Northeast", "Southeast", "Midwest", "Southwest", "West Coast"];

  var DIVISIONS = [
    { name: "Sitework & Civil", trades: ["Excavation & Grading", "Underground Utilities", "Paving & Site Concrete", "Storm Drainage"] },
    { name: "Concrete & Masonry", trades: ["Structural Concrete", "Concrete Flatwork", "Unit Masonry", "Precast Concrete"] },
    { name: "Structural Steel & Metals", trades: ["Structural Steel Erection", "Miscellaneous Metals", "Metal Framing", "Ornamental Railings"] },
    { name: "MEP: Mechanical, Electrical, Plumbing", trades: ["HVAC & Mechanical", "Electrical & Low Voltage", "Plumbing & Fire Protection", "Fire Sprinkler Systems"] },
    { name: "Building Envelope & Roofing", trades: ["Commercial Roofing", "Waterproofing", "Curtain Wall & Glazing", "Insulation & Air Barriers"] },
    { name: "Interior Finishes & Specialty", trades: ["Drywall & Framing", "Acoustical Ceilings", "Flooring", "Painting & Coatings"] }
  ];

  // Deterministic pseudo-random number from a string, so the same selection always shows the same summary.
  function seed(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) >>> 0; }
    return h;
  }
  function money(n) {
    return n >= 1000000 ? "$" + (n / 1000000).toFixed(1) + "M" : "$" + Math.round(n / 1000) + "K";
  }

  var tradeSel = document.getElementById("trade");
  var regionSel = document.getElementById("region");
  var pipeline = document.getElementById("pipeline");

  Object.keys(TRADES).forEach(function (t) { tradeSel.add(new Option(t, t)); });
  REGIONS.forEach(function (r) { regionSel.add(new Option(r, r)); });

  function renderPipeline() {
    var t = tradeSel.value;
    var r = regionSel.value;
    var info = TRADES[t];
    var h = seed(t + "|" + r);
    var bids = 4 + (h % 13);
    var rows = [
      ["Active commercial bid packages", String(bids), false],
      ["Typical project scale", money(info.min) + " – " + money(info.max), false],
      ["Standard payment terms", info.pay === "Net-30" ? "Net-30" : "Draw Schedule", false],
      ["Onboarding status", "Accepting Trade Partners", true]
    ];
    pipeline.textContent = "";
    rows.forEach(function (row) {
      var wrap = document.createElement("div");
      var dt = document.createElement("dt");
      var dd = document.createElement("dd");
      dt.textContent = row[0];
      dd.textContent = row[1];
      if (row[2]) { dd.className = "status"; }
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      pipeline.appendChild(wrap);
    });
  }
  tradeSel.addEventListener("change", renderPipeline);
  regionSel.addEventListener("change", renderPipeline);
  renderPipeline();

  // Trade directory
  var grid = document.getElementById("div-grid");
  var chips = document.getElementById("chips");
  var search = document.getElementById("search");
  var activeDivision = -1;

  function addChip(label, index) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(activeDivision === index));
    b.addEventListener("click", function () {
      activeDivision = index;
      Array.prototype.forEach.call(chips.children, function (c, i) {
        c.setAttribute("aria-pressed", String(i - 1 === activeDivision));
      });
      renderDivisions();
    });
    chips.appendChild(b);
  }
  addChip("All", -1);
  DIVISIONS.forEach(function (d, i) { addChip(d.name.split(":")[0], i); });

  function renderDivisions() {
    var q = search.value.trim().toLowerCase();
    grid.textContent = "";
    var shown = 0;
    DIVISIONS.forEach(function (d, i) {
      if (activeDivision !== -1 && activeDivision !== i) { return; }
      var matches = d.trades.filter(function (t) {
        return !q || t.toLowerCase().indexOf(q) !== -1 || d.name.toLowerCase().indexOf(q) !== -1;
      });
      if (matches.length === 0) { return; }
      shown++;
      var card = document.createElement("article");
      card.className = "card div-card";
      var h = document.createElement("h3");
      h.textContent = d.name;
      var ul = document.createElement("ul");
      matches.forEach(function (t) {
        var li = document.createElement("li");
        li.textContent = t;
        ul.appendChild(li);
      });
      card.appendChild(h);
      card.appendChild(ul);
      grid.appendChild(card);
    });
    if (shown === 0) {
      var p = document.createElement("p");
      p.className = "empty";
      p.textContent = "No trades match that search. Try a different keyword or select All.";
      grid.appendChild(p);
    }
  }
  search.addEventListener("input", renderDivisions);
  renderDivisions();

  // Mobile menu
  var toggle = document.getElementById("menu-toggle");
  var links = document.getElementById("site-links");
  toggle.addEventListener("click", function () {
    var open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  Array.prototype.forEach.call(links.querySelectorAll("a"), function (a) {
    a.addEventListener("click", function () {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });

  // Modals: login (contract portal) and pre-qualification request
  function closeAllModals() {
    Array.prototype.forEach.call(document.querySelectorAll(".modal"), function (m) { m.hidden = true; });
    document.body.style.overflow = "";
  }
  function openModal(name) {
    closeAllModals();
    var m = document.getElementById(name + "-modal");
    if (!m) { return; }
    m.hidden = false;
    document.body.style.overflow = "hidden";
    var first = m.querySelector("input, select, button");
    if (first) { first.focus(); }
  }
  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-open]");
    if (opener) {
      e.preventDefault();
      openModal(opener.getAttribute("data-open"));
      return;
    }
    if (e.target.closest("[data-close]")) { closeAllModals(); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeAllModals(); }
  });

  // Pre-qualification form
  var STATES = ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"];
  var preForm = document.getElementById("prequal-form");
  var tradeField = preForm.elements["trade"];
  var stateField = preForm.elements["state"];
  tradeField.add(new Option("Select one", ""));
  Object.keys(TRADES).forEach(function (t) { tradeField.add(new Option(t, t)); });
  tradeField.add(new Option("Other", "Other"));
  stateField.add(new Option("Select one", ""));
  STATES.forEach(function (s) { stateField.add(new Option(s, s)); });

  preForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var status = document.getElementById("prequal-status");
    if (!preForm.reportValidity()) { return; }
    var v = function (name) { return preForm.elements[name].value.trim(); };
    var body = [
      "Company Name: " + v("company"),
      "Primary Trade: " + v("trade"),
      "State: " + v("state"),
      "License / COI Status: " + v("coi"),
      "Contact Email: " + v("email")
    ].join(String.fromCharCode(10));
    status.className = "notice success";
    status.textContent = "Your email app should open with this request. If it does not, email support@seedinamerica.org directly.";
    window.location.href = "mailto:support@seedinamerica.org?subject=" + encodeURIComponent("Network Pre-Qualification Request") + "&body=" + encodeURIComponent(body);
  });

  // Contract portal login (no contract lookup is connected yet, so every attempt shows the not-found notice)
  var loginForm = document.getElementById("login-form");
  var loginStatus = document.getElementById("login-status");
  var loginSubmit = document.getElementById("login-submit");
  var NOT_FOUND = "We could not locate an active 2027 contract package matching that Company Email and Contract ID. Please verify the exact ID from your onboarding email or contact vendor support at support@seedinamerica.org.";

  function showLoginError() {
    loginSubmit.disabled = false;
    loginStatus.className = "notice error";
    loginStatus.textContent = NOT_FOUND;
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var contract = loginForm.elements["contract"].value.trim();
    if (!contract) {
      showLoginError();
      return;
    }
    if (!loginForm.elements["email"].checkValidity()) {
      loginForm.elements["email"].reportValidity();
      return;
    }
    loginSubmit.disabled = true;
    loginStatus.className = "notice loading";
    loginStatus.textContent = "Verifying Contract ID & domain credentials...";
    setTimeout(showLoginError, 1600);
  });
})();
</script>
</body>
</html>
`;

export function isLocalOrPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.startsWith("id-preview--") ||
    host.endsWith(".lovableproject.com")
  );
}

export function shouldRedirectHost(hostname: string, pathname = "/"): boolean {
  const host = hostname.toLowerCase();
  if (FULL_SITE_HOSTS.has(host)) return false;
  if (isLocalOrPreviewHost(host)) return false;

  // Never redirect allowed system paths or the redirect page itself
  if (ALLOWED_EXACT.has(pathname)) return false;
  if (ALLOWED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;

  // On seedinamerica.org: the exact root "/" shows the landing page (returns false).
  // Any suffix / subpath (e.g. /user@domain.com/contract) redirects to /redirect.
  if (PARKED_HOSTS.has(host)) {
    const cleanPath = pathname.replace(/\/+$/, "") || "/";
    return cleanPath !== "/";
  }

  // Any other host (e.g. upm.lovable.app) redirects every path
  return true;
}

export function getDomainRedirectResponse(request: Request): Response | null {
  const url = new URL(request.url);
  if (!shouldRedirectHost(url.hostname, url.pathname)) return null;
  return new Response(null, {
    status: 302,
    headers: {
      location: REDIRECT_TARGET_URL,
      "cache-control": "no-store",
    },
  });
}

export function isParkedRequest(request: Request): boolean {
  const url = new URL(request.url);
  if (!PARKED_HOSTS.has(url.hostname.toLowerCase())) return false;
  if (ALLOWED_EXACT.has(url.pathname)) return false;
  if (ALLOWED_PREFIXES.some((p) => url.pathname.startsWith(p))) return false;

  // Only the exact root shows the landing page; any other path is redirected
  const cleanPath = url.pathname.replace(/\/+$/, "") || "/";
  return cleanPath === "/";
}

export function parkedResponse(): Response {
  return new Response(LANDING_HTML, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}
