import Foundation
import ExpoModulesCore
import CryptoKit

/// External packs are data-only compiled Core ML models. A release owner's
/// Ed25519 public key must be provisioned in the signed IPA's Info.plist.
/// Never accept a key supplied by a manifest, update URL, or JavaScript.
enum CixuModels {
    struct Entry: Decodable { let path: String; let url: String; let size: Int64; let sha256: String }
    struct Manifest: Decodable { let kind: String; let version: String; let apiVersion: Int; let files: [Entry] }
    private static let fm = FileManager.default
    private static let keyName = "CixuModelPublisherPublicKey"
    static var enabled: Bool { (try? publisherKey()) != nil }
    private static func bad() -> CocoaError { CocoaError(.fileReadCorruptFile) }
    private static func publisherKey() throws -> Curve25519.Signing.PublicKey {
        guard let value = Bundle.main.object(forInfoDictionaryKey: keyName) as? String,
              let bytes = Data(base64Encoded: value), bytes.count == 32 else { throw bad() }
        return try Curve25519.Signing.PublicKey(rawRepresentation: bytes)
    }
    private static func safeToken(_ text: String) -> Bool {
        !text.isEmpty && text.count <= 40 && text != "." && text != ".." &&
        text.range(of: "^[A-Za-z0-9._-]+$", options: .regularExpression) != nil
    }
    static func validate(_ json: String, _ signature: String) throws -> Manifest {
        let bytes = Data(json.utf8)
        guard bytes.count <= 65536, let signed = Data(base64Encoded: signature),
              try publisherKey().isValidSignature(signed, for: bytes) else { throw bad() }
        let m = try JSONDecoder().decode(Manifest.self, from: bytes)
        guard ["voice","meaning"].contains(m.kind), safeToken(m.version), m.version.lowercased() != "active", m.apiVersion == 1,
              !m.files.isEmpty, m.files.count <= 64 else { throw bad() }
        var paths = Set<String>()
        var total: Int64 = 0
        for f in m.files {
            let parts = f.path.split(separator: "/", omittingEmptySubsequences: false)
            guard f.path.count <= 180, parts.allSatisfy({safeToken(String($0))}),
                  paths.insert(f.path.lowercased()).inserted,
                  f.sha256.range(of: "^[0-9a-f]{64}$", options: .regularExpression) != nil,
                  f.size > 0, f.size <= 512 * 1024 * 1024,
                  let url = URLComponents(string: f.url), url.scheme?.lowercased() == "https",
                  url.host != nil, url.user == nil, url.password == nil else { throw bad() }
            total += f.size
            guard total <= 512 * 1024 * 1024 else { throw bad() }
            let top = String(parts.first!)
            let allowed = m.kind == "voice" ? ["Text.mlmodelc","Sound.mlmodelc","integrity.json"] :
                ["Meaning.mlmodelc","characters.txt","meaning.bin","rank-words.json","integrity.json"]
            let lower=f.path.lowercased()
            guard allowed.contains(top),(top.hasSuffix(".mlmodelc") ? parts.count>=2 : parts.count==1),
                  !paths.contains(where:{ $0 != lower && (lower.hasPrefix($0+"/") || $0.hasPrefix(lower+"/")) }) else { throw bad() }
        }
        let required = m.kind == "voice" ? ["integrity.json","Text.mlmodelc/","Sound.mlmodelc/"] :
            ["integrity.json","Meaning.mlmodelc/","characters.txt","meaning.bin","rank-words.json"]
        let actual = m.files.map(\.path)
        guard required.allSatisfy({ p in actual.contains(where: { p.hasSuffix("/") ? $0.hasPrefix(p) : $0 == p }) }) else { throw bad() }
        return m
    }
    private static func root(_ kind: String) throws -> URL {
        guard ["voice","meaning"].contains(kind) else { throw bad() }
        let dir = try fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("CixuModels", isDirectory: true).appendingPathComponent(kind, isDirectory: true)
        try fm.createDirectory(at: dir, withIntermediateDirectories: true)
        var excluded = dir; var values = URLResourceValues(); values.isExcludedFromBackup = true
        try excluded.setResourceValues(values)
        return dir
    }
    static func stage(_ manifest: Manifest) throws -> URL {
        let cache = try fm.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        return cache.appendingPathComponent("CixuStage-" + manifest.kind + "-" + manifest.version, isDirectory: true)
    }
    static func checkFiles(_ folder: URL, _ manifest: Manifest, installed: Bool, complete: Bool = true) throws {
        let keys: [URLResourceKey] = [.isSymbolicLinkKey,.isDirectoryKey,.isRegularFileKey,.fileSizeKey]
        guard try folder.resourceValues(forKeys:[.isSymbolicLinkKey,.isDirectoryKey]).isDirectory == true,
              try folder.resourceValues(forKeys:[.isSymbolicLinkKey]).isSymbolicLink != true,
              let enumerator = fm.enumerator(at: folder, includingPropertiesForKeys: keys) else { throw bad() }
        let expected=Dictionary(uniqueKeysWithValues: manifest.files.map{($0.path,$0)})
        var found=Set<String>()
        let prefix=folder.standardizedFileURL.path + "/"
        for case let file as URL in enumerator {
            let path=file.standardizedFileURL.path
            guard path.hasPrefix(prefix) else { throw bad() }
            let relative=String(path.dropFirst(prefix.count))
            let properties=try file.resourceValues(forKeys:Set(keys))
            guard properties.isSymbolicLink != true else { throw bad() }
            if properties.isDirectory == true { continue }
            if installed && ["signed.json","signed.sig"].contains(relative) { continue }
            guard let entry=expected[relative], properties.isRegularFile == true,
                  Int64(properties.fileSize ?? -1)==entry.size else { throw bad() }
            let hash=SHA256.hash(data:try Data(contentsOf:file,options:.mappedIfSafe)).map{String(format:"%02x",Int($0))}.joined()
            guard hash==entry.sha256 else { throw bad() }
            found.insert(relative)
        }
        if complete && found.count != expected.count { throw bad() }
        if complete { try CixuModelIntegrity.checked(folder) }
    }
    static func checkStagedFile(_ json: String, _ signature: String, _ relative: String) throws -> Bool {
        let m=try validate(json,signature)
        guard let entry=m.files.first(where:{$0.path==relative}) else { throw bad() }
        let file=try stage(m).appendingPathComponent(relative)
        let p=try file.resourceValues(forKeys:[.isSymbolicLinkKey,.isRegularFileKey,.fileSizeKey])
        guard p.isSymbolicLink != true, p.isRegularFile == true, Int64(p.fileSize ?? -1)==entry.size else { return false }
        let hash=SHA256.hash(data:try Data(contentsOf:file,options:.mappedIfSafe)).map{String(format:"%02x",Int($0))}.joined()
        return hash==entry.sha256
    }
    private static func checkedVersion(_ kind: String, _ version: String) throws -> URL {
        guard safeToken(version), version.lowercased() != "active" else { throw bad() }
        let folder=try root(kind).appendingPathComponent(version,isDirectory:true)
        let sig=try String(contentsOf:folder.appendingPathComponent("signed.sig"),encoding:.utf8)
        let content=try String(contentsOf:folder.appendingPathComponent("signed.json"),encoding:.utf8)
        let m=try validate(content,sig)
        guard m.kind==kind,m.version==version else { throw bad() }
        try checkFiles(folder,m,installed:true)
        return folder
    }
    private static func smoke(_ kind: String, _ folder: URL) throws {
        if kind == "voice" {
            let voice=try Voice(folder:folder)
            let samples=Voice.levelled(try voice.samples(for:[1,0,120,0,59,0,10,0,2]))
            guard !samples.isEmpty,samples.allSatisfy({$0.isFinite}),samples.contains(where:{abs($0)>0.01}) else { throw bad() }
        } else {
            struct WordMap: Decodable { let edition:Int; let words:[String:String] }
            let model=try MeaningSearch(folder:folder)
            let words=try JSONDecoder().decode(WordMap.self,from:Data(contentsOf:folder.appendingPathComponent("rank-words.json")))
            guard model.edition==words.edition,model.validWordMap(words.words) else { throw bad() }
            let result=try model.nearest(to:"好",limit:1,others:[])
            guard result.count>=3,result[0].isFinite,result[0]>=0,result[0]<Double(Int32.max),result[2].isFinite,
                  words.words[String(Int(result[0]))] != nil else { throw bad() }
        }
    }
    static func selectedVersion(_ kind: String) -> String? {
        guard enabled, let base=try? root(kind), let version=try? String(contentsOf:base.appendingPathComponent("active"),encoding:.utf8),
              safeToken(version) else { return nil }
        return version
    }
    // Structural resource discovery only; active() still authenticates every
    // file before inference. This avoids hashing a large package merely for UI.
    static func candidate(_ kind: String) -> URL? {
        guard let version=selectedVersion(kind),version.lowercased() != "active",let base=try? root(kind) else { return nil }
        return base.appendingPathComponent(version,isDirectory:true)
    }
    static func active(_ kind: String) -> URL? {
        guard let version=selectedVersion(kind) else { return nil }
        return try? checkedVersion(kind,version)
    }
    static func select(_ kind: String, _ version: String) throws {
        let base=try root(kind)
        let pointer=base.appendingPathComponent("active")
        if version.isEmpty {
            if fm.fileExists(atPath:pointer.path) { try fm.removeItem(at:pointer) }
            return
        }
        let folder=try checkedVersion(kind,version)
        try smoke(kind,folder)
        try Data(version.utf8).write(to:pointer,options:.atomic)
    }
    static func install(_ json: String, _ signature: String) throws {
        let m=try validate(json,signature)
        let source=try stage(m), destination=try root(m.kind).appendingPathComponent(m.version,isDirectory:true)
        // A crash after the directory move (before selecting) is recoverable:
        // validate the already-installed immutable version before touching the stage.
        if fm.fileExists(atPath:destination.path) {
            let existing=try checkedVersion(m.kind,m.version)
            guard try String(contentsOf:existing.appendingPathComponent("signed.json"),encoding:.utf8)==json else { throw bad() }
            try select(m.kind,m.version); return
        }
        // A crash before the move may leave one or both metadata files in the
        // stage directory. Only remove exact matching regular files; never
        // broaden checkFiles to accept arbitrary unsigned stage content.
        let sourceProps=try source.resourceValues(forKeys:[.isSymbolicLinkKey,.isDirectoryKey])
        guard sourceProps.isSymbolicLink != true,sourceProps.isDirectory == true else { throw bad() }
        let metadata=[("signed.json",json),("signed.sig",signature)]
        var leftovers=[URL]()
        for (name,expected) in metadata {
            let url=source.appendingPathComponent(name)
            let props=try? url.resourceValues(forKeys:[.isSymbolicLinkKey,.isRegularFileKey])
            if fm.fileExists(atPath:url.path) || props?.isSymbolicLink == true {
                guard props?.isSymbolicLink != true,props?.isRegularFile == true,
                      try String(contentsOf:url,encoding:.utf8)==expected else { throw bad() }
                leftovers.append(url)
            }
        }
        for url in leftovers { try fm.removeItem(at:url) }
        try checkFiles(source,m,installed:false)
        try smoke(m.kind,source)
        try Data(json.utf8).write(to:source.appendingPathComponent("signed.json"),options:.atomic)
        try Data(signature.utf8).write(to:source.appendingPathComponent("signed.sig"),options:.atomic)
        do { try fm.moveItem(at:source,to:destination) }
        catch {
            try? fm.removeItem(at:source.appendingPathComponent("signed.json"))
            try? fm.removeItem(at:source.appendingPathComponent("signed.sig"))
            throw error
        }
        // The previous pointer is untouched until integrity and inference pass.
        try select(m.kind,m.version)
    }
    static func versions(_ kind: String) throws -> [String] {
        try fm.contentsOfDirectory(atPath:root(kind).path).filter {safeToken($0) && $0 != "active"}.sorted()
    }
}

public final class CixuModelManagerModule: Module {
    private let queue=DispatchQueue(label:"cixu.models",qos:.utility)
    public func definition() -> ModuleDefinition {
        Name("CixuModelManager")
        // This reports the installed binary, not the current JS update version.
        AsyncFunction("compatibility") { () -> [String:String] in
            let info=Bundle.main.infoDictionary ?? [:]
            return ["installed":info["CFBundleShortVersionString"] as? String ?? "",
                "build":info["CFBundleVersion"] as? String ?? "",
                "nativeApi":"3","learnerSchema":"3","modelContract":"1",
                "runtime":"cixu-ios-n3-db3-m1"]
        }.runOnQueue(queue)
        AsyncFunction("enabled") { CixuModels.enabled }.runOnQueue(queue)
        AsyncFunction("validate") { (json:String,signature:String) throws -> Bool in
            _=try CixuModels.validate(json,signature);return true
        }.runOnQueue(queue)
        AsyncFunction("checkFile") { (json:String,signature:String,relative:String) throws -> Bool in
            try CixuModels.checkStagedFile(json,signature,relative)
        }.runOnQueue(queue)
        AsyncFunction("install") { (json:String,signature:String) throws -> Bool in
            try CixuModels.install(json,signature);return true
        }.runOnQueue(queue)
        AsyncFunction("select") { (kind:String,version:String) throws -> Bool in
            try CixuModels.select(kind,version);return true
        }.runOnQueue(queue)
        AsyncFunction("versions") { (kind:String) throws -> [String] in
            try CixuModels.versions(kind)
        }.runOnQueue(queue)
    }
}
