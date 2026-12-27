import UIKit
import WebKit

/// Two stand-ins for browsers that can't be installed here: "chrome" folds its bars while the page is scrolled and then resizes the
/// page (like Chrome on iPhone), "inapp" keeps its bars (like the browsers inside other apps).
final class Browser: UIViewController, UIScrollViewDelegate {
  let mode: String, url: String; var web: WKWebView!; let top = UIView(), bottom = UIView(); let name = UILabel(), tools = UILabel(); var folded = false, y0: CGFloat = 0, dragging = false
  init(_ m: String, _ u: String) { mode = m; url = u; super.init(nibName: nil, bundle: nil) }
  required init?(coder: NSCoder) { nil }
  override func viewDidLoad() {
    super.viewDidLoad(); view.backgroundColor = .white
    let c = WKWebViewConfiguration(); c.allowsInlineMediaPlayback = true; web = WKWebView(frame: .zero, configuration: c); web.scrollView.delegate = self; web.isInspectable = true
    for (v, l, t) in [(top, name, "slingandslide.com"), (bottom, tools, "<      >      +      [1]      ...")] { v.backgroundColor = UIColor(white: 0.95, alpha: 1); l.text = t; l.textAlignment = .center; l.font = .systemFont(ofSize: 17); v.addSubview(l) }
    view.addSubview(web); view.addSubview(top); view.addSubview(bottom); web.load(URLRequest(url: URL(string: url)!))
  }
  override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); place() }
  func place() {
    let s = view.safeAreaInsets, b = view.bounds, t = s.top + (folded ? 18 : 56), h = folded ? 0 : s.bottom + 44
    top.frame = CGRect(x: 0, y: 0, width: b.width, height: t); bottom.frame = CGRect(x: 0, y: b.height - h, width: b.width, height: max(h, 0)); bottom.isHidden = folded
    name.frame = CGRect(x: 0, y: s.top, width: b.width, height: t - s.top); tools.frame = CGRect(x: 0, y: 0, width: b.width, height: 44); web.frame = CGRect(x: 0, y: t, width: b.width, height: b.height - t - h)
  }
  func scrollViewWillBeginDragging(_ v: UIScrollView) { y0 = v.contentOffset.y; dragging = true }
  func scrollViewDidEndDragging(_ v: UIScrollView, willDecelerate: Bool) {
    dragging = false; guard mode == "chrome", v.contentSize.height > v.bounds.height + 60 else { return }
    let d = v.contentOffset.y - y0; let f = d > 30 ? true : d < -30 ? false : folded; if f != folded { folded = f; UIView.animate(withDuration: 0.25) { self.place() } }
  }
}

@main final class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    let d = UserDefaults.standard; window = UIWindow(frame: UIScreen.main.bounds)
    if let u = d.string(forKey: "page") { window?.rootViewController = Browser(d.string(forKey: "bars") ?? "chrome", u) } else { let v = UIViewController(); v.view.backgroundColor = .systemTeal; window?.rootViewController = v }
    window?.makeKeyAndVisible(); return true
  }
}
