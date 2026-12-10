import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
let a = CommandLine.arguments
let s = Int(a[2])!
let ctx = CGContext(data: nil, width: s, height: s, bitsPerComponent: 8, bytesPerRow: 0,
  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
let f = CGFloat(s)
ctx.setFillColor(CGColor(red: 0.078, green: 0.067, blue: 0.059, alpha: 1))
ctx.addPath(CGPath(roundedRect: CGRect(x: 0, y: 0, width: f, height: f), cornerWidth: f*0.22, cornerHeight: f*0.22, transform: nil)); ctx.fillPath()
ctx.setFillColor(CGColor(red: 0.949, green: 0.698, blue: 0.298, alpha: 1))
ctx.fillEllipse(in: CGRect(x: f*0.28, y: f*0.34, width: f*0.44, height: f*0.44))
ctx.fill(CGRect(x: f*0.40, y: f*0.20, width: f*0.20, height: f*0.12))
let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[1]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(d, ctx.makeImage()!, nil); CGImageDestinationFinalize(d)
