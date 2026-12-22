import ExpoModulesCore
import Foundation
import WidgetKit

public final class CixuWidgetsModule: Module {
    public func definition() -> ModuleDefinition {
        Name("CixuWidgets")
        AsyncFunction("sync") { (json: String) throws -> Bool in
            guard let plugins = Bundle.main.builtInPlugInsURL,
                  FileManager.default.fileExists(atPath: plugins.appendingPathComponent("CixuWidgets.appex").path)
            else { return true }
            guard let url = SharedWidgetFile.url else { return false }
            let bytes = Data(json.utf8)
            guard bytes.count <= 65536 else { return false }
            if let previous = try? Data(contentsOf: url), previous == bytes { return true }
            try bytes.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            WidgetCenter.shared.reloadAllTimelines()
            return true
        }
    }
}
