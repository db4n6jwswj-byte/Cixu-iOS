import ExpoModulesCore
import UIKit

public final class CixuAppIconsModule: Module {
    private static let names: Set<String> = ["CixuPlush", "CixuCeladon", "CixuChrome", "CixuWoodcut", "CixuMidnight", "CixuModern"]
    private var changing = false

    private static var hasIcons: Bool {
        let icons = Bundle.main.object(forInfoDictionaryKey: "CFBundleIcons") as? [String: Any]
        guard let alternates = icons?["CFBundleAlternateIcons"] as? [String: Any] else { return false }
        return names.isSubset(of: Set(alternates.keys))
    }

    public func definition() -> ModuleDefinition {
        Name("CixuAppIcons")

        AsyncFunction("readIcon") { () -> [String: String] in
            let app = UIApplication.shared
            return ["current": app.alternateIconName ?? "", "primary": "pixel",
                    "supported": app.supportsAlternateIcons && Self.hasIcons ? "yes" : "no"]
        }.runOnQueue(.main)

        AsyncFunction("changeIcon") { (name: String, promise: Promise) in
            let app = UIApplication.shared
            let requested: String? = name.isEmpty ? nil : name
            guard name.isEmpty || Self.names.contains(name),
                  Self.hasIcons, app.supportsAlternateIcons else {
                promise.reject("E_ICON_UNSUPPORTED", "iOS 未提供备选图标")
                return
            }
            guard !self.changing, app.applicationState == .active else {
                promise.reject("E_ICON_BUSY", "请在词序前台切换图标")
                return
            }
            if app.alternateIconName == requested {
                promise.resolve(name)
                return
            }
            self.changing = true
            app.setAlternateIconName(requested) { error in
                DispatchQueue.main.async {
                    self.changing = false
                    if let error {
                        promise.reject(error)
                    } else {
                        promise.resolve(UIApplication.shared.alternateIconName ?? "")
                    }
                }
            }
        }.runOnQueue(.main)
    }
}
