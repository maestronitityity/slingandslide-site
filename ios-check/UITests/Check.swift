import XCTest

@MainActor final class Check: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let prefs = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
  let out = ProcessInfo.processInfo.environment["OUT"] ?? "/tmp"
  let base = "http://localhost:8000"
  var n = 0
  override func setUp() async throws { continueAfterFailure = true }

  func say(_ s: String) { print("STEP \(String(format: "%.3f", Date().timeIntervalSince1970)) \(s)") }
  func shot(_ name: String) { n += 1; let d = XCUIScreen.main.screenshot().pngRepresentation; do { try d.write(to: URL(fileURLWithPath: String(format: "%@/%02d-%@.png", out, n, name))) } catch { say("no picture: \(error)") } }
  func dump(_ a: XCUIApplication, _ name: String) { try? a.debugDescription.write(toFile: "\(out)/tree-\(name).txt", atomically: true, encoding: .utf8) }
  func rest(_ s: Double) { Thread.sleep(forTimeInterval: s) }
  func pt(_ x: Double, _ y: Double) -> XCUICoordinate { safari.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
  func tap(_ x: Double, _ y: Double) { say("tap \(x),\(y)"); pt(x, y).tap() }
  func drag(_ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double, _ v: XCUIGestureVelocity = .default, hold: Double = 0) { say("drag \(x1),\(y1) to \(x2),\(y2)"); pt(x1, y1).press(forDuration: 0.05, thenDragTo: pt(x2, y2), withVelocity: v, thenHoldForDuration: hold) }
  func open(_ path: String) { say("open \(path)"); XCUIDevice.shared.system.open(URL(string: base + path)!); _ = safari.wait(for: .runningForeground, timeout: 30); rest(4)
    for l in ["Continue", "Not Now", "Close", "OK"] { let b = safari.buttons[l]; if b.exists && b.isHittable { say("closing a sheet: \(l)"); shot("sheet"); b.tap(); rest(1) } } }

  /// Safari's tab layout: Settings, Apps, Safari
  func layout(_ name: String) {
    say("layout \(name)"); prefs.launch(); rest(2); shot("settings"); dump(prefs, "settings-1")
    func find(_ label: String) -> XCUIElement? { for _ in 0..<14 { for q in [prefs.buttons, prefs.cells, prefs.staticTexts] { let e = q[label].firstMatch; if e.exists && e.isHittable { return e } }; prefs.swipeUp(); rest(0.6) }; return nil }
    if let e = find("Apps") { e.tap(); rest(1.5) } else { say("no Apps row"); dump(prefs, "settings-apps") }
    if let e = find("Safari") { e.tap(); rest(1.5) } else { say("no Safari row"); dump(prefs, "settings-safari") }
    shot("safari-settings"); dump(prefs, "safari-settings")
    if let e = find(name) { e.tap(); rest(1); shot("safari-settings-\(name)") } else { say("no \(name) row"); shot("safari-settings-end"); dump(prefs, "safari-settings-end") }
    prefs.terminate()
  }

  func proto(_ tag: String) {
    let H = safari.frame.height; open("/ios-check/proto.html?\(tag)"); shot("\(tag)-open"); if tag == "a" { dump(safari, "safari") }
    drag(200, H * 0.62, 200, H * 0.3); rest(2); shot("\(tag)-swiped")
    say("slingshot pull, slow"); drag(200, H * 0.45, 200, H * 0.75, .slow, hold: 0.6); rest(1.5); shot("\(tag)-pulled")
    say("quick flick down"); drag(200, H * 0.3, 200, H * 0.75, .fast); rest(1.5); shot("\(tag)-flicked")
    say("steer"); drag(120, H * 0.7, 300, H * 0.7); rest(1)
    say("taps from the button to the bottom edge"); tap(61, H * 0.8); rest(1); for y in stride(from: H - 110, through: H - 6, by: 13) { tap(200, y); rest(1.1) }; shot("\(tag)-tapped")
    say("swipe again"); drag(200, H * 0.62, 200, H * 0.3); rest(2); shot("\(tag)-again")
    say("taps at the top"); for y in [70.0, 82, 95, 110] { tap(200, y); rest(1.1) }; shot("\(tag)-top")
  }

  func gameNow(_ tag: String) {
    let H = safari.frame.height; open("/play/"); rest(14); shot("\(tag)-menu"); tap(200, H * 0.4); rest(3); shot("\(tag)-idle"); dump(safari, "game")
    drag(200, H * 0.5, 200, H * 0.78, .slow, hold: 0.5); rest(2.5); shot("\(tag)-run"); drag(200, H * 0.6, 300, H * 0.6, .slow, hold: 1.5); shot("\(tag)-steer")
  }

  func testDefault() { gameNow("now"); proto("a"); proto("a-hid") }
  func testTop() { open("/ios-check/proto.html?first"); layout("Top"); gameNow("now"); proto("a"); proto("a-hid") }
  func testBottom() { open("/ios-check/proto.html?first"); layout("Bottom"); proto("a") }
  func testPad() {
    open("/ios-check/proto.html?a"); let W = safari.frame.width, H = safari.frame.height; shot("pad-open"); drag(W / 2, H * 0.62, W / 2, H * 0.3); rest(2); shot("pad-swiped"); drag(W / 2, H * 0.62, W / 2, H * 0.3); rest(2)
    open("/ios-check/proto.html?fs"); shot("pad-fs-open"); tap(W / 2, H * 0.5); rest(3); shot("pad-fs-on")
    say("slingshot pull in full screen"); drag(W / 2, H * 0.45, W / 2, H * 0.7, .slow, hold: 0.6); rest(2); shot("pad-fs-pulled")
    say("again"); tap(W / 2, H * 0.5); rest(3); shot("pad-fs-on2"); drag(W / 2, H * 0.4, W / 2, H * 0.5, .slow, hold: 0.6); rest(2); shot("pad-fs-pulled2")
  }
}
