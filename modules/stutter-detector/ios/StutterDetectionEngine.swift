import AVFoundation
import Accelerate
import Speech
import UIKit

protocol StutterDetectionEngineDelegate: AnyObject {
  func engine(_ engine: StutterDetectionEngine, didUpdateAmplitude amplitude: Float)
  func engine(_ engine: StutterDetectionEngine, didProduceLevels frames: [Float], frameMs: Double)
  func engine(_ engine: StutterDetectionEngine, didReceiveSpeechResult transcript: String, isFinal: Bool)
  func engine(_ engine: StutterDetectionEngine, didDetectStutter event: StutterEvent)
  func engine(_ engine: StutterDetectionEngine, didFinishWordAttempt summary: [String: Any])
  func engine(_ engine: StutterDetectionEngine, didChangeListening listening: Bool, reason: String)
  func engine(_ engine: StutterDetectionEngine, didFailWithError message: String)
}

/// The app's single owner of the microphone (BraveVoice's "BraveMic").
///
/// One AVAudioEngine tap feeds, from the very same live buffer:
///   - ~20ms loudness frames (dBFS) streamed to JS for voice activity, word counting and visuals
///   - 100ms chunks into the stutter analysis (repetition / prolongation / block), surfaced to the
///     app only as positive "fluency hints"
///   - optionally SFSpeechRecognizer, ON-DEVICE ONLY (requiresOnDeviceRecognition), for loose
///     target-word matching
///
/// Privacy: audio is analysed in memory and dropped. Nothing is written to disk, nothing is sent
/// over the network, no transcript is stored. The session stops the instant the app leaves the
/// foreground or iOS interrupts audio.
final class StutterDetectionEngine {
  weak var delegate: StutterDetectionEngineDelegate?

  private let audioEngine = AVAudioEngine()
  private let speechRecognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
  private var recognitionRequest: SFSpeechAudioBufferRecognitionRequest?
  private var recognitionTask: SFSpeechRecognitionTask?
  private var fftAnalyzer = FFTAnalyzer()
  /// All analysis state lives on this queue (the tap runs on the audio thread, resets on main).
  private let analysisQueue = DispatchQueue(label: "bravevoice.mic.analysis")

  // Rolling stutter-analysis buffers — last 3 seconds at 100ms resolution (30 chunks).
  private var amplitudeBuffer: [Float] = []
  private var frequencyBuffer: [Float] = []
  private var timestampBuffer: [Double] = []
  private let maxBufferCount = 30
  private var chunkAccumulator: [Float] = []
  private var chunkSize = 4410
  private var levelFrameSize = 882
  private var levelAccumulator: [Float] = []
  private var sampleRate: Double = 44100

  private let silenceThreshold: Float = -40.0
  private let speechThreshold: Float = -30.0

  private var currentTargetWord = ""
  private var sensitivity = sensitivityForAge(8)
  private var baseline: SpeechBaseline?

  private(set) var isListening = false
  private var wantsRecognition = false
  private var stutterDetectedThisAttempt = false
  private var recordingStartTime: Date?

  private var wordAmplitudeSum: Float = 0
  private var wordAmplitudeCount = 0
  private var observers: [NSObjectProtocol] = []

  init() {
    let center = NotificationCenter.default
    // Hard privacy rule: the instant the app leaves the foreground, the mic goes off.
    observers.append(center.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
      self?.stopListening(reason: "background")
    })
    observers.append(center.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
      self?.stopListening(reason: "background")
    })
    observers.append(center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
      let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
      if raw == AVAudioSession.InterruptionType.began.rawValue {
        self?.stopListening(reason: "interrupted")
      }
    })
    observers.append(center.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) { [weak self] _ in
      self?.stopListening(reason: "interrupted")
    })
  }

  deinit {
    observers.forEach { NotificationCenter.default.removeObserver($0) }
  }

  func setTargetWord(_ word: String, ageYears: Int) {
    currentTargetWord = word
    sensitivity = sensitivityForAge(ageYears)
  }

  func setBaseline(_ baseline: SpeechBaseline?) {
    self.baseline = baseline
  }

  var onDeviceRecognitionSupported: Bool {
    guard let recognizer = speechRecognizer else { return false }
    return recognizer.supportsOnDeviceRecognition
  }

  func requestPermissions(completion: @escaping (Bool) -> Void) {
    SFSpeechRecognizer.requestAuthorization { speechStatus in
      AVAudioSession.sharedInstance().requestRecordPermission { micGranted in
        DispatchQueue.main.async {
          completion(speechStatus == .authorized && micGranted)
        }
      }
    }
  }

  func requestMicPermission(completion: @escaping (Bool) -> Void) {
    AVAudioSession.sharedInstance().requestRecordPermission { granted in
      DispatchQueue.main.async { completion(granted) }
    }
  }

  func requestSpeechPermission(completion: @escaping (Bool) -> Void) {
    SFSpeechRecognizer.requestAuthorization { status in
      DispatchQueue.main.async { completion(status == .authorized) }
    }
  }

  /// Starts the live tap. `recognize` turns on on-device speech recognition (target-word mode);
  /// it is silently skipped if this device can't recognise speech without the network.
  func startListening(recognize: Bool = true) {
    guard !isListening else { return }
    guard UIApplication.shared.applicationState != .background else { return }
    analysisQueue.sync {
      resetBuffers()
      chunkAccumulator.removeAll()
      levelAccumulator.removeAll()
      stutterDetectedThisAttempt = false
    }
    recordingStartTime = Date()
    wordAmplitudeSum = 0
    wordAmplitudeCount = 0
    wantsRecognition = recognize

    let session = AVAudioSession.sharedInstance()
    do {
      // .default (not .measurement) keeps iOS automatic-gain-control ON, so a child speaking softly
      // is boosted enough to register. .measurement disables AGC and often reads too quiet to detect.
      try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .duckOthers, .allowBluetooth])
      try session.setActive(true, options: .notifyOthersOnDeactivation)
    } catch {
      delegate?.engine(self, didFailWithError: "Could not start the microphone session.")
      return
    }

    // No input route (e.g. the simulator lost the Mac's mic): starting the engine would hang in
    // CoreAudio and abort the app, so report it and stay off instead.
    guard session.isInputAvailable, !(session.availableInputs ?? []).isEmpty else {
      try? session.setActive(false, options: .notifyOthersOnDeactivation)
      delegate?.engine(self, didFailWithError: "No microphone input is available.")
      return
    }

    let inputNode = audioEngine.inputNode
    let recordingFormat = inputNode.outputFormat(forBus: 0)
    guard recordingFormat.sampleRate > 0, recordingFormat.channelCount > 0 else {
      delegate?.engine(self, didFailWithError: "No microphone input is available.")
      return
    }
    sampleRate = recordingFormat.sampleRate
    chunkSize = max(1, Int(sampleRate * 0.1))
    levelFrameSize = max(1, Int(sampleRate * 0.02))
    fftAnalyzer = FFTAnalyzer(fftSize: 4096, sampleRate: Float(sampleRate))

    if recognize { beginRecognition() }

    inputNode.removeTap(onBus: 0)
    inputNode.installTap(onBus: 0, bufferSize: 1024, format: recordingFormat) { [weak self] buffer, _ in
      guard let self = self else { return }
      self.recognitionRequest?.append(buffer)
      guard let channel = buffer.floatChannelData?[0], buffer.frameLength > 0 else { return }
      let copy = Array(UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength)))
      self.analysisQueue.async { self.process(copy) }
    }

    audioEngine.prepare()
    do {
      try audioEngine.start()
    } catch {
      inputNode.removeTap(onBus: 0)
      endRecognition()
      delegate?.engine(self, didFailWithError: "Could not start listening.")
      return
    }

    isListening = true
    delegate?.engine(self, didChangeListening: true, reason: "started")
  }

  func stopListening(reason: String = "stopped") {
    guard isListening else { return }
    audioEngine.stop()
    audioEngine.inputNode.removeTap(onBus: 0)
    endRecognition()
    isListening = false
    analysisQueue.sync {
      chunkAccumulator.removeAll()
      levelAccumulator.removeAll()
    }

    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)

    let avgAmplitude = wordAmplitudeCount > 0 ? wordAmplitudeSum / Float(wordAmplitudeCount) : silenceThreshold
    let durationMs = recordingStartTime.map { Date().timeIntervalSince($0) * 1000 } ?? 0
    delegate?.engine(self, didFinishWordAttempt: ["averageAmplitude": avgAmplitude, "durationMs": durationMs])
    delegate?.engine(self, didChangeListening: false, reason: reason)
  }

  /// New utterance: fresh stutter-analysis window and a fresh recognition request, so the next
  /// transcript only holds what was said after this point. The audio tap keeps running.
  /// New utterance. Always clears the stutter engine's once-per-attempt latch; optionally its
  /// audio window and the recognition request (so the next transcript only holds what's said
  /// after this point). The audio tap keeps running.
  func resetAttempt(clearBuffers: Bool = true, recognition: Bool = true) {
    analysisQueue.sync {
      if clearBuffers { resetBuffers() }
      stutterDetectedThisAttempt = false
      recordingStartTime = Date()
    }
    if recognition && isListening && wantsRecognition {
      endRecognition()
      beginRecognition()
    }
  }

  // MARK: - Recognition (on-device only)

  private func beginRecognition() {
    guard let recognizer = speechRecognizer, recognizer.isAvailable, recognizer.supportsOnDeviceRecognition,
      SFSpeechRecognizer.authorizationStatus() == .authorized
    else { return }
    let request = SFSpeechAudioBufferRecognitionRequest()
    request.shouldReportPartialResults = true
    request.requiresOnDeviceRecognition = true // never the network
    request.taskHint = .search
    if #available(iOS 16, *) {
      request.addsPunctuation = false
    }
    if !currentTargetWord.isEmpty { request.contextualStrings = [currentTargetWord] }
    recognitionRequest = request
    recognitionTask = recognizer.recognitionTask(with: request) { [weak self] result, _ in
      guard let self = self, let result = result else { return }
      let transcript = result.bestTranscription.formattedString
      DispatchQueue.main.async {
        self.delegate?.engine(self, didReceiveSpeechResult: transcript, isFinal: result.isFinal)
      }
      // Recognizer errors (timeouts, "no speech") are routine and never surfaced — the mic
      // never turns them into a failure for the child.
    }
  }

  private func endRecognition() {
    recognitionRequest?.endAudio()
    recognitionTask?.cancel()
    recognitionRequest = nil
    recognitionTask = nil
  }

  // MARK: - Live analysis

  private func resetBuffers() {
    amplitudeBuffer.removeAll()
    frequencyBuffer.removeAll()
    timestampBuffer.removeAll()
  }

  private func process(_ samples: [Float]) {

    // 20ms loudness frames for JS (voice activity, words, visuals).
    levelAccumulator.append(contentsOf: samples)
    var levels: [Float] = []
    while levelAccumulator.count >= levelFrameSize {
      var rms: Float = 0
      levelAccumulator.withUnsafeBufferPointer { ptr in
        vDSP_rmsqv(ptr.baseAddress!, 1, &rms, vDSP_Length(levelFrameSize))
      }
      levels.append(20 * log10(max(rms, 0.000_001)))
      levelAccumulator.removeFirst(levelFrameSize)
    }

    // 100ms chunks for the stutter analysis (its thresholds count 100ms buffers).
    chunkAccumulator.append(contentsOf: samples)
    while chunkAccumulator.count >= chunkSize {
      let chunk = Array(chunkAccumulator.prefix(chunkSize))
      chunkAccumulator.removeFirst(chunkSize)
      analyzeChunk(chunk)
    }

    if !levels.isEmpty {
      DispatchQueue.main.async { [weak self] in
        guard let self = self, self.isListening else { return }
        self.delegate?.engine(self, didProduceLevels: levels, frameMs: 20)
      }
    }
  }

  private func analyzeChunk(_ chunk: [Float]) {
    var rms: Float = 0
    vDSP_rmsqv(chunk, 1, &rms, vDSP_Length(chunk.count))
    let amplitudeDb = 20 * log10(max(rms, 0.000_001))
    let dominantFreq = chunk.withUnsafeBufferPointer { fftAnalyzer.dominantFrequency(samples: $0.baseAddress!, count: chunk.count) }
    let timestamp = Date().timeIntervalSince1970

    amplitudeBuffer.append(amplitudeDb)
    frequencyBuffer.append(dominantFreq)
    timestampBuffer.append(timestamp)
    if amplitudeBuffer.count > maxBufferCount {
      amplitudeBuffer.removeFirst()
      frequencyBuffer.removeFirst()
      timestampBuffer.removeFirst()
    }

    if amplitudeDb > speechThreshold {
      wordAmplitudeSum += amplitudeDb
      wordAmplitudeCount += 1
    }

    detectStuttering()

    DispatchQueue.main.async { [weak self] in
      guard let self = self else { return }
      self.delegate?.engine(self, didUpdateAmplitude: amplitudeDb)
    }
  }

  // MARK: - Type 1: Repetitions ("b-b-ball")

  private func detectRepetition() -> StutterEvent? {
    guard amplitudeBuffer.count >= 8 else { return nil }

    var segments: [(start: Int, end: Int)] = []
    var inSpeech = false
    var segmentStart = 0

    for i in 0..<amplitudeBuffer.count {
      let isSpeech = amplitudeBuffer[i] > speechThreshold
      if isSpeech && !inSpeech {
        segmentStart = i
        inSpeech = true
      } else if !isSpeech && inSpeech {
        segments.append((start: segmentStart, end: i))
        inSpeech = false
      }
    }
    if inSpeech { segments.append((start: segmentStart, end: amplitudeBuffer.count)) }

    guard segments.count >= 2 else { return nil }

    var repetitionCount = 0
    for i in 1..<segments.count {
      let prev = segments[i - 1]
      let curr = segments[i]

      let prevDuration = max(1, prev.end - prev.start)
      let currDuration = max(1, curr.end - curr.start)
      let gapBetween = curr.start - prev.end

      let durationSimilarity = Float(min(prevDuration, currDuration)) / Float(max(prevDuration, currDuration))
      let isRapid = gapBetween <= 3 // <=300ms between segments

      let prevAvgAmp = amplitudeBuffer[prev.start..<prev.end].reduce(0, +) / Float(prevDuration)
      let currAvgAmp = amplitudeBuffer[curr.start..<curr.end].reduce(0, +) / Float(currDuration)
      let ampSimilarity = 1 - abs(prevAvgAmp - currAvgAmp) / 20.0

      let prevAvgFreq = frequencyBuffer[prev.start..<prev.end].reduce(0, +) / Float(prevDuration)
      let currAvgFreq = frequencyBuffer[curr.start..<curr.end].reduce(0, +) / Float(currDuration)
      let freqSimilarity = 1 - min(abs(prevAvgFreq - currAvgFreq) / 500.0, 1.0)

      if durationSimilarity > 0.6 && isRapid && ampSimilarity > 0.5 && freqSimilarity > 0.6 {
        repetitionCount += 1
      }
    }

    guard repetitionCount >= sensitivity.repetitionThreshold else { return nil }

    let severity = min(Float(repetitionCount) / 5.0, 1.0)
    return StutterEvent(
      type: .repetition,
      startTime: timestampBuffer.first ?? 0,
      duration: Double(amplitudeBuffer.count) * 100,
      severity: severity,
      wordAttempted: currentTargetWord,
      recoveredSmoothly: false
    )
  }

  // MARK: - Type 2: Prolongations ("mmmmmom")

  private func detectProlongation() -> StutterEvent? {
    var longestStart = 0
    var longestEnd = 0
    var longestDuration = 0
    var currentStart = 0
    var inSpeech = false
    var continuousCount = 0

    for i in 0..<amplitudeBuffer.count {
      let isSpeech = amplitudeBuffer[i] > speechThreshold
      if isSpeech && !inSpeech {
        currentStart = i
        inSpeech = true
        continuousCount = 1
      } else if isSpeech && inSpeech {
        continuousCount += 1
      } else if !isSpeech && inSpeech {
        if continuousCount > longestDuration {
          longestStart = currentStart
          longestEnd = i
          longestDuration = continuousCount
        }
        inSpeech = false
        continuousCount = 0
      }
    }
    if inSpeech && continuousCount > longestDuration {
      longestStart = currentStart
      longestEnd = amplitudeBuffer.count
      longestDuration = continuousCount
    }

    let prolongationThresholdBuffers = Int(sensitivity.prolongationThreshold / 100)
    guard longestDuration >= prolongationThresholdBuffers, longestEnd > longestStart else { return nil }

    let segmentFrequencies = Array(frequencyBuffer[longestStart..<longestEnd])
    guard !segmentFrequencies.isEmpty else { return nil }
    let avgFreq = segmentFrequencies.reduce(0, +) / Float(segmentFrequencies.count)
    let variance = segmentFrequencies.map { pow($0 - avgFreq, 2) }.reduce(0, +) / Float(segmentFrequencies.count)
    let stdDev = sqrt(variance)

    // Low standard deviation means a stable pitch was held — a genuine prolongation,
    // not just a naturally long word with changing vowel sounds.
    guard stdDev < 100.0 else { return nil }

    let durationMs = Double(longestDuration) * 100
    let severity = max(0, min(Float(durationMs - sensitivity.prolongationThreshold) / 2000.0, 1.0))
    return StutterEvent(
      type: .prolongation,
      startTime: timestampBuffer[longestStart],
      duration: durationMs,
      severity: severity,
      wordAttempted: currentTargetWord,
      recoveredSmoothly: false
    )
  }

  // MARK: - Type 3: Blocks (silence, then abrupt onset)

  private func detectBlock() -> StutterEvent? {
    guard isListening, let start = recordingStartTime else { return nil }
    let timeSinceStart = Date().timeIntervalSince(start)
    guard timeSinceStart > 0.2 else { return nil } // ignore the mic-tap itself

    var silenceDuration = 0
    var foundSpeech = false
    for amplitude in amplitudeBuffer.reversed() {
      if amplitude < silenceThreshold {
        silenceDuration += 1
      } else {
        foundSpeech = true
        break
      }
    }

    let blockThresholdBuffers = Int(sensitivity.blockThreshold / 100)
    guard !foundSpeech, silenceDuration >= blockThresholdBuffers else { return nil }

    let blockDurationMs = Double(silenceDuration) * 100
    let severity = max(0, min(Float(blockDurationMs - sensitivity.blockThreshold) / 3000.0, 1.0))
    return StutterEvent(
      type: .block,
      startTime: start.timeIntervalSince1970,
      duration: blockDurationMs,
      severity: severity,
      wordAttempted: currentTargetWord,
      recoveredSmoothly: false
    )
  }

  // MARK: - Coordinator

  private func detectStuttering() {
    guard !stutterDetectedThisAttempt else { return }

    // Priority: block > repetition > prolongation, matching how disruptive each is to speak through.
    if let block = detectBlock() {
      handleStutterDetected(block)
    } else if let repetition = detectRepetition() {
      handleStutterDetected(repetition)
    } else if let prolongation = detectProlongation() {
      handleStutterDetected(prolongation)
    }
  }

  private func handleStutterDetected(_ event: StutterEvent) {
    guard !stutterDetectedThisAttempt else { return }
    stutterDetectedThisAttempt = true
    DispatchQueue.main.async { [weak self] in
      guard let self = self else { return }
      self.delegate?.engine(self, didDetectStutter: event)
    }
  }
}
