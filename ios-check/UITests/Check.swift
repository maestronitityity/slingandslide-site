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
  func state(_ s: String, _ secs: Double = 20) { until("state \(s)", secs) { val("st") == s } }
  func js(_ s: String) { try? s.write(toFile: "\(out)/cmd.txt", atomically: true, encoding: .utf8); until("js", 6) { !FileManager.default.fileExists(atPath: "\(out)/cmd.txt") }; rest(0.3) }
  func folded() -> Bool { let a = Double(val("in").split(separator: "x").last ?? "0") ?? 0, b = Double(val("lvh")) ?? 0; return a > b - 6 }
  /// centre of a page element on the screen: the page's own numbers plus where the page starts
  func button(_ k: String) -> (Double, Double)? { let p = val(k).split(separator: " ").compactMap { Double($0) }; guard p.count == 4 else { return nil }; let w = app.webViews.firstMatch.frame; return (w.minX + (p[0] + p[2]) / 2, w.minY + (p[1] + p[3]) / 2) }

  func open(_ path: String) {
    say("open \(path)"); let c = count("LOADED ")
    if app === host { host.launchArguments = ["-page", base + path, "-bars", mode]; host.launch() } else { XCUIDevice.shared.system.open(URL(string: base + path)!); _ = safari.wait(for: .runningForeground, timeout: 40) }
    if !until("loaded", 45, { count("LOADED ") > c }) { shot("not-loaded") }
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

  func game(_ tag: String) {
    open("/play/"); state("menu", 60); rest(7); shot("\(tag)-menu"); tap(W / 2, H * 0.45); state("idle"); rest(1.5); shot("\(tag)-gate"); say("cover: \(val("cov"))")
    drag(W / 2, H * 0.66, W / 2, H * 0.3); rest(2); say("folded \(folded()) cover: \(val("cov"))"); shot("\(tag)-idle")
    if !val("cov").isEmpty { say("swiping once more"); drag(W / 2, H * 0.66, W / 2, H * 0.25); rest(2.5); say("folded \(folded()) cover: \(val("cov"))"); shot("\(tag)-idle2") }
    say("the slingshot"); drag(W / 2, H * 0.5, W / 2, H * 0.78, .slow, hold: 0.4); state("run"); rest(2.5); say("folded \(folded())"); shot("\(tag)-run")
    say("steer"); drag(W * 0.55, H * 0.72, W * 0.85, H * 0.72, .slow, hold: 1.5); shot("\(tag)-steer")
    if let b = button("jb") { say("jump at \(b)"); tap(b.0, b.1); rest(0.8); say("jumps left \(val("jl"))"); say("slide from the jump button"); drag(b.0, b.1, b.0 + 130, b.1, .slow, hold: 1.2); rest(0.5); say("jumps left \(val("jl"))") }
    say("taps down to the bottom edge"); for y in [70.0, 30] { tap(W / 2, H - y); if until("bars back", 7, { !val("cov").isEmpty }) { say("BARS BACK after a tap \(Int(y)) from the bottom, paused \(val("gp"))"); break } }; shot("\(tag)-bars")
    if val("cov").isEmpty { say("the bars did not come back") } else { drag(W / 2, H * 0.66, W / 2, H * 0.3); rest(1.6); shot("\(tag)-count"); state("run", 25); rest(1); say("folded \(folded()) cover: \(val("cov")) paused \(val("gp"))"); shot("\(tag)-goes-on") }
    say("from the left edge"); let c = count("LOADED "); drag(2, H * 0.6, 230, H * 0.6); rest(2.5); say(count("LOADED ") > c ? "WENT BACK to another page" : "stayed"); shot("\(tag)-edge")
    say("the menu, bars folded"); js("gPause=0;end()"); rest(3); shot("\(tag)-over"); tap(W / 2, H * 0.45); state("menu", 25); rest(2); shot("\(tag)-menu-folded"); say("folded \(folded())")
    for y in [100.0, 80, 66] { tap(W * 0.3, H - y); rest(2.5); say("tab tap \(Int(y)) from the bottom: folded \(folded())") }; shot("\(tag)-menu-tabs")
  }
  /// what is seen behind the folded bars
  func edges(_ tag: String) {
    for q in ["plain", "theme", "theme-hud", "theme-btn", "theme-bar", "theme-fixed"] { open("/ios-check/edge.html?\(q)"); drag(W / 2, H * 0.62, W / 2, H * 0.3); until("painted", 12) { log().contains(" \(q)\n") && log().contains("PAINTED") }; rest(2); say("folded \(folded())"); shot("\(tag)-\(q)") }
    drag(W / 2, H * 0.45, W / 2, H * 0.75, .slow, hold: 0.6); rest(1.5); say("after a pull: folded \(folded())"); shot("\(tag)-pulled")
  }
  func turned(_ tag: String) { say("sideways"); XCUIDevice.shared.orientation = .landscapeLeft; rest(3); let f = app.frame; W = f.width; H = f.height; shot("\(tag)-side-menu"); tap(W / 2, H * 0.4); rest(2); shot("\(tag)-side-gate"); drag(W / 2, H * 0.75, W / 2, H * 0.2); rest(2.5); shot("\(tag)-side-idle"); XCUIDevice.shared.orientation = .portrait; rest(3); shot("\(tag)-upright") }

  func testDefault() { proto("a"); game("game"); turned("game") }
  func testTop() { layout("Top"); proto("a"); game("game"); turned("game") }
  func testBottom() { layout("Bottom"); proto("a"); game("game") }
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
