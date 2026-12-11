import ActivityKit
import SwiftUI
import WidgetKit

/// The round's Live Activity: the lock screen card and the Dynamic Island (compact, expanded, tiny circle).
/// Same look as the drawing in the app's Golf tab simulator (mobile/src/components/dev/LiveActivityPreview.tsx) and the
/// website's /dev → Notifications → Live Activity. Every word and color arrives ready (liveActivityState.ts).
/// Fonts: the phone's own for now (serif stands in for Spectral); our fonts get bundled in a later step.
struct RoundLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: RoundActivityAttributes.self) { context in
      LockCard(state: context.state)
        .padding(10)
        .activityBackgroundTint(Color(hex: "#240001"))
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
        SegLine(segs: context.state.islandRight, size: 15)
      } minimal: {
        SegLine(segs: [context.state.tiny], size: 12)
          .minimumScaleFactor(0.6)
      }
      .keylineTint(Color.tone("gold"))
      .widgetURL(roundLink(context.attributes))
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
  if tripId.hasPrefix("play-") { return URL(string: "\(scheme)://rounds/\(tripId.dropFirst(5))") }
  return URL(string: "\(scheme)://golf-trips/\(tripId)/round")
}

/// The card: teams (Both, Team) · up to 3 leaderboard rows (Both, Individual) · my status pill (always).
struct LockCard: View {
  let state: RoundActivityAttributes.ContentState

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      if let header = state.header {
        HStack(spacing: 8) {
          Image(systemName: "flag.fill").foregroundColor(.tone("gold"))
          Text(header)
            .font(.system(size: 15, weight: .bold, design: .serif))
            .foregroundColor(.white)
            .lineLimit(1)
        }
        .frame(height: 30)
      }
      if let teams = state.teams {
        HStack(spacing: 6) {
          TeamCell(team: teams.mine, big: state.board.isEmpty, flip: false)
          Rectangle().fill(Color.tone("gold").opacity(0.3)).frame(width: 1).padding(.vertical, 6)
          TeamCell(team: teams.other, big: state.board.isEmpty, flip: true)
        }
        .frame(height: state.board.isEmpty ? 50 : 30)
      }
      if !state.board.isEmpty {
        VStack(spacing: 2) {
          ForEach(Array(state.board.enumerated()), id: \.offset) { _, row in
            BoardRow(row: row)
          }
        }
      }
      HStack(spacing: 8) {
        SegLine(segs: state.pillLeft)
        Spacer(minLength: 4)
        SegLine(segs: state.pillRight)
      }
      .padding(.horizontal, 12)
      .frame(height: 32)
      .background(Capsule().fill(Color.black))
      .overlay(Capsule().stroke(Color.tone("gold").opacity(0.45), lineWidth: 1))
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

  var body: some View {
    HStack(spacing: 8) {
      Text(row.pos)
        .font(.system(size: 10, weight: .heavy, design: .serif))
        .foregroundColor(row.me ? .white : Color(hex: "#4a0f1c"))
        .frame(width: 19, height: 15)
        .background(RoundedRectangle(cornerRadius: 4).fill(row.me ? Color.black : Color(hex: "#fbf8f1")))
        .overlay(RoundedRectangle(cornerRadius: 4).stroke(row.me ? Color.tone("gold").opacity(0.55) : Color.clear, lineWidth: 1))
      Text(row.name)
        .font(.system(size: 12, weight: .bold, design: .serif))
        .foregroundColor(.white)
        .lineLimit(1)
      Spacer(minLength: 4)
      Text(row.score)
        .font(.system(size: 13, weight: .bold))
        .monospacedDigit()
        .foregroundColor(.tone(row.c))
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
        .overlay(RoundedRectangle(cornerRadius: 4).stroke(Color.tone("gold").opacity(0.75), lineWidth: 1))
    } else {
      Image(systemName: "flag.fill").foregroundColor(.tone("gold"))
    }
  }
}

/// A line of text runs, each bold or not in its own color, on one line; shrinks to 85% before cutting off.
struct SegLine: View {
  let segs: [RoundActivityAttributes.Seg]
  var size: CGFloat = 14

  var body: some View {
    segs.reduce(Text("")) { line, seg in
      line + Text(seg.t)
        .font(.system(size: size, weight: seg.b ? .bold : .semibold))
        .foregroundColor(.tone(seg.c))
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

  /// The color names liveActivityState.ts sends.
  static func tone(_ name: String) -> Color {
    switch name {
    case "gold": return Color(hex: "#dcc495")
    case "red": return Color(hex: "#ef4444")
    case "gray": return Color(hex: "#9a9a9a")
    case "dim": return Color.white.opacity(0.85)
    case "faint": return Color.white.opacity(0.65)
    default: return Color.white
    }
  }
}
