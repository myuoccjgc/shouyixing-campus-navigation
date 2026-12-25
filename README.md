# 首义行 · 校园导航（Android）

武昌首义学院 **武昌 / 嘉鱼** 两座校区的校园步行导航，以及图书馆、教学楼室内导览。自 **v1.2.0** 起支持手机定位、附近地点与从当前位置出发。页面与定位计算离线运行，本仓库用 [Capacitor](https://capacitorjs.com/) 把它封装成安卓应用，并通过 GitHub Actions 构建、签名、发布；自 **v1.1.0** 起支持应用内自动更新。

> 非官方学生作品；地图与室内图均为示意，具体开放安排以学校现场为准。

## 下载与安装

1. 打开本仓库的 [Releases](../../releases) 页面，下载最新正式版中的 **`shouyixing-android.apk`**。
2. 在安卓手机上允许「安装未知应用」，打开 APK 安装。需要 Android 6.0 或更高版本。
3. 应用启动后会自动检查更新；也可以在「关于 → 应用更新」里点「检查更新」。发现新版后点「立即更新」，应用会下载安装包、校验 SHA-256，再打开系统安装器。

> **从 v1.0.0 Debug 测试版升级**：旧版使用临时 Debug 签名，不能直接覆盖安装 v1.1.x。请先在手机上卸载旧版，再安装最新正式版一次。自 v1.1.0 起每次发布都使用同一把固定发布密钥签名，后续版本可以直接覆盖安装（仍需确认系统安装弹窗）。**v1.1.1 是自动更新链路测试版**，功能与 v1.1.0 相同，可直接在 v1.1.0 的应用内升级到本版。

## 功能

- **校园步行导航**：两校区各 26 个地点，推荐 / 林荫优先 / 最短三种步行策略，展示距离、时间、树荫比例、逐步指引，并可切换校区。
- **我的位置（v1.2.0）**：点地图右上角「我的位置」，授权后显示定位精度圈、附近 4 个地点及直线距离，并可「从当前位置出发」。位于另一已收录校区时自动切换；权限拒绝、超时、弱精度、非安全上下文或校外位置均有中文说明，手动导航始终可用。定位只在本机换算为示意地图坐标并规划路线，不上传位置，也不提供室内定位。
- **室内导览**：支持三张分层平面图
  - 武昌校区 · 图书馆总馆（示意，1F–6F）
  - 嘉鱼校区 · 图书馆（示意，1F–5F）
  - 嘉鱼校区 · 教学楼（依据五层导览牌照片重绘，1F–5F，163 间编号用房）
- **室内路线**：起终点 / 楼层切换、最快 / 无障碍、逐步指引；教学楼包含 A/B 区房号、7 处步梯、2 处电梯和每层 2 处洗手间标注。
- **Android 自动更新**：启动自动检查、手动检查、版本说明、下载进度、失败重试、安装权限引导、安装器唤起；下载文件在安装前强制校验 SHA-256。

## 自动更新如何工作

1. 前端 `js/updater.js` 读取当前版本（网页 `<meta name="app-version">`；安卓端优先读原生插件的 `versionName`），向 `https://api.github.com/repos/myuoccjgc/shouyixing-campus-navigation/releases/latest` 请求最新正式 Release。
2. 仅接受标签为 `android-vX.Y.Z`、非 draft / prerelease、包含 `shouyixing-android.apk` 的发布。校验值优先取资产 `digest`（`sha256:…`），旧版 GitHub 未提供时回退读取 `.sha256` 资产。
3. 发现比当前版本新的版本后弹出更新面板。下载由原生 `AppUpdaterPlugin` 完成：只允许本仓库 Releases 下载地址，并把安装包下载到 `cacheDir/updates/`；流式计算 SHA-256，校验长度与摘要后才通过 `FileProvider` 交给系统安装器。
4. Android 8.0+ 首次需要用户允许「安装未知应用」，应用会跳到系统授权页；回到应用弹窗点「继续更新」即可。**安装确认始终由安卓系统弹窗完成**，应用不会静默安装。
5. 若下载失败、校验失败或网络不可用，更新面板给出可读错误并可重试；自动检查失败不会打断离线导航。

## 版本、签名与发布

- 版本号唯一来源是仓库根目录 `VERSION`（`X.Y.Z`）。`tools/configure-android.py` 写入 `versionName`，并计算 `versionCode = major × 10000 + minor × 100 + patch`。发布标签为 `android-vX.Y.Z`，并且是**正式 Release**（`prerelease: false`、`make_latest: true`），这样 `/releases/latest` 才会返回它。
- 发布密钥是本地生成的 PKCS12，保存在仓库之外（主项目目录的 `android-signing/`，已备份，**不要提交到仓库**）。
- GitHub Actions 需要以下 Repository secrets：
  - `ANDROID_KEYSTORE_BASE64`：PKCS12 文件的 Base64
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEY_ALIAS`（我们使用 `shouyixing`）
  - `ANDROID_KEY_PASSWORD`
- 工作流在 Ubuntu + JDK 21 + Android SDK 35 上执行 `./gradlew assembleRelease`，用 `apksigner` 核对签名证书，收集 `dist/shouyixing-android.apk` 与 `.sha256`，上传 artifact，并创建/更新 `android-vX.Y.Z` GitHub Release。
- 发布新版本：改 `VERSION`（例如 `1.2.0`），提交并推送到 `main`，等待 **Build Android APK** 工作流完成；APK 的 `versionCode`、`versionName`、标签和自动更新提示都会跟随 `VERSION`。
- **发布密钥必须永久保管**：丢失或更换密钥后，已安装用户将无法直接覆盖更新。GitHub 仓库的 Actions secrets 与本地 `android-signing/` 都需要安全备份。

## 本地开发

需要 Node.js 20+。网页源码在主项目工作区；本仓库用 `native-assets/shouyixing-www.b64.part-*` 保存离线网页资源包，并在构建时用 `web-overlay/` 覆盖上最新版页面与脚本。

```bash
npm install
cat native-assets/shouyixing-www.b64.part-* | base64 -d | tar -xJf - -C www
cp -r web-overlay/. www/
npx cap add android
python3 -m pip install pillow
python3 tools/configure-android.py
npx cap sync android
cd android && ./gradlew assembleDebug
```

> 工作流里的 `Restore offline web app` 步骤会先修复旧资源包分片的几处转写差异再校验 sha256。手工解包时必须先执行这些修复，或直接使用工作流，否则资源哈希会不一致。

本地构建 release 时，`git-bash` / Linux 风格环境变量示例：

```bash
export ANDROID_KEYSTORE_PATH=/path/to/shouyixing-release.p12
export ANDROID_KEYSTORE_PASSWORD=…
export ANDROID_KEY_ALIAS=shouyixing
export ANDROID_KEY_PASSWORD=…
cd android && ./gradlew assembleRelease
```

没有发布密钥环境变量时，Gradle 不会给 release 配置签名，`assembleDebug` 仍然可用。

直接预览网页更新界面时，可以在主项目启动 `node scripts/serve.mjs` 后访问 `http://127.0.0.1:8765`，再运行 `node scripts/test-updater.mjs`（用 Playwright 模拟 GitHub API 和原生插件）。

## 工程结构

| 路径 | 说明 |
| --- | --- |
| `VERSION` | 当前正式版本号（`X.Y.Z`）及自动更新标签来源 |
| `www/` | 解包并应用 `web-overlay/` 后的离线网页（不提交，构建时还原） |
| `web-overlay/` | 需要覆盖进 `www/` 的新版 `index.html`、`location.css`、`update.css`、`js/geolocation.js`、`js/navigation.js`、`js/app.js`、`js/updater.js` |
| `native-assets/` | 离线网页的 tar.xz → base64 分片，工作流负责修复、解码与校验 |
| `native/android-bridge.js` | 安卓返回键（含关闭更新弹层）、状态栏样式等 Capacitor 外壳辅助 |
| `native/MainActivity.java` | 注册 `AppUpdaterPlugin` 的 Capacitor `BridgeActivity` |
| `native/AppUpdaterPlugin.java` | 原生更新插件：版本读取、官方地址白名单、下载、SHA-256 校验、唤起安装器 |
| `tools/configure-android.py` | 生成品牌资源、读取 VERSION、复制原生源码、修改 Manifest（含定位与安装权限）/ FileProvider / Gradle 签名配置 |
| `.github/workflows/android.yml` | GitHub Actions：还原资源、叠加更新页面与定位功能、检查定位权限/文件、构建签名 Release、验证 APK 并发布 |
| `capacitor.config.json` | 应用 ID `com.myuoccjgc.shouyixing`、名称「首义行」、启动页与状态栏配色 |

## 数据与说明

- 校园建筑与道路参考 OpenStreetMap 公开数据及武昌首义学院官网信息，经整理、连通处理后仅作校园导览示意，不代表精确测绘。
- 嘉鱼校区图书馆室内布局与武昌校区图书馆室内布局为功能演示示意，非学校官方楼层图。
- 嘉鱼校区教学楼五层平面依据用户提供的现场导览牌照片（`reference/jiayu-teaching-floorplan.jpg`）重绘，房间编号、步梯、电梯和洗手间位置照图整理；门扇宽度、实际通行距离、开放时间及临时封闭情况未在照片中体现。
- 室内距离为平面示意估算值，路线仅供找路参考。
- 室外定位用设备提供的 WGS-84 坐标与公开地理配准近似换算到示意地图；定位圈、附近直线距离和首段接驳均为近似，不用于测绘或紧急求助。App 只声明 Android 大致 / 精确位置权限，以便 WebView 的 `navigator.geolocation` 向系统申请授权，不引入第三方定位 SDK；用户拒绝授权仍可手动选点。经纬度不上传、不记录。
- 更新检查请求 GitHub 公开 API，应用不收集个人信息；其余功能完全离线运行。

首义行 · 把校园走成自己的节奏。
