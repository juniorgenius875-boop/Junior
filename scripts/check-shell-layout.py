"""Optional isolated CSS browser check. Requires Python Playwright + Chromium.
This deliberately does not claim to render the React/Next.js application.
Run: python scripts/check-shell-layout.py
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
CSS = ['globals.css','crm-system.css','learning-ui.css','study-planner.css','assessment-ui.css','intelligence-ui.css','reporting-ui.css']
HTML = '''<!doctype html><html lang="en"><body><div class="crm-workspace"><a class="crm-skip-link" href="#workspace-content">Skip to content</a><aside class="crm-sidebar"><div class="crm-brand"><span class="crm-brand-mark">B</span><strong>BoardTrack</strong></div><nav class="crm-nav"><a class="crm-nav-link selected">Dashboard</a></nav><button class="crm-sidebar-collapse">Collapse sidebar</button></aside><main class="crm-main"><header class="crm-topbar"><div class="crm-topbar-start"><button class="crm-mobile-trigger" aria-label="Open navigation">☰</button><span class="crm-module">Administration</span><span class="crm-topbar-divider"></span><span class="crm-route-name">Learning and Academic Reports</span></div><details class="crm-account"><summary><span class="crm-avatar">A</span><span class="crm-account-name"><strong>Administrator with a long name</strong><small>Administrator</small></span></summary></details></header><div class="crm-route-body" id="workspace-content" tabindex="-1"><header class="crm-page-header"><div class="crm-page-heading"><h1>Academic reporting and curriculum management</h1></div><div class="crm-page-actions"><button class="primary-btn desktop-action">Export class report</button><button class="secondary-btn">Refresh</button></div></header><div class="subject-card-grid-modern">''' + ''.join('<article class="subject-card-modern"><h2>Subject name</h2><p>Learning progress</p></article>' for _ in range(4)) + '''</div><section class="curriculum-panel"><label>Search<input placeholder="Search chapters"></label><div class="curriculum-table-wrap"><table class="curriculum-table"><thead><tr><th>Chapter</th><th>Section</th><th>Target</th><th>Status</th></tr></thead><tbody><tr><td>Long chapter name</td><td>Mathematics</td><td>90%</td><td>Active</td></tr></tbody></table></div></section><div style="height:1300px">Scrolling content</div></div></main></div></body></html>'''
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    for width in [1920,1440,1366,1024,768,390]:
        page=browser.new_page(viewport={'width':width,'height':800})
        page.set_content(HTML)
        for css in CSS: page.add_style_tag(path=str(ROOT/'app'/css))
        result=page.evaluate('''() => {const q=s=>document.querySelector(s),r=s=>q(s).getBoundingClientRect(),style=s=>getComputedStyle(q(s));let top=r('.crm-topbar').top;q('.crm-route-body').scrollTop=500;return {noPageOverflow:document.documentElement.scrollWidth<=innerWidth,sidebarVisible:style('.crm-sidebar').display!=='none',topbarHeight:r('.crm-topbar').height,topbarFixed:r('.crm-topbar').top===top,contentScroll:q('.crm-route-body').scrollTop>0,actionVisible:r('.desktop-action').width>0&&style('.desktop-action').display!=='none',tableContained:r('.curriculum-table-wrap').right<=r('.crm-route-body').right+1,tableScroll:q('.curriculum-table-wrap').scrollWidth>=q('.curriculum-table-wrap').clientWidth,gridColumns:style('.subject-card-grid-modern').gridTemplateColumns.split(' ').length};}''')
        assert result['noPageOverflow'] and result['topbarHeight']==60 and result['topbarFixed'] and result['contentScroll'] and result['actionVisible'] and result['tableContained'] and result['tableScroll'], (width,result)
        assert result['sidebarVisible']==(width>=900),(width,result)
        expected=4 if width>=1200 else 3 if width>=900 else 2 if width>=600 else 1
        assert result['gridColumns']==expected,(width,result)
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.classList.contains('crm-skip-link')"),(width,'skip link not first focusable')
        print(width, result)
        page.close()
    browser.close()
