import ExpoModulesCore
import Speech

public class StutterDetectorModule: Module, StutterDetectionEngineDelegate {
  private lazy var engine: StutterDetectionEngine = {
    let engine = StutterDetectionEngine()
    engine.delegate = self
    return engine
  }()

  public func definition() -> ModuleDefinition {
    Name("StutterDetectorModule")

    Events(
      "onAmplitudeChange", "onLevels", "onSpeechResult", "onStutterDetected", "onWordAttemptSummary", "onListeningChange",
      "onError")

    AsyncFunction("requestPermissionsAsync") { (promise: Promise) in
      self.engine.requestPermissions { granted in
        promise.resolve(["granted": granted])
      }
    }

    AsyncFunction("requestMicPermissionAsync") { (promise: Promise) in
      self.engine.requestMicPermission { granted in promise.resolve(["granted": granted]) }
    }

    AsyncFunction("requestSpeechPermissionAsync") { (promise: Promise) in
      self.engine.requestSpeechPermission { granted in promise.resolve(["granted": granted]) }
    }

    /// True when speech can be recognised fully on-device (we never fall back to the network).
    Function("isOnDeviceRecognitionAvailable") { () -> Bool in
      self.engine.onDeviceRecognitionSupported
    }

    Function("isListening") { () -> Bool in
      self.engine.isListening
    }

    Function("resetAttempt") { (options: [String: Any]?) in
      let clearBuffers = options?["clearBuffers"] as? Bool ?? true
      let recognition = options?["recognition"] as? Bool ?? true
      self.engine.resetAttempt(clearBuffers: clearBuffers, recognition: recognition)
    }

    Function("isAvailable") { () -> Bool in
      SFSpeechRecognizer(locale: Locale(identifier: "en-US")) != nil
    }

    Function("setTargetWord") { (word: String, ageYears: Int) in
      self.engine.setTargetWord(word, ageYears: ageYears)
    }

    Function("setChildBaseline") { (baseline: [String: Double]?) in
      if let baseline = baseline,
        let rate = baseline["naturalSpeechRate"],
        let amplitude = baseline["naturalAmplitude"],
        let onset = baseline["naturalOnsetRate"]
      {
        self.engine.setBaseline(SpeechBaseline(naturalSpeechRate: rate, naturalAmplitude: Float(amplitude), naturalOnsetRate: onset))
      } else {
        self.engine.setBaseline(nil)
      }
    }

    Function("startListening") { (options: [String: Any]?) in
      let recognize = options?["recognize"] as? Bool ?? true
      self.engine.startListening(recognize: recognize)
    }

    Function("stopListening") {
      self.engine.stopListening()
    }

    OnDestroy {
      self.engine.stopListening()
    }
  }

  // MARK: - StutterDetectionEngineDelegate

  func engine(_ engine: StutterDetectionEngine, didUpdateAmplitude amplitude: Float) {
    sendEvent("onAmplitudeChange", ["amplitude": amplitude])
  }

  func engine(_ engine: StutterDetectionEngine, didProduceLevels frames: [Float], frameMs: Double) {
    sendEvent("onLevels", ["frames": frames, "frameMs": frameMs])
  }

  func engine(_ engine: StutterDetectionEngine, didChangeListening listening: Bool, reason: String) {
    sendEvent("onListeningChange", ["listening": listening, "reason": reason])
  }

  func engine(_ engine: StutterDetectionEngine, didReceiveSpeechResult transcript: String, isFinal: Bool) {
    sendEvent("onSpeechResult", ["transcript": transcript, "isFinal": isFinal])
  }

  func engine(_ engine: StutterDetectionEngine, didDetectStutter event: StutterEvent) {
    sendEvent("onStutterDetected", event.dictionary)
  }

  func engine(_ engine: StutterDetectionEngine, didFinishWordAttempt summary: [String: Any]) {
    sendEvent("onWordAttemptSummary", summary)
  }

  func engine(_ engine: StutterDetectionEngine, didFailWithError message: String) {
    sendEvent("onError", ["message": message])
  }
}
