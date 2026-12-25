# 首义行 · 校园导航（Android）

武昌首义学院 **武昌 / 嘉鱼** 两座校区的校园步行导航与图书馆、教学楼室内导览。页面完整离线运行，这个仓库用 [Capacitor](https://capacitorjs.com/) 把它封装成安卓应用，并通过 GitHub Actions 云端生成 APK。

> 非官方学生作品；地图与室内图均为示意，具体开放安排以学校现场为准。

## 下载与安装

1. 打开本仓库的 [Releases](../../releases) 页面。
2. 下载最新版本里的 **`shouyixing-android.apk`**。
3. 在安卓手机上允许浏览器或文件管理器「安装未知应用」，打开 APK 安装即可。

当前是 **Debug 签名测试版**，适合直接安装体验，不是应用商店上架包。应用启动后无需联网。

## 功能

- **校园步行导航**：两校区 26 + 26 个地点，推荐 / 林荫优先 / 最短三种步行策略，展示距离、时间、树荫比例、逐步指引，并可切换校区。
- **室内导览**：支持三张分层平面图
  - 武昌校区 · 图书馆总馆（示意，1F–6F）
  - 嘉鱼校区 · 图书馆（示意，1F–5F）
  - 嘉鱼校区 · 教学楼（依据用户提供的五层导览牌照片重绘，1F–5F，163 间编号用房）
- **室内路线**：起终点 / 楼层切换、最快 / 无障碍、逐步指引；教学楼包含 A/B 区房号、7 处步梯、2 处电梯和每层 2 处洗手间标注。
- **移动端**：响应式布局、触控友好的地图与弹窗；安卓外壳接管返回键，依次关闭室内导览、地点选择等弹层。

## 本地开发

需要 Node.js 20+。网页源码是主项目产物：仓库中的离线资源包 `native-assets/shouyixing-www.b64.part-*` 解出后还原到 `www/`。

```bash
npm install
cat native-assets/shouyixing-www.b64.part-* | base64 -d | tar -xJf - -C www
npx cap add android
python3 -m pip install pillow
python3 tools/configure-android.py
npx cap sync android
cd android && ./gradlew assembleDebug
```

生成的 APK 位于 `android/app/build/outputs/apk/debug/app-debug.apk`。

直接改前端时可以在仓库根目录执行 `python3 -m http.server 8765 --directory www`，再用浏览器访问 `http://localhost:8765`。

## 工程结构

| 路径 | 说明 |
| --- | --- |
| `www/` | 解包后的离线网页（不提交，由资源包还原） |
| `native-assets/` | 离线网页的 tar.xz → base64 分片，工作流负责解码 |
| `native/android-bridge.js` | 安卓返回键、状态栏样式等 Capacitor 外壳辅助 |
| `tools/configure-android.py` | 生成品牌图标、启动图、主题色并注入外壳脚本 |
| `.github/workflows/android.yml` | GitHub Actions：还原资源、构建 APK、上传 Artifact 与 Release |
| `capacitor.config.json` | 应用 ID `com.myuoccjgc.shouyixing`、名称「首义行」、启动页与状态栏配色 |

## 构建与发布

每次 `main` 分支推送或手动触发 `Build Android APK` 工作流时，GitHub 的 Ubuntu 构建机会安装 Node 22、JDK 21 与 Android SDK，再运行 `./gradlew assembleDebug`。成功后：

- 上传 `shouyixing-android-debug-apk` Artifact；
- 更新/创建 Release `android-v1.0.0` 并附上 `shouyixing-android.apk`。

## 数据与说明

- 校园建筑与道路参考 OpenStreetMap 公开数据及武昌首义学院官网信息，经整理、连通处理后仅作校园导览示意，不代表精确测绘。
- 嘉鱼校区图书馆室内布局与武昌校区图书馆室内布局为功能演示示意，非学校官方楼层图。
- 嘉鱼校区教学楼五层平面依据用户提供的现场导览牌照片（`reference/jiayu-teaching-floorplan.jpg`）重绘，房间编号、步梯、电梯和洗手间位置照图整理；门扇宽度、实际通行距离、开放时间及临时封闭情况未在照片中体现。
- 室内距离为平面示意估算值，路线仅供找路参考。

首义行 · 把校园走成自己的节奏。
