import ExpoModulesCore
import FoundationModels

/// The AI model of the iPhone itself (Apple Intelligence, iOS 26). It works without internet, and what someone asks
/// stays on the phone.
public class OnDeviceAIModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OnDeviceAI")

    /// False on older iPhones, and while Apple Intelligence is off or still downloading.
    Function("isAvailable") { () -> Bool in
      guard #available(iOS 26.0, *) else {
        return false
      }
      if case .available = SystemLanguageModel.default.availability {
        return true
      }
      return false
    }

    AsyncFunction("generate") { (instructions: String, prompt: String) async throws -> String in
      guard #available(iOS 26.0, *) else {
        throw OnDeviceAIUnavailableException()
      }
      let session = LanguageModelSession(instructions: instructions)
      return try await session.respond(to: prompt).content
    }
  }
}

final class OnDeviceAIUnavailableException: Exception, @unchecked Sendable {
  override var reason: String {
    "This iPhone has no AI model"
  }
}
