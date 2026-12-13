import ExpoModulesCore
import MapKit
import UIKit

/// Apple's own Maps place card inside Balata (spec "Golf Trip Home, Apple look", Phase 4). Used from
/// mobile/src/lib/applePlaceCard.ts. Apple draws the card (photos, ratings + reviews, hours, call, Directions); we never
/// read that data. iOS 18+ only; older iPhones say "unsupported" and the app opens Maps instead.
public class ApplePlaceCardModule: Module {
  /// Keeps the closer alive while a card is showing (the card only holds it weakly).
  private var closer: AnyObject?

  public func definition() -> ModuleDefinition {
    Name("ApplePlaceCard")

    /// True when this iPhone can show the card (iOS 18+).
    Function("isSupported") { () -> Bool in
      if #available(iOS 18.0, *) { return true }
      return false
    }

    /// A free Apple picture of a place for our own screens (spec "Itinerary plan page with a picture"): "street" = Look Around
    /// (Apple's street view of the building, where Apple has driven), "satellite" = an overhead satellite photo (tee times).
    /// Made on the phone and kept only in the phone's cache. Resolves { uri, source } or nothing when there's no picture.
    AsyncFunction("picture") { (query: String, latitude: Double?, longitude: Double?, kind: String, promise: Promise) in
      self.find(query: query, latitude: latitude, longitude: longitude) { item in
        guard let item = item else { promise.resolve(); return }
        let done: (UIImage?, String) -> Void = { image, source in
          guard let image = image, let data = image.jpegData(compressionQuality: 0.82) else { promise.resolve(); return }
          let file = FileManager.default.temporaryDirectory.appendingPathComponent("balata-place-\(UUID().uuidString).jpg")
          do {
            try data.write(to: file)
            promise.resolve(["uri": file.absoluteString, "source": source])
          } catch {
            promise.resolve()
          }
        }
        let size = CGSize(width: 900, height: 600)
        if kind == "satellite" {
          let options = MKMapSnapshotter.Options()
          options.region = MKCoordinateRegion(center: item.placemark.coordinate, latitudinalMeters: 700, longitudinalMeters: 700)
          options.mapType = .satellite
          options.size = size
          MKMapSnapshotter(options: options).start { snapshot, _ in done(snapshot?.image, "satellite") }
          return
        }
        MKLookAroundSceneRequest(mapItem: item).getSceneWithCompletionHandler { scene, _ in
          guard let scene = scene else { done(nil, "lookAround"); return }
          let options = MKLookAroundSnapshotter.Options()
          options.size = size
          MKLookAroundSnapshotter(scene: scene, options: options).getSnapshotWithCompletionHandler { snapshot, _ in
            done(snapshot?.image, "lookAround")
          }
        }
      }
    }

    /// Finds the place and shows its card. With a spot (latitude/longitude): the closest Apple match within 150 m.
    /// Without one (itinerary plans): Apple's best match for the words. Resolves "shown", "notFound" or "unsupported".
    AsyncFunction("show") { (query: String, latitude: Double?, longitude: Double?, promise: Promise) in
      guard #available(iOS 18.0, *) else { promise.resolve("unsupported"); return }
      let request = MKLocalSearch.Request()
      request.naturalLanguageQuery = query
      request.resultTypes = .pointOfInterest
      var here: CLLocation? = nil
      if let latitude = latitude, let longitude = longitude {
        here = CLLocation(latitude: latitude, longitude: longitude)
        request.region = MKCoordinateRegion(center: CLLocationCoordinate2D(latitude: latitude, longitude: longitude),
                                            latitudinalMeters: 3000, longitudinalMeters: 3000)
      }
      MKLocalSearch(request: request).start { response, _ in
        let items = response?.mapItems ?? []
        let pick: MKMapItem?
        if let here = here {
          pick = items
            .compactMap { item -> (MKMapItem, CLLocationDistance)? in
              guard let spot = item.placemark.location else { return nil }
              return (item, spot.distance(from: here))
            }
            .filter { $0.1 <= 150 }
            .min { $0.1 < $1.1 }?.0
        } else {
          pick = items.first
        }
        guard let item = pick else { promise.resolve("notFound"); return }
        DispatchQueue.main.async {
          guard let top = self.appContext?.utilities?.currentViewController() else { promise.resolve("notFound"); return }
          let card = MKMapItemDetailViewController(mapItem: item, displaysMap: true)
          let closer = CardCloser { [weak self] in self?.closer = nil }
          self.closer = closer
          card.delegate = closer
          card.modalPresentationStyle = .pageSheet
          if let sheet = card.sheetPresentationController {
            sheet.detents = [.medium(), .large()]
            sheet.prefersGrabberVisible = true
          }
          top.present(card, animated: true)
          promise.resolve("shown")
        }
      }
    }
  }
}

extension ApplePlaceCardModule {
  /// Apple Maps search: with a spot, the closest match within 150 m; without one, Apple's best match for the words.
  func find(query: String, latitude: Double?, longitude: Double?, completion: @escaping (MKMapItem?) -> Void) {
    let request = MKLocalSearch.Request()
    request.naturalLanguageQuery = query
    request.resultTypes = .pointOfInterest
    var here: CLLocation? = nil
    if let latitude = latitude, let longitude = longitude {
      here = CLLocation(latitude: latitude, longitude: longitude)
      request.region = MKCoordinateRegion(center: CLLocationCoordinate2D(latitude: latitude, longitude: longitude),
                                          latitudinalMeters: 3000, longitudinalMeters: 3000)
    }
    MKLocalSearch(request: request).start { response, _ in
      let items = response?.mapItems ?? []
      guard let here = here else { completion(items.first); return }
      completion(items
        .compactMap { item -> (MKMapItem, CLLocationDistance)? in
          guard let spot = item.placemark.location else { return nil }
          return (item, spot.distance(from: here))
        }
        .filter { $0.1 <= 150 }
        .min { $0.1 < $1.1 }?.0)
    }
  }
}

/// Closes the card when the person taps Apple's Done / X.
@available(iOS 18.0, *)
private final class CardCloser: NSObject, MKMapItemDetailViewControllerDelegate {
  private let done: () -> Void
  init(done: @escaping () -> Void) { self.done = done }
  func mapItemDetailViewControllerDidFinish(_ detailViewController: MKMapItemDetailViewController) {
    detailViewController.dismiss(animated: true)
    done()
  }
}
