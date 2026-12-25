import MetalKit
import SwiftUI

/// The AAPM ribbon behind a sign-in card: the web's ribbon.ts on Metal. While `busy` the silk flows faster and light runs
/// along it. `tone` wears one app's colour instead of the brand's.
///
/// Without Metal the ground stays plain. It comes to rest after 15 seconds and stands still under Reduce Motion; it is
/// decoration and says nothing to a screen reader.
struct AapmRibbon: View {
  var busy = false
  var tone: Color?

  @Environment(\.self) private var environment

  var body: some View {
    RibbonView(
      busy: busy,
      tone: tone?.resolve(in: environment),
      dark: environment.colorScheme == .dark,
      still: environment.accessibilityReduceMotion
    )
    .allowsHitTesting(false)
    .accessibilityHidden(true)
  }
}

@MainActor
private struct RibbonView {
  let busy: Bool
  let tone: Color.Resolved?
  let dark: Bool
  let still: Bool

  func makeCoordinator() -> Weaver { Weaver() }

  private func make(_ weaver: Weaver) -> MTKView {
    let view = MTKView(frame: .zero, device: weaver.device)
    view.clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
    // Soft silk needs no more than 30 pictures a second.
    view.preferredFramesPerSecond = 30
    #if os(macOS)
      view.layer?.isOpaque = false
    #else
      view.isOpaque = false
      view.backgroundColor = .clear
    #endif
    weaver.prepare(view)
    view.delegate = weaver
    return view
  }

  private func update(_ view: MTKView, _ weaver: Weaver) {
    weaver.busy = busy
    weaver.still = still
    weaver.silk.dark = dark ? 1 : 0
    weaver.silk.tone = tone.map { SIMD4($0.red, $0.green, $0.blue, 1) } ?? .zero
    weaver.awake = 0
    view.isPaused = false
  }
}

#if os(macOS)
  extension RibbonView: NSViewRepresentable {
    func makeNSView(context: Context) -> MTKView { make(context.coordinator) }
    func updateNSView(_ view: MTKView, context: Context) { update(view, context.coordinator) }
  }
#else
  extension RibbonView: UIViewRepresentable {
    func makeUIView(context: Context) -> MTKView { make(context.coordinator) }
    func updateUIView(_ view: MTKView, context: Context) { update(view, context.coordinator) }
  }
#endif

/// Where the light runs, in lengths of the ribbon.
private let lap: ClosedRange<Float> = -0.15...1.65
private let lapSeconds: Float = 1.7
private let restAfter: Float = 15
private let hurry: Float = 3.4

/// The same layout as `Silk` in AapmRibbon.metal.
private struct Silk {
  var tone = SIMD4<Float>.zero
  var clock: Float = 6
  var aspect: Float = 1
  var shown: Float = 0
  var dark: Float = 0
  var rush: Float = 0
  var head: Float = lap.lowerBound
}

@MainActor
private final class Weaver: NSObject, MTKViewDelegate {
  let device = MTLCreateSystemDefaultDevice()
  var silk = Silk()
  var busy = false
  var still = false
  /// Seconds since something last changed.
  var awake: Float = 0

  private var queue: MTLCommandQueue?
  private var pipeline: MTLRenderPipelineState?
  private var pace: Float = 1
  private var opened: Float = 0
  private var last: CFTimeInterval?

  func prepare(_ view: MTKView) {
    guard let device, let library = try? device.makeDefaultLibrary(bundle: Bundle(for: Weaver.self)) else { return }
    if device.supportsTextureSampleCount(4) { view.sampleCount = 4 }
    let plan = MTLRenderPipelineDescriptor()
    plan.vertexFunction = library.makeFunction(name: "aapmRibbonVertex")
    plan.fragmentFunction = library.makeFunction(name: "aapmRibbonFragment")
    plan.rasterSampleCount = view.sampleCount
    let target = plan.colorAttachments[0]!
    target.pixelFormat = view.colorPixelFormat
    target.isBlendingEnabled = true
    target.sourceRGBBlendFactor = .one
    target.sourceAlphaBlendFactor = .one
    target.destinationRGBBlendFactor = .oneMinusSourceAlpha
    target.destinationAlphaBlendFactor = .oneMinusSourceAlpha
    pipeline = try? device.makeRenderPipelineState(descriptor: plan)
    queue = device.makeCommandQueue()
  }

  func mtkView(_ view: MTKView, drawableSizeWillChange size: CGSize) {
    silk.aspect = Float(size.width / max(1, size.height))
    // A sleeping ribbon still needs one picture in the new size.
    view.isPaused = false
  }

  func draw(in view: MTKView) {
    let now = CACurrentMediaTime()
    let step = Float(min(0.1, now - (last ?? now)))
    last = now
    if still {
      opened = 1
      silk.rush = 0
    } else {
      advance(step)
    }
    silk.shown = (1 - pow(1 - opened, 3)) * 1.25
    guard
      let pipeline,
      let pass = view.currentRenderPassDescriptor,
      let drawable = view.currentDrawable,
      let buffer = queue?.makeCommandBuffer(),
      let encoder = buffer.makeRenderCommandEncoder(descriptor: pass)
    else { return }
    encoder.setRenderPipelineState(pipeline)
    encoder.setVertexBytes(&silk, length: MemoryLayout<Silk>.stride, index: 0)
    encoder.setFragmentBytes(&silk, length: MemoryLayout<Silk>.stride, index: 0)
    encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 150 * 24 * 6)
    encoder.endEncoding()
    buffer.present(drawable)
    buffer.commit()
    if still || (awake >= restAfter && pace < 0.01) {
      view.isPaused = true
      last = nil
    }
  }

  private func advance(_ step: Float) {
    awake = busy ? 0 : awake + step
    let asleep = awake >= restAfter
    func ease(_ rate: Float) -> Float { min(1, step * rate) }
    if busy, silk.rush < 0.01 { silk.head = lap.lowerBound }
    pace += ((busy ? hurry : asleep ? 0 : 1) - pace) * ease(busy ? 4 : 1.5)
    silk.clock += step * pace
    opened = min(1, opened + step / 1.8)
    silk.rush += ((busy ? 1 : 0) - silk.rush) * ease(5)
    // The light finishes its lap before it leaves, so a short wait never cuts it in half.
    if silk.rush > 0.01 {
      silk.head += step * (lap.upperBound - lap.lowerBound) / lapSeconds
      if silk.head > lap.upperBound { silk.head = lap.lowerBound }
    }
  }
}
