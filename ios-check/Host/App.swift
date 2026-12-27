import UIKit
@main final class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    window = UIWindow(frame: UIScreen.main.bounds); let v = UIViewController(); v.view.backgroundColor = .systemTeal; window?.rootViewController = v; window?.makeKeyAndVisible(); return true
  }
}
