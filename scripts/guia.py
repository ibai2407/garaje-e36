"""Genera la guía imprimible con los datos de la app y la tarifa de ejemplo."""
from pathlib import Path
from base64 import b64encode
from html import escape as h
import json, subprocess, fitz, shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
shared = root / 'ejemplos'
pdf = root / 'dist' / 'Guia-averias-E36.pdf'
pdf.parent.mkdir(exist_ok=True)
data = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {faults,groupNames,levels,risks,estimate} from './js/fault-guide.js'
import {DEFAULT_RATE as rate} from './js/storage.js'
console.log(JSON.stringify({faults:faults.map(f=>({...f,cost:estimate(f,rate)})), groupNames,levels,risks,rate}))
"""],cwd=root))
rate = data['rate']
faults = data['faults']
groups = {g:[(n,f) for n,f in enumerate(faults,3) if f['group']==g] for g in data['groupNames']}
groups = {g:v for g,v in groups.items() if v}
assert sum(map(len,groups.values())) == len(faults)
total = len(faults)+2


def inline(p): return b64encode(p.read_bytes()).decode('ascii')
def price(a,unit='€'):
    low, high = map(lambda n: f'{n:g}'.replace('.',','),a)
    return (low if low==high else f'{low}–{high}')+'\xa0'+unit
def head(section):
    return f'<header><a class="brand" href="#portada"><i></i>GARAJE E36</a><span>{section}</span></header>'
def foot(n):
    back = '<a href="#indice">Volver al índice</a>' if n>2 else ('<a href="#portada">Volver a la portada</a>' if n==2 else '<a href="#indice">Ver índice completo</a>')
    return f'<footer><span>316i &nbsp; / &nbsp; E36 Compact &nbsp; / &nbsp; M43B16 &nbsp; / &nbsp; 1997</span>{back}<b>{n:02d} &nbsp; / &nbsp; {total:02d}</b></footer>'
css = """
@page {size:A4;margin:0}
* {box-sizing:border-box;margin:0;padding:0}
:root {--teal:#026961;--navy:#152938;--line:#cbd8db;--grey:#4c616d}
html {font-family:Inter,sans-serif;color:var(--navy);font-size:10pt;line-height:1.41; -webkit-print-color-adjust:exact;font-variant-numeric:tabular-nums}
a {color:inherit;text-decoration:none}
.page {position:relative;width:210mm;height:296.8mm;padding:12mm 15mm;break-after:page}
.page:last-child {break-after:auto}
header,footer,.brand,.directory a,.row,.eyeline {display:flex;align-items:center;justify-content:space-between}
header {border-bottom:1pt solid var(--navy);padding-bottom:2.6mm;color:var(--grey);font-weight:680;letter-spacing:1.2pt;font-size:8pt;text-transform:uppercase}
.brand {font:700 15pt/1 Barlow;letter-spacing:.55pt;color:var(--navy)}
i {display:inline-block;width:25pt;height:11pt;background:linear-gradient(to right,#46afe2 0 29%, transparent 29% 35%,#1d4187 35% 64%,transparent 64% 70%,#df3448 70%);transform:skewX(-23deg);margin:0 7pt 0 2pt}
footer {position:absolute;bottom:10mm;left:15mm;right:15mm;border-top:1px solid var(--line);padding-top:3mm;color:var(--grey);font-size:8.4pt}
footer a {color:var(--teal);font-weight:700;margin-left:auto;margin-right:8mm}
footer b {color:var(--navy);font-weight:750}
h1,h2,.display {font:700 30pt/1.05 Barlow;letter-spacing:-.3pt}
h2 {font-size:17pt;letter-spacing:0}
.label {text-transform:uppercase;font-size:8.3pt;font-weight:745;letter-spacing:1pt;color:var(--teal)}
.cover h1 {font-size:47pt;margin:1mm 0 5mm}
.cover .topline {margin-top:7mm}
.car {width:100%;height:109mm;object-fit:cover;display:block}
.directory {display:grid;grid-template-columns:1fr 1fr;column-gap:9mm;margin:3.3mm 0 6mm}
.directory a {font-weight:660;border-bottom:1px solid var(--line);padding:3mm 0;font-size:11pt}
.directory b {color:var(--teal);font-weight:710;font-size:10pt}
.cover .notes {display:grid;grid-template-columns:1fr 1fr;gap:8mm;font-size:10.35pt;line-height:1.48}
.notes h2 {margin-bottom:2.3mm}
.notes p+p {margin-top:2mm}
.index h1 {margin:6mm 0 1.6mm;font-size:35pt}
.hint {color:var(--grey);font-size:10pt}
.columns {display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin:6mm 0}
.category {margin-bottom:5mm}
.category h2 {border-bottom:1.5px solid var(--teal);color:var(--teal);padding-bottom:2mm}
.row {padding:2.25mm 0;border-bottom:1px solid var(--line);font-size:9.6pt;gap:2mm;line-height:1.28}
.row b {align-self:flex-start;color:var(--teal)}
.legend {padding:4.2mm;border-left:3px solid var(--teal);background:#eff6f5;font-size:9.4pt}
.legend p+p {margin-top:1.8mm}
.index.dense .row {padding:1.7mm 0;font-size:9.3pt}
.index.tight .row {padding:1.3mm 0;font-size:9pt}
.sheet {--body:10.7pt;--scale:1;--space:4mm;--lineheight:1.41}
main {display:flow-root}
.sheet main {font-size:var(--body);line-height:var(--lineheight)}
.sheet h1 {font-size:calc(30pt * var(--scale));margin:.27em 0 .22em;line-height:1.04}
.eyeline {margin-top:var(--space)}
.eyeline .level {font-weight:650;font-size:9pt;color:var(--grey)}
.symptom {color:#364e5c;font-size:1.065em;font-weight:525;line-height:1.33}
.notice {display:grid;grid-template-columns:32mm 1fr;gap:2mm;align-items:start;margin-top:var(--space);border-left:3px solid var(--mark);background:var(--tint);padding:.68em .9em;font-size:.94em;line-height:1.37}
.stop {--mark:#a1262e;--tint:#fff0ee}
.soon {--mark:#854511;--tint:#fdf4e7}
.watch {--mark:var(--teal);--tint:#edf6f5}
.notice b {color:var(--mark);font-weight:760}
.cost {margin-top:var(--space);background:#edf5f5;display:grid;grid-template-columns:1fr 1fr;padding:.85em 0}
.cost div {padding:0 1.2em}
.cost div+div {border-left:1px solid #b5cdcc}
.cost strong {font:700 calc(23pt * var(--scale))/1.08 Barlow;margin:.11em 0;display:block}
.cost small,.scope {font-size:.875em;color:#3a525c;line-height:1.37;display:block}
.scope {margin-top:.7em}
.scope p+p {margin-top:.2em}
.scope b {color:var(--navy)}
.record {position:absolute;bottom:22mm;left:15mm;right:15mm;display:flex;align-items:baseline;color:var(--grey);font-weight:620;font-size:8.7pt;gap:2mm}
.record span {border-bottom:1px solid #9ab0b5;flex:1}
.record span:not(:last-child) {margin-right:5mm}
.block {margin-top:var(--space)}
.block h2 {font-size:calc(16.7pt * var(--scale));margin-bottom:.31em;color:var(--teal)}
ol {counter-reset:points;list-style:none}
li {counter-increment:points;position:relative;padding-left:2.1em}
li+li {margin-top:.36em}
li:before {content:counter(points,decimal-leading-zero);font-weight:735;color:var(--teal);font-size:.86em;position:absolute;top:.12em;left:0}
"""+f"""
@font-face {{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,{inline(root/'assets/inter.woff2')}) format('woff2')}}
@font-face {{font-family:Barlow;font-weight:700;src:url(data:font/woff2;base64,{inline(root/'assets/barlow.woff2')}) format('woff2')}}
"""
def group_link(g,items):
    first,last = items[0][0],items[-1][0]
    return f'<a href="#p{first}">{h(data["groupNames"][g])}<b>{first:02d}–{last:02d}</b></a>'
def category(g,items):
    rows=''.join(f'<a class="row" href="#p{n}"><span>{h(f["title"])}</span><b>{n:02d}</b></a>' for n,f in items)
    return f'<div class="category"><h2>{h(data["groupNames"][g])}</h2>{rows}</div>'
sections = [category(g,v) for g,v in groups.items()]
split = (len(sections)+1)//2
cover=f"""
<section id="portada" class="page cover">{head("BMW 316i &nbsp; / &nbsp; 1997")}<main>
<div class="label topline">E36 Compact &nbsp; · &nbsp; M43B16 &nbsp; / &nbsp; {len(faults)} fichas de reparación</div>
<h1>Guía de averías y costes</h1>
<img alt="Modelo 3D del E36 Compact verde" class="car" src="data:image/png;base64,{inline(shared/'Vista-E36-Compact.png')}">
<div class="directory">{''.join(group_link(g,v) for g,v in groups.items())}</div>
<div class="notes"><div><h2>Antes de intervenir</h2>
<p>Tomamos como referencia un BMW 316i Compact de 1997 con motor M43B16. Confirma la versión y los recambios por número de bastidor.</p>
<p>Los síntomas orientan. Confirma la causa con un diagnóstico profesional antes de comprar piezas. Sigue el manual de reparación para tu versión y acude al taller si te falta equipo o experiencia.</p></div>
<div><h2>Cómo se calculan los costes</h2>
<p>Estimaciones para España con IVA incluido. El taller suma la mano de obra a <b>{rate} €/h</b>. Puedes cambiar esa tarifa en la aplicación. Los importes se redondean a euros enteros.</p>
<p>El cálculo incluye los materiales y los servicios indicados en cada ficha. Quedan fuera las herramientas, los envíos, los imprevistos y el valor de tu tiempo.</p></div></div>
</main>{foot(1)}</section>
<section id="indice" class="page index">{head("Guía de averías")}<main>
<h1>Índice de reparaciones</h1><p class="hint">Pulsa el nombre de una avería para abrir su ficha. A la derecha aparece la página impresa.</p>
<div class="columns"><div>{''.join(sections[:split])}</div><div>{''.join(sections[split:])}</div></div>
<div class="legend"><p><b>Detente.</b> Busca un lugar seguro, apaga el motor y pide asistencia. Evita seguir circulando.</p>
<p><b>Revisar pronto.</b> Comprueba la causa cuanto antes. La advertencia de cada ficha indica cuándo parar.</p>
<p><b>Vigilar.</b> Programa la reparación y comprueba si el problema empeora.</p>
<p><b>Solo taller.</b> El primer importe cubre los materiales. El segundo es el total estimado en taller.</p></div>
</main>{foot(2)}</section>
"""
def seq(values):
    return '<ol>'+''.join(f'<li>{h(line)}</li>' for line in values)+'</ol>'
def sheet(n,f):
    risk,level = f['risk'], f['level']
    cost = f['cost']
    shop = cost['home'] is None
    extra = f' · Alineación {price(f["external"])}' if f.get('external') else ''
    labour = f'{price(f["hours"],"h")} × {rate} €/h · {price(cost["labour"])} de mano de obra'
    first = 'Materiales' if shop else 'En casa'
    note = 'Reparación reservada al taller' if shop else 'Materiales y servicios indicados'
    group = h(data['groupNames'][f['group']])
    return f"""
<section class="page sheet {risk}" id="p{n}">{head("Guía de averías &nbsp; / &nbsp; "+group)}<main>
<div class="eyeline"><div class="label">Ficha {n-2:02d} &nbsp; / &nbsp; {group}</div><div class="level">Dificultad · {h(data["levels"][level])}</div></div>
<h1>{h(f["title"])}</h1>
<div class="symptom">{h(f["symptom"])}</div>
<div class="notice"><b>{h(data["risks"][risk])}</b><span>{h(f["warning"])}</span></div>
<div class="cost">
<div><span class="label">{first}</span><strong>{price(f["parts"] if shop else cost["home"])}</strong><small>{note}</small></div>
<div><span class="label">Total en taller</span><strong>{price(cost["workshop"])}</strong><small>{labour}</small></div>
</div>
<div class="scope"><p><b>Materiales {price(f["parts"])}{extra}.</b> {h(f["materials"])}</p><p><b>Herramientas.</b> {h(f["tools"].rstrip("."))}.</p></div>
<div class="block"><h2>Posibles causas</h2><p>{h(f["cause"])}</p></div>
<div class="block"><h2>Qué comprobar</h2>{seq(f['checks'])}</div>
<div class="block"><h2>{'Cómo lo repara el taller' if shop else 'Cómo repararlo'}</h2>{seq(f['steps'])}</div>
</main><div class="record">Fecha de reparación<span></span>Kilometraje<span></span>Coste real<span></span>€</div>{foot(n)}</section>
"""
html='<!doctype html><html lang="es"><meta charset="utf-8"><title>Guía de averías del BMW E36 Compact</title><style>'+css+'</style><body>'+cover+''.join(sheet(n,f) for n,f in enumerate(faults,3))+'</body></html>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),)
    page=browser.new_page()
    page.emulate_media(media='print')
    page.set_content(html)
    page.evaluate('document.fonts.ready')
    reports = page.evaluate("""() => [...document.querySelectorAll('.page')].map((s,i)=>{
      const free=()=>s.querySelector('.record, footer').getBoundingClientRect().top-s.querySelector('main').getBoundingClientRect().bottom;
      if(s.classList.contains('index')){
        if (free()<14) s.classList.add('dense');
        if (free()<14) s.classList.add('tight');
      }
      if(s.classList.contains('sheet')){
        for(let v=0;v<=20;v++){
          s.style.setProperty('--body',(11.1-v*.09)+'pt');
          s.style.setProperty('--space',(5.8-v*.17)+'mm');
          s.style.setProperty('--scale',1.06-v*.012);
          s.style.setProperty('--lineheight',1.435-v*.008);
          if(free()>25) break;
        }
      }
      return [i+1,Math.round(free()),getComputedStyle(s.querySelector('main')).fontSize];
    })""")

    assert min(r[1] for r in reports)>=11,'Overflow'
    raw=page.pdf(print_background=True,prefer_css_page_size=True,tagged=True)
    browser.close()
doc=fitz.open(stream=raw,filetype='pdf')
assert len(doc)==total,(len(doc),total)
toc=[[1,'Guía de averías y costes',1],[1,'Índice de reparaciones',2]]
for g,items in groups.items():
    toc.append([1,data['groupNames'][g],items[0][0]])
    for n,f in items: toc.append([2,f['title'],n])
doc.set_toc(toc)
doc.set_metadata({'title':'Guía de averías y costes · BMW 316i E36 Compact','author':'Garaje E36','subject':'Reparaciones y costes orientativos en España · M43B16 · 1997'})
for i,p in enumerate(doc):
    txt=p.get_text()
    
    if i>=2:
        f=faults[i-2]
        tidy=lambda t: ''.join(t.split())
        assert all(tidy(t) in tidy(txt) for t in (f['title'],f['steps'][-1],f['warning'],price(f['cost']['workshop']))),i+1
doc.save(pdf,garbage=4,deflate=True)
saved=fitz.open(pdf)
assert {item['page'] for item in saved[1].get_links()} >= set(range(2,total))
assert all(1 in {item['page'] for item in page.get_links()} for page in list(saved)[2:])
print('Enlaces de las fichas y vuelta al índice verificados.')
print(pdf, pdf.stat().st_size)
