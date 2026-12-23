# GTA校园版 · 短片制作

短片时长 30 秒，共 720 帧。直接播放随附的 MP4 即可观看。这里的脚本只用于重做短片，游戏本身不会加载它们。

## 重做视频

使用已安装 Microsoft Edge、Node.js 和 Python 3.11 的 Windows 电脑。在 Campus 目录执行以下命令。默认画面为 1920 × 1080，帧率为 24 fps。请为临时帧和成片预留约 1 GB 空间。

```powershell
npm install
python -m pip install numpy==1.26.4 bpy==4.3.0
node trailer/render.cjs frames 1920 0 719
python trailer/score.py score.wav
python trailer/export.py frames score.wav GTA校园版-30秒实机短片.mp4
```

## 调整内容

- `sequence.js` 调用游戏的校园场景、直升机控制器、自行车、奶娃、动作和特效模块。镜头位置、灯光、角色运动、烟雾和火箭尾迹均按帧计算。
- `titles.js` 绘制片头和片尾。使用 Impact 和微软雅黑字体，无需外部图片。
- `render.cjs` 在本地无界面浏览器逐帧渲染。试镜时可运行 `node trailer/render.cjs previews 768 0 719 "35,124,292,452,599,696"`，只输出指定帧。
- `score.py` 生成 48 kHz 双声道配乐、场景音效和卡通笑声。
- `export.py` 在 Blender 序列编辑器中合成 H.264 视频和 AAC 音频，并检查分辨率与帧数。

