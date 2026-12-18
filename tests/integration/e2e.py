
import os
import pathlib
import sys
import traceback

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = os.environ.get("ZO_BASE") or (ROOT / "index.html").as_uri()
OUT = ROOT / "tests" / "output"
OUT.mkdir(exist_ok=True)

VIEWPORTS = {"large": (1920, 1080), "desktop": (1440, 900), "laptop": (1280, 720),
             "tablet": (820, 1180), "mobile": (390, 844), "small": (320, 640)}
ROUTES = ["", "login", "register", "forgot", "dashboard", "projects", "projects/p1",
          "projects/p1/workspace", "projects/p1/workspace/tasks", "projects/p1/workspace/board",
          "projects/p1/workspace/team", "projects/p1/workspace/files", "projects/p1/workspace/activity",
          "people", "people/u3", "profile", "portfolio", "messages", "messages/c1", "notifications",
          "admin", "admin/users", "admin/projects", "admin/reports", "admin/moderation", "nope"]

results, errors = [], []


def check(name, fn):
    try:
        fn()
        results.append((True, name, ""))
    except Exception as exc:  # گزارش و ادامه
        results.append((False, name, str(exc).splitlines()[0]))
        traceback.print_exc()


def watch(page):
    # محیط تست اینترنت ندارد؛ فونت آنلاین با CSS خالی جایگزین می‌شود (فونت سیستم رندر می‌شود)
    page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(content_type="text/css", body=""))
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("requestfailed", lambda r: errors.append(f"requestfailed: {r.url}"))
    page.set_default_timeout(5000)


def go(page, route):
    page.goto(f"{BASE}#/{route}")
    page.wait_for_selector("#main")
    page.wait_for_function("!document.querySelector('.skeleton')")


def login(page):
    go(page, "login")
    page.get_by_role("button", name="پر کردن حساب آزمایشی").click()
    page.wait_for_url("**#/dashboard")


def expect(condition, message="شرط برقرار نیست"):
    if not condition:
        raise AssertionError(message)


def modal(page):
    return page.locator("dialog[open]")


def submit_modal(page, button):
    modal(page).get_by_role("button", name=button).click()
    modal(page).wait_for(state="detached")


def functional(page):
    def guard():
        go(page, "dashboard")
        page.wait_for_url("**#/login?next=*")

    def validation():
        go(page, "register")
        page.get_by_role("button", name="ساخت حساب نمایشی").click()
        expect(page.locator(".field__error:visible").count() >= 5, "خطاهای فرم نمایش داده نشد")
        page.get_by_label("رمز عبور", exact=True).fill("abcdefgh1")
        page.get_by_role("button", name="نمایش یا پنهان کردن رمز عبور").first.click()
        expect(page.get_by_label("رمز عبور", exact=True).get_attribute("type") == "text")

    def forgot():
        go(page, "forgot")
        page.get_by_label("ایمیل").fill("a@b.co")
        page.get_by_role("button", name="ارسال پیوند بازیابی").click()
        page.get_by_text("هیچ ایمیلی فرستاده نشد").wait_for()

    def register_logout():
        go(page, "register")
        for label, value in [("نام و نام خانوادگی", "آزمونگر تازه"), ("نام کاربری (انگلیسی)", "tester1"), ("ایمیل", "tester1@zeroone.test")]:
            page.get_by_label(label).fill(value)
        page.get_by_label("رمز عبور", exact=True).fill("abcdefgh1")
        page.get_by_label("تکرار رمز عبور", exact=True).fill("abcdefgh1")
        page.get_by_label("می‌دانم این حساب فقط نمایشی است.").check()
        page.get_by_role("button", name="ساخت حساب نمایشی").click()
        page.wait_for_url("**#/dashboard")
        page.locator(".sidebar").get_by_role("button", name="خروج").click()
        page.wait_for_function("location.hash === '#/'")

    def create_project():
        login(page)
        go(page, "projects")
        page.get_by_role("button", name="پروژه تازه").click()
        modal(page).get_by_label("عنوان پروژه").fill("پروژه آزمون خودکار")
        modal(page).get_by_label("خلاصه یک‌خطی").fill("خلاصه آزمون")
        modal(page).get_by_label("توضیحات").fill("توضیحات کافی برای عبور از اعتبارسنجی فرم.")
        modal(page).get_by_label("مهارت‌های موردنیاز").fill("JavaScript، Figma")
        submit_modal(page, "انتشار پروژه")
        page.get_by_role("heading", name="پروژه آزمون خودکار").wait_for()

    def filtering():
        go(page, "projects")
        page.get_by_label("جست‌وجو", exact=True).fill("گلخانه")
        page.get_by_text("۱ پروژه", exact=True).wait_for()
        expect(page.get_by_label("جست‌وجو", exact=True).evaluate("e => e === document.activeElement"), "تمرکز جست‌وجو از دست رفت")
        page.get_by_role("button", name="حذف فیلترها").click()
        page.get_by_role("button", name="نمایش بیشتر").click()
        page.wait_for_function("document.querySelectorAll('.grid > article').length === 10")
        page.get_by_label("دسته‌بندی").select_option("ai")
        page.get_by_text("۱ پروژه", exact=True).wait_for()
        page.get_by_label("دسته‌بندی").select_option("")

    def people():
        go(page, "people")
        page.get_by_label("جست‌وجو", exact=True).fill("كيان")  # حروف عربی
        page.get_by_text("۱ عضو", exact=True).wait_for()
        follow = page.locator("[data-key='follow-user-u4']")
        follow.click()
        page.wait_for_function("document.querySelector(\"[data-key='follow-user-u4']\").getAttribute('aria-pressed') === 'true'")
        page.get_by_label("جست‌وجو", exact=True).fill("")

    def join_and_accept():
        go(page, "projects/p3")
        page.get_by_role("button", name="درخواست همکاری").click()
        modal(page).get_by_label("چرا می‌خواهید همکاری کنید؟").fill("می‌خواهم در رابط کاربری کمک کنم.")
        submit_modal(page, "ارسال درخواست")
        page.get_by_text("در انتظار بررسی است").wait_for()
        go(page, "projects/p1")
        page.get_by_role("button", name="پذیرفتن").click()
        page.get_by_text("درخواست تازه‌ای نیست.").wait_for()

    def profile_edit():
        go(page, "profile")
        page.get_by_role("button", name="ویرایش پروفایل").click()
        modal(page).get_by_label("عنوان حرفه‌ای").fill("مهندس رابط کاربری")
        submit_modal(page, "ذخیره")
        page.reload()
        page.get_by_text("مهندس رابط کاربری").first.wait_for()

    def portfolio():
        go(page, "portfolio")
        page.get_by_role("button", name="افزودن نمونه‌کار").click()
        modal(page).get_by_label("عنوان").fill("کار آزمایشی")
        modal(page).get_by_label("توضیحات").fill("توضیح")
        modal(page).get_by_label("پیوند (اختیاری)").fill("javascript:alert(1)")
        modal(page).get_by_role("button", name="ذخیره").click()
        expect(modal(page).locator(".field__error:visible").count() == 1, "پیوند ناامن رد نشد")
        modal(page).get_by_label("پیوند (اختیاری)").fill("")
        submit_modal(page, "ذخیره")
        item = page.locator("article", has_text="کار آزمایشی")
        item.get_by_role("button", name="ویرایش").click()
        modal(page).get_by_label("عنوان").fill("<img src=x onerror=alert(1)>")
        submit_modal(page, "ذخیره")
        item = page.locator("article", has_text="onerror")
        expect(item.locator("img[src='x']").count() == 0, "متن کاربر به HTML تبدیل شد")
        item.get_by_role("button", name="حذف").click()
        submit_modal(page, "حذف")
        item.wait_for(state="detached")

    def tasks():
        go(page, "projects/p1/workspace/tasks")
        page.get_by_role("button", name="وظیفه تازه").click()
        modal(page).get_by_label("عنوان").fill("وظیفه آزمون")
        modal(page).get_by_label("مسئول").select_option("u2")
        modal(page).get_by_label("مهلت").fill("2030-03-21")
        expect("۱۴۰۹" in modal(page).inner_text(), "تاریخ شمسی نمایش داده نشد")
        submit_modal(page, "ذخیره وظیفه")
        row = page.locator("li[data-task]", has_text="وظیفه آزمون")
        row.get_by_role("checkbox").check()
        page.wait_for_function("ZO.store.db.tasks.find(t => t.title === 'وظیفه آزمون').status === 'done'")
        page.get_by_role("button", name="ویرایش وظیفه آزمون").click()
        modal(page).get_by_label("عنوان").fill("وظیفه ویرایش‌شده")
        submit_modal(page, "ذخیره وظیفه")
        page.get_by_role("button", name="حذف وظیفه ویرایش‌شده").click()
        submit_modal(page, "حذف")
        page.get_by_text("وظیفه ویرایش‌شده", exact=True).wait_for(state="detached")

    def kanban():
        go(page, "projects/p1/workspace/board")
        page.locator("[data-task='t4']").drag_to(page.locator("[data-status='review']"))
        page.locator("[data-status='review'] [data-task='t4']").wait_for()
        page.locator("[data-key='move-t4']").select_option("done")
        page.locator("[data-status='done'] [data-task='t4']").wait_for()
        page.reload()
        page.locator("[data-status='done'] [data-task='t4']").wait_for()
        page.locator("[data-key='open-t4']").click()
        expect("متن پیامک یادآوری" in modal(page).inner_text())
        page.keyboard.press("Escape")
        modal(page).wait_for(state="detached")
        page.get_by_role("button", name="افزودن وظیفه به بازبینی").click()
        modal(page).get_by_label("عنوان").fill("کارت تازه")
        submit_modal(page, "ذخیره وظیفه")
        page.locator("[data-status='review']").get_by_text("کارت تازه", exact=True).click()
        modal(page).get_by_role("button", name="حذف").click()
        modal(page).get_by_role("button", name="حذف", exact=True).click()
        page.get_by_text("کارت تازه", exact=True).wait_for(state="detached")

    def files_and_updates():
        go(page, "projects/p1/workspace/files")
        page.get_by_label("نام فایل").fill("report-v1.pdf")
        page.get_by_role("button", name="ثبت تحویل‌دادنی").click()
        page.locator("bdi", has_text="report-v1.pdf").wait_for()
        go(page, "projects/p1")
        page.get_by_label("خبر تازه پروژه").fill("خبر آزمایشی تازه")
        page.get_by_role("button", name="انتشار به‌روزرسانی").click()
        page.locator("li p", has_text="خبر آزمایشی تازه").wait_for()

    def messaging():
        go(page, "messages")
        page.get_by_text("گفت‌وگویی انتخاب نشده").wait_for()
        page.get_by_label("جست‌وجوی گفت‌وگو").fill("نگار")
        page.wait_for_function("document.querySelectorAll('.chat__item').length === 1")
        page.get_by_label("جست‌وجوی گفت‌وگو").fill("")
        page.locator(".chat__item", has_text="امیر").click()
        page.wait_for_url("**#/messages/c1")
        page.locator(".chat__history").wait_for()
        before = page.locator(".bubble").count()
        page.get_by_label("متن پیام").fill("پیام آزمون")
        page.get_by_role("button", name="ارسال").click()
        page.get_by_text("در حال نوشتن است").wait_for()
        page.wait_for_function(f"document.querySelectorAll('.bubble').length === {before + 2}")

    def notifications():
        go(page, "notifications")
        page.locator("[data-key='cat-task']").click()
        page.wait_for_function("document.querySelectorAll('li[data-note]').length === 1")
        page.locator("[data-key='cat-']").click()
        page.locator("[data-key='read-n1']").click()
        page.wait_for_function("ZO.store.db.notifications.find(n => n.id === 'n1').read")
        page.get_by_role("button", name="خواندن همه").click()
        page.get_by_text("همه اعلان‌ها خوانده شده‌اند.").wait_for()

    def admin():
        go(page, "admin")
        page.get_by_role("link", name="کاربران").click()
        page.locator("[data-key='user-u7']").click()
        page.wait_for_function("ZO.store.db.users.find(u => u.id === 'u7').status === 'suspended'")
        page.get_by_role("link", name="پروژه‌ها").last.click()
        page.locator("[data-key='feat-p8']").click()
        page.wait_for_function("ZO.store.db.projects.find(p => p.id === 'p8').featured")
        page.get_by_role("link", name="گزارش‌ها").click()
        page.get_by_role("button", name="رسیدگی شد").first.click()
        page.get_by_text("رسیدگی‌شده").wait_for()
        page.get_by_role("link", name="بررسی محتوا").click()
        page.get_by_role("button", name="تأیید").first.click()
        page.get_by_text("تأیید شده").wait_for()

    def reset():
        page.locator(".sidebar").get_by_role("button", name="بازنشانی داده نمایشی").click()
        submit_modal(page, "بازنشانی")
        page.wait_for_function("location.hash === '#/' && ZO.store.db.projects.length === 9 && !ZO.services.auth.currentSync()")

    for name, fn in [("محافظت صفحه و هدایت به ورود", guard), ("اعتبارسنجی ثبت‌نام و نمایش رمز", validation),
                     ("بازیابی رمز نمایشی", forgot), ("ثبت‌نام و خروج", register_logout), ("ساخت پروژه", create_project),
                     ("جست‌وجو، فیلتر و نمایش بیشتر", filtering), ("جست‌وجوی افراد و دنبال‌کردن", people),
                     ("درخواست همکاری و پذیرش", join_and_accept), ("ویرایش پروفایل", profile_edit),
                     ("نمونه‌کار: افزودن، ویرایش، حذف، امنیت", portfolio), ("وظایف: ساخت، تکمیل، ویرایش، حذف", tasks),
                     ("کانبان: کشیدن، انتقال، جزئیات، حذف", kanban), ("تحویل‌دادنی و به‌روزرسانی", files_and_updates),
                     ("پیام‌ها", messaging), ("اعلان‌ها", notifications), ("پنل مدیریت", admin), ("بازنشانی داده", reset)]:
        check(name, fn)
        if page.locator("dialog[open]").count():
            page.reload()


STRUCTURE_JS = """() => {
  const issues = [];
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => issues.push('duplicate id ' + id));
  document.querySelectorAll('img:not([alt])').forEach(() => issues.push('img without alt'));
  document.querySelectorAll('button, a[href]').forEach((e) => {
    if (!(e.textContent.trim() || e.getAttribute('aria-label') || e.querySelector('img[alt]:not([alt=""])'))) issues.push('unnamed control ' + e.outerHTML.slice(0, 60));
  });
  document.querySelectorAll('input, select, textarea').forEach((e) => {
    if (!(e.labels?.length || e.getAttribute('aria-label'))) issues.push('unlabelled field ' + e.outerHTML.slice(0, 60));
  });
  document.querySelectorAll('a a, a button, button a, button button').forEach(() => issues.push('nested control'));
  document.querySelectorAll('ul > :not(li), ol > :not(li)').forEach((e) => issues.push('non-li in list: ' + e.tagName));
  document.querySelectorAll('a[href^="#/"]').forEach((a) => { if (!ZO.router.match(a.getAttribute('href'))) issues.push('broken link ' + a.getAttribute('href')); });
  if (document.querySelectorAll('h1').length !== 1) issues.push('h1 count ' + document.querySelectorAll('h1').length);
  if (document.documentElement.dir !== 'rtl') issues.push('not rtl');
  return issues;
}"""


def structure(page):
    login(page)
    bad = []
    for route in ROUTES:
        if route in ("login", "register", "forgot"):
            continue
        go(page, route)
        bad += [f"{route or '/'}: {i}" for i in page.evaluate(STRUCTURE_JS)]
    page.evaluate("ZO.services.auth.logout()")
    for route in ("login", "register", "forgot"):
        go(page, route)
        bad += [f"{route}: {i}" for i in page.evaluate(STRUCTURE_JS)]
    expect(not bad, " | ".join(bad[:10]))


def layout_controls(page):
    login(page)
    expect(page.locator(".drawer-toggle").is_hidden(), "دکمه منو در دسکتاپ دیده می‌شود")
    go(page, "projects/p1/workspace/board")
    expect(page.locator(".kanban").evaluate("e => e.scrollWidth <= e.clientWidth + 1"), "پنج ستون کانبان در دسکتاپ جا نشد")


def settle(page):
    """همه بخش‌ها را با اسکرول آشکار می‌کند تا تصویر تمام‌صفحه کامل باشد."""
    height = page.evaluate("document.documentElement.scrollHeight")
    for y in range(0, height + 600, 500):
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(60)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_function("!document.querySelector('[data-reveal]')")
    page.wait_for_timeout(400)


def brand_assets(page):
    go(page, "")
    size = page.locator(".topbar .brand__logo").evaluate("e => [e.complete, e.naturalWidth, e.naturalHeight, e.clientWidth, e.clientHeight]")
    expect(size[0] and size[1] > 0, "لوگو بارگذاری نشد")
    expect(abs(size[3] / size[4] - 68 / 73) < 0.02, f"تناسب لوگو: {size}")
    expect(page.locator("link[rel=icon]").get_attribute("href") == "assets/brand/01.ico")
    for scope in (".footer",):
        expect(page.locator(f"{scope} .brand__logo").count() == 1, "لوگوی پاورقی نیست")
        ref = page.locator(f"{scope} a.reference")
        expect("مرجع: وب‌سایت رسمی ZERO ONE" in ref.inner_text())
        expect(ref.get_attribute("href") == "https://0onehub.ir/" and ref.get_attribute("target") == "_blank")
        expect("noopener" in ref.get_attribute("rel"))
    go(page, "login")
    expect(page.locator(".auth .logo-tile img").count() >= 1, "لوگو در ورود نیست")
    login(page)
    page.locator(".sidebar a.reference").wait_for()
    expect(page.locator(".sidebar .brand__logo").is_visible() and page.locator(".sidebar a.reference").is_visible())
    fonts = page.evaluate("async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/\"/g, '')); }")
    expect("ZO Inter" in fonts and "ZO JetBrains Mono" in fonts, f"فونت محلی بارگذاری نشد: {fonts}")


def scroll_motion(page):
    go(page, "")
    hidden = page.locator("[data-reveal]:not(.is-revealed)")
    expect(hidden.count() > 3, "بخش‌های پایین برای نمایش تدریجی آماده نشدند")
    how = page.locator("#how li").first
    expect(how.evaluate("e => getComputedStyle(e).opacity") == "0")
    how.evaluate("e => e.scrollIntoView({block: 'center'})")
    page.wait_for_function("getComputedStyle(document.querySelector('#how li')).opacity === '1'")
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(200)
    how.evaluate("e => e.scrollIntoView({block: 'center'})")
    expect(how.evaluate("e => getComputedStyle(e).opacity") == "1", "بخش پس از بازگشت پنهان شد")
    settle(page)
    stuck = page.evaluate("[...document.querySelectorAll('main *, footer *')].filter(e => getComputedStyle(e).opacity === '0').length")
    expect(stuck == 0, f"{stuck} عنصر نامرئی مانده")


TEST_CONTACTS = """() => {
  const c = ZO.config.support.contacts;
  c.find((x) => x.id === 'telegram').value = '@example_support';
  c.find((x) => x.id === 'email').value = 'support@example.com';
  c.find((x) => x.id === 'phone').value = '+98 21 1234 5678';
}"""
SUPPORT_TEXT = ["رضایت و آرامش خاطر کاربران همواره یکی از اولویت‌های اصلی ماست.",
                "همچنین در صورت تمایل به ارسال پیشنهادات، انتقادات، گزارش خطاها یا برقراری ارتباط با تیم مدیریت",
                "تمامی پیام‌های دریافتی با دقت بررسی شده و تلاش خواهیم کرد در سریع‌ترین زمان ممکن نسبت به رسیدگی و ارائه راهکار مناسب اقدام کنیم.",
                "از اعتماد و همراهی صمیمانه شما سپاسگزاریم."]


def open_support(page):
    page.locator(".support-fab").click()
    page.locator("dialog.support[open]").wait_for()
    return page.locator("dialog.support")


def intersects(a, b):
    return a["x"] < b["x"] + b["width"] and b["x"] < a["x"] + a["width"] and a["y"] < b["y"] + b["height"] and b["y"] < a["y"] + a["height"]


def old_back_to_top_removed(page):
    go(page, "")
    page.mouse.wheel(0, 2500)
    page.wait_for_timeout(500)
    expect(page.locator(".to-top").count() == 0, "دکمه قدیمی بازگشت به بالا هنوز هست")
    expect(page.get_by_role("button", name="بازگشت به بالای صفحه").count() == 0)
    page.locator(".footer").get_by_role("button", name="بازگشت به بالا").click()  # لینک غیرشناور در پاورقی
    page.wait_for_function("window.scrollY === 0")


def support_fab(page):
    go(page, "")
    fab = page.locator(".support-fab")
    expect(fab.is_visible() and fab.get_attribute("aria-label") == "پشتیبانی و ارتباط با ما", "دکمه پشتیبانی در بالای صفحه نیست")
    expect(fab.locator(".icon--headset").count() == 1, "آیکون هدست نیست")
    page.mouse.wheel(0, 2600)
    page.wait_for_timeout(600)
    box = fab.bounding_box()
    expect(fab.is_visible() and 0 <= box["y"] and box["y"] + box["height"] <= 900, "هنگام اسکرول دکمه از صفحه رفت")
    # حرکت hover
    before = fab.evaluate("e => getComputedStyle(e).boxShadow")
    fab.hover()
    page.wait_for_timeout(450)
    expect(fab.evaluate("e => getComputedStyle(e).transform") != "none", "hover حرکت نداد")
    expect(fab.evaluate("e => getComputedStyle(e).boxShadow") != before, "درخشش hover تغییر نکرد")
    label = fab.locator(".support-fab__label")
    expect(label.evaluate("e => getComputedStyle(e).opacity") == "1", "برچسب هنگام hover نمایش داده نشد")
    lb, fb = label.bounding_box(), fab.bounding_box()
    expect(lb["x"] >= 0 and lb["x"] + lb["width"] <= 1440 and not intersects(lb, fb), f"برچسب دکمه بیرون از صفحه یا روی دکمه است: {lb}")
    # باز شدن، متن، RTL، تمرکز
    dialog = open_support(page)
    expect(fab.get_attribute("aria-expanded") == "true")
    expect(dialog.locator("h2").inner_text() == "پشتیبانی و ارتباط با ما")
    expect(dialog.evaluate("e => getComputedStyle(e).direction") == "rtl", "پنل RTL نیست")
    text = dialog.inner_text()
    for part in SUPPORT_TEXT:
        expect(part in text, f"متن توصیفی ناقص است: {part[:30]}")
    expect(dialog.evaluate("d => d.contains(document.activeElement)"), "تمرکز وارد پنل نشد")
    # Tab در پنل می‌ماند (دام تمرکز)
    for _ in range(8):
        page.keyboard.press("Tab")
        expect(dialog.evaluate("d => d.contains(document.activeElement)"), "تمرکز از پنل بیرون رفت")
    page.keyboard.press("Shift+Tab")
    expect(dialog.evaluate("d => d.contains(document.activeElement)"))
    # بستن با Esc و بازگشت تمرکز
    page.keyboard.press("Escape")
    page.locator("dialog.support").wait_for(state="detached")
    expect(fab.evaluate("e => e === document.activeElement"), "تمرکز به دکمه برنگشت")
    expect(fab.get_attribute("aria-expanded") == "false")
    # بستن با دکمه
    open_support(page).get_by_role("button", name="بستن").click()
    page.locator("dialog.support").wait_for(state="detached")
    # بستن با کلیک بیرون؛ کلیک داخل و کشیدن از داخل به بیرون نباید ببندد
    dialog = open_support(page)
    dialog.locator(".support__intro p").first.click()
    page.wait_for_timeout(500)
    expect(dialog.is_visible(), "کلیک داخل پنل آن را بست")
    inner = dialog.locator(".support__intro p").first.bounding_box()
    page.mouse.move(inner["x"] + 20, inner["y"] + 10)
    page.mouse.down()
    page.mouse.move(40, 40)
    page.mouse.up()
    page.wait_for_timeout(500)
    expect(page.locator("dialog.support[open]").count() == 1, "کشیدن از داخل به بیرون پنل را بست")
    page.mouse.click(40, 40)
    page.locator("dialog.support").wait_for(state="detached")
    expect(fab.evaluate("e => e === document.activeElement"), "پس از کلیک بیرون تمرکز برنگشت")
    # باز شدن با صفحه‌کلید
    fab.focus()
    page.keyboard.press("Enter")
    page.locator("dialog.support[open]").wait_for()
    page.keyboard.press("Escape")
    page.locator("dialog.support").wait_for(state="detached")
    # تغییر مسیر پنل را می‌بندد
    open_support(page)
    page.evaluate("location.hash = '#/projects'")
    page.locator("dialog.support").wait_for(state="detached")


def support_contacts(page, context):
    go(page, "")
    dialog = open_support(page)
    # بدون پیکربندی: کارت «به‌زودی»، بدون پیوند و دکمه خراب
    cards = dialog.locator(".contact")
    expect(cards.count() == 2, f"تعداد کارت بدون پیکربندی: {cards.count()}")
    expect(dialog.locator(".contact--empty").count() == 2)
    expect(dialog.locator(".contact a, .contact button").count() == 0, "کارت تنظیم‌نشده پیوند یا دکمه دارد")
    expect(dialog.locator(".support__contacts a[href]").count() == 0)
    expect("به‌زودی اعلام می‌شود" in cards.first.inner_text())
    page.keyboard.press("Escape")
    page.locator("dialog.support").wait_for(state="detached")
    # مقدار نامعتبر یا خطرناک مثل خالی است
    page.evaluate("ZO.config.support.contacts.find((x) => x.id === 'telegram').value = 'javascript:alert(1)'")
    page.evaluate("ZO.config.support.contacts.find((x) => x.id === 'email').value = 'not-an-email'")
    page.evaluate("ZO.config.support.contacts.find((x) => x.id === 'website').value = 'data:text/html,x'")
    dialog = open_support(page)
    expect(dialog.locator(".contact a, .contact button").count() == 0, "مقدار نامعتبر پیوند ساخت")
    expect(dialog.locator(".contact").count() == 2, "کارت اضافه‌ای با مقدار نامعتبر نمایش داده شد")
    page.keyboard.press("Escape")
    page.locator("dialog.support").wait_for(state="detached")
    # با پیکربندی
    page.evaluate(TEST_CONTACTS)
    page.evaluate("ZO.config.support.contacts.find((x) => x.id === 'website').value = ''")
    dialog = open_support(page)
    expect(dialog.locator(".contact").count() == 3, "کارت تلفن فعال نشد")
    tg = dialog.locator(".contact[data-contact=telegram] a")
    expect(tg.get_attribute("href") == "https://t.me/example_support" and tg.get_attribute("target") == "_blank" and "noopener" in tg.get_attribute("rel"))
    expect("@example_support" in tg.inner_text())
    mail = dialog.locator(".contact[data-contact=email] a")
    expect(mail.get_attribute("href") == "mailto:support@example.com" and mail.get_attribute("target") is None)
    expect(dialog.locator(".contact[data-contact=phone] a").get_attribute("href") == "tel:+982112345678")
    expect(dialog.locator(".contact[data-contact=email] .contact__value").evaluate("e => getComputedStyle(e).direction") == "ltr", "مقدار ایمیل LTR نیست")
    # hover و کپی
    card = dialog.locator(".contact[data-contact=telegram]")
    shadow = card.evaluate("e => getComputedStyle(e).boxShadow")
    card.hover()
    page.wait_for_timeout(450)
    expect(card.evaluate("e => getComputedStyle(e).boxShadow") != shadow and card.evaluate("e => getComputedStyle(e).transform") != "none", "hover کارت تماس اثری نداشت")
    copy = dialog.locator("[data-contact-copy=telegram]")
    expect(copy.get_attribute("aria-label") == "کپی تلگرام")
    try:
        context.grant_permissions(["clipboard-read", "clipboard-write"])
    except Exception:
        pass
    copy.click()
    dialog.locator("[data-contact-copy=telegram].is-done").wait_for()
    expect("تلگرام کپی شد." in dialog.locator(".support__status").inner_text())
    expect(copy.locator(".icon--check").count() == 1)
    try:
        clip = page.evaluate("navigator.clipboard.readText()")
        expect(clip == "@example_support", f"محتوای کلیپ‌بورد: {clip!r}")
    except Exception as exc:
        if isinstance(exc, AssertionError):
            raise
        print("clipboard read not permitted here:", str(exc)[:80])
    page.wait_for_function("!document.querySelector('[data-contact-copy=telegram].is-done')", timeout=4000)
    expect(copy.locator(".icon--copy").count() == 1, "آیکون کپی برنگشت")
    # مسیر جایگزین بدون Clipboard API
    page.evaluate("Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })")
    dialog.locator("[data-contact-copy=email]").click()
    dialog.locator("[data-contact-copy=email].is-done").wait_for()
    # شکست کپی صادقانه گزارش می‌شود
    page.evaluate("document.execCommand = () => false")
    dialog.locator("[data-contact-copy=phone]").click()
    page.wait_for_function("document.querySelector('.support__status')?.dataset.tone === 'danger'")
    expect("کپی انجام نشد" in dialog.locator(".support__status").inner_text())
    expect(dialog.locator("[data-contact-copy=phone].is-done").count() == 0, "با شکست کپی تیک موفقیت نمایش داده شد")
    page.keyboard.press("Escape")


def nav_state(page):
    return page.evaluate("""() => {
      const dots = [...document.querySelectorAll('.secnav__dot')];
      return { ids: dots.map((d) => d.dataset.section), labels: dots.map((d) => d.getAttribute('aria-label')),
               active: dots.filter((d) => d.getAttribute('aria-current') === 'true').map((d) => d.dataset.section),
               progress: getComputedStyle(document.querySelector('.secnav__fill')).getPropertyValue('--progress') };
    }""")


def wait_active(page, section):
    page.wait_for_function(f"document.querySelector('.secnav__dot[aria-current=true]')?.dataset.section === {section!r}", timeout=4000)


def scroll_section_to(page, section, fraction=0.3):
    page.evaluate(f"""() => {{ const el = document.getElementById({section!r});
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * {fraction}); }}""")


def section_nav(page):
    go(page, "")
    state = nav_state(page)
    expected = page.evaluate("ZO.config.sections['/'].filter((s) => document.getElementById(s.id)).map((s) => s.id)")
    expect(len(expected) == 7 and state["ids"] == expected, f"نقطه‌ها با بخش‌های واقعی نمی‌خوانند: {state['ids']} / {expected}")
    expect(state["labels"] == page.evaluate("ZO.config.sections['/'].map((s) => s.label)"))
    order = page.evaluate("[...document.querySelectorAll('.secnav__dot')].map((d) => document.getElementById(d.dataset.section).getBoundingClientRect().top + scrollY)")
    expect(order == sorted(order), "ترتیب نقطه‌ها با ترتیب بخش‌ها یکی نیست")
    expect(state["active"] == ["hero"], f"فعال در بالای صفحه: {state['active']}")
    expect(page.locator(".secnav").evaluate("e => e.getAttribute('aria-label')") == "بخش‌های صفحه")
    expect(len(page.locator(".secnav__dot[aria-current=true]").all()) == 1)
    # اسکرول به پایین: هر بخش به نوبت فعال می‌شود
    for section in expected[1:-1]:
        scroll_section_to(page, section)
        wait_active(page, section)
    expect(float(nav_state(page)["progress"]) > 0.5, "نوار پیشرفت جلو نرفت")
    page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
    wait_active(page, expected[-1])
    expect(float(nav_state(page)["progress"]) == 1.0)
    # اسکرول به بالا
    for section in reversed(expected[:-1]):
        scroll_section_to(page, section)
        wait_active(page, section)
    page.evaluate("window.scrollTo(0, 0)")
    wait_active(page, "hero")
    expect(float(nav_state(page)["progress"]) == 0.0)
    # کلیک روی هر نقطه
    for section in expected:
        page.locator(f".secnav__dot[data-section={section}]").click()
        wait_active(page, section)
        page.wait_for_function("(id) => { const t = document.getElementById(id).getBoundingClientRect().top; return Math.abs(t - 68) < 40 || (scrollY + innerHeight >= document.documentElement.scrollHeight - 2); }", arg=section)
        page.wait_for_timeout(250)
        expect(nav_state(page)["active"] == [section], f"پس از کلیک و اتمام اسکرول فعال: {nav_state(page)['active']} (انتظار {section})")
    # صفحه‌کلید
    page.evaluate("window.scrollTo(0, 0)")
    wait_active(page, "hero")
    page.locator(".secnav__dot[data-section=features]").focus()
    page.keyboard.press("Enter")
    wait_active(page, "features")
    page.wait_for_function("Math.abs(document.getElementById('features').getBoundingClientRect().top - 68) < 40")
    # صفحه‌های بدون پیکربندی نشانگر ندارند و بازگشت آن را برمی‌گرداند
    go(page, "projects")
    expect(page.locator(".secnav").count() == 0 and not page.evaluate("document.body.classList.contains('has-secnav')"), "نشانگر در صفحه بدون پیکربندی مانده")
    go(page, "")
    expect(page.locator(".secnav__dot").count() == 7)


def section_nav_config(page):
    """افزودن، حذف، تغییر نام و جابه‌جایی فقط با ویرایش پیکربندی."""
    go(page, "")
    page.evaluate("""() => { const s = ZO.config.sections['/'];
      window.__orig = JSON.stringify(s);
      ZO.config.sections['/'] = [s[4], { id: 'does-not-exist', label: 'ساختگی' }, { ...s[0], label: 'نام تازه' }, s[2]];
      ZO.app.render(); }""")
    page.wait_for_function("document.querySelectorAll('.secnav__dot').length === 3")
    state = nav_state(page)
    expect(state["ids"] == ["how", "hero", "people"], f"ترتیب/حذف: {state['ids']}")
    expect(state["labels"][1] == "نام تازه", "تغییر نام اعمال نشد")
    expect("ساختگی" not in state["labels"], "برای بخش ناموجود نقطه ساخته شد")
    page.evaluate("() => { ZO.config.sections['/'] = JSON.parse(window.__orig); ZO.app.render(); }")
    page.wait_for_function("document.querySelectorAll('.secnav__dot').length === 7")
    page.evaluate("() => { ZO.config.sections['/'] = [ZO.config.sections['/'][0]]; ZO.app.render(); }")
    page.wait_for_function("document.querySelectorAll('.secnav').length === 0")
    page.evaluate("() => { ZO.config.sections['/'] = JSON.parse(window.__orig); ZO.app.render(); }")


def fab_clearance(page, label):
    """دکمه شناور هنگام اسکرول به انتهای صفحه روی هیچ کنترل تعاملی نمی‌افتد."""
    login(page)
    bad = []
    js = """() => { const fab = document.querySelector('.support-fab').getBoundingClientRect();
      const hit = (r) => r.width > 0 && r.height > 0 && r.left < fab.right && fab.left < r.right && r.top < fab.bottom && fab.top < r.bottom;
      return [...document.querySelectorAll('a[href], button, input, select, textarea')]
        .filter((e) => !e.closest('.support-fab, .bottom-nav, .topbar, .sidebar, .drawer-scrim') && getComputedStyle(e).visibility !== 'hidden')
        .filter((e) => hit(e.getBoundingClientRect())).map((e) => (e.getAttribute('aria-label') || e.textContent.trim() || e.tagName).slice(0, 24)); }"""
    for route in ["dashboard", "projects", "projects/p1", "projects/p1/workspace/board", "projects/p1/workspace/tasks", "people", "profile",
                  "portfolio", "messages", "messages/c1", "notifications", "admin"]:
        go(page, route)
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_timeout(250)
        hit = page.evaluate(js)
        if hit:
            bad.append(f"{route}: {hit}")
    page.evaluate("ZO.services.auth.logout()")
    for route in ["", "projects", "login", "register"]:
        go(page, route)
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_timeout(250)
        hit = page.evaluate(js)
        if hit:
            bad.append(f"public {route or '/'}: {hit}")
    expect(not bad, f"{label}: " + " | ".join(bad[:6]))


def overlaps(browser):
    """در هر ۶ عرض: پنل جا می‌شود، سرریز ندارد، نشانگر و دکمه شناور روی هم یا روی محتوا نمی‌افتند."""
    bad = []
    for label, (width, height) in VIEWPORTS.items():
        context = browser.new_context(viewport={"width": width, "height": height}, locale="fa-IR")
        page = context.new_page()
        watch(page)
        go(page, "")
        page.evaluate(TEST_CONTACTS)
        nav_js = "document.querySelector('.secnav').getBoundingClientRect().toJSON()"
        fab_js = "document.querySelector('.support-fab').getBoundingClientRect().toJSON()"
        content_js = """() => { const nav = document.querySelector('.secnav').getBoundingClientRect();
          return [...document.querySelectorAll('main a, main button, main h1, main h2, main h3, main p, main .card, main .cta, footer a, footer button, footer p, footer h4, .topbar a, .topbar button')]
            .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left < nav.right && nav.left < r.right && r.top < nav.bottom && nav.top < r.bottom; })
            .map((e) => e.tagName + ':' + (e.textContent.trim().slice(0, 14))); }"""
        y = 0
        total = page.evaluate("document.documentElement.scrollHeight")
        while y <= total:
            page.evaluate(f"window.scrollTo(0, {y})")
            page.wait_for_timeout(120)
            nav, fab = page.evaluate(nav_js), page.evaluate(fab_js)
            if intersects(nav, fab):
                bad.append(f"{label}: نشانگر و دکمه پشتیبانی هم‌پوشانی دارند در y={y}")
            hit = page.evaluate(content_js)
            if hit:
                bad.append(f"{label}: نشانگر روی محتوا y={y}: {hit[:3]}")
            if not (0 <= nav["x"] and nav["x"] + nav["width"] <= width and 0 <= nav["y"] and nav["y"] + nav["height"] <= height):
                bad.append(f"{label}: نشانگر از نمای دید بیرون است {nav}")
            y += max(300, height // 2)
        over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        if over > 0:
            bad.append(f"{label}: سرریز افقی صفحه {over}px")
        # پنل باز
        page.evaluate("window.scrollTo(0, 0)")
        dialog = open_support(page)
        page.wait_for_timeout(450)
        box = dialog.bounding_box()
        if not (box["x"] >= 0 and box["y"] >= 0 and box["x"] + box["width"] <= width + 0.5 and box["y"] + box["height"] <= height + 0.5):
            bad.append(f"{label}: پنل از صفحه بیرون زد {box}")
        if width <= 600 and abs((box["x"]) - (width - box["x"] - box["width"])) > 1.5:
            bad.append(f"{label}: حاشیه چپ و راست پنل برابر نیست {box}")
        if dialog.evaluate("d => d.scrollWidth > d.clientWidth + 1"):
            bad.append(f"{label}: سرریز افقی داخل پنل")
        if dialog.evaluate("d => [...d.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().width > 0).some((e) => e.getBoundingClientRect().right > d.getBoundingClientRect().right + 1 || e.getBoundingClientRect().left < d.getBoundingClientRect().left - 1)"):
            bad.append(f"{label}: محتوای پنل از لبه بیرون زد")
        if page.evaluate("document.documentElement.scrollWidth - innerWidth") > 0:
            bad.append(f"{label}: با پنل باز سرریز افقی")
        page.keyboard.press("Escape")
        page.locator("dialog.support").wait_for(state="detached")
        context.close()
    expect(not bad, " | ".join(bad[:8]))


def glow_and_brand(page):
    go(page, "")
    primary = page.locator(".hero__actions .btn").first
    secondary = page.locator(".hero__actions .btn--secondary")
    shadow = primary.evaluate("e => getComputedStyle(e).boxShadow")
    expect("94, 5, 238" in shadow, f"درخشش برند روی دکمه اصلی نیست: {shadow}")
    expect("94, 5, 238" not in secondary.evaluate("e => getComputedStyle(e).boxShadow"), "دکمه ثانویه هم درخشان شد")
    page.locator(".secnav__dot[aria-current=true]").evaluate("e => e")
    dot = page.locator(".secnav__dot[aria-current=true]").evaluate("e => { const s = getComputedStyle(e, '::before'); return [s.backgroundImage, s.boxShadow, s.width]; }")
    expect("rgb(44, 0, 254)" in dot[0] and "rgb(126, 0, 226)" in dot[0], f"نقطه فعال از گرادیان لوگو نیست: {dot[0]}")
    expect("139, 92, 246" in dot[1], "درخشش نقطه فعال نیست")
    inactive = page.locator(".secnav__dot:not([aria-current=true])").first.evaluate("e => getComputedStyle(e, '::before').width")
    expect(float(dot[2][:-2]) > float(inactive[:-2]) * 2, "نقطه فعال کشیده نیست")
    fab = page.locator(".support-fab").evaluate("e => getComputedStyle(e).backgroundImage")
    expect("rgb(94, 5, 238)" in fab, f"حاشیه دکمه شناور گرادیان برند ندارد")


def anchors(page):
    go(page, "")
    page.locator(".topbar").get_by_role("link", name="چطور کار می‌کند").click()
    page.wait_for_function("Math.abs(document.getElementById('how').getBoundingClientRect().top - 68) < 30")
    expect(page.evaluate("location.hash") == "#/", "پیوند بخشی نشانی را عوض کرد")
    go(page, "projects")
    page.locator(".footer").get_by_role("link", name="امکانات").click()
    page.wait_for_url("**#/?to=features")
    page.wait_for_function("document.getElementById('features') && Math.abs(document.getElementById('features').getBoundingClientRect().top - 68) < 30")


def icon_motion(page):
    login(page)
    transform = "e => getComputedStyle(e).transform"
    nav_icon = page.locator(".sidebar .nav a[href='#/people'] .icon")
    expect(nav_icon.evaluate(transform) == "none")
    page.locator(".sidebar .nav a[href='#/people']").hover()
    page.wait_for_timeout(450)
    expect(nav_icon.evaluate(transform) != "none", "آیکون ناوبری در hover حرکت نکرد")
    active = page.locator(".sidebar .nav a[aria-current=page] .icon")
    expect(active.evaluate("e => getComputedStyle(e).animationName") == "icon-pop")
    expect(page.locator(".topbar .has-unread .icon--bell").evaluate("e => getComputedStyle(e).animationName") == "bell-ring")
    plus = page.get_by_role("button", name="پروژه تازه")
    plus.hover()
    page.wait_for_timeout(450)
    expect(plus.locator(".icon").evaluate(transform) != "none", "آیکون دکمه حرکت نکرد")
    menu = page.get_by_role("button", name="منوی حساب کاربری")
    menu.click()
    page.wait_for_timeout(450)
    expect(menu.get_attribute("aria-expanded") == "true")
    expect(menu.locator(".icon--chevron").evaluate(transform).startswith("matrix(-1"), "آیکون منو نچرخید")
    page.keyboard.press("Escape")
    expect(menu.get_attribute("aria-expanded") == "false" and page.locator("#user-menu").is_hidden())
    menu.click()
    page.locator("#user-menu").get_by_role("link", name="پروفایل من").click()
    page.wait_for_url("**#/profile")


def reduced_motion(browser):
    context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    page = context.new_page()
    watch(page)
    go(page, "")
    expect(page.locator("[data-reveal]").count() == 0, "با کاهش حرکت چیزی پنهان شد")
    page.locator(".secnav__dot[data-section=how]").click()
    page.wait_for_function("document.querySelector('.secnav__dot[aria-current=true]')?.dataset.section === 'how'")
    expect(page.evaluate("Math.abs(document.getElementById('how').getBoundingClientRect().top - 68) < 40"), "با کاهش حرکت پرش فوری نبود")
    open_support(page)
    expect(page.locator("dialog.support").evaluate("e => getComputedStyle(e).animationName") == "none", "پنل با کاهش حرکت انیمیشن دارد")
    page.keyboard.press("Escape")
    page.locator("dialog.support").wait_for(state="detached", timeout=300)
    expect(page.locator(".hero__visual .logo-tile").evaluate("e => getComputedStyle(e).animationName") == "none")
    context.close()


def showcase(browser):
    """تصاویر اصلی تحویل (docs/screenshots)."""
    shots = ROOT / "docs" / "screenshots"
    shots.mkdir(parents=True, exist_ok=True)

    def shot(target, name, **options):
        target.screenshot(path=shots / f"{name}.jpg", type="jpeg", quality=92, **options)

    for label, viewport in (("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844})):
        context = browser.new_context(viewport=viewport, locale="fa-IR")
        page = context.new_page()
        watch(page)
        go(page, "")
        page.wait_for_timeout(900)
        if label == "desktop":
            shot(page, "01-landing-hero")
            settle(page)
            shot(page, "01b-landing-full", full_page=True)
            shot(page.locator(".footer"), "08-footer")
            page.evaluate("window.scrollTo(0, 260)")
            page.wait_for_timeout(400)
            page.locator(".topbar .nav a[href='#/people']").hover()
            page.wait_for_timeout(450)
            shot(page, "02-header-navigation", clip={"x": 0, "y": 0, "width": 1440, "height": 190})
        else:
            shot(page, "09-mobile-landing")
        login(page)
        page.wait_for_timeout(4200)  # محو شدن اعلان ورود
        if label == "desktop":
            for route, name in (("dashboard", "03-dashboard"), ("projects", "04-project-discovery"), ("projects/p1/workspace", "05-workspace"),
                                ("projects/p1/workspace/board", "06-kanban"), ("profile", "07-profile"), ("projects/p1", "12-project-details"),
                                ("notifications", "13-notifications")):
                go(page, route)
                page.wait_for_timeout(1100)
                shot(page, name)
            go(page, "projects")
            page.get_by_role("button", name="پروژه تازه").click()
            page.wait_for_timeout(500)
            shot(page, "14-modal-form")
            page.keyboard.press("Escape")
            page.evaluate("ZO.services.auth.logout()")
            go(page, "login")
            page.wait_for_timeout(800)
            shot(page, "15-login")
        else:
            go(page, "dashboard")
            page.wait_for_timeout(1100)
            shot(page, "10-mobile-dashboard")
            go(page, "projects/p1/workspace/board")
            page.wait_for_timeout(1100)
            shot(page, "10b-mobile-kanban")
            page.get_by_role("button", name="منو", exact=True).click()
            page.wait_for_timeout(600)
            shot(page, "10c-mobile-drawer")
        context.close()


def showcase_v03(browser):
    """تصاویر ۰٫۳: نشانگر بخش‌ها و پنل پشتیبانی (docs/screenshots). کارت‌های تماس با داده آزمایشی example.com."""
    shots = ROOT / "docs" / "screenshots"

    def shot(target, name, **options):
        target.screenshot(path=shots / f"{name}.jpg", type="jpeg", quality=92, **options)

    for label, size in (("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844})):
        context = browser.new_context(viewport=size, locale="fa-IR", device_scale_factor=2 if label == "mobile" else 1)
        page = context.new_page()
        watch(page)
        go(page, "")
        page.wait_for_timeout(900)
        if label == "desktop":
            shot(page, "16-desktop-section-indicator")
            dialog = open_support(page)
            page.wait_for_timeout(600)
            shot(page, "17-desktop-support-panel-default")
            page.keyboard.press("Escape")
            page.locator("dialog.support").wait_for(state="detached")
            scroll_section_to(page, "features", 0.2)
            wait_active(page, "features")
            page.wait_for_timeout(900)
            shot(page, "18-desktop-active-section")
            box = page.locator(".secnav").bounding_box()
            shot(page, "18b-indicator-closeup", clip={"x": box["x"] - 20, "y": box["y"] - 20, "width": box["width"] + 40, "height": box["height"] + 40})
            page.evaluate(TEST_CONTACTS)
            open_support(page)
            page.wait_for_timeout(600)
            page.locator(".contact[data-contact=telegram]").hover()
            page.wait_for_timeout(500)
            shot(page, "21-contact-card-hover")
            page.locator("[data-contact-copy=email]").click()
            page.wait_for_timeout(500)
            shot(page, "21b-contact-copied")
        else:
            scroll_section_to(page, "how", 0.25)
            wait_active(page, "how")
            page.wait_for_timeout(900)
            shot(page, "20-mobile-section-indicator")
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(600)
            open_support(page)
            page.wait_for_timeout(600)
            shot(page, "19-mobile-support-panel-default")
            page.keyboard.press("Escape")
            page.locator("dialog.support").wait_for(state="detached")
            page.evaluate(TEST_CONTACTS)
            open_support(page)
            page.wait_for_timeout(600)
            shot(page, "19b-mobile-support-panel-contacts")
        context.close()


def responsive(browser):
    for label, (width, height) in VIEWPORTS.items():
        context = browser.new_context(viewport={"width": width, "height": height}, locale="fa-IR")
        page = context.new_page()
        watch(page)
        login(page)
        bad = []
        for route in ROUTES:
            if route in ("login", "register", "forgot"):
                continue
            go(page, route)
            over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            if over > 0:
                bad.append(f"{route or '/'}(+{over}px)")
            if label in ("desktop", "tablet", "mobile"):
                settle(page)
                page.screenshot(path=OUT / f"{label}-{(route or 'home').replace('/', '_')}.png", full_page=True)
        page.evaluate("ZO.services.auth.logout()")
        for route in ("", "login", "register", "forgot", "projects"):
            page.goto("about:blank")
            go(page, route)
            over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            if over > 0:
                bad.append(f"public:{route or '/'}(+{over}px)")
            if label in ("desktop", "mobile"):
                page.screenshot(path=OUT / f"{label}-public-{route or 'home'}.png", full_page=True)
        check(f"بدون سرریز افقی: {label} {width}x{height}", lambda: expect(not bad, ", ".join(bad)))
        context.close()

    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True)
    page = context.new_page()
    watch(page)

    def mobile_nav():
        login(page)
        page.get_by_role("button", name="منو", exact=True).click()
        page.locator(".sidebar").get_by_role("link", name="نمونه‌کارها").click()
        page.wait_for_url("**#/portfolio")
        page.locator(".bottom-nav").get_by_role("link", name="پیام‌ها").click()
        page.locator(".chat__item").first.click()
        page.locator(".chat--open").wait_for()
        expect(page.locator(".chat__list").is_hidden(), "فهرست گفت‌وگو در موبایل پنهان نشد")
        page.locator(".chat__back").click()
        page.locator(".chat__list").wait_for()
        page.evaluate("ZO.services.auth.logout()")
        go(page, "projects")
        page.get_by_role("button", name="منوی اصلی").click()
        page.get_by_role("navigation", name="ناوبری اصلی").get_by_role("link", name="افراد").click()
        page.wait_for_url("**#/people")

    check("ناوبری موبایل", mobile_nav)
    context.close()


with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(viewport={"width": 1440, "height": 900}, locale="fa-IR")
    page = context.new_page()
    watch(page)
    functional(page)
    context.close()
    for name, fn in [("ساختار و دسترس‌پذیری پایه همه صفحه‌ها", structure), ("چیدمان دسکتاپ: منو و کانبان", layout_controls),
                     ("لوگو، favicon، مرجع و فونت", brand_assets), ("نمایش هنگام اسکرول پایین و بالا", scroll_motion),
                     ("حذف دکمه شناور بازگشت به بالا", old_back_to_top_removed), ("دکمه شناور پشتیبانی: باز/بسته، Esc، کلیک بیرون، تمرکز", support_fab),
                     ("نشانگر عمودی بخش‌ها: بالا/پایین/کلیک/صفحه‌کلید", section_nav), ("پیکربندی نشانگر: افزودن، حذف، نام، ترتیب", section_nav_config),
                     ("درخشش و رنگ برند", glow_and_brand), ("اسکرول نرم پیوندهای داخلی", anchors), ("انیمیشن آیکون و منو", icon_motion)]:
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()
        watch(page)
        check(name, lambda: fn(page))
        context.close()
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    page = context.new_page()
    watch(page)
    check("کارت‌های تماس: خالی، نامعتبر، پیکربندی‌شده، پیوند، کپی", lambda: support_contacts(page, context))
    context.close()
    for label, size in (("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844})):
        context = browser.new_context(viewport=size)
        page = context.new_page()
        watch(page)
        check(f"فاصله دکمه شناور از کنترل‌ها در انتهای همه صفحه‌ها ({label})", lambda: fab_clearance(page, label))
        context.close()
    check("پنل و نشانگر در ۶ عرض: جاشدن، سرریز، هم‌پوشانی", lambda: overlaps(browser))
    responsive(browser)
    check("رعایت prefers-reduced-motion", lambda: reduced_motion(browser))
    check("ثبت تصاویر تحویل", lambda: showcase(browser))
    check("ثبت تصاویر ۰٫۳", lambda: showcase_v03(browser))
    browser.close()

check("بدون خطا یا هشدار کنسول", lambda: expect(not errors, " | ".join(sorted(set(errors))[:8])))
for ok, name, detail in results:
    print(("PASS " if ok else "FAIL ") + name + (f" -> {detail}" if detail else ""))
failed = sum(not ok for ok, *_ in results)
print(f"\n{len(results) - failed} passed, {failed} failed")
sys.exit(1 if failed else 0)
