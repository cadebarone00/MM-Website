import ActivityKit
import SwiftUI
import WidgetKit

/// The round's Live Activity: the lock screen card and the Dynamic Island (compact, expanded, tiny circle).
/// Same look as the drawing in the app's Golf tab simulator (mobile/src/components/dev/LiveActivityPreview.tsx) and the
/// website's /dev → Notifications → Live Activity. Every word and color arrives ready (liveActivityState.ts).
/// Fonts: the phone's own for now (serif stands in for Spectral); our fonts get bundled in a later step.
/// Colors: two looks (format.ts LIVE_LOOKS, owner 2026-12-16): Balata (dark green + soft gold, cream text) by default,
/// the Maroon Masters trip in maroon + MM gold. `state.look` picks one; every color below comes from `Look`.
/// CarPlay and Apple Watch (owner 2026-12-31): on iOS 18+ the same activity also draws a small two line tile (CarTile).
struct RoundLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: RoundActivityAttributes.self) { context in
      FamilyCard(state: context.state)
        .activityBackgroundTint(Look.of(context.state).card)
        .activitySystemActionForegroundColor(.white)
        .widgetURL(roundLink(context.attributes))
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
          LockCard(state: context.state)
        }
      } compactLeading: {
        CompactLeft(state: context.state)
      } compactTrailing: {
        SegLine(segs: context.state.islandRight, look: Look.of(context.state), size: 15)
      } minimal: {
        SegLine(segs: [context.state.tiny], look: Look.of(context.state), size: 12)
          .minimumScaleFactor(0.6)
      }
      .keylineTint(Look.of(context.state).gold)
      .widgetURL(roundLink(context.attributes))
    }
    .carAndWatch()
  }
}

extension WidgetConfiguration {
  /// Also offer the small size (CarPlay Dashboard, Apple Watch Smart Stack). Apple added it in iOS 18; older iPhones skip it.
  func carAndWatch() -> some WidgetConfiguration {
    if #available(iOS 18.0, *) {
      return self.supplementalActivityFamilies([.small])
    } else {
      return self
    }
  }
}

/// The lock screen card, or the small tile where the system asks for the small size (CarPlay, Apple Watch).
struct FamilyCard: View {
  let state: RoundActivityAttributes.ContentState

  var body: some View {
    if #available(iOS 18.0, *) {
      FamilyPick(state: state)
    } else {
      LockCard(state: state).padding(10)
    }
  }
}

@available(iOS 18.0, *)
struct FamilyPick: View {
  @Environment(\.activityFamily) private var family
  let state: RoundActivityAttributes.ContentState

  var body: some View {
    if family == .small {
      CarTile(state: state).padding(8)
    } else {
      LockCard(state: state).padding(10)
    }
  }
}

/// The small tile (CarPlay, Apple Watch): the teams on top (no teams: the trip's name and my leaderboard spot),
/// then one black line: `carLeft` / `carRight` (an older server sends none: the pill's words).
struct CarTile: View {
  let state: RoundActivityAttributes.ContentState
  private var look: Look { Look.of(state) }

  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      if let teams = state.teams {
        HStack(spacing: 14) {
          TeamCell(team: teams.mine, big: false, flip: false)
          TeamCell(team: teams.other, big: false, flip: true)
        }
      } else {
        HStack(spacing: 8) {
          Text(state.header ?? "")
            .font(.system(size: 14, weight: .bold, design: .serif))
            .foregroundColor(look.text)
            .lineLimit(1)
          Spacer(minLength: 4)
          if let rank = state.islandRank {
            Text(rank)
              .font(.system(size: 10, weight: .heavy, design: .serif))
              .foregroundColor(look.text)
              .frame(width: 22, height: 17)
              .overlay(RoundedRectangle(cornerRadius: 4).stroke(look.gold.opacity(0.75), lineWidth: 1))
          }
        }
      }
      HStack(spacing: 6) {
        SegLine(segs: state.carLeft ?? state.pillLeft, look: look, size: 13)
        Spacer(minLength: 4)
        SegLine(segs: state.carRight ?? state.pillRight, look: look, size: 13)
      }
      .padding(.horizontal, 10)
      .frame(height: 28)
      .background(Capsule().fill(Color.black))
      .overlay(Capsule().stroke(look.gold.opacity(0.45), lineWidth: 1))
    }
  }
}

/// Tapping it opens that trip round in the app (spec "Live Activity S4b"): scorecard if started, else Start round.
/// Older activities without a trip id just open the app.
func roundLink(_ attributes: RoundActivityAttributes) -> URL? {
  guard let tripId = attributes.tripId, !tripId.isEmpty,
        tripId.range(of: "^[A-Za-z0-9_-]{1,80}$", options: .regularExpression) != nil else { return nil }
  // The dev app (Balata (Dev)) has its own link name, so its island never opens the TestFlight app instead.
  let scheme = (Bundle.main.bundleIdentifier ?? "").contains(".dev") ? "site.themaroon.app.dev" : "themaroon"
  if tripId.hasPrefix("play-lobby-") { return URL(string: "\(scheme)://") } // scheduled, not started yet: open the app
  if tripId.hasPrefix("play-") { return URL(string: "\(scheme)://rounds/\(tripId.dropFirst(5))") }
  return URL(string: "\(scheme)://golf-trips/\(tripId)/round")
}

/// The card: teams (Both, Team) · up to 3 leaderboard rows (Both, Individual) · my status pill (always).
struct LockCard: View {
  let state: RoundActivityAttributes.ContentState
  private var look: Look { Look.of(state) }

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      if let header = state.header {
        HStack(spacing: 8) {
          Image(systemName: "flag.fill").foregroundColor(look.gold)
          Text(header)
            .font(.system(size: 15, weight: .bold, design: .serif))
            .foregroundColor(look.text)
            .lineLimit(1)
        }
        .frame(height: 30)
      }
      if let teams = state.teams {
        // No line between the teams (owner 2026-12-31): the gap alone separates them.
        HStack(spacing: 14) {
          TeamCell(team: teams.mine, big: state.board.isEmpty, flip: false)
          TeamCell(team: teams.other, big: state.board.isEmpty, flip: true)
        }
        .frame(height: state.board.isEmpty ? 50 : 30)
      }
      if !state.board.isEmpty {
        VStack(spacing: 2) {
          ForEach(Array(state.board.enumerated()), id: \.offset) { _, row in
            BoardRow(row: row, look: look)
          }
        }
      }
      HStack(spacing: 8) {
        SegLine(segs: state.pillLeft, look: look)
        Spacer(minLength: 4)
        SegLine(segs: state.pillRight, look: look)
      }
      .padding(.horizontal, 12)
      .frame(height: 32)
      .background(Capsule().fill(Color.black))
      .overlay(Capsule().stroke(look.gold.opacity(0.45), lineWidth: 1))
      .padding(.top, 2)
    }
  }
}

/// One team: name and points in the team's color; the right team is mirrored (points toward the middle line).
struct TeamCell: View {
  let team: RoundActivityAttributes.Team
  let big: Bool
  let flip: Bool

  var body: some View {
    HStack(spacing: 6) {
      if flip {
        points
        Spacer(minLength: 0)
        name
      } else {
        name
        Spacer(minLength: 0)
        points
      }
    }
    .foregroundColor(Color(hex: team.color))
    .frame(maxWidth: .infinity)
  }

  private var name: some View {
    Text(team.name).font(.system(size: big ? 15 : 13, weight: .bold, design: .serif)).lineLimit(1)
  }

  private var points: some View {
    Text(team.points).font(.system(size: big ? 26 : 19, weight: .bold, design: .serif))
  }
}

/// A leaderboard row: cream rank badge (mine black with a gold edge), name, score to par.
struct BoardRow: View {
  let row: RoundActivityAttributes.Row
  let look: Look

  var body: some View {
    HStack(spacing: 8) {
      Text(row.pos)
        .font(.system(size: 10, weight: .heavy, design: .serif))
        .foregroundColor(row.me ? look.text : look.badgeText)
        .frame(width: 19, height: 15)
        .background(RoundedRectangle(cornerRadius: 4).fill(row.me ? Color.black : look.badgeFill))
        .overlay(RoundedRectangle(cornerRadius: 4).stroke(row.me ? look.gold.opacity(0.55) : Color.clear, lineWidth: 1))
      Text(row.name)
        .font(.system(size: 12, weight: .bold, design: .serif))
        .foregroundColor(look.text)
        .lineLimit(1)
      Spacer(minLength: 4)
      Text(row.score)
        .font(.system(size: 13, weight: .bold))
        .monospacedDigit()
        .foregroundColor(look.tone(row.c))
    }
    .frame(height: 20)
  }
}

/// Island, left of the camera: team points (my team first), else my leaderboard spot, else the flag.
struct CompactLeft: View {
  let state: RoundActivityAttributes.ContentState

  var body: some View {
    if let teams = state.teams {
      HStack(spacing: 7) {
        Text(teams.mine.points).foregroundColor(Color(hex: teams.mine.color))
        Text(teams.other.points).foregroundColor(Color(hex: teams.other.color))
      }
      .font(.system(size: 16, weight: .heavy))
      .monospacedDigit()
    } else if let rank = state.islandRank {
      Text(rank)
        .font(.system(size: 10, weight: .heavy, design: .serif))
        .foregroundColor(.white)
        .frame(width: 22, height: 19)
        .overlay(RoundedRectangle(cornerRadius: 4).stroke(Look.of(state).gold.opacity(0.75), lineWidth: 1))
    } else {
      Image(systemName: "flag.fill").foregroundColor(Look.of(state).gold)
    }
  }
}

/// A line of text runs, each bold or not in its own color, on one line; shrinks to 85% before cutting off.
struct SegLine: View {
  let segs: [RoundActivityAttributes.Seg]
  let look: Look
  var size: CGFloat = 14

  var body: some View {
    segs.reduce(Text("")) { line, seg in
      line + Text(seg.t)
        // A small run ("Thru") is 11pt on the 14pt pill line: the same ratio at any size.
        .font(.system(size: seg.s == true ? (size * 11 / 14).rounded() : size, weight: seg.b ? .bold : .semibold))
        .foregroundColor(look.tone(seg.c))
    }
    .lineLimit(1)
    .minimumScaleFactor(0.85)
  }
}

extension Color {
  /// "#dcc495" → the color.
  init(hex: String) {
    var value: UInt64 = 0
    Scanner(string: hex.replacingOccurrences(of: "#", with: "")).scanHexInt64(&value)
    self.init(red: Double((value >> 16) & 0xff) / 255, green: Double((value >> 8) & 0xff) / 255, blue: Double(value & 0xff) / 255)
  }
}

/// The card's colors for one look (format.ts LIVE_LOOKS: keep the hex values the same).
struct Look {
  let card: Color
  let gold: Color
  let text: Color
  let badgeFill: Color
  let badgeText: Color

  static let balata = Look(card: Color(hex: "#123c2d"), gold: Color(hex: "#c9a86e"), text: Color(hex: "#fbf8f1"),
                           badgeFill: Color(hex: "#fbf8f1"), badgeText: Color(hex: "#123c2d"))
  static let maroonMasters = Look(card: Color(hex: "#3a0b11"), gold: Color(hex: "#dcc495"), text: Color.white,
                                  badgeFill: Color(hex: "#fbf8f1"), badgeText: Color(hex: "#4a0f1c"))

  static func of(_ state: RoundActivityAttributes.ContentState) -> Look {
    state.look == "maroonMasters" ? .maroonMasters : .balata
  }

  /// The color names liveActivityState.ts sends.
  func tone(_ name: String) -> Color {
    switch name {
    case "gold": return gold
    case "red": return Color(hex: "#ef4444")
    case "gray": return Color(hex: "#9a9a9a")
    case "dim": return text.opacity(0.85)
    case "faint": return text.opacity(0.65)
    default: return text
    }
  }
}
