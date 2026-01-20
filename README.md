这是一个 React Native 项目（当前使用 `react-native@0.80.0` 初始化），主要面向 iOS，依赖通过 CocoaPods 管理。

## 环境要求

- **Node.js**：建议使用 **Node 18**（本项目初始化时使用）
- **Ruby**：已通过 `Gemfile` 固定依赖，使用 Bundler 安装
- **CocoaPods**：通过 `bundle exec pod ...` 执行（避免团队环境不一致）

## iOS 快速启动（推荐）

1) 安装 JS 依赖（项目根目录）：

```sh
npm install
```

2) 安装 iOS Pods（项目根目录）：

```sh
cd ios
bundle install
bundle exec pod install
cd ..
```

3) 启动 Metro（项目根目录）：

```sh
npm start
```

4) 运行 iOS（项目根目录，另开一个终端）：

```sh
npm run ios
```

也可以用 Xcode 打开工作区：

- 打开 `ios/MyAccount.xcworkspace`（**不要**打开 `.xcodeproj`）

## 代码目录建议

- `src/App.tsx`：应用入口（建议放 Provider/导航等“组装层”）
- `src/screens/`：页面（例如 `HomeScreen.tsx`）
- `src/components/`：可复用组件

## 常见问题

- **npx 初始化失败 / 报 Node 版本不满足**：RN 新版本（例如 0.81+）需要 Node 20。本仓库当前用 `react-native@0.80.0`，适配 Node 18。
- **pod 安装失败**：优先使用 `bundle exec pod install`；必要时可尝试 `cd ios && bundle exec pod repo update` 后重试。
