from lib import *
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw, 390, 844); preparer(page, 'rangS')
    aller(page, 'competences'); page.evaluate("()=>{const b=[...document.querySelectorAll('#vue button')].find(b=>/Comparer deux/.test(b.innerText)); b&&b.click();}"); page.wait_for_timeout(900)
    cap(page, 'comparer_390'); print(err[:2]); nav.close()
