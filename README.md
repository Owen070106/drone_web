# 滑坡检测网站

基于 Flask 的滑坡检测可视化网站，支持多种深度学习模型进行遥感图像滑坡区域检测。

## 功能特性

- **图像检测**：上传遥感图像，自动检测滑坡区域
- **多模型支持**：集成 8 种深度学习分割模型
- **可视化分析**：提供热力图、掩码、轮廓等多种可视化结果
- **定量分析**：滑坡面积百分比、置信度、区域数量等统计指标
- **路径规划**：结合检测结果进行路线规划


## 支持的模型

| 模型名称 | 说明 |
|---------|------|
| PPMamba | 基于 Pyramid Mamba 的分割模型 |
| UNetFormer | Transformer + UNet 结构 |
| RS3Mamba | 遥感专用 Mamba 模型 |
| PyramidMamba | 金字塔结构 Mamba |
| UNet | 经典 UNet 结构 |
| MAResUNet | 多尺度注意力残差 UNet |
| DeepLabv3 | DeepLabv3 结构 |
| ABCNet | 遥感专用网络 |

## 项目结构

```
landslide-detection-web/
├── app.py                    # Flask 应用入口
├── model_inference.py        # 模型推理模块
├── requirements.txt         # Python 依赖
├── geoseg/                   # 模型定义
│   └── models/               # 深度学习模型
│       ├── PPMamba.py
│       ├── UNetFormer.py
│       ├── UNet.py
│       └── ...
├── templates/                # HTML 模板
│   ├── login.html
│   ├── dashboard.html
│   ├── image_detection.html
│   └── route_planning.html
├── static/                   # 静态资源
│   ├── css/
│   ├── js/
│   └── img/
├── mamba/                    # Mamba 框架
└── causal-conv1d/            # 因果卷积依赖
```

## 环境配置

### 系统依赖

```bash
apt update && apt install -y gcc g++
```

### Python 环境

- Python 3.8
- CUDA 11.8

```bash
conda create -n airs python=3.8
conda activate airs
pip3 install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
pip install -r requirements.txt
```

### Mamba 依赖安装

```bash
pip install ninja -i https://pypi.tuna.tsinghua.edu.cn/simple

# 安装 causal-conv1d
git clone --depth 1 --branch v1.0.0 https://github.com/Dao-AILab/causal-conv1d.git
cd causal-conv1d
pip install . -i https://pypi.tuna.tsinghua.edu.cn/simple --default-timeout=1200

# 安装 mamba
cd ..
git clone --depth 1 -b v1.0.1 https://github.com/state-spaces/mamba.git
cd mamba
pip install . -i https://pypi.tuna.tsinghua.edu.cn/simple --default-timeout=1200
```

## 启动网站

```bash
python app.py
```

访问 http://127.0.0.1:5000


## 注意事项

### 模型权重文件结构

模型权重文件需要按照以下目录结构放置：

```
landslide-detection-web/
└── model_weights/
    └── landslide/
        ├── ppmamba-landslide/
        │   └── ppmamba-landslide.pt
        ├── unetformer-landslide/
        │   └── unetformer-landslide.pt
        ├── rs3mamba-landslide/
        │   └── rs3mamba-landslide.pt
        ├── pyramidmamba-landslide/
        │   └── pyramidmamba-landslide.pt
        ├── unet-landslide/
        │   └── unet-landslide.pt
        ├── maresunet-landslide/
        │   └── maresunet-landslide.pt
        ├── deeplabv3-landslide/
        │   └── deeplabv3-landslide.pt
        └── abcnet-landslide/
            └── abcnet-landslide.pt
```

### 权重文件说明

- 支持 `.pt` 和 `.ckpt` 格式的权重文件
- 如未找到预训练权重，模型将使用随机初始化
