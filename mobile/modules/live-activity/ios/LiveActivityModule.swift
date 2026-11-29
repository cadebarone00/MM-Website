import ActivityKit
import ExpoModulesCore

/// The app's bridge to Apple's Live Activities: start one, update it, end them. Used from
/// mobile/src/lib/liveActivity.ts. The words and colors come ready from lib/notifications/liveActivityState.ts as JSON.
/// iOS 17.2+ only (owner decision 2026-11-29); older iPhones just say "not supported".
/// S4 (spec "Live Activity S4"): every activity takes server pushes. The "onToken" event hands the app Apple's push
/// addresses: the phone's start token (the server can pop one up with the app closed) and each running activity's
/// update token. Activities the server started by push show up in `list`, so the app adopts them.
public class LiveActivityModule: Module {
  private var watching = false
  private var watched = Set<String>()

  public func definition() -> ModuleDefinition {
    Name("LiveActivity")
    Events("onToken")

    /// The app listens: from now on, send it every push address Apple hands out (each one also right away).
    OnStartObserving {
      self.startWatching()
    }

    /// True when this iPhone can show one: iOS 17.2+ and Live Activities on in Settings → Balata.
    Function("isSupported") { () -> Bool in
      if #available(iOS 17.2, *) {
        return ActivityAuthorizationInfo().areActivitiesEnabled
      }
      return false
    }

    /// Starts a Live Activity that takes server updates; returns its id.
    AsyncFunction("start") { (attributesJson: String, stateJson: String) throws -> String in
      guard #available(iOS 17.2, *) else { throw LiveActivityUnsupportedException() }
      let attributes = try JSONDecoder().decode(RoundActivityAttributes.self, from: Data(attributesJson.utf8))
      let state = try JSONDecoder().decode(RoundActivityAttributes.ContentState.self, from: Data(stateJson.utf8))
      let activity = try Activity.request(attributes: attributes, content: ActivityContent(state: state, staleDate: nil), pushType: .token)
      self.watch(activity)
      return activity.id
    }

    /// Changes what a running Live Activity shows.
    AsyncFunction("update") { (id: String, stateJson: String) async throws in
      guard #available(iOS 17.2, *) else { throw LiveActivityUnsupportedException() }
      let state = try JSONDecoder().decode(RoundActivityAttributes.ContentState.self, from: Data(stateJson.utf8))
      guard let activity = Activity<RoundActivityAttributes>.activities.first(where: { $0.id == id && $0.activityState == .active }) else {
        throw LiveActivityNotFoundException()
      }
      await activity.update(ActivityContent(state: state, staleDate: nil))
    }

    /// The Live Activities showing now (including ones the server started): id, trip and round.
    Function("list") { () -> [[String: Any]] in
      guard #available(iOS 17.2, *) else { return [] }
      return Activity<RoundActivityAttributes>.activities.filter { $0.activityState == .active }.map {
        ["id": $0.id, "tripId": $0.attributes.tripId ?? "", "round": $0.attributes.round]
      }
    }

    /// Ends every Live Activity this app is showing, right away.
    AsyncFunction("endAll") { () async in
      guard #available(iOS 17.2, *) else { return }
      for activity in Activity<RoundActivityAttributes>.activities {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
  }

  private func startWatching() {
    guard #available(iOS 17.2, *), !watching else { return }
    watching = true
    Task {
      for await data in Activity<RoundActivityAttributes>.pushToStartTokenUpdates {
        self.sendToken(kind: "start", data: data, activity: nil)
      }
    }
    Task {
      for await activity in Activity<RoundActivityAttributes>.activityUpdates {
        self.watch(activity)
      }
    }
    for activity in Activity<RoundActivityAttributes>.activities {
      watch(activity)
    }
  }

  @available(iOS 17.2, *)
  private func watch(_ activity: Activity<RoundActivityAttributes>) {
    guard !watched.contains(activity.id) else { return }
    watched.insert(activity.id)
    Task {
      for await data in activity.pushTokenUpdates {
        self.sendToken(kind: "update", data: data, activity: activity)
      }
    }
  }

  @available(iOS 17.2, *)
  private func sendToken(kind: String, data: Data, activity: Activity<RoundActivityAttributes>?) {
    var body: [String: Any] = [
      "kind": kind,
      "token": data.map { String(format: "%02x", $0) }.joined(),
      "bundleId": Bundle.main.bundleIdentifier ?? "",
    ]
    if let activity {
      body["id"] = activity.id
      body["tripId"] = activity.attributes.tripId ?? ""
      body["round"] = activity.attributes.round
    }
    sendEvent("onToken", body)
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
