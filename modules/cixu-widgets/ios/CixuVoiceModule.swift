// Adapted from gaojubs, PR #1 (de66304); see THIRD_PARTY_NOTICES.md.
import CoreML
import ExpoModulesCore
import os

// Reads any word or sentence with the voice Alba, on the phone itself. Before,
// everything without a recording was left to the voice of the system, which
// sounds like a machine next to it. src/transcription.js turns the text into
// signs for sounds, and scripts/build-voice.py makes the two models.
public final class CixuVoiceModule: Module {
    private let queue = DispatchQueue(label: "cixu.voice", qos: .userInitiated)
    private let log = Logger(subsystem: "cixu", category: "voice")
    private var cachedVoice: Voice?
    private var cachedVersion: String?
    private var warmed = false
    private func hasVoice(_ folder:URL?) -> Bool {
        guard let folder else {return false}
        let fm=FileManager.default
        var text=ObjCBool(false),sound=ObjCBool(false)
        return fm.fileExists(atPath:folder.appendingPathComponent("integrity.json").path) &&
            fm.fileExists(atPath:folder.appendingPathComponent("Text.mlmodelc").path,isDirectory:&text) && text.boolValue &&
            fm.fileExists(atPath:folder.appendingPathComponent("Sound.mlmodelc").path,isDirectory:&sound) && sound.boolValue
    }
    private func loadVoice() -> Voice? {
        let requested=CixuModels.selectedVersion("voice") ?? ""
        if let cachedVoice, cachedVersion==requested { return cachedVoice }
        cachedVoice=nil; cachedVersion=requested; warmed=false
        let folders=[CixuModels.active("voice"),Bundle.main.url(forResource: "CixuVoice", withExtension: "bundle")].compactMap{$0}
        for folder in folders {
            do {
                try CixuModelIntegrity.checked(folder)
                let loaded=try Voice(folder:folder)
                cachedVoice=loaded; return loaded
            } catch { log.error("Model unavailable: \(error, privacy: .public)") }
        }
        return nil
    }

    public func definition() -> ModuleDefinition {
        Name("CixuVoice")
        AsyncFunction("capability") { () -> Bool in
            if self.cachedVoice != nil,self.cachedVersion==(CixuModels.selectedVersion("voice") ?? "") {return true}
            return self.hasVoice(CixuModels.candidate("voice")) || self.hasVoice(Bundle.main.url(forResource: "CixuVoice", withExtension: "bundle"))
        }.runOnQueue(queue)
        AsyncFunction("release") { self.cachedVoice = nil; self.warmed = false }.runOnQueue(queue)
        OnAppEntersBackground {
            self.queue.async { self.cachedVoice = nil; self.warmed = false }
        }

        // Opening the models takes a moment, so the app asks for it early.
        AsyncFunction("prepare") { () -> Bool in
            let start = Date()
            guard let voice = self.loadVoice() else { return false }
            if self.warmed { return true }
            guard let samples = try? voice.samples(for: [1, 0, 120, 0, 59, 0, 10, 0, 2]), !samples.isEmpty else { return false }
            self.warmed = true
            self.log.notice("The voice is ready after \(Int(Date().timeIntervalSince(start) * 1000)) ms")
            return true
        }.runOnQueue(queue)

        // Writes a sound file, which whoever asked for it deletes again.
        AsyncFunction("speak") { (signs: [Int], file: URL) -> Bool in
            guard let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first,
                  file.isFileURL,
                  file.standardizedFileURL.deletingLastPathComponent().resolvingSymlinksInPath() == caches.standardizedFileURL.resolvingSymlinksInPath(),
                  file.lastPathComponent.hasPrefix("cixu-synth-"), file.pathExtension == "wav",
                  (4...1500).contains(signs.count), signs.allSatisfy({ (0...255).contains($0) }),
                  let voice = self.loadVoice() else { return false }
            let start = Date()
            let samples = Voice.levelled(try voice.samples(for: signs))
            guard !samples.isEmpty else { return false }
            try Voice.wav(samples).write(to: file, options: .atomic)
            self.log.notice("\(samples.count / 22) ms of speech after \(Int(Date().timeIntervalSince(start) * 1000)) ms")
            return true
        }.runOnQueue(queue)
    }
}

/// Text.mlmodelc says how long each sign lasts and what it is like, and
/// Sound.mlmodelc makes 256 samples for each step of that.
final class Voice {
    static let rate = 22_050
    private static let width = 192
    private let text: MLModel
    private let sound: MLModel

    init(folder: URL) throws {
        let options = MLModelConfiguration()
        // Every text has another length. The processor does not mind, and it takes
        // less than a tenth of the time that the text takes to say.
        options.computeUnits = .cpuOnly
        text = try MLModel(contentsOf: folder.appendingPathComponent("Text.mlmodelc"), configuration: options)
        sound = try MLModel(contentsOf: folder.appendingPathComponent("Sound.mlmodelc"), configuration: options)
    }

    func samples(for signs: [Int]) throws -> [Float] {
        guard (4...1500).contains(signs.count) else { return [] }
        // A voice without any variation sounds flat. The same text always gets the same.
        var chance = Chance()
        let count = signs.count, width = Self.width
        let input = try MLMultiArray(shape: [1, NSNumber(value: count)], dataType: .int32)
        for (i, sign) in signs.enumerated() { input[i] = NSNumber(value: sign) }
        let noise = try Self.array([1, 2, count]) { _ in chance.next() * 0.1 }
        let first = try text.prediction(from: MLDictionaryFeatureProvider(dictionary: ["signs": input, "noise": noise]))
        guard let mean = first.featureValue(for: "mean")?.multiArrayValue, let spread = first.featureValue(for: "spread")?.multiArrayValue,
              let length = first.featureValue(for: "length")?.multiArrayValue,
              mean.shape.map(\.intValue)==[1,width,count],spread.shape.map(\.intValue)==[1,width,count],
              length.shape.map(\.intValue)==[1,1,count] else { return [] }
        let (means, spreads) = (Self.numbers(mean), Self.numbers(spread))
        guard means.count==width*count, spreads.count==width*count, means.allSatisfy({$0.isFinite}),spreads.allSatisfy({$0.isFinite}) else { return [] }
        // A sign for a pause between two sounds lasts no longer than a third of a second.
        var steps: [Int] = []
        for (i, value) in Self.numbers(length).enumerated() {
            steps += Array(repeating: i, count: (value.isFinite ? Int(min(max(exp(value).rounded(.up), 1), 60)) : 1))
        }
        guard !steps.isEmpty, steps.count < 6000, means.count == width * count, spreads.count == width * count, steps.allSatisfy({ $0 < count }) else { return [] }
        let columns = try Self.array([1, width, steps.count]) { at in
            let from = at / steps.count * count + steps[at % steps.count]
            return means[from] + spreads[from] * chance.next() * 0.4
        }
        let second = try sound.prediction(from: MLDictionaryFeatureProvider(dictionary: ["columns": columns]))
        guard let samples=second.featureValue(for: "samples")?.multiArrayValue, samples.count==steps.count*256 else { return [] }
        return Self.numbers(samples)
    }

    /// As loud as the recordings, and without the silence around it.
    static func levelled(_ samples: [Float]) -> [Float] {
        let peak = samples.reduce(Float(0)) { max($0, abs($1)) }
        guard peak > 0.01, let first = samples.firstIndex(where: { abs($0) > peak * 0.02 }),
              let last = samples.lastIndex(where: { abs($0) > peak * 0.02 }) else { return [] }
        let kept = samples[max(0, first - rate / 40)...min(samples.count - 1, last + rate / 14)]
        let edge = min(rate / 100, kept.count / 2)
        return kept.enumerated().map { i, value in
            value * 0.9 / peak * min(1, Float(min(i, kept.count - 1 - i)) / Float(max(1, edge)))
        }
    }

    static func wav(_ samples: [Float]) -> Data {
        var data = Data(capacity: 44 + samples.count * 2)
        func add<T: FixedWidthInteger>(_ value: T) { withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) } }
        data.append(contentsOf: "RIFF".utf8); add(UInt32(36 + samples.count * 2)); data.append(contentsOf: "WAVEfmt ".utf8)
        add(UInt32(16)); add(UInt16(1)); add(UInt16(1)); add(UInt32(rate)); add(UInt32(rate * 2)); add(UInt16(2)); add(UInt16(16))
        data.append(contentsOf: "data".utf8); add(UInt32(samples.count * 2))
        for sample in samples { add(Int16((sample.isFinite ? max(-1, min(1, sample)) : 0) * 32767)) }
        return data
    }

    private static func array(_ shape: [Int], _ value: (Int) -> Float) throws -> MLMultiArray {
        let array = try MLMultiArray(shape: shape.map(NSNumber.init), dataType: .float32)
        array.withUnsafeMutableBufferPointer(ofType: Float.self) { buffer, _ in
            for i in buffer.indices { buffer[i] = value(i) }
        }
        return array
    }

    /// The numbers one after the other. A model may leave gaps between its rows.
    private static func numbers(_ array: MLMultiArray) -> [Float] {
        guard array.dataType == .float32,array.count>0,array.count<=6000*256 else { return [] }
        let shape = array.shape.map(\.intValue), strides = array.strides.map(\.intValue)
        guard !shape.isEmpty,shape.count==strides.count,shape.allSatisfy({$0>0}),strides.allSatisfy({$0>=0}) else { return [] }
        let row = shape.last ?? 0, step = strides.last ?? 1, rows = row == 0 ? 0 : array.count / row
        return array.withUnsafeBufferPointer(ofType: Float.self) { buffer in
            var out: [Float] = []
            out.reserveCapacity(array.count)
            for r in 0..<rows {
                var rest = r, start = 0
                for axis in stride(from: shape.count - 2, through: 0, by: -1) {
                    start += rest % shape[axis] * strides[axis]
                    rest /= shape[axis]
                }
                guard start>=0,start<buffer.count,step>=0, row==1 || step<=(buffer.count-1-start)/(row-1) else { return [] }
                for i in 0..<row { out.append(buffer[start + i * step]) }
            }
            return out
        }
    }
}

/// Numbers that are normally distributed, the same ones each time.
private struct Chance {
    private var state: UInt64 = 0x9E37_79B9_7F4A_7C15
    private var spare: Float?

    private mutating func uniform() -> Float {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return (Float((z ^ (z >> 31)) >> 40) + 0.5) / Float(1 << 24)
    }

    mutating func next() -> Float {
        if let spare { self.spare = nil; return spare }
        let radius = (-2 * log(uniform())).squareRoot(), angle = 2 * Float.pi * uniform()
        spare = radius * sin(angle)
        return radius * cos(angle)
    }
}
