import XCTest

@MainActor final class Check: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari"), prefs = XCUIApplication(bundleIdentifier: "com.apple.Preferences"), host = XCUIApplication()
  lazy var app = safari
  let out = ProcessInfo.processInfo.environment["OUT"] ?? "/tmp", base = "http://localhost:8000"
  var n = 0, W = 402.0, H = 874.0
  override func setUp() async throws { continueAfterFailure = true }

  func say(_ s: String) { print("STEP \(String(format: "%.3f", Date().timeIntervalSince1970)) == \(s)") }
  func shot(_ name: String) { n += 1; let d = XCUIScreen.main.screenshot().pngRepresentation; do { try d.write(to: URL(fileURLWithPath: String(format: "%@/%02d-%@.png", out, n, name))) } catch { say("no picture: \(error)") } }
  func dump(_ a: XCUIApplication, _ name: String) { try? a.debugDescription.write(toFile: "\(out)/tree-\(name).txt", atomically: true, encoding: .utf8) }
  func rest(_ s: Double) { Thread.sleep(forTimeInterval: s) }
  func pt(_ x: Double, _ y: Double) -> XCUICoordinate { app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
  func tap(_ x: Double, _ y: Double) { say("tap \(Int(x)),\(Int(y))"); pt(x, y).tap() }
  func drag(_ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double, _ v: XCUIGestureVelocity = .default, hold: Double = 0) { say("drag \(Int(x1)),\(Int(y1)) to \(Int(x2)),\(Int(y2))"); pt(x1, y1).press(forDuration: 0.05, thenDragTo: pt(x2, y2), withVelocity: v, thenHoldForDuration: hold) }

  // what the page reports (ios-check/server.py writes it down)
  func log() -> String { (try? String(contentsOfFile: "\(out)/server.log", encoding: .utf8)) ?? "" }
  func count(_ s: String) -> Int { log().components(separatedBy: s).count - 1 }
  func sizes() -> [String: Any] { guard let l = log().components(separatedBy: "\n").last(where: { $0.contains(" SIZE ") }), let i = l.range(of: " SIZE ") else { return [:] }; return (try? JSONSerialization.jsonObject(with: Data(l[i.upperBound...].utf8)) as? [String: Any]) ?? [:] }
  func val(_ k: String) -> String { sizes()[k].map { "\($0)" } ?? "" }
  @discardableResult func until(_ what: String, _ secs: Double, _ f: () -> Bool) -> Bool { let t = Date(); while Date().timeIntervalSince(t) < secs { if f() { return true }; rest(0.25) }; say("NOT REACHED: \(what)"); return false }
  @discardableResult func state(_ s: String, _ secs: Double = 20) -> Bool { until("state \(s)", secs) { val("st") == s } }
  func js(_ s: String) { try? s.write(toFile: "\(out)/cmd.txt", atomically: true, encoding: .utf8); until("js", 6) { !FileManager.default.fileExists(atPath: "\(out)/cmd.txt") }; rest(0.3) }
  func folded() -> Bool { let a = Double(val("in").split(separator: "x").last ?? "0") ?? 0, b = Double(val("lvh")) ?? 0; return a > b - 6 }
  /// centre of a page element on the screen: the page's own numbers plus where the page starts
  func button(_ k: String) -> (Double, Double)? { let p = val(k).split(separator: " ").compactMap { Double($0) }; guard p.count == 4 else { return nil }; let w = app.webViews.firstMatch.frame; return (w.minX + (p[0] + p[2]) / 2, w.minY + (p[1] + p[3]) / 2) }

  func open(_ path: String) {
    for k in 1...4 {
      say("open \(path)"); let c = count("LOADED ")
      if app === host { host.launchArguments = ["-page", base + path, "-bars", mode]; host.launch() } else { XCUIDevice.shared.system.open(URL(string: base + path)!); _ = safari.wait(for: .runningForeground, timeout: 60) }
      if until("loaded", 75, { count("LOADED ") > c }) { break }; shot("not-loaded-\(k)")
    }
    rest(2); if app === safari { for l in ["Continue", "Not Now"] { let b = safari.buttons[l].firstMatch; if b.exists && b.isHittable { say("closing a sheet: \(l)"); b.tap(); rest(1) } } }
    let f = app.frame; W = f.width; H = f.height; say("app \(f) page \(app.webViews.firstMatch.frame)")
  }
  var mode = "chrome"

  /// Safari's tab layout: Settings, Apps, Safari
  func layout(_ name: String) {
    say("layout \(name)"); prefs.launch(); rest(2)
    func find(_ label: String) -> XCUIElement? { for _ in 0..<14 { for q in [prefs.buttons, prefs.cells, prefs.staticTexts] { let e = q[label].firstMatch; if e.exists && e.isHittable { return e } }; prefs.swipeUp(); rest(0.6) }; return nil }
    for l in ["Apps", "Safari", name] { if let e = find(l) { e.tap(); rest(1.2) } else { say("no \(l) row"); dump(prefs, "settings") } }
    shot("setting"); prefs.terminate()
  }

  /// how the browser behaves on a plain page that can be scrolled and is then held still
  func proto(_ tag: String) {
    open("/ios-check/proto.html?\(tag)"); shot("\(tag)-open"); if tag == "a" { dump(app, "browser") }
    drag(W / 2, H * 0.62, W / 2, H * 0.3); rest(2); shot("\(tag)-swiped"); say("folded \(folded())")
    say("slingshot pull, slow"); drag(W / 2, H * 0.45, W / 2, H * 0.75, .slow, hold: 0.6); rest(1.5); say("folded \(folded())"); shot("\(tag)-pulled")
    say("quick flick down"); drag(W / 2, H * 0.3, W / 2, H * 0.75, .fast); rest(1.5); say("folded \(folded())")
    say("steer"); drag(120, H * 0.7, 300, H * 0.7); rest(1); say("folded \(folded())")
    say("taps down to the bottom edge"); for y in stride(from: H - 110, through: H - 6, by: 13) { tap(W / 2, y); rest(1.2); if !folded() { say("BARS BACK after a tap \(Int(H - y)) from the bottom"); break } }; shot("\(tag)-tapped")
    say("swipe again"); drag(W / 2, H * 0.62, W / 2, H * 0.3); rest(2); say("folded \(folded())"); shot("\(tag)-again")
    say("taps at the top"); for y in [110.0, 95, 82, 70, 58] { tap(W / 2, y); rest(1.2); if !folded() { say("BARS BACK after a tap \(Int(y)) from the top"); break } }; shot("\(tag)-top")
  }

  /// the swipe the game asks for, until its cover is gone
  func swipe() { for k in 1...4 { drag(W / 2, H * 0.62, W / 2, H * 0.28); if until("cover gone", 25, { val("cov").isEmpty }) { rest(1.5); say("SWIPED, try \(k): window \(val("in")) edge \(val("edge")) picture \(val("pic"))"); return } } }
  func game(_ tag: String) {
    open("/play/?fast"); state("menu", 90); rest(6); shot("\(tag)-menu"); say("window \(val("in")) edge \(val("edge")) picture \(val("pic"))")
    for _ in 1...4 { tap(W / 2, H * 0.45); if state("idle", 15) { break } }; until("cover", 40) { !val("cov").isEmpty }; rest(1); shot("\(tag)-gate"); swipe(); shot("\(tag)-idle")
    say("the slingshot"); drag(W / 2, H * 0.5, W / 2, H * 0.78, .slow, hold: 0.4); state("run", 30); rest(3); shot("\(tag)-run"); say("window \(val("in")) edge \(val("edge")) picture \(val("pic")) cover \(val("cov"))")
    say("steer"); drag(W * 0.55, H * 0.72, W * 0.85, H * 0.72, .slow, hold: 1.2)
    say("pause"); js("gamePause()"); rest(1.5); shot("\(tag)-paused"); js("gameResume()"); state("run", 25)
    say("the folded bar is tapped"); let y = val("lvh") == "874" ? 76.0 : H - 30; tap(W / 2, y); if until("bars back", 40, { !val("cov").isEmpty }) { rest(1); shot("\(tag)-bars"); say("paused \(val("gp"))"); swipe(); state("run", 30); rest(2); shot("\(tag)-goes-on"); say("window \(val("in")) edge \(val("edge")) picture \(val("pic")) paused \(val("gp"))") }
    say("from the left edge"); let c = count("LOADED "); drag(2, H * 0.6, 230, H * 0.6); rest(2.5); say(count("LOADED ") > c ? "WENT BACK to another page" : "stayed"); shot("\(tag)-later")
    if !val("cov").isEmpty { swipe() }; js("window.__instantEnd=1;gPause=0;end()"); rest(4); shot("\(tag)-over"); for _ in 1...3 { tap(W / 2, H * 0.8); rest(3); if val("st") == "menu" { break } }; state("menu", 25); rest(3); shot("\(tag)-menu-after")
    for (n, a, z) in [("quests", "qShow(0)", "lbHide()"), ("settings", "toggleSet()", "toggleSet()"), ("prizes", "setTab('gacha')", ""), ("shop", "setTab('shop')", "setTab('garage')")] { js(a); rest(3); shot("\(tag)-\(n)"); if !z.isEmpty { js(z); rest(1) } }
    tap(W * 0.3, H - (val("lvh") == "874" ? 40 : 95)); rest(2.5); shot("\(tag)-tab-tapped"); say("window \(val("in")) errors \(val("err"))")
  }

  /// what is seen behind the folded bars
  func edges(_ tag: String) {
    for q in ["plain", "theme", "theme-hud", "theme-btn", "theme-bar", "theme-fixed"] { open("/ios-check/edge.html?\(q)"); drag(W / 2, H * 0.62, W / 2, H * 0.3); until("painted", 12) { log().contains(" \(q)\n") && log().contains("PAINTED") }; rest(2); say("folded \(folded())"); shot("\(tag)-\(q)") }
    drag(W / 2, H * 0.45, W / 2, H * 0.75, .slow, hold: 0.6); rest(1.5); say("after a pull: folded \(folded())"); shot("\(tag)-pulled")
  }
  /// does a pull ever get taken away from the page once it is held still?
  func pulls(_ tag: String) {
    open("/ios-check/edge.html?clear-theme"); let c = count("PAINTED"); for _ in 1...3 { drag(W / 2, H * 0.62, W / 2, H * 0.3); if until("painted", 12, { count("PAINTED") > c }) { break } }; rest(2)
    let a = count("TT touchend"), b = count("TT touchcancel"); for k in 0..<14 { let up = k % 7 == 6; drag(W / 2 + Double(k * 4), H * (up ? 0.6 : 0.5), W / 2 + Double(k * 4), H * (up ? 0.3 : 0.78), k % 2 == 0 ? .slow : .default, hold: k % 3 == 0 ? 0.4 : 0) }
    rest(2); say("PLAIN PAGE \(tag): lifted \(count("TT touchend") - a), taken away \(count("TT touchcancel") - b), of 14"); shot("\(tag)-pulls")
    open("/play/?fast"); state("menu", 90); rest(5); for _ in 1...4 { tap(W / 2, H * 0.45); if state("idle", 15) { break } }; until("cover", 40) { !val("cov").isEmpty }; rest(1); swipe(); var ok = 0
    for k in 1...6 { drag(W / 2, H * 0.5, W / 2, H * 0.78, k % 2 == 0 ? .slow : .default, hold: 0.4); if until("run after pull \(k)", 15, { val("st") == "run" }) { ok += 1 }; js("window.__instantEnd=1;gPause=0;if(st==='run')end()"); rest(2); js("document.querySelectorAll('#rsum').forEach((e)=>e.remove());if(st!=='idle'){st='menu';play()}"); state("idle", 15); rest(1.5) }
    say("THE GAME \(tag): \(ok) of 6 pulls launched, window \(val("in"))"); shot("\(tag)-pulls-game")
  }
  /// text fields: what the keyboard does to the page
  func typing(_ tag: String) {
    open("/play/?fast"); state("menu", 90); rest(6); shot("\(tag)-menu"); let up = val("svh") == "660"
    func field(_ k: String) { let p = val(k).split(separator: " ").compactMap { Double($0) }; guard p.count == 4 else { say("no \(k)"); return }; tap((p[0] + p[2]) / 2, (up ? (folded2() ? 106 : 122) : 62) + (p[1] + p[3]) / 2); rest(3); say("\(k): typing in \(val("act")) window \(val("in")) seen \(val("vv")) scrolled \(val("sy"))") }
    func folded2() -> Bool { (Double(val("in").split(separator: "x").last ?? "0") ?? 0) > 740 }
    for (n, a, k, z) in [("feedback", "fbOpen()", "fbt", "fbClose()"), ("rankings", "lbShow()", "lbi", "lbHide()")] {
      js(a); rest(2); shot("\(tag)-\(n)"); field(k); shot("\(tag)-\(n)-keys"); app.typeText("Hello"); rest(1.5); shot("\(tag)-\(n)-typed")
      if k == "fbt" { app.typeText("\nsecond line\nthird line"); rest(1.5); shot("\(tag)-\(n)-lines") }
      js(z); rest(3); shot("\(tag)-\(n)-closed"); say("closed: window \(val("in")) seen \(val("vv")) scrolled \(val("sy")) picture \(val("pic"))")
    }
    for _ in 1...4 { tap(W / 2, H * 0.45); if state("idle", 15) { break } }; until("cover", 40) { !val("cov").isEmpty }; rest(1); swipe(); shot("\(tag)-idle"); drag(W / 2, H * 0.5, W / 2, H * 0.78, .slow, hold: 0.4); state("run", 30); rest(2); shot("\(tag)-run")
  }
  /// turned sideways and back
  func sides(_ tag: String) {
    func turn(_ o: UIDeviceOrientation, _ name: String) { say("turned: \(name)"); XCUIDevice.shared.orientation = o; rest(6); let f = app.frame; W = f.width; H = f.height; note(name) }
    func note(_ name: String) { shot("\(tag)-\(name)"); say("\(name): state \(val("st")) window \(val("in")) scale \(val("ui")) edge \(val("edge")) picture \(val("pic")) cover \(val("cov").prefix(12)) paused \(val("gp")) buttons \(val("jb")) / \(val("rb"))") }
    func go() { for _ in 1...4 { if val("cov").isEmpty { return }; drag(W / 2, H * 0.8, W / 2, H * 0.2); if until("cover gone", 15, { val("cov").isEmpty }) { rest(1.5); return } } }
    open("/play/?fast"); state("menu", 90); rest(6); note("menu"); turn(.landscapeLeft, "side-menu")
    for _ in 1...4 { tap(W / 2, H * 0.4); if state("idle", 12) { break } }; rest(2); note("side-tapped"); go(); note("side-idle")
    drag(W / 2, H * 0.45, W / 2, H * 0.85, .slow, hold: 0.4); state("run", 30); rest(3); note("side-run")
    turn(.portrait, "upright"); go(); rest(5); note("upright-run"); turn(.landscapeRight, "side-again"); go(); rest(5); note("side-again-run")
    js("window.__instantEnd=1;gPause=0;end()"); rest(4); note("side-over"); for _ in 1...3 { tap(W * 0.1, H * 0.6); rest(3); if val("st") == "menu" { break } }; rest(2); note("side-menu-after"); turn(.portrait, "upright-menu")
  }
  /// the published page, as a new player meets it: nothing is reported from there, so only pictures
  func testLive() {
    layout("Top"); XCUIDevice.shared.system.open(URL(string: "https://slingandslide.com/play/")!); _ = safari.wait(for: .runningForeground, timeout: 60); let f = safari.frame; W = f.width; H = f.height
    rest(20); shot("live-20s"); rest(20); shot("live-40s"); tap(W / 2, H * 0.45); rest(12); shot("live-tapped"); drag(W / 2, H * 0.62, W / 2, H * 0.28); rest(10); shot("live-swiped")
    drag(W / 2, H * 0.5, W / 2, H * 0.78, .slow, hold: 1); rest(3); shot("live-run"); rest(4); shot("live-run2"); drag(80, H * 0.83, 300, H * 0.83, .slow, hold: 2); shot("live-steer"); rest(15); shot("live-later")
  }
  func testSides() { sides("side") }
  func testSidesTop() { layout("Top"); sides("top") }
  func testType() { typing("compact") }
  func testTypeTop() { layout("Top"); typing("top") }
  func testPulls() { pulls("compact") }
  func testPullsTop() { layout("Top"); pulls("top") }
  func turned(_ tag: String) { say("sideways"); XCUIDevice.shared.orientation = .landscapeLeft; rest(3); let f = app.frame; W = f.width; H = f.height; shot("\(tag)-side-menu"); tap(W / 2, H * 0.4); rest(2); shot("\(tag)-side-gate"); drag(W / 2, H * 0.75, W / 2, H * 0.2); rest(2.5); shot("\(tag)-side-idle"); XCUIDevice.shared.orientation = .portrait; rest(3); shot("\(tag)-upright") }

  func testDefault() { game("game"); turned("game") }
  func testTop() { layout("Top"); game("game") }
  func testBottom() { layout("Bottom"); game("game") }
  func testEdges() { edges("compact"); layout("Top"); edges("top") }
  func testApps() { app = host; mode = "chrome"; game("chrome"); mode = "inapp"; n = 40; game("inapp") }
  func testPad() {
    open("/ios-check/proto.html?fs"); shot("fs-open"); tap(W / 2, H * 0.5); rest(3); shot("fs-on"); say("full screen \(val("fs"))")
    say("slingshot pull in full screen"); drag(W / 2, H * 0.45, W / 2, H * 0.7, .slow, hold: 0.6); rest(2); shot("fs-pulled"); say("full screen \(val("fs"))")
    say("again, short"); tap(W / 2, H * 0.5); rest(3); say("full screen \(val("fs"))"); drag(W / 2, H * 0.4, W / 2, H * 0.5, .slow, hold: 0.6); rest(2); shot("fs-pulled2"); say("full screen \(val("fs"))")
    say("many quick taps"); tap(W / 2, H * 0.5); rest(3); for i in 0..<14 { pt(W * (0.3 + 0.03 * Double(i)), H * 0.8).tap() }; rest(2); shot("fs-taps"); say("full screen \(val("fs"))")
    game("pad")
  }
}
