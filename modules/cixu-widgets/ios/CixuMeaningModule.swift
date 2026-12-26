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
    // Accessed only from queue. Never persist input or include it in diagnostics.
    private struct Entry {
        let text: String
        let limit: Int
        let words: [String]
    }
    private var recent: [Entry] = []
    private var capacity = 12
    private var warmed = false
    private var hits = 0
    private var misses = 0

    private func clearQueries() {
        recent.removeAll()
        hits = 0
        misses = 0
    }

    private func unload() {
        clearQueries()
        cachedSearch = nil
        cachedVersion = nil
        rankWords = nil
        warmed = false
    }

    private func loadSearch() -> MeaningSearch? {
        let requested=CixuModels.selectedVersion("meaning") ?? ""
        if let cachedSearch, cachedVersion==requested { return cachedSearch }
        unload(); cachedVersion=requested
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
        AsyncFunction("release") { self.unload() }.runOnQueue(queue)
        AsyncFunction("runtimeInfo") { () -> [String: Int] in
            ["api": 1, "capacity": self.capacity, "maxCapacity": 32,
             "entries": self.recent.count, "hits": self.hits, "misses": self.misses,
             "edition": self.cachedSearch?.edition ?? 0, "warmed": self.warmed ? 1 : 0]
        }.runOnQueue(queue)
        AsyncFunction("setQueryCapacity") { (size: Int) -> Int in
            self.capacity = max(0, min(size, 32))
            if self.recent.count > self.capacity {
                self.recent.removeFirst(self.recent.count - self.capacity)
            }
            return self.capacity
        }.runOnQueue(queue)
        AsyncFunction("clearQueries") { self.clearQueries() }.runOnQueue(queue)
        AsyncFunction("headwords") { (text: String, limit: Int) throws -> [String] in
            guard limit > 0, text.count <= 120, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  let search = self.loadSearch(), let words = self.rankWords else { return [] }
            let count = min(30, limit)
            // Check model identity first. Different limits can change ranking.
            if let index = self.recent.firstIndex(where: { $0.text == text && $0.limit == count }) {
                let entry = self.recent.remove(at: index)
                self.recent.append(entry)
                self.hits += 1
                return entry.words
            }
            self.misses += 1
            let values = try search.nearest(to: text, limit: count, others: [])
            let result: [String] = stride(from: 0, to: values.count - values.count % 3, by: 3).compactMap { i in
                guard values[i].isFinite, values[i] >= 0, values[i] < Double(Int32.max), values[i+2].isFinite else { return nil }
                return words[String(Int(values[i]))]
            }
            if !result.isEmpty {
                self.warmed = true
                if self.capacity > 0 {
                    if self.recent.count == self.capacity { self.recent.removeFirst() }
                    self.recent.append(Entry(text: text, limit: count, words: result))
                }
            }
            return result
        }.runOnQueue(queue)

        // The first use of a model takes a moment, so the search page asks early.
        AsyncFunction("prepare") { () -> Int in
            let start = Date()
            guard let search = self.loadSearch() else { return 0 }
            if self.warmed { return search.edition }
            let opened = Date()
            guard let result = try? search.nearest(to: "好", limit: 1, others: []),!result.isEmpty else { return 0 }
            self.warmed = true
            self.log.notice("Edition \(search.edition) opened in \(Int(opened.timeIntervalSince(start) * 1000)) ms, first search \(Int(Date().timeIntervalSince(opened) * 1000)) ms")
            return search.edition
        }.runOnQueue(queue)

    }
}

private struct MeaningWordMap: Decodable { let edition: Int; let words: [String:String] }
