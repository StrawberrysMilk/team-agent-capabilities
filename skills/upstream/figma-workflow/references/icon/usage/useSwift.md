# Swift 图标使用

将设计稿中图标实例的宽高用作界面中的 pt 尺寸。单色模板图标使用实例生效的填充色或描边色作为模板色。多色图标沿用资源自身的配色。

优先使用项目现有的资源加载方法，确认目标平台、资源包、资源名称和目录。以下为 macOS 直接加载包内 SVG 的示例，其中 `bundle`、`resourceName` 和 `resourceSubdirectory` 取自实际项目。

```swift
let icon = bundle
    .url(forResource: resourceName, withExtension: "svg", subdirectory: resourceSubdirectory)
    .flatMap(NSImage.init(contentsOf:))
```

## SwiftUI

单色图标使用模板渲染，`iconSize` 和 `iconColor` 取自对应设计稿，类型为 `CGSize` 和 `Color`。下例使用 macOS 的 `NSImage`。

```swift
if let icon {
    Image(nsImage: icon)
        .renderingMode(.template)
        .resizable()
        .scaledToFit()
        .frame(width: iconSize.width, height: iconSize.height)
        .foregroundStyle(iconColor)
}
```

多色图标采用原色渲染，并根据需要设置尺寸。其他 Apple 平台沿用相应的图像和资源 API。

## AppKit

单色图标在图像副本上设置模板模式和尺寸，由控件设置模板色。下面的 `button` 为 `NSButton`，`iconColor` 为 `NSColor`。

```swift
if let buttonIcon = icon?.copy() as? NSImage {
    buttonIcon.isTemplate = true
    buttonIcon.size = iconSize
    button.image = buttonIcon
    button.imageScaling = .scaleNone
    button.contentTintColor = iconColor
}
```
