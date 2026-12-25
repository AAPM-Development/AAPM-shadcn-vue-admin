import XCTest

final class KitTests: XCTestCase {
  private let app = XCUIApplication()

  override func setUp() { continueAfterFailure = true }

  /// The workflow runs everything twice: light, then dark with Reduce Motion. It says which with `CALM`.
  private var calm: Bool { ProcessInfo.processInfo.environment["CALM"] == "1" }

  func testSignIn() throws {
    try XCTSkipIf(calm)
    open("signin")
    pause(3)
    let before = shot("signin")
    XCTAssertGreaterThan(ground(before), 200, "a light page")
    app.buttons["send"].tap()
    pause(1)
    XCTAssertNotEqual(before, shot("signin-busy"))
    XCTAssertTrue(app.buttons["send"].label.contains("Memeriksa"))
  }

  func testRibbonInOneColour() throws {
    try XCTSkipIf(calm)
    open("signin", "tone")
    pause(3)
    shot("ribbon-tone")
  }

  func testMorphAndNumber() throws {
    try XCTSkipIf(calm)
    open("parts")
    pause(1)
    shot("parts")
    app.buttons["Ubah bentuk"].tap()
    shot("morph-moving")
    pause(1)
    shot("morph-done")
    XCTAssertEqual(app.staticTexts["stock"].label, "1.284")
    app.buttons["Tambah stok"].tap()
    pause(1)
    XCTAssertEqual(app.staticTexts["stock"].label, "10.023")
    XCTAssertEqual(app.staticTexts["fonts"].label, "Inter / Outfit")
  }

  func testSheet() throws {
    try XCTSkipIf(calm)
    open("parts")
    let choice = app.buttons["Kandang E"]
    let start = app.buttons["Buka pilihan"]
    let title = app.staticTexts["Pilih kandang"]

    start.tap()
    XCTAssertTrue(choice.waitForExistence(timeout: 3))
    pause(1)
    shot("sheet")
    let rest = title.frame.minY

    drag(title, by: 40)
    pause(1)
    XCTAssertTrue(choice.exists, "a short pull leaves it open")
    XCTAssertEqual(title.frame.minY, rest, accuracy: 1, "and it goes back to its place")

    drag(title, by: -120)
    pause(1)
    XCTAssertEqual(title.frame.minY, rest, accuracy: 1, "a pull upwards springs back")

    drag(title, by: 220)
    XCTAssertTrue(gone(choice), "a long pull closes it")

    start.tap()
    XCTAssertTrue(choice.waitForExistence(timeout: 3))
    pause(1)
    XCTAssertEqual(title.frame.minY, rest, accuracy: 1, "it opens in the same place again")
    app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.1)).tap()
    XCTAssertTrue(gone(choice), "the area behind closes it")

    start.tap()
    XCTAssertTrue(choice.waitForExistence(timeout: 3))
    pause(1)
    choice.tap()
    XCTAssertTrue(gone(choice))
    XCTAssertEqual(app.staticTexts["picked"].label, "Kandang E")
  }

  func testDarkAndReducedMotion() throws {
    try XCTSkipUnless(calm)
    open("signin")
    app.buttons["send"].tap()
    pause(2)
    let first = shot("calm-signin")
    XCTAssertLessThan(ground(first), 60, "a dark page")
    pause(1)
    XCTAssertEqual(first, shot("calm-signin-later"), "nothing moves")
    open("parts")
    app.buttons["Buka pilihan"].tap()
    XCTAssertTrue(app.buttons["Kandang E"].waitForExistence(timeout: 3))
    pause(1)
    shot("calm-sheet")
    app.buttons["Kandang E"].tap()
    XCTAssertTrue(gone(app.buttons["Kandang E"]))
  }

  private func open(_ arguments: String...) {
    app.launchArguments = arguments
    app.launch()
  }

  private func drag(_ from: XCUIElement, by distance: CGFloat) {
    let here = from.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    here.press(forDuration: 0.05, thenDragTo: here.withOffset(CGVector(dx: 0, dy: distance)), withVelocity: .slow, thenHoldForDuration: 0.3)
  }

  private func gone(_ element: XCUIElement) -> Bool {
    wait(for: [expectation(for: NSPredicate(format: "exists == false"), evaluatedWith: element)], timeout: 4)
    return !element.exists
  }

  /// How light the page is, 0 to 255, in the bottom right corner, where the ribbon never comes.
  private func ground(_ png: Data) -> Int {
    let image = UIImage(data: png)!.cgImage!
    let spot = image.cropping(to: CGRect(x: image.width - 8, y: image.height - 80, width: 1, height: 1))!
    var pixel = [UInt8](repeating: 0, count: 4)
    CGContext(data: &pixel, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
      .draw(spot, in: CGRect(x: 0, y: 0, width: 1, height: 1))
    return (Int(pixel[0]) + Int(pixel[1]) + Int(pixel[2])) / 3
  }

  private func pause(_ seconds: Double) { Thread.sleep(forTimeInterval: seconds) }

  /// The picture without the clock in the status bar.
  @discardableResult
  private func shot(_ name: String) -> Data {
    let image = app.windows.firstMatch.screenshot().image
    let bar = 60 * image.scale
    let cut = image.cgImage!.cropping(to: CGRect(x: 0, y: bar, width: image.size.width * image.scale, height: image.size.height * image.scale - bar))!
    let data = UIImage(cgImage: cut).pngData()!
    if let folder = ProcessInfo.processInfo.environment["SHOTS"] {
      try? data.write(to: URL(fileURLWithPath: folder).appendingPathComponent("\(name).png"))
    }
    return data
  }
}
