"""Prueba las fichas del 316i con Playwright desde HTTP o desde un archivo local."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

standalone = len(sys.argv) == 1
base = 'http://localhost/Garaje-E36.html' if standalone else sys.argv[1]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=['--disable-webgl'])
    page = browser.new_page(viewport={"width":360, "height":800})
    page.set_default_timeout(12000)
    page.on('pageerror', lambda e: errors.append(str(e)))

    def action(name, ident="", prefix=""):
        sel = prefix + f'[data-act="{name}"]'
        if ident:
            sel += f'[data-id="{ident}"]'
        page.locator(sel).first.click()

    def tab(name):
        page.locator(f'[data-tab="{name}"]').click()

    def car():
        state = page.evaluate('JSON.parse(localStorage.getItem("garaje-e36-v1"))')
        return next(v for v in state['vehicles'] if v['id'] == state['activeId'])

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        assert page.evaluate("!document.querySelector('dialog').open || document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")

    def submit():
        page.locator('#editor button[type=submit]').click()

    if standalone:
        # El navegador recibe solo los bytes del archivo, sin acceso a la red.
        page.context.set_offline(True)
        page.route(base, lambda route: route.fulfill(path=Path('dist/Garaje-E36.html'),content_type='text/html'))
    page.goto(base)
    page.wait_for_selector('canvas')
    tab('faults')
    total = page.locator('.fault-card').count()
    assert total == 34
    for w in [320, 390, 750, 961, 1101, 1366, 360]:
        page.set_viewport_size({"width":w, "height":820})
        fits()
        assert page.evaluate("""() => [...document.querySelectorAll('#tabs button')].every(b=>{
          const rect=b.getBoundingClientRect()
          return b.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))
        })""")
    page.fill('#faultQuery', '"<img src=x onerror=alert()>')
    assert page.locator('#faultList img').count()==0 and page.locator('#faultList .empty').is_visible()
    action('resetFaults')
    page.select_option('#faultLevel','diy')
    assert page.locator('.at-home').count()==16 and page.locator('.parts-only').count()==0
    page.select_option('#faultGroup','motor')
    page.select_option('#faultRisk','soon')
    page.fill('#faultQuery', 'pierde aceite')
    action('fault','junta-balancines')
    fits()
    assert '25–75 €' in page.inner_text('dialog .at-home')
    assert '80–185 €' in page.inner_text('dialog .at-shop')
    assert page.locator('dialog ol li').count() >= 3
    action('faultRate', prefix='dialog ')
    page.fill('input[name=labourRate]', '0')
    submit()
    assert page.locator('#editor').is_visible()
    page.fill('input[name=labourRate]', '60.50')
    submit()
    assert car()['labourRate'] == 60.5
    assert '25–75 €' in page.inner_text('dialog .at-home')
    assert '85–196 €' in page.inner_text('dialog .at-shop')
    action('faultTask')
    assert len(car()['todos'])==1 and not car()['history']
    assert page.input_value('#faultQuery')=='pierde aceite'
    action('fault','junta-balancines')
    assert page.locator('dialog [data-act=faultTask]').count()==0
    action('go','todo',prefix='dialog ')
    action('viewTaskFault','junta-balancines')
    assert page.inner_text('dialog h2') == 'Fuga por la junta de la tapa de balancines'
    action('faultRecord')
    assert page.input_value('#editor input[name=cost]') == ''
    assert page.input_value('#editor input[name=name]') == 'Fuga por la junta de la tapa de balancines'
    page.fill('#editor input[name=km]', '132000')
    page.fill('#editor input[name=cost]', '39.50')
    submit()
    assert car()['history'][0]['cost']==39.5 and car()['history'][0]['itemId'] is None
    action('fault','junta-balancines')
    action('pick',prefix='dialog ')
    assert 'Junta de tapa de balancines' in page.inner_text('#inspector')
    tab('faults')
    action('resetFaults')
    page.select_option('#faultGroup','chassis')
    page.select_option('#faultRisk','stop')
    action('fault','terminal-direccion')
    fits()
    assert page.locator('dialog .at-home').count()==0
    assert 'Cómo lo repara el taller' in page.inner_text('dialog')
    assert 'Alineación' in page.inner_text('dialog .fault-breakdown')
    action('faultTask')
    assert car()['todos'][-1]['prio']=='alta'
    action('resetFaults')
    for fault in page.locator('.fault-card').all():
        fault.click()
        fits()
        assert page.locator('dialog ol li').count() >= 3
        assert 'undefined' not in page.inner_html('dialog')
        page.keyboard.press('Escape')

    if not page.evaluate('!!window.portableGarage'):
        page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
        page.context.set_offline(True)
    page.reload()
    tab('faults')
    assert page.locator('.fault-card').count()==total
    assert page.locator('.fault-rate').inner_text()=='60,5 €/h'
    assert len(car()['history'])==1
    assert not errors, errors
    print(base, 'OK ·', total, 'fichas, filtros, tarifa, pendientes, registro, pieza y recarga')
    browser.close()
