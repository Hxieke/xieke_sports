# 跃练 2.0 · 训练日记

蟹壳运动（xieke_sports）用来记录我的训练。

## 浏览器预览（无需打包）

打开 [手机预览](http://127.0.0.1:18739/preview/) 切换尺寸、旋转或刷新。也可以打开[原网页](http://127.0.0.1:18739/)，用 Chrome 或 Edge 的 F12 → Ctrl+Shift+M 模拟手机。两种网页共用同一浏览器本地记录，不读取手机上的训练数据。

如果服务已停止，在项目根目录双击 Start-Preview.cmd，或执行 `python preview/server.py` 并打开上述地址。手动启动时按 Ctrl+C 停止；用 Docker 启动的预览可运行 `docker stop yuelian-preview` 停止。仅网页目录和预览页可通过服务读取。

## 手机安装（此前版本）

安装文件是根目录下的 **YueLian.apk**。将它单独传到手机，使用文件管理器打开，按系统提示安装。无需账号、网络、摄像头或 Docker。最低 Android 8.0，建议使用已更新的系统 WebView。

- 从 1.0 更新：建议导出备份后直接覆盖安装，不用先卸载。保留原包名、签名和记录格式，新版可导入旧备份。旧版不认识新增的动作，请勿用它打开新版备份。
- 网页预览：深蹲、卧推等计次动作只记每组重量与次数，上下滑动两列滚轮，或用鼠标滚轮、拖动、点选。自重选「自重」，特殊重量可切到「手动输入」。「添加一组」复制当前组，点击组号可切换。首页「+1 组」复制最后一组，可在提示消失前撤销。
- “动作库”收录 1,157 个内置动作。可按部位、器械、收藏组合筛选，支持中文、别名和英文搜索。收藏会优先出现在首页快速记录里，已经记录过的动作在训练明细中。点击动作后可放大动画、查看步骤和要点；查看后返回保留未保存的输入。
- 跑步、平板支撑等计时动作保留时长。秒表可在右上角或计时记录页打开，暂停后可把时间填入记录。每个动作下次默认沿用上次数据，保存前请核对。
- 点顶部日期可补记。点击已有记录可编辑或删除。统计中的总训练量是每组外加重量 × 次数之和，不含自重。动画是示意图，自定义动作没有对应的演示。
- **数据保存在手机本地**。从“统计 → 右上角设置 → 导出备份”保存 JSON，卸载或清除数据之前先备份。从备份恢复会覆盖当前记录。

## 动作资料和许可

Open Exercises Dataset v0.2.0 by Laurent Wu ([源项目](https://github.com/laurentwu/open-exercises-dataset))，数据、分类及动画使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本项目合并了中英文索引、补充别名、调整部位分类与顺序、映射旧版动作 ID，并缩放压缩了演示、截取静态预览。授权信息也收录在应用设置中。演示和要点仅为参考。

## 本地维护

- web/ 为离线资源，android/ 为原生外壳，通过 WebView 的本地请求拦截加载内置文件，不访问服务器。Android 使用应用私有 SharedPreferences 保存训练记录；浏览器测试版使用 localStorage，二者数据不互通。
- 在项目根目录运行 `python build.py` 重建 APK。当前 Windows 项目已含本地工具缓存；在其他环境准备 JDK 21、Python 3.10+，并将 ANDROID_HOME 指向含 platforms/android-35 和 build-tools/35.0.0 的 SDK。
- **请私下保管 .signing/ 中的签名文件和密码，不要随 APK 分发或提交。** 更新应用需保留原签名，并递增 AndroidManifest.xml 的 versionCode。
- 已生成的 catalog.js 与 media/ 随应用离线打包，编译无需重新下载。如需再生成，用 0.2.0 的 zh-Hans.json、en.json、taxonomy.json 放入 .build，执行 python tools/catalog.py 与 python tools/media.py（后者需要网络和 Pillow）。执行 python tools/audit.py 核对包内资源。
- 手机尺寸界面测试：在 web 目录以本机 18739 端口启动静态文件服务，回到项目根目录运行 `node tools/check.cjs`，需 Playwright 和 Chromium（可设置 CHROME 路径）。`tools/preview.cjs` 使用解压至 .build/check/ 的 APK 资源和模拟的存储接口做测试，再运行 `python tools/preview.py` 可用 Pillow 合成预览。
- 已完成浏览器交互、APK 资源一致性、对齐与 v2/v3 签名校验；未进行 Android 真机安装测试。

