import AlarmKit
import ExpoModulesCore
import SwiftUI

/// Timers that iOS runs itself (AlarmKit, iOS 26). They ring until someone stops them, also on silent or when the app
/// is closed. The countdown on the lock screen is in targets/cooking-timer.
public class KitchenTimerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KitchenTimer")

    Constant("isSupported") { () -> Bool in
      if #available(iOS 26.0, *) {
        return true
      }
      return false
    }

    /// Only asks the first time. After that it gives the answer from then.
    AsyncFunction("requestPermission") { () async throws -> Bool in
      guard #available(iOS 26.0, *) else {
        return false
      }
      return try await AlarmManager.shared.requestAuthorization() == .authorized
    }

    AsyncFunction("start") { (options: TimerOptions) async throws in
      guard #available(iOS 26.0, *) else {
        return
      }
      try await startTimer(options)
    }

    /// Also silences one that is ringing. Nothing happens when it is gone already.
    Function("stop") { (id: String) in
      if #available(iOS 26.0, *), let id = UUID(uuidString: id) {
        try? AlarmManager.shared.stop(id: id)
        try? AlarmManager.shared.cancel(id: id)
      }
    }
  }
}

struct TimerOptions: Record {
  @Field var id: String = ""
  @Field var seconds: Double = 0
  @Field var title: String = ""
  @Field var recipe: String = ""
  @Field var step: Int = 0
}

final class InvalidTimerIdException: GenericException<String>, @unchecked Sendable {
  override var reason: String {
    "'\(param)' is not a UUID"
  }
}

/// Has to be the same as the one in targets/cooking-timer: iOS hands it over to the lock screen.
@available(iOS 26.0, *)
struct CookingTimerMetadata: AlarmMetadata {
  let recipe: String
  let step: Int
}

@available(iOS 26.0, *)
private func startTimer(_ options: TimerOptions) async throws {
  guard let id = UUID(uuidString: options.id) else {
    throw InvalidTimerIdException(options.id)
  }

  let alert = AlarmPresentation.Alert(
    title: "\(options.title)",
    stopButton: AlarmButton(text: "Stop", textColor: .white, systemImageName: "stop.fill")
  )
  let attributes = AlarmAttributes(
    presentation: AlarmPresentation(alert: alert, countdown: AlarmPresentation.Countdown(title: "\(options.recipe)")),
    metadata: CookingTimerMetadata(recipe: options.recipe, step: options.step),
    tintColor: Color(red: 0.18, green: 0.56, blue: 0.36)
  )
  let configuration = AlarmManager.AlarmConfiguration(
    countdownDuration: Alarm.CountdownDuration(preAlert: options.seconds, postAlert: nil),
    attributes: attributes
  )
  _ = try await AlarmManager.shared.schedule(id: id, configuration: configuration)
}
