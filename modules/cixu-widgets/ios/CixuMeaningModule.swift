// Adapted from gaojubs, PR #1 (de66304); see THIRD_PARTY_NOTICES.md.
import ExpoModulesCore
import Foundation
import os

// Finds words by what they mean. 抠门 leads to "stingy", although no entry of the
// dictionary has these two characters. A small model turns what was typed into a
// row of numbers. The dictionary has such a row for each meaning and each entry,
// and the most similar ones are the closest in meaning. Nothing leaves the phone.
// scripts/build-meaning.py makes the model and the rows.
public final class CixuMeaningModule: Module {
    private let queue = DispatchQueue(label: "cixu.meaning", qos: .userInitiated)
    private let log = Logger(subsystem: "cixu", category: "meaning")
    private var cachedSearch: MeaningSearch?
    private var rankWords: [String:String]?
    private var cachedVersion: String?
    private func loadSearch() -> MeaningSearch? {
        let requested=CixuModels.selectedVersion("meaning") ?? ""
        if let cachedSearch, cachedVersion==requested { return cachedSearch }
        cachedSearch=nil; rankWords=nil; cachedVersion=requested
        let folders=[CixuModels.active("meaning"),Bundle.main.url(forResource: "CixuMeaning", withExtension: "bundle")].compactMap{$0}
        for folder in folders {
            do {
                try CixuModelIntegrity.checked(folder)
                let loaded=try MeaningSearch(folder:folder)
                let words=try JSONDecoder().decode(MeaningWordMap.self,from:Data(contentsOf:folder.appendingPathComponent("rank-words.json")))
                guard loaded.edition==words.edition, loaded.validWordMap(words.words) else { continue }
                rankWords=words.words;cachedSearch=loaded;return loaded
            } catch { log.error("Model unavailable: \(error, privacy: .public)") }
        }
        return nil
    }

    public func definition() -> ModuleDefinition {
        Name("CixuMeaning")
        AsyncFunction("capability") { () -> Bool in
            CixuModels.selectedVersion("meaning") != nil || Bundle.main.url(forResource: "CixuMeaning", withExtension: "bundle") != nil
        }.runOnQueue(queue)
        AsyncFunction("release") { self.cachedSearch = nil; self.rankWords = nil }.runOnQueue(queue)
        AsyncFunction("headwords") { (text: String, limit: Int) throws -> [String] in
            guard text.count <= 120, let search = self.loadSearch(), let words = self.rankWords else { return [] }
            let values = try search.nearest(to: text, limit: max(0,min(30,limit)), others: [])
            return stride(from: 0, to: values.count - values.count % 3, by: 3).compactMap { i in
                guard values[i].isFinite, values[i] >= 0, values[i] < Double(Int32.max), values[i+2].isFinite else { return nil }
                return words[String(Int(values[i]))]
            }
        }.runOnQueue(queue)

        // The first use of a model takes a moment, so the search page asks early.
        AsyncFunction("prepare") { () -> Int in
            let start = Date()
            guard let search = self.loadSearch() else { return 0 }
            let opened = Date()
            guard let result = try? search.nearest(to: "好", limit: 1, others: []),!result.isEmpty else { return 0 }
            self.log.notice("Edition \(search.edition) opened in \(Int(opened.timeIntervalSince(start) * 1000)) ms, first search \(Int(Date().timeIntervalSince(opened) * 1000)) ms")
            return search.edition
        }.runOnQueue(queue)

    }
}

private struct MeaningWordMap: Decodable { let edition: Int; let words: [String:String] }
