import ActivityKit
import Foundation

/// The round's Live Activity data (spec "Live Activity in Swift" in project_specs.md).
/// Sent by lib/notifications/liveActivityState.ts, which decides every word and color; this side only draws it.
/// Keep the field names in step with that file (liveActivityState.test.ts checks).
/// TWO IDENTICAL COPIES: mobile/targets/widgets/ (the widget that draws it) and mobile/modules/live-activity/ios/
/// (the bridge that starts it). Apple matches them by name, so change both the same way (the test checks that too).
@available(iOS 16.2, *)
struct RoundActivityAttributes: ActivityAttributes {
  /// Fixed for the whole round.
  let tripName: String
  let round: Int
  /// Which trip (S4: the server's updates find the round by it). Optional so older activities still decode.
  let tripId: String?

  /// Changes as the round goes.
  struct ContentState: Codable, Hashable {
    /// pre · live · over · final
    let step: String
    /// Which colors: "balata" (dark green + gold, the default) or "maroonMasters" (maroon + MM gold).
    /// Optional so activities started by older builds (no look) still decode; nil = Balata.
    let look: String?
    let teams: Teams?
    let board: [Row]
    let header: String?
    let islandRank: String?
    let islandRight: [Seg]
    let pillLeft: [Seg]
    let pillRight: [Seg]
    /// The small tile's bottom line (CarPlay, Apple Watch). Optional so updates from an older server still decode;
    /// nil = draw the pill's words.
    let carLeft: [Seg]?
    let carRight: [Seg]?
    let tiny: Seg
  }

  struct Teams: Codable, Hashable {
    let mine: Team
    let other: Team
  }

  struct Team: Codable, Hashable {
    let name: String
    let points: String
    /// Hex, already bright enough for the dark card.
    let color: String
  }

  struct Row: Codable, Hashable {
    let pos: String
    let name: String
    let score: String
    /// Color name: white · dim · faint · gold · red · gray
    let c: String
    let me: Bool
  }

  /// A run of text: `t` the words, `b` bold, `c` the color name, `s` drawn smaller (the word "Thru").
  /// `s` is optional so updates from an older server (no `s`) still decode.
  struct Seg: Codable, Hashable {
    let t: String
    let b: Bool
    let c: String
    let s: Bool?
  }
}
