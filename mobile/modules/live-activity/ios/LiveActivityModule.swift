import ActivityKit
import ExpoModulesCore

/// The app's bridge to Apple's Live Activities: start one, update it, end them. Used from
/// mobile/src/lib/liveActivity.ts. The words and colors come ready from lib/notifications/liveActivityState.ts as JSON.
/// iOS 17.2+ only (owner decision 2026-11-29); older iPhones just say "not supported".
public class LiveActivityModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LiveActivity")

    /// True when this iPhone can show one: iOS 17.2+ and Live Activities on in Settings → Balata.
    Function("isSupported") { () -> Bool in
      if #available(iOS 17.2, *) {
        return ActivityAuthorizationInfo().areActivitiesEnabled
      }
      return false
    }

    /// Starts a Live Activity; returns its id.
    AsyncFunction("start") { (attributesJson: String, stateJson: String) throws -> String in
      guard #available(iOS 17.2, *) else { throw LiveActivityUnsupportedException() }
      let attributes = try JSONDecoder().decode(RoundActivityAttributes.self, from: Data(attributesJson.utf8))
      let state = try JSONDecoder().decode(RoundActivityAttributes.ContentState.self, from: Data(stateJson.utf8))
      let activity = try Activity.request(attributes: attributes, content: ActivityContent(state: state, staleDate: nil), pushType: nil)
      return activity.id
    }

    /// Changes what a running Live Activity shows.
    AsyncFunction("update") { (id: String, stateJson: String) async throws in
      guard #available(iOS 17.2, *) else { throw LiveActivityUnsupportedException() }
      let state = try JSONDecoder().decode(RoundActivityAttributes.ContentState.self, from: Data(stateJson.utf8))
      guard let activity = Activity<RoundActivityAttributes>.activities.first(where: { $0.id == id }) else {
        throw LiveActivityNotFoundException()
      }
      await activity.update(ActivityContent(state: state, staleDate: nil))
    }

    /// Ends every Live Activity this app is showing, right away.
    AsyncFunction("endAll") { () async in
      guard #available(iOS 17.2, *) else { return }
      for activity in Activity<RoundActivityAttributes>.activities {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
  }
}

internal final class LiveActivityUnsupportedException: Exception {
  override var reason: String {
    "Live Activities need iOS 17.2 or newer."
  }
}

internal final class LiveActivityNotFoundException: Exception {
  override var reason: String {
    "That Live Activity has already ended."
  }
}
