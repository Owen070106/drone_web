import os
import sys
import numpy as np
import cv2
import torch
import torch.nn.functional as F
from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE_DIR)

class ModelInference:
    _instances = {}
    
    @classmethod
    def get_instance(cls, model_name='PPMamba'):
        if model_name not in cls._instances:
            cls._instances[model_name] = cls(model_name)
        return cls._instances[model_name]
    
    def __init__(self, model_name):
        self.model_name = model_name
        self._initialized = False
        self.model = None
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    
    def initialize(self):
        if self._initialized:
            return
        
        print(f'=== 初始化{self.model_name}模型 ===')
        print(f'设备: {self.device}')
        
        try:
            WEIGHTS_BASE_PATH = os.path.join(BASE_DIR, 'model_weights', 'landslide')

            if self.model_name == 'PPMamba':
                from geoseg.models.PPMamba import PPMamba
                self.model = PPMamba(num_classes=2)
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'ppmamba-landslide', 'ppmamba-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'ppmamba-landslide', 'ppmamba-landslide.ckpt')
            elif self.model_name == 'UNetFormer':
                from geoseg.models.UNetFormer import UNetFormer
                self.model = UNetFormer(num_classes=2)
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'unetformer-landslide', 'unetformer-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'unetformer-landslide', 'unetformer-landslide.ckpt')
            elif self.model_name == 'RS3Mamba':
                from geoseg.models.RS3Mamba import RS3Mamba
                self.model = RS3Mamba(num_classes=2)
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'rs3mamba-landslide', 'rs3mamba-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'rs3mamba-landslide', 'rs3mamba-landslide.ckpt')
            elif self.model_name == 'PyramidMamba':
                from geoseg.models.PyramidMamba import PyramidMamba
                self.model = PyramidMamba(num_classes=2, img_size=256, backbone_name='swin_tiny_patch4_window7_224')
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'pyramidmamba-landslide', 'pyramidmamba-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'pyramidmamba-landslide', 'pyramidmamba-landslide.ckpt')
            elif self.model_name == 'UNet':
                from geoseg.models.UNet import UNet
                self.model = UNet(n_channels=3, n_classes=2, bilinear=True)
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'unet-landslide', 'unet-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'unet-landslide', 'unet-landslide.ckpt')
            elif self.model_name == 'MAResUNet':
                from geoseg.models.MAResUNet import MAResUNet
                self.model = MAResUNet(num_channels=3, num_classes=2)
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'maresunet-landslide', 'maresunet-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'maresunet-landslide', 'maresunet-landslide.ckpt')
            elif self.model_name == 'DeepLabv3':
                from geoseg.models.DeepLabv3 import DeepLabv3
                self.model = DeepLabv3(nInputChannels=3, n_classes=2)
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'deeplabv3-landslide', 'deeplabv3-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'deeplabv3-landslide', 'deeplabv3-landslide.ckpt')
            elif self.model_name == 'ABCNet':
                from geoseg.models.ABCNet import ABCNet
                self.model = ABCNet(band=3, n_classes=2, pretrained=True)
                pt_path = os.path.join(WEIGHTS_BASE_PATH, 'abcnet-landslide', 'abcnet-landslide.pt')
                ckpt_path = os.path.join(WEIGHTS_BASE_PATH, 'abcnet-landslide', 'abcnet-landslide.ckpt')
            else:
                raise ValueError(f'未知模型: {self.model_name}')
            
            checkpoint_path = pt_path if os.path.exists(pt_path) else ckpt_path
            
            print('模型创建成功')
            print(f'权重路径: {checkpoint_path}')
            
            if os.path.exists(checkpoint_path):
                checkpoint = torch.load(checkpoint_path, map_location=self.device)
                print('权重加载成功')
                
                if 'state_dict' in checkpoint:
                    state_dict = checkpoint['state_dict']
                else:
                    state_dict = checkpoint
                
                new_state_dict = {}
                for k, v in state_dict.items():
                    if k.startswith('net.'):
                        new_state_dict[k[4:]] = v
                    elif k.startswith('module.'):
                        new_state_dict[k[7:]] = v
                    else:
                        new_state_dict[k] = v
                
                try:
                    self.model.load_state_dict(new_state_dict, strict=True)
                    print('权重应用成功（严格模式）')
                except Exception:
                    self.model.load_state_dict(new_state_dict, strict=False)
                    print('权重应用成功（宽松模式）')
            else:
                print('警告: 未找到预训练权重，使用随机初始化')
            
            self.model = self.model.to(self.device)
            self.model.eval()
            print('模型准备完成')
            
            self._initialized = True
            
        except Exception as e:
            print(f'模型加载失败: {e}')
            raise
    
    def predict(self, image_np, target_size=(256, 256)):
        if not self._initialized:
            self.initialize()
        
        original_h, original_w = image_np.shape[:2]
        
        img_resized = cv2.resize(image_np, target_size, interpolation=cv2.INTER_LINEAR)
        
        img_tensor = torch.from_numpy(img_resized).permute(2, 0, 1).float().unsqueeze(0).to(self.device)
        img_tensor = (img_tensor - img_tensor.mean()) / (img_tensor.std() + 1e-8)
        
        with torch.no_grad():
            output = self.model(img_tensor)
            if isinstance(output, tuple):
                output = output[0]
            output = F.softmax(output, dim=1)
            prediction = output.argmax(dim=1).squeeze().cpu().numpy()
        
        prediction = cv2.resize(prediction.astype(np.uint8), (original_w, original_h), interpolation=cv2.INTER_NEAREST)
        
        return prediction, output
    
    def generate_gradcam(self, image_np, target_size=(256, 256), target_class=1):
        if not self._initialized:
            self.initialize()
        
        original_h, original_w = image_np.shape[:2]
        
        img_resized = cv2.resize(image_np, target_size, interpolation=cv2.INTER_LINEAR)
        img_tensor = torch.from_numpy(img_resized).permute(2, 0, 1).float().unsqueeze(0).to(self.device)
        img_tensor = (img_tensor - img_tensor.mean()) / (img_tensor.std() + 1e-8)
        img_tensor.requires_grad = True
        
        target_layer = None
        
        if hasattr(self.model, 'decoder') and hasattr(self.model.decoder, 'segmentation_head'):
            target_layer = self.model.decoder.segmentation_head[0]
        elif hasattr(self.model, 'segmentation_head'):
            target_layer = self.model.segmentation_head[0]
        elif hasattr(self.model, 'out_conv'):
            target_layer = self.model.out_conv
        elif hasattr(self.model, 'outc'):
            target_layer = self.model.outc
        elif hasattr(self.model, 'cls_conv'):
            target_layer = self.model.cls_conv
        elif hasattr(self.model, 'head'):
            target_layer = self.model.head
        elif hasattr(self.model, 'conv_last'):
            target_layer = self.model.conv_last
        elif hasattr(self.model, 'conv_out'):
            if hasattr(self.model.conv_out, 'conv'):
                target_layer = self.model.conv_out.conv
            else:
                target_layer = self.model.conv_out
        elif hasattr(self.model, 'conv1x1'):
            target_layer = self.model.conv1x1
        
        if target_layer is None:
            for name, module in self.model.named_modules():
                if isinstance(module, torch.nn.Conv2d) and module.out_channels == 2:
                    target_layer = module
                    break
        
        if target_layer is None:
            for name, module in self.model.named_modules():
                if isinstance(module, torch.nn.Conv2d) and module.out_channels >= 64:
                    target_layer = module
                    break
        
        if target_layer is None:
            return np.zeros((original_h, original_w))
        
        gradients = []
        activations = []
        
        def forward_hook(module, input, output):
            activations.append(output.detach())
        
        def backward_hook(module, grad_input, grad_output):
            gradients.append(grad_output[0].detach())
        
        hook_fwd = target_layer.register_forward_hook(forward_hook)
        hook_bwd = target_layer.register_backward_hook(backward_hook)
        
        output = self.model(img_tensor)
        if isinstance(output, tuple):
            output = output[0]
        
        self.model.zero_grad()
        one_hot = torch.zeros_like(output)
        one_hot[:, target_class] = 1
        output.backward(gradient=one_hot)
        
        hook_fwd.remove()
        hook_bwd.remove()
        
        grad = gradients[0]
        act = activations[0]
        
        weights = F.adaptive_avg_pool2d(grad, 1)
        cam = torch.mul(act, weights).sum(dim=1, keepdim=True)
        cam = F.relu(cam)
        cam = F.interpolate(cam, size=target_size, mode='bilinear', align_corners=False)
        cam = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)
        cam = cam.squeeze().cpu().numpy()
        
        cam = cv2.resize(cam, (original_w, original_h), interpolation=cv2.INTER_LINEAR)
        
        return cam
    
    def get_analysis_result(self, image_np, confidence_threshold=0.5, min_area=100):
        prediction, output = self.predict(image_np)
        
        prob_map = cv2.resize(output[0, 1].cpu().numpy(), (prediction.shape[1], prediction.shape[0]))
        
        prediction = (prob_map >= confidence_threshold).astype(np.uint8)
        
        contours, _ = cv2.findContours(prediction.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        filtered_mask = np.zeros_like(prediction)
        for contour in contours:
            area = cv2.contourArea(contour)
            if area >= min_area:
                cv2.drawContours(filtered_mask, [contour], -1, 1, -1)
        
        prediction = filtered_mask
        
        cam = self.generate_gradcam(image_np)
        
        landslide_pixels = int(np.sum(prediction == 1))
        total_pixels = int(prediction.shape[0] * prediction.shape[1])
        percentage = round((landslide_pixels / total_pixels) * 100, 2)
        
        confidence = float(output[0, 1].mean().cpu().numpy())
        
        contours, _ = cv2.findContours(prediction.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        num_regions = len(contours)
        
        max_area = 0
        for contour in contours:
            area = cv2.contourArea(contour)
            if area > max_area:
                max_area = area
        
        avg_confidence_map = prob_map
        avg_confidence = float(np.mean(avg_confidence_map[prediction == 1])) if landslide_pixels > 0 else 0.0
        avg_confidence = round(avg_confidence * 100, 2)
        
        return {
            'prediction': prediction,
            'cam': cam,
            'landslide_pixels': landslide_pixels,
            'total_pixels': total_pixels,
            'percentage': percentage,
            'confidence': round(confidence * 100, 2),
            'num_regions': num_regions,
            'max_region_area': int(max_area),
            'avg_confidence': avg_confidence
        }

def get_available_models():
    return ['PPMamba', 'UNetFormer', 'RS3Mamba', 'PyramidMamba', 'UNet', 'MAResUNet', 'DeepLabv3', 'ABCNet']

def has_weights(model_name):
    weights_base = os.path.join(BASE_DIR, 'model_weights', 'landslide')
    pt_paths = {
        'PPMamba': os.path.join(weights_base, 'ppmamba-landslide', 'ppmamba-landslide.pt'),
        'UNetFormer': os.path.join(weights_base, 'unetformer-landslide', 'unetformer-landslide.pt'),
        'RS3Mamba': os.path.join(weights_base, 'rs3mamba-landslide', 'rs3mamba-landslide.pt'),
        'PyramidMamba': os.path.join(weights_base, 'pyramidmamba-landslide', 'pyramidmamba-landslide.pt'),
        'UNet': os.path.join(weights_base, 'unet-landslide', 'unet-landslide.pt'),
        'MAResUNet': os.path.join(weights_base, 'maresunet-landslide', 'maresunet-landslide.pt'),
        'DeepLabv3': os.path.join(weights_base, 'deeplabv3-landslide', 'deeplabv3-landslide.pt'),
        'ABCNet': os.path.join(weights_base, 'abcnet-landslide', 'abcnet-landslide.pt')
    }
    ckpt_paths = {
        'PPMamba': os.path.join(weights_base, 'ppmamba-landslide', 'ppmamba-landslide.ckpt'),
        'UNetFormer': os.path.join(weights_base, 'unetformer-landslide', 'unetformer-landslide.ckpt'),
        'RS3Mamba': os.path.join(weights_base, 'rs3mamba-landslide', 'rs3mamba-landslide.ckpt'),
        'PyramidMamba': os.path.join(weights_base, 'pyramidmamba-landslide', 'pyramidmamba-landslide.ckpt'),
        'UNet': os.path.join(weights_base, 'unet-landslide', 'unet-landslide.ckpt'),
        'MAResUNet': os.path.join(weights_base, 'maresunet-landslide', 'maresunet-landslide.ckpt'),
        'DeepLabv3': os.path.join(weights_base, 'deeplabv3-landslide', 'deeplabv3-landslide.ckpt'),
        'ABCNet': os.path.join(weights_base, 'abcnet-landslide', 'abcnet-landslide.ckpt')
    }
    return os.path.exists(pt_paths.get(model_name, '')) or os.path.exists(ckpt_paths.get(model_name, ''))