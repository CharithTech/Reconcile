from playwright.sync_api import sync_playwright
import os,csv
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':1440,'height':900})
 p.set_default_timeout(3000)
 p.on('pageerror',lambda e:print(e))
 p.goto(Path('dist/index.html').resolve().as_uri())
 p.wait_for_selector('h1')
 def click(name):p.get_by_role('button',name=name,exact=True).first.click()
 def fill(name,val):p.get_by_label(name,exact=True).fill(val)
 def totals():return p.locator('strong').all_text_contents()
 def payment(amount,ref):
  click('Reconcile payment')
  fill('Payer name','Test Works')
  fill('Amount (₹)',amount)
  fill('Transaction reference / UTR',ref)
 def export():
  with p.expect_download() as down:click('Export CSV')
  with open(down.value.path(),encoding='utf-8-sig') as f:return list(csv.reader(f))
 assert totals()==['₹2,78,500','₹71,300','₹2,15,000','₹92,500']
 assert p.get_by_text('Overdue',exact=True).count()==4
 print('PASS overdue, baseline totals')
 click('New invoice');click('Create invoice')
 assert p.locator(':invalid').count()>0
 fill('Customer name','Test Works');fill('Invoice number','T-1');fill('Amount (₹)','-100')
 click('Create invoice');assert p.get_by_role('alert').count()
 fill('Amount (₹)','100.30');click('Create invoice')
 assert totals()[0]=='₹2,78,600.30'
 print('PASS create, empty and invalid inputs')
 payment('12','demo-8026')
 assert 'Duplicate' in p.get_by_role('alert').inner_text()
 fill('Transaction reference / UTR','test-1')
 first=p.locator('.choice').first
 assert 'Customer name matches' in first.inner_text() and 'Fits as partial' in first.inner_text()
 first.click();fill('Amount (₹)','100.31')
 assert p.get_by_text('Confirm match').is_disabled()
 print('PASS duplicate, reasons and overpayment protection')
 fill('Amount (₹)','20.10');p.get_by_text('Keep unmatched').click();click('Save unmatched')
 click('Overview');assert totals()[2]=='₹2,15,100.30'
 click('Payment history');p.locator('.activity').first.click();click('Resolve unmatched payment')
 first.click();click('Confirm match')
 click('Outstanding payments');assert export()[1][6]=='21500.00'
 assert next(r for r in export() if r[1]=='T-1')[6:8]==['80.20','Partially paid']
 print('PASS unmatched, resolution, partial payment and outstanding export')
 payment('30.10','test-2');first.click();click('Confirm match')
 click('Invoices');assert export()[1][6]=='50.10'
 payment('50.10','test-3');assert 'Exact balance' in first.inner_text()
 first.click();click('Confirm match')
 assert len(export())==10
 click('Invoices');assert export()[1][5:8]==['100.30','0.00','Paid']
 p.reload();p.wait_for_selector('strong');assert totals()[2]=='₹2,15,000'
 print('PASS cumulative payments, paid status, CSVs and refresh')
 p.set_viewport_size({'width':375,'height':812})
 def fits():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 fits();click('Reconcile payment');fits()
 p.locator('input[type=file]').set_input_files('Demo-proof.png')
 p.wait_for_selector('img')
 fill('Payer name','Kaveri Coatings');fill('Amount (₹)','12500');fill('Transaction reference / UTR','SAMPLE-125')
 p.locator('.choice').nth(1).click();fits();click('Confirm match')
 assert export()[1][1:2]==['SAMPLE-125']
 p.reload();click('Payment history');p.locator('.activity').first.click()
 assert p.locator('img').evaluate('x=>x.naturalWidth')==600
 click('Close');click('Outstanding payments');fits()
 p.get_by_label('Search').fill('Kaveri');p.get_by_label('Status').select_option('Overdue')
 assert len(export())==2
 print('PASS mobile upload, manual second choice, preview persistence and filters')
 click('Reset demo data');click('Reset all records');p.reload();p.wait_for_selector('strong')
 assert totals()[0]=='₹2,78,500'
 payment('32000','test-full')
 fill('Payer name','Kaveri Coatings');first.click();click('Confirm match')
 click('Invoices');assert export()[1][7]=='Paid'
 print('PASS reset and single full payment')
