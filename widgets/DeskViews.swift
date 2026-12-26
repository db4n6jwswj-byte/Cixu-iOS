import Foundation
import SwiftUI
import WidgetKit

// One small, local sprite sheet shared with the Settings previews. Draw
// contiguous colour runs on the physical pixel grid; never scale a bitmap.
private struct DeskSheet: Decodable {
    let colors: [String: String]
    let sprites: [String: [String]]

    static let shared: DeskSheet? = {
        guard let url = Bundle.main.url(forResource: "DeskPixels", withExtension: "json"),
              let bytes = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(DeskSheet.self, from: bytes)
    }()

    static let palette: [String: Color] = (shared?.colors ?? [:]).mapValues { value in
        let rgb = Int(value, radix: 16) ?? 0
        return Color(red: Double(rgb >> 16) / 255,
                     green: Double((rgb >> 8) & 255) / 255, blue: Double(rgb & 255) / 255)
    }
}

private struct DeskSprite: View {
    let name: String
    @Environment(\.displayScale) private var scale
    @Environment(\.widgetRenderingMode) private var mode

    var body: some View {
        Canvas { context, size in
            guard let rows = DeskSheet.shared?.sprites[name], !rows.isEmpty else { return }
            let pixel = min(size.width, size.height) / CGFloat(rows.count)
            func snap(_ n: Int) -> CGFloat { (CGFloat(n) * pixel * scale).rounded() / scale }
            for (y, row) in rows.enumerated() {
                let cells = Array(row)
                var x = 0
                while x < cells.count {
                    let start = x
                    let code = String(cells[x])
                    repeat { x += 1 } while x < cells.count && cells[x] == cells[start]
                    guard let color = DeskSheet.palette[code] else { continue }
                    let rect = CGRect(x: snap(start), y: snap(y),
                                      width: snap(x) - snap(start), height: snap(y + 1) - snap(y))
                    let alpha: Double = "KMODC".contains(code) ? 0.35 : ("VSTRB".contains(code) ? 0.67 : 1)
                    context.fill(Path(rect), with: .color(mode == .fullColor ? color : .primary.opacity(alpha)),
                                 style: FillStyle(antialiased: false))
                }
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityHidden(true)
    }
}

private struct DeskPaper: View {
    let mailbox: Bool
    @Environment(\.colorScheme) private var scheme
    @Environment(\.widgetRenderingMode) private var mode

    var body: some View {
        if mode == .fullColor {
            let warm = scheme == .dark ? Color(red: 0.22, green: 0.16, blue: 0.18)
                                      : Color(red: 1, green: 0.94, blue: 0.85)
            let cool = scheme == .dark ? Color(red: 0.09, green: 0.19, blue: 0.20)
                                      : Color(red: 0.89, green: 0.96, blue: 0.90)
            LinearGradient(colors: [.white.opacity(0.08), .clear, .black.opacity(0.04)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
                .background(mailbox ? warm : cool)
        } else {
            Color.clear
        }
    }
}

struct DeskView: View {
    let entry: CixuEntry
    let mailbox: Bool
    @Environment(\.widgetFamily) private var family
    @Environment(\.colorScheme) private var scheme
    private var small: Bool { family == .systemSmall }

    private var ink: Color {
        if mailbox {
            return scheme == .dark ? Color(red: 1, green: 0.75, blue: 0.61)
                                   : Color(red: 0.6, green: 0.24, blue: 0.17)
        }
        return scheme == .dark ? Color(red: 0.60, green: 0.91, blue: 0.76)
                               : Color(red: 0.06, green: 0.39, blue: 0.31)
    }

    private func line(_ title: String, _ count: Int, _ path: String) -> some View {
        HStack(spacing: 4) {
            Text(title).font(.subheadline.weight(.medium))
            Spacer(minLength: 3)
            Text("\(count)").font(.system(.title3, design: .rounded, weight: .bold)).monospacedDigit()
            Image(systemName: "chevron.right").font(.caption2.bold()).opacity(count > 0 ? 0.65 : 0)
        }
        .lineLimit(1).minimumScaleFactor(0.65).frame(minHeight: 44)
        .foregroundStyle(count > 0 ? ink : .secondary)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder
    private func shortcut(_ title: String, _ count: Int, _ path: String) -> some View {
        if count > 0, let url = URL(string: "cixu-community://widget/" + path) {
            Link(destination: url) { line(title, count, path) }
                .accessibilityLabel("\(title) \(count) 词")
        } else {
            line(title, count, path)
        }
    }

    private func content(_ day: StudyDay) -> some View {
        let left = day.learn + day.due
        let done = day.learned + day.reviewed
        let stage = done == 0 ? 0 : (left == 0 ? 3 : (done >= left ? 2 : 1))
        let total = day.brush ?? 0
        let missed = day.missed ?? 0
        let title = mailbox ? "今日随手刷" : (left == 0 ? "今日已练" : "今日待办")
        let number = mailbox ? total : (left == 0 ? done : left)
        let sprite = mailbox ? (total > 0 ? "mail" : "empty") : "plant\(stage)"
        let summary = VStack(alignment: .leading, spacing: 3) {
            Text(title).font(.caption.weight(.medium)).foregroundStyle(.secondary)
            Text("\(number)").font(.system(.largeTitle, design: .rounded, weight: .bold))
                .monospacedDigit().foregroundStyle(ink).widgetAccentable()
        }
        .lineLimit(1).minimumScaleFactor(0.52)
        return Group {
            if small {
                VStack(alignment: .leading, spacing: 5) {
                    HStack(spacing: 3) {
                        summary.layoutPriority(1)
                        Spacer(minLength: 0)
                        DeskSprite(name: sprite).frame(maxWidth: 62, maxHeight: 65)
                    }
                    Spacer(minLength: 0)
                    if mailbox {
                        Text(total == 0 ? "先去学几个词" : (missed == 0 ? "轻点随手刷" : "没记牢 \(missed) 词"))
                    } else {
                        HStack(spacing: 3) {
                            Text("新词 \(day.learn)")
                            Spacer(minLength: 2)
                            Text("复习 \(day.due)")
                        }
                    }
                }
                .font(.footnote.weight(.medium)).lineLimit(1).minimumScaleFactor(0.66)
                .accessibilityElement(children: .combine)
            } else {
                HStack(spacing: 15) {
                    DeskSprite(name: sprite).frame(maxWidth: 78, maxHeight: 82)
                    summary
                    Spacer(minLength: 0)
                    VStack(spacing: 3) {
                        if mailbox {
                            shortcut("全部", total, "daily")
                            shortcut("没记牢", missed, "missed")
                        } else {
                            shortcut("学新词", day.learn, "learn")
                            shortcut("复习", day.due, "review")
                        }
                    }
                    .frame(minWidth: 100, maxWidth: 136)
                }
            }
        }
    }

    private var page: some View {
        Group {
            if let day = entry.day, !mailbox || day.brush != nil {
                content(day)
            } else {
                VStack(alignment: .leading, spacing: 6) {
                    DeskSprite(name: mailbox ? "empty" : "plant0").frame(width: 58, height: 58)
                    Text("打开词序同步进度").font(.footnote).lineLimit(2).minimumScaleFactor(0.75)
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .dynamicTypeSize(...DynamicTypeSize.xLarge)
    }

    var body: some View {
        if #available(iOS 17.0, *) {
            page.containerBackground(for: .widget) { DeskPaper(mailbox: mailbox) }
        } else {
            page.padding(14).background(DeskPaper(mailbox: mailbox))
        }
    }
}
