import Foundation
import CryptoKit

// Embedded resources are protected by the signed IPA; an embedded manifest
// checks completeness and accidental corruption before opening any model.
// External model packs are deliberately not accepted until a separate pinned
// publisher key and signed version policy are provisioned.
enum CixuModelIntegrity {
    struct Manifest: Decodable { let source: String; let files: [String:String] }
    static func checked(_ folder: URL) throws {
        let manifest = try JSONDecoder().decode(Manifest.self, from: Data(contentsOf: folder.appendingPathComponent("integrity.json")))
        guard !manifest.files.isEmpty, manifest.files.count <= 64 else { throw CocoaError(.fileReadCorruptFile) }
        for (relative, expected) in manifest.files {
            guard !relative.hasPrefix("/"), !relative.split(separator:"/").contains(".."), expected.count == 64 else { throw CocoaError(.fileReadCorruptFile) }
            let file = folder.appendingPathComponent(relative)
            let data = try Data(contentsOf:file, options:.mappedIfSafe)
            let sha = SHA256.hash(data:data).map { String(format:"%02x",Int($0)) }.joined()
            guard sha == expected else { throw CocoaError(.fileReadCorruptFile) }
        }
    }
}
