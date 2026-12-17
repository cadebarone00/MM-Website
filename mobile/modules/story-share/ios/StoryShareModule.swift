import ExpoModulesCore
import UIKit

/// Share to Instagram Story (spec "Integrations pack", Part 1). Used from mobile/src/lib/storyShare.ts.
/// Instagram's own way: the sticker picture (+ two background colors) or a whole background picture go on the clipboard (gone after 5 minutes), then the
/// app opens instagram-stories://share with our Meta App ID. The player adds their own photo behind the sticker.
/// Needs "instagram-stories" in LSApplicationQueriesSchemes (app.json), or canOpenURL always says no.
public class StoryShareModule: Module {
  public func definition() -> ModuleDefinition {
    Name("StoryShare")

    /// True when Instagram is on this phone and can take a story.
    AsyncFunction("canShareToInstagram") { () -> Bool in
      guard let url = URL(string: "instagram-stories://share") else { return false }
      return UIApplication.shared.canOpenURL(url)
    }.runOnQueue(.main)

    /// Two kinds (pass "" for the one not used): `stickerUri` = a sticker over the player's photo (matches, standings);
    /// `backgroundUri` = the whole story (a round's Scorecard card, 1080 × 1920). Both are PNG files (file://…) made by the
    /// app. Colors are "#RRGGBB" (the fade around a sticker). Resolves "opened", "notInstalled" or "failed".
    AsyncFunction("shareToInstagram") { (stickerUri: String, backgroundUri: String, appId: String, topColor: String, bottomColor: String, promise: Promise) in
      guard !appId.isEmpty,
            let url = URL(string: "instagram-stories://share?source_application=\(appId)") else {
        promise.resolve("failed"); return
      }
      guard UIApplication.shared.canOpenURL(url) else { promise.resolve("notInstalled"); return }
      let read = { (uri: String) -> Data? in uri.isEmpty ? nil : URL(string: uri).flatMap { try? Data(contentsOf: $0) } }
      let sticker = read(stickerUri), background = read(backgroundUri)
      guard sticker != nil || background != nil else { promise.resolve("failed"); return }
      var item: [String: Any] = ["com.instagram.sharedSticker.appID": appId]
      if let background = background {
        item["com.instagram.sharedSticker.backgroundImage"] = background
      } else {
        item["com.instagram.sharedSticker.backgroundTopColor"] = topColor
        item["com.instagram.sharedSticker.backgroundBottomColor"] = bottomColor
      }
      if let sticker = sticker { item["com.instagram.sharedSticker.stickerImage"] = sticker }
      UIPasteboard.general.setItems([item], options: [.expirationDate: Date().addingTimeInterval(300)])
      UIApplication.shared.open(url, options: [:]) { opened in promise.resolve(opened ? "opened" : "failed") }
    }.runOnQueue(.main)
  }
}
