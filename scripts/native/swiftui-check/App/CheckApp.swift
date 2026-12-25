import SwiftUI

/// Every part of the kit on two screens, for the UI tests to press and for a person to look at.
@main
struct CheckApp: App {
  var body: some Scene {
    WindowGroup {
      if ProcessInfo.processInfo.arguments.contains("parts") { Parts() } else { SignIn() }
    }
  }
}

private struct SignIn: View {
  @Environment(\.aapmColors) private var colors
  @State private var sending = false
  @State private var attempts = 0

  var body: some View {
    ZStack {
      AapmRibbon(busy: sending, tone: ProcessInfo.processInfo.arguments.contains("tone") ? colors.chart3 : nil).ignoresSafeArea()
      VStack(alignment: .leading, spacing: aapmSpace * 4) {
        Text("Masuk ke AAPM").aapmFont(.xl, weight: .semibold, display: true)
        Text("Nama pengguna atau kata sandi salah.")
          .foregroundStyle(colors.mutedForeground)
          .aapmShake(attempts)
        Button {
          sending.toggle()
          attempts += 1
        } label: {
          HStack(spacing: aapmSpace * 2) {
            if sending { AapmLoader(kind: .pure, mark: colors.primaryForeground, accent: colors.primaryForeground) }
            Text(sending ? "Memeriksa" : "Masuk").aapmFont(.base, weight: .medium)
          }
          .frame(maxWidth: .infinity, minHeight: 44)
          .foregroundStyle(colors.primaryForeground)
          .background(colors.primary, in: RoundedRectangle(cornerRadius: AapmRadius.control))
        }
        .buttonStyle(AapmPressStyle())
        .accessibilityIdentifier("send")
      }
      .padding(aapmSpace * 6)
      .background(colors.card, in: RoundedRectangle(cornerRadius: AapmRadius.card))
      .padding(aapmSpace * 6)
      .frame(maxWidth: 420)
    }
    .aapmTheme()
  }
}

private struct Parts: View {
  @Environment(\.aapmColors) private var colors
  @State private var playing = false
  @State private var egg = true
  @State private var stock = 1_284
  @State private var open = false
  @State private var picked = "Belum dipilih"

  var body: some View {
    VStack(spacing: aapmSpace * 6) {
      HStack(spacing: aapmSpace * 6) {
        AapmLoader()
        AapmLoader(size: 96)
        AapmLoader(kind: .pure)
        AapmLoader(kind: .pure, size: 48)
      }
      HStack(spacing: aapmSpace * 6) {
        AapmMorphIcon(outline: playing ? AapmGlyph.pause : AapmGlyph.play, size: 64)
        AapmMorphIcon(outline: playing ? AapmGlyph.close : AapmGlyph.menu, size: 64)
        AapmMorphIcon(outline: egg ? AapmShape.egg : AapmShape.leaf, size: 64).foregroundStyle(colors.primary)
      }
      Button("Ubah bentuk") {
        playing.toggle()
        egg.toggle()
      }
      AapmRollingNumber(text: stock.formatted(.number.locale(Locale(identifier: "id_ID"))), value: Double(stock))
        .aapmFont(.xl, weight: .semibold, display: true)
        .accessibilityIdentifier("stock")
      Button("Tambah stok") { stock += 8_739 }
      ForEach(Array(["Kandang A", "Kandang B", "Kandang C"].enumerated()), id: \.element) { i, name in
        Text(name)
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(aapmSpace * 3)
          .background(colors.card, in: RoundedRectangle(cornerRadius: AapmRadius.control))
          .aapmEnter(i, of: 3)
      }
      Text(picked).accessibilityIdentifier("picked")
      Button("Buka pilihan") { open = true }
      Text(family("Inter") + " / " + family("Outfit")).aapmFont(.sm).accessibilityIdentifier("fonts")
    }
    .buttonStyle(AapmPressStyle())
    .padding(aapmSpace * 6)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .aapmTheme()
    .aapmSheet(isPresented: $open, label: "Pilihan") {
      VStack(spacing: aapmSpace * 2) {
        Text("Pilih kandang").aapmFont(.lg, weight: .semibold)
        ForEach(["Kandang D", "Kandang E", "Kandang F"], id: \.self) { name in
          Button(name) {
            picked = name
            open = false
          }
          .frame(maxWidth: .infinity, minHeight: 48)
        }
      }
      .padding(.horizontal, aapmSpace * 6)
    }
  }

  /// The typeface `.custom(name)` really gives.
  private func family(_ name: String) -> String {
    #if os(macOS)
      return NSFont(name: name, size: 16)?.familyName ?? "none"
    #else
      return UIFont(name: name, size: 16)?.familyName ?? "none"
    #endif
  }
}
