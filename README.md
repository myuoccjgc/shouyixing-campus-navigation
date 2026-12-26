# 首义行 · 校园步行导航

> 在首义，慢慢走。

首义行是武昌首义学院武昌、嘉鱼双校区的校园步行导览。**v1.8.0 起，Android 应用已重写为纯原生 Jetpack Compose，不再使用 WebView / Capacitor，也不再是网页套壳。v1.8.1 新增原生 GPS 实时跟随与语音、震动提醒。**

[下载 v1.8.1 原生安卓版](https://github.com/myuoccjgc/shouyixing-campus-navigation/releases/tag/android-v1.8.1)

## 原生 Android 版

- **原生界面**：Kotlin + Jetpack Compose Material 3，深色玻璃材质、原创品牌标记、自适应桌面/平板双栏与手机单栏。
- **原生画布地图**：校区矢量数据由 Android `Canvas` 直接栅格化并绘制路线、建筑、区域、树木、道路、标注、起点/终点气泡。地图缩放只重绘覆盖层，不经过浏览器。
- **顺滑手势**：单指拖动、双指以指缝为中心缩放（约 82%–420%）、双击放大；放大/缩小/复位按钮。
- **离线路线**：武昌 26 个地点、285 个路网节点；嘉鱼 30 个地点、373 个路网节点。提供推荐、林荫优先、最短三种偏好，显示耗时、热量、树荫比例与分步指引。
- **原生实时跟随**：首页可一键读取当前位置、显示定位精度，并从任意地图上的定位点重新规划路线。开启实时跟随后，每秒吸收系统定位，沿路线计算已走距离、进度、剩余距离、偏航与到达；偏离路线会自动从当前位置重算，手动“上一步 / 下一步”也支持切回跟随。
- **原生语音＋震动**：实时跟随状态下，在出发、进入下一段、明显偏航重算和到达时提供中文语音及短震动；可在导航面板单独静音，不打断跟随。语音优先使用中文普通话音色，系统没有中文 TTS 引擎时仍保留震动与文字指引。
- **完整应用导航**：首页地图与路线概览、探索搜索/分类、我的页面、起点/终点全屏选择器、分步导航模式、关于与数据来源页。
- **隐私与权限**：地图、路线和姿态数据全部打包在 APK 内，无网络、存储或后台定位权限，也不申请后台定位。只有点击“定位我”“从当前位置出发”或“开启实时跟随”时才请求运行时位置权限；坐标仅在本机内存参与投影、测距与导航，退出导航停止订阅，不写入存储、不上传，无追踪 SDK。另申请震动权限用于提醒；Android 11+ 的 TTS 服务发现使用最小 `<queries>` 声明。

### 与旧网页功能的关系

v1.7.x 的网页版曾包含 GPS 实时跟随、语音与震动、室内导览、应用内更新等 Capacitor 功能。原生 1.8.0 先迁移了离线地图与步行路线，**1.8.1 将前台定位、实时跟随和语音震动改为原生 Kotlin 实现**，没有在 WebView 中复用旧功能，也没有携带旧网页资源、后台服务或桌面小组件。室内导览、音频聆听模式和自动更新尚未迁移到原生版；旧版网页源码仍保留在仓库历史中供参考，但不是原生 APK 的运行路径。

### 源码与构建

原生源码位于 `android-repo/native-android/`：

```text
app/src/main/java/com/myuoccjgc/shouyixing/
  MainActivity.kt    edge-to-edge 原生入口
  App.kt             应用状态、顶栏、底栏与页面切换
  HomeScreen.kt      首页、玻璃卡片、路线概览与 AndroidView 地图容器
  ExploreScreen / MeScreen / AboutScreen / PlacePickerDialog / NavigationOverlay 在 Screens.kt
  MapView.kt         原生画布地图、路线绘制与触摸手势
  Navigation.kt      Dijkstra、权重偏好、树荫/耗时估算与分步分组
  LocationGuidance.kt WGS-84 → 校园坐标、系统定位订阅、路线投影/偏航/到达算法
  NativeLiveNavigation.kt 原生 TTS/震动、实时跟随 HUD、自动重算与权限交互
  Theme.kt           调色板、Backdrop、玻璃、品牌绘画与按弹反馈
  Data.kt            assets/campus.json 解析模型
```

`app/src/main/assets/campus.json` 由根目录的 `scripts/export-native-data.mjs` 从首义行原有离线数据导出，页面运行时不需要 Node 或网络。

环境要求：JDK 17+（CI 用 21）、Android SDK Platform 35、Gradle 8.11.1。`android.overridePathCheck=true` 已配置在 `gradle.properties`，支持中文目录本地构建。

```powershell
cd android-repo/native-android
./gradlew assembleDebug
```

正式签名通过环境变量 `ANDROID_KEYSTORE_PATH`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD` 提供；GitHub Actions 的 `Native Android Release` 工作流会读取仓库 Secrets，构建、验证签名并发布 `android-v*` Release。发布证书 `CN=Shouyixing Android Release` 的 SHA-256 指纹为 `e8:8d:1a:bf:7d:f0:2a:15:ef:95:7d:43:46:93:1f:eb:5f:0c:51:7b:87:59:87:0c:de:bc:0d:1c:50:00:3c:eb`，已安装旧版的用户可覆盖升级（版本号 10801 > 10800）。

### 说明与边界

- 地图数据来自 OpenStreetMap，校园建筑参考 `QinDanan/Shouyi-Campuses-3D`（ODbL 1.0）。建筑入口、虚线步道、距离与时间为示意估算，非实地测绘。
- 原生定位沿用网页版的坐标近似：武昌/嘉鱼以校区原点做局部等距投影，GPS 投影误差、建筑遮挡、室内漂移及不同手机定位策略都会影响体验；实时路线先从当前位置直线接入最近路网节点，是导览辅助而非测绘级导航。
- 语音依赖设备系统 TTS 引擎与中文普通话音色，不同厂商 ROM 的音量、语速、震动强度可能不同；导航期间请遵守校园通行规定，实际道路、开放入口与现场指引优先。
- 原生界面与手势编译与离线数据检查已验证；没有连接真实设备的录屏，因此不把桌面模拟器结果当作真机帧率数据。
- 视觉语言参考社区「液态玻璃 / MD Glass」的公开设计理念（如 Glasmio、TiebaFrosted），但全部界面由本项目的 Kotlin/Compose 与 Canvas 原创实现，未复制其代码或 Apple 私有技术。

### 历史版本

- **v1.8.1**：原生前台 GPS、实时跟随、偏航重算与自动推进，原生 TTS 语音和震动提醒。
- **v1.8.0**：Android 原生重写，移除 WebView。
- **v1.7.6**：网页版 Liquid Optics 动态光感（旧版最后修订）。
- **v1.7.5**：液态玻璃材质与光感基底。
- **v1.7.4**：真双指缩放与统一触控。
- **v1.6–v1.7.3**：App 式界面、朝向跟随、语音震动、GPS 定位/实时跟随、室内导览。

许可证与数据来源详见应用内「关于」页；非官方校园导览。
