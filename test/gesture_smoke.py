"""Smoke tests of dist/swipe-cards.js in the mock host (test/host.html), Chromium with emulated touch.

    python3 cards/test/gesture_smoke.py            # 12 checks
    python3 cards/test/gesture_smoke.py --shots    # also one screenshot per card, light and dark, into test/shots/

Touch is sent with CDP Input.dispatchTouchEvent. The host page is served from cards/ on a local port.
"""
import functools
import http.server
import os
import sys
import threading
import time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SHOTS = os.path.join(HERE, "shots")
WIDTH = 380


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}"


class Fail(Exception):
    pass


class Page:
    def __init__(self, browser, base, theme="light", reduced=False):
        self.theme = theme
        self.ctx = browser.new_context(viewport={"width": 390, "height": 900}, device_scale_factor=2,
                                       has_touch=True, is_mobile=True,
                                       reduced_motion="reduce" if reduced else "no-preference")
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on("console", lambda m: self.errors.append(m.text) if m.type == "error" else None)
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.goto(f"{base}/test/host.html?w={WIDTH}&theme={theme}")
        self.page.wait_for_function("window.__ready")
        self.frame = [f for f in self.page.frames if f != self.page.main_frame][0]
        self.frame.wait_for_selector(".sc-foot")
        self.page.wait_for_timeout(80)
        self.cdp = self.ctx.new_cdp_session(self.page)

    def js(self, expr, arg=None):
        return self.frame.evaluate(expr, arg)

    def caption(self):
        return self.js("document.querySelector('.sc-cap').textContent")

    def pressed(self):
        return self.js("[...document.querySelectorAll('.elicit-pill[aria-pressed=true]')].map(e=>e.dataset.value)")

    def visible_buttons(self):
        return self.js("[...document.querySelectorAll('.sc-foot button,.elicit-footer button')]"
                       ".filter(b=>b.offsetParent).map(b=>b.textContent.trim())")

    def transform(self):
        return self.js("document.querySelector('form.elicit').style.transform")

    def centre(self, sel):
        b = self.page.frame_locator("#widget").locator(sel).first.bounding_box()
        if not b:
            raise Fail(f"no box for {sel}")
        return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

    def grip(self):
        return self.centre(".sc-card:not(.sc-off) .elicit-question")

    def touch(self, kind, x=None, y=None):
        pts = [] if kind in ("touchEnd", "touchCancel") else [{"x": round(x, 1), "y": round(y, 1), "id": 1}]
        self.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": pts})

    def settle(self):
        self.page.wait_for_timeout(30)
        self.frame.wait_for_function("(()=>{const f=document.querySelector('form.elicit');"
                                     "return !f.classList.contains('sc-anim')&&!f.style.transform})()", timeout=3000)
        self.page.wait_for_timeout(450)  # past the click guard

    def drag(self, dx, dy=0, steps=6, step_ms=12, end=True):
        sx, sy = self.grip()
        self.touch("touchStart", sx, sy)
        for n in range(1, steps + 1):
            self.page.wait_for_timeout(step_ms)
            self.touch("touchMove", sx + dx * n / steps, sy + dy * n / steps)
        if end:
            self.touch("touchEnd")
            self.page.wait_for_timeout(40)

    def swipe(self, dx):
        self.drag(dx, 6)
        self.settle()

    def tap(self, sel):
        x, y = self.centre(sel)
        self.touch("touchStart", x, y)
        self.page.wait_for_timeout(40)
        self.touch("touchEnd")
        self.page.wait_for_timeout(60)
        self.settle()

    def mouse_drag(self, dx, dy=0, steps=8, step_ms=12, hold_ms=0):
        sx, sy = self.grip()
        m = self.page.mouse
        m.move(sx, sy)
        m.down()
        self.page.wait_for_timeout(hold_ms)
        for n in range(1, steps + 1):
            self.page.wait_for_timeout(step_ms)
            m.move(sx + dx * n / steps, sy + dy * n / steps)
        m.up()
        self.page.wait_for_timeout(40)

    def wheel(self, dx, dy=0, times=1, step_ms=16):
        sx, sy = self.grip()
        self.page.mouse.move(sx, sy)
        for _ in range(times):
            self.page.mouse.wheel(dx, dy)
            self.page.wait_for_timeout(step_ms)

    def row(self, k):
        return f".sc-card:not(.sc-off) .elicit-pill:nth-of-type({k + 1})"

    def press(self, label):
        self.page.frame_locator("#widget").locator(".sc-foot button:visible, .elicit-footer button:visible",
                                                   has_text=label).first.tap()
        self.page.wait_for_timeout(60)
        self.settle()

    def close(self):
        self.ctx.close()


def eq(name, got, want):
    if got != want:
        raise Fail(f"{name}: got {got!r}, want {want!r}")


def ok(name, cond, detail=""):
    if not cond:
        raise Fail(f"{name} {detail}")


# ---------------- checks ----------------
def c_tap_chooses_and_advances(p):
    p.tap(p.row(1))
    eq("pressed", p.pressed(), ["Systematic review"])
    eq("caption", p.caption(), "2 of 4")


def c_right_swipe_is_first_option(p):
    p.swipe(120)
    eq("pressed", p.pressed(), ["Ten papers"])
    eq("caption", p.caption(), "2 of 4")


def c_left_swipe_skips(p):
    p.swipe(-120)
    eq("pressed", p.pressed(), [])
    eq("caption", p.caption(), "2 of 4")


def c_short_drag_springs_back(p):
    p.drag(50, 0, steps=10, step_ms=40, end=False)
    stamp = p.js("(()=>{const s=document.querySelector('.sc-stamp'),h=document.querySelector('.elicit-header');"
                 "return [s.textContent,+getComputedStyle(s).opacity,s.getBoundingClientRect().top>=h.getBoundingClientRect().bottom]})()")
    eq("stamp text", stamp[0], "Ten papers")
    ok("stamp fully visible from 40 px of drag", stamp[1] >= 0.99, stamp)
    ok("stamp below the header", stamp[2])
    p.touch("touchEnd")
    p.settle()
    eq("caption", p.caption(), "1 of 4")
    eq("transform", p.transform(), "")
    eq("pressed", p.pressed(), [])


def c_vertical_drag_does_nothing(p):
    y0 = p.page.evaluate("scrollY")
    p.drag(10, -200, steps=8)
    p.settle()
    eq("caption", p.caption(), "1 of 4")
    eq("pressed", p.pressed(), [])
    ok("page scrolled", p.page.evaluate("scrollY") > y0 + 50, p.page.evaluate("scrollY"))


def c_several_answers_need_done(p):
    for _ in range(3):
        p.swipe(-120)
    eq("caption", p.caption(), "4 of 4")
    ok("square indicators and hint", p.js("!!document.querySelector('.sc-multi:not(.sc-off) .sc-hint')"))
    eq("no Done yet", p.visible_buttons(), ["Back", "Skip"])
    p.swipe(120)
    eq("right swipe with nothing ticked stays", p.caption(), "4 of 4")
    p.tap(p.row(0))
    p.tap(p.row(2))
    eq("taps do not advance", p.caption(), "4 of 4")
    eq("Done appears", p.visible_buttons(), ["Back", "Skip", "Done"])
    p.press("Done")
    eq("summary", p.caption(), "Your answers")
    eq("ticked", p.pressed(), ["Summary", "Raw data"])


def c_back_restores_state(p):
    p.tap(p.row(2))
    p.press("Back")
    eq("caption", p.caption(), "1 of 4")
    eq("pressed", p.pressed(), ["Three papers"])
    eq("buttons", p.visible_buttons(), ["Skip", "Continue"])
    p.press("Skip")
    eq("skip after Back unpresses", p.pressed(), [])


def c_note_then_continue(p):
    p.tap(".sc-card:not(.sc-off) textarea")
    ok("note focused", p.js("document.activeElement.tagName") == "TEXTAREA")
    p.page.keyboard.insert_text("Only HCI venues")
    p.page.keyboard.press("Enter")
    p.page.keyboard.insert_text("and the last five years")
    p.page.keyboard.press("ArrowRight")
    eq("arrow key in the note does not swipe", p.caption(), "1 of 4")
    eq("buttons", p.visible_buttons(), ["Skip", "Continue"])
    p.press("Continue")
    eq("caption", p.caption(), "2 of 4")
    eq("no option", p.pressed(), [])


def c_summary_and_host_send(p):
    p.swipe(120)
    for _ in range(3):
        p.swipe(-120)
    eq("caption", p.caption(), "Your answers")
    rows = p.js("[...document.querySelectorAll('.sc-sum .sc-row')].map(r=>r.textContent)")
    eq("rows", len(rows), 4)
    ok("first answered", "Ten key papers" in rows[0], rows[0])
    ok("second skipped", rows[1].endswith("Skipped"), rows[1])
    eq("footer", p.visible_buttons(), ["Back", "Continue"])
    eq("Back first in host footer", p.js("document.querySelector('.elicit-footer').firstElementChild.textContent"), "Back")
    ok("More questions shown", p.js("!!document.querySelector('[data-name=next] .elicit-pill').offsetParent"))
    eq("nothing sent yet", p.js("window.__shellSent||[]"), [])
    p.press("Continue")
    sent = p.js("window.__shellSent||[]")
    eq("one line sent by the host", len(sent), 1)
    ok("line", sent[0].startswith("Study plan details — Literature: Ten papers"), sent[0])


def c_adopted_button_look(p):
    got = p.js("""(()=>{const k=['paddingLeft','borderTopLeftRadius','height','backgroundColor','color'];
      const f=document.querySelector('.elicit-footer');f.classList.remove('sc-off');
      const pick=s=>{const c=getComputedStyle(document.querySelector(s));return k.map(x=>c[x])};
      const r=[pick('.elicit-skip'),pick('.sc-foot .sc-ghost'),pick('.elicit-submit')];f.classList.add('sc-off');
      return r})()""")
    eq("Skip like the host Skip", got[1], got[0])
    eq("phone sizes adopted", got[0][:3], ["13px", "8px", "36px"])
    p.tap(p.row(0))
    p.press("Back")
    prim = p.js("(()=>{const c=getComputedStyle(document.querySelector('.sc-primary'));return [c.paddingLeft,c.borderTopLeftRadius,c.height,c.backgroundColor,c.color]})()")
    eq("Continue like the host Continue", prim, got[2])
    css = p.js("SwipeCards.adoptFromComputed(document.querySelector('form.elicit'))")
    ok("computed fallback carries the sizes", "padding:0px 13px" in css and "height:36px" in css, css[:160])


def c_mouse_drag_right_is_first_option(p):
    p.mouse_drag(120)
    p.settle()
    eq("pressed", p.pressed(), ["Ten papers"])
    eq("caption", p.caption(), "2 of 4")


def c_mouse_drag_left_skips(p):
    p.mouse_drag(-120)
    p.settle()
    eq("pressed", p.pressed(), [])
    eq("caption", p.caption(), "2 of 4")


def c_mouse_slow_click_still_chooses(p):
    x, y = p.centre(p.row(1))
    p.page.mouse.move(x, y)
    p.page.mouse.down()
    p.page.wait_for_timeout(700)
    p.page.mouse.up()
    p.settle()
    eq("pressed", p.pressed(), ["Systematic review"])
    eq("caption", p.caption(), "2 of 4")


def c_mouse_short_drag_springs_back(p):
    p.mouse_drag(50, steps=10, step_ms=40)
    p.settle()
    eq("caption", p.caption(), "1 of 4")
    eq("transform", p.transform(), "")
    eq("pressed", p.pressed(), [])


def c_trackpad_swipes_once_per_scroll(p):
    p.wheel(-30, times=5)            # fingers to the right
    p.wheel(-30, times=12)           # the rest of the same scroll
    p.settle()
    eq("pressed", p.pressed(), ["Ten papers"])
    eq("caption after one scroll", p.caption(), "2 of 4")
    p.wheel(30, times=10)            # fingers to the left (the emulated screen halves the deltas)
    p.settle()
    eq("caption after the second scroll", p.caption(), "3 of 4")


def c_trackpad_short_scroll_springs_back(p):
    p.wheel(-20, times=2)
    ok("card follows the fingers", p.transform().startswith("translateX(") and "translateX(0px)" not in p.transform(),
       p.transform())
    p.settle()
    eq("caption", p.caption(), "1 of 4")
    eq("transform", p.transform(), "")
    eq("pressed", p.pressed(), [])


def c_trackpad_vertical_scroll_passes(p):
    y0 = p.page.evaluate("scrollY")
    p.wheel(4, 120, times=4)
    p.settle()
    eq("caption", p.caption(), "1 of 4")
    ok("page scrolled", p.page.evaluate("scrollY") > y0 + 50, p.page.evaluate("scrollY"))


def c_no_console_errors(p):
    p.swipe(120)
    p.page.keyboard.press("Tab")
    p.swipe(-120)
    p.press("Back")
    eq("errors", p.errors, [])


CHECKS = [c_tap_chooses_and_advances, c_right_swipe_is_first_option, c_left_swipe_skips,
          c_short_drag_springs_back, c_vertical_drag_does_nothing, c_several_answers_need_done,
          c_back_restores_state, c_note_then_continue, c_summary_and_host_send, c_adopted_button_look,
          c_mouse_drag_right_is_first_option, c_mouse_drag_left_skips, c_mouse_slow_click_still_chooses,
          c_mouse_short_drag_springs_back, c_trackpad_swipes_once_per_scroll,
          c_trackpad_short_scroll_springs_back, c_trackpad_vertical_scroll_passes, c_no_console_errors]


def shots(browser, base):
    os.makedirs(SHOTS, exist_ok=True)
    out = []
    for theme in ("light", "dark"):
        p = Page(browser, base, theme)
        n = 1
        while True:
            p.settle()
            b = p.page.locator("#slot").bounding_box()
            path = os.path.join(SHOTS, f"card{n}-{theme}.png")
            p.page.screenshot(path=path, clip={"x": 0, "y": max(0, b["y"] - 10), "width": 390, "height": b["height"] + 20},
                              full_page=True)
            out.append(path)
            if p.caption() == "Your answers":
                break
            if n == 1:
                p.drag(60, 0, steps=8, step_ms=30, end=False)
                path = os.path.join(SHOTS, f"drag-{theme}.png")
                p.page.screenshot(path=path, clip={"x": 0, "y": max(0, b["y"] - 10), "width": 390, "height": b["height"] + 20},
                                  full_page=True)
                out.append(path)
                p.touch("touchEnd")
                p.settle()
            if n == 2:
                p.tap(".sc-card:not(.sc-off) textarea")
                p.page.keyboard.insert_text("\n".join(f"Line {k} of a long note" for k in range(1, 13)))
                p.page.keyboard.press("Escape")
                p.js("document.activeElement.blur()")
                p.settle()
                b = p.page.locator("#slot").bounding_box()
                path = os.path.join(SHOTS, f"note-{theme}.png")
                p.page.screenshot(path=path, clip={"x": 0, "y": max(0, b["y"] - 10), "width": 390, "height": b["height"] + 20},
                                  full_page=True)
                out.append(path)
            if p.js("!!document.querySelector('.sc-multi:not(.sc-off)')"):
                p.tap(p.row(0))
                p.tap(p.row(1))
                b = p.page.locator("#slot").bounding_box()
                path = os.path.join(SHOTS, f"card{n}-ticked-{theme}.png")
                p.page.screenshot(path=path, clip={"x": 0, "y": max(0, b["y"] - 10), "width": 390, "height": b["height"] + 20},
                                  full_page=True)
                out.append(path)
                p.press("Done")
            elif n == 2:
                p.press("Continue")
            else:
                p.swipe(120)
            n += 1
        p.close()
    return out


def main():
    srv, base = serve()
    t0 = time.time()
    passed = failed = 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for c in CHECKS:
            p = Page(browser, base)
            try:
                c(p)
                passed += 1
                print(f"PASS {c.__name__[2:]}")
            except Exception as e:  # noqa: BLE001
                failed += 1
                print(f"FAIL {c.__name__[2:]}: {e}")
            finally:
                p.close()
        p = Page(browser, base, reduced=True)
        try:
            p.swipe(120)
            eq("reduced motion: right swipe still moves on", p.caption(), "2 of 4")
            eq("reduced motion: no transition class left", p.js("document.querySelector('form.elicit').className"), "elicit sc-on")
            passed += 1
            print("PASS reduced_motion")
        except Exception as e:  # noqa: BLE001
            failed += 1
            print(f"FAIL reduced_motion: {e}")
        p.close()
        if "--shots" in sys.argv:
            for path in shots(browser, base):
                print("shot", os.path.relpath(path, ROOT))
        browser.close()
    srv.shutdown()
    print(f"{passed} passed, {failed} failed in {time.time() - t0:.1f} s")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
