"""Pruebas integradas con Chromium y Playwright, sin servicios externos."""
import json
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
key = 'garaje-e36-v1'
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={"width":390, "height":844}, timezone_id="Europe/Madrid")
    page.set_default_timeout(16000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog',lambda dialog:dialog.accept())
    def action(name, ident=None):
        selector = '[data-act="'+name+'"]'
        if ident is not None:
            selector += '[data-id="'+ident+'"]'
        page.locator(selector).first.click()
    def tab(name):
        page.locator(f'[data-tab="{name}"]').click()
    def fill(name, value):
        page.locator(f'dialog [name="{name}"]').fill(value)
    def submit():
        page.locator('dialog button[type=submit]').click()
        page.wait_for_selector('dialog',state='hidden')
    def data():
        row = page.evaluate('JSON.parse(localStorage.getItem("garaje-e36-v1"))')
        return next(v for v in row['vehicles'] if v['id']==row['activeId'])
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), page.locator('main').inner_text()[:100]
    page.goto(base)
    page.wait_for_selector('canvas')
    fits()
    action('toggleOpen')
    action('resetcam')
    action('mode','motor')
    action('layers')
    page.select_option('#jump', index=1)
    assert 'Aceite' in page.inner_text('#inspector')
    action('unpick')
    action('customize')
    page.select_option('select[name=body]','sedan')
    page.select_option('select[name=rims]','sport')
    fill('km','148000')
    page.click('#compactLook')
    assert page.input_value('select[name=body]')=='compact'
    assert page.input_value('select[name=rims]')=='radial'
    assert page.input_value('#color')=='#005057' and page.input_value('#km')=='148000'
    page.locator('.paint summary').click()
    page.set_input_files('#paintFile','assets/icon-192.png')
    page.locator('.paint canvas').click(position={'x':40,'y':46})
    assert page.input_value('#color')=='#121b28'
    page.select_option('select[name=body]','coupe')
    page.select_option('select[name=rims]','mesh')
    fill('km','150000')
    submit()
    assert data()['car']['body']=='coupe'
    page.wait_for_selector('canvas')
    print('3D y personalización OK')
    tab('plan')
    fits()
    action('done')
    fill('date','2025-02-01')
    fill('cost','82.75')
    submit()
    tab('log')
    action('newrec')
    page.select_option('#itemId',index=1)
    fill('date','2024-01-02')
    fill('km','140000')
    submit()
    assert data()['items'][0]['lastKm']==150000
    action('record')
    action('delrec')
    assert data()['items'][0]['lastKm']==140000
    assert data()['car']['km']==150000
    action('receipt')
    page.set_input_files('#media-file','assets/icon-192.png')
    page.wait_for_selector('.media-tile')
    print('Historial y galería OK')
    fits()
    tab('more')
    for section in ['calendar','expenses','fuel','shopping','todo','media']:
        action('go',section)
        fits()
        tab('more')
    action('go','todo')
    action('task')
    fill('text','Taller')
    submit()
    action('toggle')
    assert data()['todos'][0]['done']
    tab('chat')
    fits()
    action('chatkey')
    page.fill('#keyIn','sk-dummy')
    action('chatsavekey')
    assert 'sk-dummy' not in page.evaluate('JSON.stringify(localStorage)')
    action('go','set')
    fits()
    with page.expect_download() as info:
        action('mediaExport')
    exported = json.loads(info.value.path().read_text())
    assert len(exported['photos'])==1 and exported['vehicles'][0]['car']['km']==150000
    before = data()
    def upload(json_data):
        page.set_input_files('#media-backup-file',{'name':'backup.json','mimeType':'application/json','buffer':json.dumps(json_data).encode()})
    upload({'car':{'name':'BMW','km':0},'items':[]})
    page.wait_for_function('document.querySelector("#media-status").textContent.includes("no válido")')
    assert data()==before
    upload({'ver':2,'car':{'name':'BMW','km':25},'todos':[],'history':[],'items':[{'name':'Aceite de motor y filtro','id':'abc','km':10000}]})
    page.wait_for_selector('[data-act=mediaUndo]')
    assert data()['items'][0]['partId']=='oil'
    action('mediaUndo')
    page.wait_for_selector('[data-act=mediaUndo]',state='detached')
    assert before==data()
    print('Copia completa, rechazo, migración y deshacer OK')
    tab('home')
    action('garage')
    action('addcar')
    fill('name','Segundo coche')
    submit()
    assert not data()['history']
    action('go','set')
    action('delcar')
    assert data()==before
    page.evaluate("""() => {Storage.prototype.setItem = function(){throw new DOMException('Full','QuotaExceededError')}}""")
    action('odo')
    fill('km','170000')
    page.click('dialog button[type=submit]')
    assert 'No se pudo' in page.inner_text('#toast') and data()==before
    action('close')
    if not page.evaluate('!!window.portableGarage'):
        page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
        page.context.set_offline(True)
    page.reload()
    page.wait_for_selector('canvas')
    assert data()==before
    page.context.set_offline(False)
    print('Varios coches, fallo de escritura y recarga OK')
    action('go','set')
    page.evaluate('localStorage.setItem("garaje-e36-key","dummy")')
    action('reset')
    page.wait_for_function('document.querySelector("#toast").textContent==="Datos eliminados"')
    assert not page.evaluate('localStorage.getItem("garaje-e36-key")')
    assert not data()['history']
    assert not errors,errors
    browser.close()
    print('Reinicio OK, sin errores de ejecución')

