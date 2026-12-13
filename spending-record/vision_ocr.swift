import Foundation
import Vision
import AppKit

guard CommandLine.arguments.count > 1 else {
    fputs("Usage: vision_ocr <image_path>\n", stderr)
    exit(1)
}

let imgPath = CommandLine.arguments[1]
guard let nsImg = NSImage(contentsOfFile: imgPath),
      let cgImg = nsImg.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    print("{\"ok\":false,\"error\":\"CANNOT_LOAD_IMAGE\"}")
    exit(0)
}

let req = VNRecognizeTextRequest()
req.recognitionLevel = .accurate
req.recognitionLanguages = ["zh-Hant", "zh-Hans", "en-US", "ja-JP"]
req.usesLanguageCorrection = true

let handler = VNImageRequestHandler(cgImage: cgImg, options: [:])
do {
    try handler.perform([req])
} catch {
    print("{\"ok\":false,\"error\":\"VISION_FAILED\"}")
    exit(0)
}

struct Item {
    let text: String
    let midY: CGFloat
    let minX: CGFloat
    let height: CGFloat
    let conf: Float
}

var items: [Item] = []
for obs in (req.results ?? []) {
    if let top = obs.topCandidates(1).first {
        let bb = obs.boundingBox
        items.append(Item(
            text: top.string,
            midY: bb.midY,
            minX: bb.minX,
            height: bb.height,
            conf: top.confidence
        ))
    }
}

// Sort top-to-bottom (Vision origin is bottom-left, so higher midY = higher on page)
items.sort { $0.midY > $1.midY }

// Group horizontally aligned bounding boxes into logical receipt/table rows
var rows: [[Item]] = []
for it in items {
    var placed = false
    if !rows.isEmpty {
        let lastIdx = rows.count - 1
        let avgY = rows[lastIdx].map { $0.midY }.reduce(0, +) / CGFloat(rows[lastIdx].count)
        let avgH = rows[lastIdx].map { $0.height }.reduce(0, +) / CGFloat(rows[lastIdx].count)
        let tol = max(0.012, avgH * 0.55)
        if abs(it.midY - avgY) <= tol {
            rows[lastIdx].append(it)
            placed = true
        }
    }
    if !placed {
        rows.append([it])
    }
}

var outLines: [String] = []
var confSum: Float = 0
for var r in rows {
    r.sort { $0.minX < $1.minX }
    let lineStr = r.map { $0.text }.joined(separator: "  ")
    outLines.append(lineStr)
    for x in r { confSum += x.conf }
}

let avgConf = items.isEmpty ? 0.0 : Double(confSum) / Double(items.count)
let payload: [String: Any] = [
    "ok": true,
    "lines": outLines,
    "raw_text": outLines.joined(separator: "\n"),
    "box_count": items.count,
    "avg_confidence": round(avgConf * 1000) / 1000
]

if let jsonData = try? JSONSerialization.data(withJSONObject: payload, options: []),
   let jsonStr = String(data: jsonData, encoding: .utf8) {
    print(jsonStr)
} else {
    print("{\"ok\":false,\"error\":\"JSON_ENCODE_ERR\"}")
}
