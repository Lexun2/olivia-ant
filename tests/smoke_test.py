"""Быстрая браузерная проверка «Муравья Оливии».

Запуск из корня проекта:
    python tests/smoke_test.py
Нужны playwright и установленный Chromium:
    python -m pip install playwright
    python -m playwright install chromium
"""

from __future__ import annotations

import json
import math
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
TITLE = "Муравей Оливии — побег со стола"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        pass


def start_server():
    handler = partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/"


def attach_error_collector(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
    page.on(
        "console",
        lambda msg: errors.append(f"console.error: {msg.text}") if msg.type == "error" else None,
    )
    return errors


def wait_mode(page, mode, timeout=9000):
    page.wait_for_function("(m) => window.__oliviaAnt.state.mode === m", arg=mode, timeout=timeout)
    page.wait_for_timeout(90)


def snapshot(page):
    return page.evaluate(
        """() => {
          const s = window.__oliviaAnt.state;
          return {
            mode: s.mode, levelIndex: s.levelIndex, levelId: s.level.id,
            timeLeft: +s.timeLeft.toFixed(3), inkPct: Math.round(s.inkLeft / s.inkInitial * 100),
            strokes: s.strokes.length, drawing: Boolean(s.activeStroke), pointerHeld: s.activePointerId !== null,
            cooldown: +s.cooldownLeft.toFixed(3), strokeTime: +s.strokeTime.toFixed(3),
            overlay: document.getElementById('overlay').dataset.mode,
            overlayHidden: document.getElementById('overlay').hidden,
            primary: document.getElementById('primaryLabel').textContent,
            ovPrimary: document.getElementById('ovPrimaryLabel').textContent,
            penLabel: document.getElementById('penLabel').textContent,
            penValue: document.getElementById('penValue').textContent,
            penVisible: document.getElementById('penMeter').classList.contains('is-visible'),
            holes: s.holes.length,
            gnawCount: s.ants.filter(a => a.gnaw).length,
            chewingCount: s.ants.filter(a => a.gnaw && a.gnaw.chewing).length,
            dialogOpen: document.getElementById('helpDialog').open,
            activeId: document.activeElement ? document.activeElement.id : '',
            title: document.title,
            brand: document.querySelector('.brand__name').innerText.replace(/\\n/g, ' '),
            stage: (() => { const r = document.getElementById('gameStage').getBoundingClientRect(); return {w: r.width, h: r.height}; })(),
          };
        }"""
    )


def draw_loop(page, extra_units=47, pointer_type="mouse"):
    """Быстрая обводка муравья через Pointer Events (тем же обработчикам, что и мышь)."""
    result = page.evaluate(
        """({ extraUnits, pointerType }) => {
          const c = document.getElementById('gameCanvas');
          const r = c.getBoundingClientRect();
          const m = window.__oliviaAnt;
          const u = m.world.unit;
          const ants = m.getAnts();
          const bounds = [];
          function fire(type, x, y, buttons) {
            c.dispatchEvent(new PointerEvent(type, {
              bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y,
              pointerId: 77, pointerType, isPrimary: true, button: 0, buttons
            }));
          }
          for (const ant of ants) {
            const R = ant.radius + extraUnits * u;
            fire('pointerdown', ant.x + R, ant.y, 1);
            for (let k = 1; k <= 34; k++) {
              const a = (Math.PI * 2 * k) / 32;
              fire('pointermove', ant.x + Math.cos(a) * R, ant.y + Math.sin(a) * R, 1);
            }
            fire('pointerup', ant.x + R, ant.y, 0);
            bounds.push({ cx: ant.x, cy: ant.y, R });
          }
          return { bounds, strokes: m.state.strokes.length, inkPct: Math.round(m.state.inkLeft / m.state.inkInitial * 100) };
        }""",
        {"extraUnits": extra_units, "pointerType": pointer_type},
    )
    return result


def check(condition, message):
    if not condition:
        raise AssertionError(message)
    print(f"  ok  {message}")


def run_desktop(browser, base):
    print("1. Загрузка, старт и замкнутая стена")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ru-RU")
    page = ctx.new_page()
    errors = attach_error_collector(page)
    page.goto(base, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)

    s = snapshot(page)
    check(s["mode"] == "ready" and s["levelIndex"] == 0, "игра открывается на первом задании")
    check(s["title"] == TITLE and s["brand"] == "Муравей Оливии", "название в заголовке и шапке — «Муравей Оливии»")
    check(s["penVisible"] is False, "индикатор пера скрыт до старта")
    check(page.locator(".brand__name").inner_text().replace("\n", " ") == "Муравей Оливии", "логотип отображается полностью")
    pwa = page.evaluate(
        """async () => {
          const appleLink = document.querySelector('link[rel="apple-touch-icon"]');
          const manifestLink = document.querySelector('link[rel="manifest"]');
          if (!appleLink || !manifestLink) return null;
          const apple = new Image();
          apple.src = appleLink.href;
          await apple.decode();
          const manifest = await (await fetch(manifestLink.href)).json();
          const icons = [];
          for (const icon of manifest.icons) {
            const img = new Image();
            img.src = new URL(icon.src, manifestLink.href).href;
            await img.decode();
            icons.push({ w: img.naturalWidth, h: img.naturalHeight, purpose: icon.purpose || 'any' });
          }
          return {
            appleHref: appleLink.href,
            apple: [apple.naturalWidth, apple.naturalHeight],
            name: manifest.name,
            display: manifest.display,
            start: manifest.start_url,
            icons,
            capable: document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content,
            title: document.querySelector('meta[name="apple-mobile-web-app-title"]')?.content,
          };
        }"""
    )
    check(
        pwa is not None and pwa["apple"] == [180, 180] and pwa["appleHref"].endswith("/assets/icons/apple-touch-icon.png"),
        "для iPhone подключена apple-touch-icon 180×180",
    )
    check(
        pwa["name"] == "Муравей Оливии"
        and pwa["display"] == "standalone"
        and pwa["capable"] == "yes"
        and pwa["title"] == "Муравей Оливии"
        and [(i["w"], i["h"], i["purpose"]) for i in pwa["icons"]]
        == [(192, 192, "any"), (512, 512, "any"), (512, 512, "maskable")],
        "manifest и иконки 192/512/maskable настроены для установки на телефон",
    )
    check(page.evaluate("document.documentElement.scrollWidth === innerWidth"), "нет горизонтальной прокрутки на 1440×900")

    page.locator("#primaryBtn").click()
    page.wait_for_timeout(200)
    s = snapshot(page)
    check(s["mode"] == "countdown", "после нажатия «Начать игру» идёт обратный отсчёт")
    wait_mode(page, "playing")
    page.wait_for_timeout(120)
    s = snapshot(page)
    check(s["mode"] == "playing" and s["penVisible"] and s["penLabel"] == "Перо", "после отсчёта игра идёт, виден заряд пера")

    loop = draw_loop(page, extra_units=47)
    page.wait_for_timeout(150)
    s = snapshot(page)
    check(s["strokes"] == 1 and s["inkPct"] < 100, "замкнутая линия нарисована и потратила чернила")
    check(page.locator("#antBubble").evaluate("el => !el.classList.contains('is-visible')"), "подсказка-облачко исчезает после первой линии")

    bounds = loop["bounds"][0]
    page.wait_for_timeout(1250)
    containment = page.evaluate(
        """(b) => {
          const m = window.__oliviaAnt;
          return m.state.mode === 'playing' && m.getAnts().every((a, i) =>
            Math.hypot(a.x - b[i].cx, a.y - b[i].cy) < b[i].R - 2
          );
        }""",
        loop["bounds"],
    )
    check(containment, "муравей остаётся внутри замкнутой чернильной стены")

    print("2. Пауза, памятка и изменение размера окна")
    page.keyboard.press("p")
    page.wait_for_timeout(220)
    a = snapshot(page)
    page.wait_for_timeout(350)
    b = snapshot(page)
    check(a["mode"] == "paused" and a["overlay"] == "paused", "P ставит игру на паузу и показывает плашку")
    check(abs(a["timeLeft"] - b["timeLeft"]) < 0.002, "на паузе таймер не идёт")
    page.keyboard.press("p")
    page.wait_for_timeout(220)
    check(snapshot(page)["mode"] == "playing", "повторное P продолжает игру")

    page.locator("#helpBtn").click()
    page.wait_for_timeout(250)
    s = snapshot(page)
    check(s["dialogOpen"] and s["mode"] == "paused", "открытая во время игры памятка автоматически ставит паузу")
    page.locator("#helpCloseBtn").click()
    page.wait_for_timeout(220)
    s = snapshot(page)
    check(not s["dialogOpen"] and s["mode"] == "paused" and s["activeId"] == "ovPrimary", "после памятки фокус возвращается к «Продолжить»")
    page.locator("#ovPrimary").click()
    page.wait_for_timeout(220)
    check(snapshot(page)["mode"] == "playing", "игра продолжается после памятки")

    page.set_viewport_size({"width": 1280, "height": 720})
    page.wait_for_timeout(650)
    s = snapshot(page)
    check(s["mode"] == "paused" and s["overlay"] == "paused", "изменение размера окна во время игры ставит паузу")
    check(s["strokes"] == 1, "нарисованная линия сохраняется при изменении размера")
    in_field = page.evaluate(
        """() => { const m = window.__oliviaAnt, f = m.world.field; return m.getAnts().every(a => a.x >= f.x && a.x <= f.x + f.w && a.y >= f.y && a.y <= f.y + f.h); }"""
    )
    check(in_field, "после масштабирования муравей остаётся на листе")
    page.locator("#ovPrimary").click()
    page.wait_for_timeout(200)
    check(snapshot(page)["mode"] == "playing", "после изменения размера можно продолжить")

    print("3. Победа, следующий уровень и поражение")
    page.evaluate("window.__oliviaAnt.finishWinForTest()")
    page.wait_for_timeout(350)
    s = snapshot(page)
    check(s["mode"] == "won" and s["overlay"] == "won" and not s["overlayHidden"], "победа показывает итоговую плашку")
    check(s["primary"] == "Следующий уровень" and s["ovPrimary"] == "Следующий уровень", "после победы предлагается следующий уровень")
    saved = page.evaluate("JSON.parse(localStorage.getItem('olivia-ant-save-v1') || '{}')")
    check(1 in saved.get("completed", []), "прогресс сохраняется в localStorage")
    page.locator("#ovPrimary").click()
    wait_mode(page, "playing")
    check(snapshot(page)["levelIndex"] == 1, "кнопка «Следующий уровень» запускает второе задание")
    page.evaluate("window.__oliviaAnt.finishLossForTest()")
    wait_mode(page, "lost", timeout=2500)
    page.wait_for_timeout(300)
    s = snapshot(page)
    check(s["overlay"] == "lost" and s["ovPrimary"] == "Попробовать снова", "побег Усача за рамку показывает плашку поражения")
    page.locator("#ovSecondary").click()
    page.wait_for_timeout(220)
    s = snapshot(page)
    check(s["mode"] == "ready" and s["overlayHidden"] and not page.locator(".level-btn").first.is_disabled(), "«К заданиям» возвращает выбор уровней")
    check(errors == [], f"в консоли нет ошибок: {errors}")
    ctx.close()


def run_gnawing(browser, base):
    print("4. Усач грызёт стену: 3 секунды, дыра и проход сквозь неё")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ru-RU")
    page = ctx.new_page()
    errors = attach_error_collector(page)
    page.goto(base, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(150)
    page.evaluate("window.__oliviaAnt.startLevel(0)")
    wait_mode(page, "playing")
    page.wait_for_timeout(100)

    loop = draw_loop(page, extra_units=42)
    b = loop["bounds"][0]
    after_loop = page.evaluate(
        """() => {
          const m = window.__oliviaAnt;
          m.refreshNavigation();
          return { canExit: m.canExit(0), strokes: m.state.strokes.length, segments: m.state.segments.length };
        }"""
    )
    check(not after_loop["canExit"] and after_loop["strokes"] == 1, "замкнутый круг отрезает Усача от выхода")

    page.wait_for_function(
        "() => { const a = window.__oliviaAnt.state.ants[0]; return Boolean(a.gnaw && a.gnaw.chewing); }",
        timeout=2200,
    )
    chewing = page.evaluate(
        """() => {
          const m = window.__oliviaAnt, a = m.state.ants[0], g = a.gnaw;
          return { wallX: g.wallX, wallY: g.wallY, progress: g.progress, startedAt: g.startedAt, chewStartedAt: g.chewStartedAt };
        }"""
    )
    check(0 <= chewing["progress"] < 0.5, "запертый Усач подошёл к стене и начал грызть")

    page.wait_for_function("window.__oliviaAnt.getHoles().length >= 1", timeout=3800)
    hole = page.evaluate(
        """() => {
          const m = window.__oliviaAnt, h = m.getHoles()[0];
          const ant = m.state.ants[0];
          let minDist = Infinity;
          for (const s of m.getSegments()) {
            const dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
            const t = l2 > 0 ? Math.max(0, Math.min(1, ((h.x - s.ax) * dx + (h.y - s.ay) * dy) / l2)) : 0;
            minDist = Math.min(minDist, Math.hypot(h.x - (s.ax + dx * t), h.y - (s.ay + dy * t)));
          }
          const before = m.state.strokes.length;
          m.refreshNavigation();
          return {
            duration: h.completedAt - h.chewStartedAt,
            r: h.r,
            antRadius: ant.radius,
            wallHalf: m.world.wallHalf,
            minDist,
            strokesBefore: 1,
            strokesAfter: m.state.strokes.length,
            segmentsAfter: m.state.segments.length,
            canExit: m.canExit(0),
            antX: ant.x,
            antY: ant.y,
            mode: m.state.mode,
          };
        }"""
    )
    check(abs(hole["duration"] - 3.0) < 0.16, f"дыра появляется ровно после трёх секунд грызни ({hole['duration']:.2f} с)")
    check(hole["r"] > hole["antRadius"] + hole["wallHalf"], "дыра достаточно велика, чтобы муравей прошёл сквозь неё")
    check(hole["minDist"] > hole["r"] - 0.75 and hole["segmentsAfter"] < after_loop["segments"], "в стене действительно прорезан просвет, а не просто нарисован значок")
    check(hole["canExit"] and hole["mode"] == "playing", "после дыры у Усача снова появляется путь наружу")

    page.wait_for_function(
        "(b) => { const m = window.__oliviaAnt, a = m.state.ants[0]; return m.state.mode === 'playing' && Math.hypot(a.x - b.cx, a.y - b.cy) > b.R; }",
        arg=b,
        timeout=2600,
    )
    check(True, "Усач проходит сквозь прогрызенную дыру и выбирается из круга")

    # Несколько муравьёв в одном круге тоже грызут стену.
    page.evaluate("window.__oliviaAnt.startLevel(2)")
    wait_mode(page, "playing")
    page.wait_for_timeout(80)
    cluster = page.evaluate(
        """() => {
          const c = document.getElementById('gameCanvas'), r = c.getBoundingClientRect();
          const m = window.__oliviaAnt, u = m.world.unit, ants = m.getAnts();
          const cx = ants.reduce((sum, a) => sum + a.x, 0) / ants.length;
          const cy = ants.reduce((sum, a) => sum + a.y, 0) / ants.length;
          const R = Math.max(...ants.map(a => Math.hypot(a.x - cx, a.y - cy))) + ants[0].radius + 38 * u;
          function fire(type, x, y, buttons) {
            c.dispatchEvent(new PointerEvent(type, {
              bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y,
              pointerId: 79, pointerType: 'mouse', isPrimary: true, button: 0, buttons
            }));
          }
          fire('pointerdown', cx + R, cy, 1);
          for (let k = 1; k <= 44; k++) {
            const a = 2 * Math.PI * k / 40;
            fire('pointermove', cx + Math.cos(a) * R, cy + Math.sin(a) * R, 1);
          }
          fire('pointerup', cx + R, cy, 0);
          m.refreshNavigation();
          return { R, exits: m.state.ants.map((a, i) => m.canExit(i)) };
        }"""
    )
    check(not any(cluster["exits"]), "один круг может запереть всех троих муравьёв")
    page.wait_for_function(
        "() => window.__oliviaAnt.state.ants.every(a => a.gnaw && a.gnaw.chewing)",
        timeout=2400,
    )
    check(snapshot(page)["chewingCount"] == 3, "все запертые муравьи подходят к стене и выпускают клешни-зубцы")
    page.wait_for_function("window.__oliviaAnt.getHoles().length >= 1", timeout=3800)
    all_free = page.evaluate(
        """() => {
          const m = window.__oliviaAnt;
          m.refreshNavigation();
          return m.state.ants.every((a, i) => m.canExit(i)) && m.state.mode === 'playing';
        }"""
    )
    check(all_free, "как только один прогрыз дыру, остальные тоже могут выйти через неё")
    check(errors == [], f"в консоли нет ошибок: {errors}")
    ctx.close()


def run_pen_timing(browser, base):
    print("5. Перо: 0,4 секунды рисования, 0,5 секунды отдыха, затем снова рисование")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ru-RU")
    page = ctx.new_page()
    errors = attach_error_collector(page)
    page.goto(base, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(150)
    page.evaluate("window.__oliviaAnt.startLevel(0)")
    wait_mode(page, "playing")
    # Уводим муравья в правый верхний угол, чтобы он не мешал измерению в левом нижнем.
    safe = page.evaluate(
        """() => {
          const m = window.__oliviaAnt, a = m.state.ants[0], f = m.world.field, u = m.world.unit;
          a.target = { x: f.x + f.w - 40 * u, y: f.y + 50 * u };
          a.targetTtl = 10; a.steerTimer = 0; a.pulseAt = 999; a.alertAt = 999;
          const r = document.getElementById('gameCanvas').getBoundingClientRect();
          return { x: r.left + f.x + 120 * u, y: r.top + f.y + f.h - 70 * u };
        }"""
    )
    x, y = safe["x"], safe["y"]
    page.mouse.move(x, y)
    page.mouse.down()
    t0 = time.time()
    saw_draw = False
    saw_rest = False
    saw_resume = False
    rest_label_seen = False
    cooldown_peak = 0.0
    strokes_at_rest = None
    max_stroke_before_rest = 0.0
    stroke_time_at_rest = None
    for i in range(52):
        page.mouse.move(x + (i % 2) * 10 + (i % 4), y + (i % 3) * 2)
        page.wait_for_timeout(32)
        s = snapshot(page)
        cooldown_peak = max(cooldown_peak, s["cooldown"])
        if s["drawing"]:
            max_stroke_before_rest = max(max_stroke_before_rest, s["strokeTime"])
        if s["drawing"] and s["strokeTime"] > 0.12:
            saw_draw = True
        if saw_draw and s["cooldown"] > 0:
            saw_rest = True
            strokes_at_rest = s["strokes"] if strokes_at_rest is None else strokes_at_rest
            stroke_time_at_rest = max_stroke_before_rest if stroke_time_at_rest is None else stroke_time_at_rest
            if s["penLabel"] == "Отдых":
                rest_label_seen = True
        if saw_rest and s["drawing"] and s["strokes"] > (strokes_at_rest or 0):
            saw_resume = True
            break
        if time.time() - t0 > 2.6:
            break
    page.mouse.up()
    page.wait_for_timeout(100)
    s = snapshot(page)
    check(saw_draw, "непрерывная линия рисуется")
    check(
        saw_rest and 0.22 <= (stroke_time_at_rest or 0) <= 0.46,
        f"непрерывное рисование останавливается примерно на 0,4 с (последний замер {stroke_time_at_rest:.2f})",
    )
    check(saw_rest and 0.2 <= cooldown_peak <= 0.52, f"после рисования включается отдых около 0,5 с (наблюдалось {cooldown_peak:.2f})")
    check(rest_label_seen and s["penLabel"] == "Перо", "индикатор пера меняет «Перо» на «Отдых» и обратно")
    check(saw_resume and s["strokes"] >= 2 and s["cooldown"] == 0, "не отпуская кнопку, после отдыха перо снова начинает линию")
    check(errors == [], f"в консоли нет ошибок: {errors}")
    ctx.close()


def run_mobile(browser, base):
    print("6. Телефон: касание, адаптивная сетка и плашки результата")
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        has_touch=True,
        is_mobile=True,
        locale="ru-RU",
    )
    page = ctx.new_page()
    errors = attach_error_collector(page)
    page.goto(base, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    s = snapshot(page)
    check(s["mode"] == "ready" and s["title"] == TITLE, "мобильная версия загружается")
    check(page.evaluate("document.documentElement.scrollWidth === document.documentElement.clientWidth"), "на 390×844 нет горизонтальной прокрутки")
    check(page.locator(".brand__name").inner_text().replace("\n", " ") == "Муравей Оливии", "на телефоне логотип помещается в две строки")
    page.locator("#primaryBtn").tap()
    wait_mode(page, "playing")
    loop = draw_loop(page, extra_units=52, pointer_type="touch")
    page.wait_for_timeout(700)
    s = snapshot(page)
    check(s["strokes"] == 1 and s["drawing"] is False and s["pointerHeld"] is False, "касание рисует линию и корректно отпускается")
    check(s["penVisible"] and s["penLabel"] == "Перо", "на телефоне виден компактный индикатор пера")
    inside = page.evaluate(
        """(b) => { const m = window.__oliviaAnt; return m.state.mode === 'playing' && m.getAnts().every((a, i) => Math.hypot(a.x - b[i].cx, a.y - b[i].cy) < b[i].R - 2); }""",
        loop["bounds"],
    )
    check(inside, "касанием можно надёжно запереть Усача в замкнутой линии")

    page.evaluate("window.__oliviaAnt.finishWinForTest()")
    page.wait_for_timeout(420)
    metrics = page.evaluate(
        """() => {
          const st = document.getElementById('gameStage').getBoundingClientRect();
          const card = document.querySelector('.result-card').getBoundingClientRect();
          const btn = document.getElementById('ovPrimary').getBoundingClientRect();
          const ov = document.getElementById('overlay');
          return { fits: card.top >= st.top - 1 && card.bottom <= st.bottom + 1 && btn.bottom <= st.bottom + 1, scrollable: ov.scrollHeight > ov.clientHeight + 1 };
        }"""
    )
    check(metrics["fits"] and not metrics["scrollable"], "на телефоне победная плашка целиком помещается в поле")
    check(snapshot(page)["ovPrimary"] == "Следующий уровень", "на телефоне доступен следующий уровень")
    check(errors == [], f"в консоли нет ошибок: {errors}")
    ctx.close()


def run_file(browser):
    print("7. Запуск двойным кликом (file://)")
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ru-RU")
    page = ctx.new_page()
    errors = attach_error_collector(page)
    page.goto((ROOT / "index.html").as_uri(), wait_until="load")
    page.wait_for_timeout(900)
    s = snapshot(page)
    check(s["mode"] == "ready" and s["title"] == TITLE, "игра работает при открытии index.html напрямую")
    fonts = page.evaluate("({ status: document.fonts.status, titleFont: getComputedStyle(document.getElementById('levelTitle')).fontFamily, h: document.getElementById('levelTitle').getBoundingClientRect().height })")
    check(fonts["status"] == "loaded" and "Unbounded" in fonts["titleFont"] and fonts["h"] > 20, "локальные шрифты загружаются по file://")
    check(errors == [], f"в консоли нет ошибок: {errors}")
    ctx.close()


def main():
    server, base = start_server()
    print(f"Локальный сервер: {base}")
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            try:
                run_desktop(browser, base)
                run_gnawing(browser, base)
                run_pen_timing(browser, base)
                run_mobile(browser, base)
                run_file(browser)
            finally:
                browser.close()
        print("\nВсе проверки пройдены.")
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
