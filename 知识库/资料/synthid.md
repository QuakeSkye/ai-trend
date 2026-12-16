# Google 把两种来源线索放到了一起，各能说明什么？

2026-12-11 01:00 · 高信号工程 · 避坑 · 暂时跳过

[Google · SynthID](https://blog.google/innovation-and-ai/technology/ai/new-updates-to-synthid-detector/)

SynthID 检测器加入了 C2PA 内容凭证检查。Google Cloud 同时宣布面向图片的 Verify AI 接口正式可用。

短公告提到两个不同入口。检测器可处理图片、视频和音频，云端接口此处明确提到的是图片。

## 原帖解读

Codex 对照原文整理

### 两种线索的区别

水印是嵌入内容里的标记，内容凭证则可能记录制作工具和编辑历史。Google 把两种检查放在同一界面，便于比较能找到的来源信息，也列举了多家合作伙伴。

### 延伸理解

如果照片在转发时丢了凭证，而制作工具原本就没有加入可识别的水印，结果可能两栏都空着。空白表示这两种方法没有提供证据，不能由此认定是实拍。公告没有给出覆盖所有生成工具的准确率。

## 原文全译（含图）

## SynthID 检测工具迎来全新更新

2026 年 12 月 10 日

SynthID 检测工具（SynthID Detector）现已支持在检查上传的图像、视频和音频时，同时检测 C2PA 内容凭证（Content Credentials）以及来自 Google 及其合作伙伴（包括 OpenAI、NVIDIA、Kakao、Apple 和新合作伙伴 HeyGen）的肉眼不可见 SynthID 水印——让你在同一处即可获取更丰富的背景信息。今天，Google Cloud 还面向图像正式推出了 Verify AI API，将 C2PA 内容凭证与更广泛的 AI 图像检测功能整合到了单个 API 中。


![SynthID Detector interface displaying both a verified SynthID watermark and C2PA Content Credentials for an uploaded image.](https://storage.googleapis.com/gweb-uniblog-publish-prod/images/SynthID_Detector_-_Content_Crede.width-2000.format-webp.webp)


[返回索引](../索引.md)
