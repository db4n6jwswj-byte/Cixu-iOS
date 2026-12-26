import ExpoModulesCore
import Foundation
import WidgetKit

public final class CixuWidgetsModule: Module {
    private static var hasExtension: Bool {
        guard let plugins = Bundle.main.builtInPlugInsURL else { return false }
        return FileManager.default.fileExists(atPath: plugins.appendingPathComponent("CixuWidgets.appex").path)
    }

    private static func publish(_ json: String, force: Bool) throws -> Bool {
        guard hasExtension, let url = SharedWidgetFile.url else { return false }
        let bytes = Data(json.utf8)
        guard bytes.count <= 65536 else { return false }
        if (try? Data(contentsOf: url)) != bytes {
            try bytes.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        } else if !force {
            return true
        }
        WidgetCenter.shared.reloadAllTimelines()
        return true
    }

    public func definition() -> ModuleDefinition {
        Name("CixuWidgets")
        AsyncFunction("status") { () -> String in
            guard Self.hasExtension else { return "stripped" }
            return SharedWidgetFile.url == nil ? "ungrouped" : "ready"
        }
        AsyncFunction("refresh") { (json: String) throws -> Bool in
            try Self.publish(json, force: true)
        }
        AsyncFunction("sync") { (json: String) throws -> Bool in
            try Self.publish(json, force: false)
        }
    }
}
