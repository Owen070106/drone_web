const imageInput = document.getElementById('imageInput');
const modelSelect = document.getElementById('modelSelect');
const runDetectionBtn = document.getElementById('runDetectionBtn');
const resultCanvas = document.getElementById('resultCanvas');
const resultEmpty = document.getElementById('resultEmpty');
const detectStatus = document.getElementById('detectStatus');

const ctx = resultCanvas.getContext('2d');
let currentImage = null;
let maskImage = null;
let heatmapImage = null;
let contourImage = null;
let currentAnalysis = null;

const tabButtons = document.querySelectorAll('.tab-btn');
const percentageEl = document.getElementById('percentage');
const confidenceEl = document.getElementById('confidence');
const regionsEl = document.getElementById('regions');
const maxAreaEl = document.getElementById('maxArea');
const pixelsEl = document.getElementById('pixels');
const avgConfidenceEl = document.getElementById('avgConfidence');
const summaryTextEl = document.getElementById('summaryText');

const confidenceThreshold = document.getElementById('confidenceThreshold');
const confidenceThresholdValue = document.getElementById('confidenceThresholdValue');
const heatmapOpacity = document.getElementById('heatmapOpacity');
const heatmapOpacityValue = document.getElementById('heatmapOpacityValue');
const minArea = document.getElementById('minArea');
const minAreaValue = document.getElementById('minAreaValue');
const maskOpacity = document.getElementById('maskOpacity');
const maskOpacityValue = document.getElementById('maskOpacityValue');
const resetParamsBtn = document.getElementById('resetParamsBtn');

let currentMaskOpacity = 0.4;

function drawPlaceholder() {
  resultCanvas.width = 0;
  resultCanvas.height = 0;
  resultEmpty.style.display = 'grid';
}

function drawImage(img) {
  const maxWidth = resultCanvas.parentElement.clientWidth;
  const scale = Math.min(maxWidth / img.width, 1);
  resultCanvas.width = Math.floor(img.width * scale);
  resultCanvas.height = Math.floor(img.height * scale);
  
  ctx.clearRect(0, 0, resultCanvas.width, resultCanvas.height);
  ctx.drawImage(img, 0, 0, resultCanvas.width, resultCanvas.height);
  resultEmpty.style.display = 'none';
}

function drawImageWithMask(img, mask) {
  const maxWidth = resultCanvas.parentElement.clientWidth;
  const scale = Math.min(maxWidth / img.width, 1);
  resultCanvas.width = Math.floor(img.width * scale);
  resultCanvas.height = Math.floor(img.height * scale);
  
  ctx.clearRect(0, 0, resultCanvas.width, resultCanvas.height);
  ctx.drawImage(img, 0, 0, resultCanvas.width, resultCanvas.height);
  
  if (mask) {
    ctx.globalAlpha = currentMaskOpacity;
    ctx.drawImage(mask, 0, 0, resultCanvas.width, resultCanvas.height);
    ctx.globalAlpha = 1;
  }
  
  resultEmpty.style.display = 'none';
}

async function checkModelStatus() {
  try {
    const response = await fetch('/api/model-status');
    const data = await response.json();
    return data.initialized;
  } catch (error) {
    console.error('检查模型状态失败:', error);
    return false;
  }
}

function updateAnalysis(analysis) {
  percentageEl.textContent = `${analysis.landslide_percentage}%`;
  confidenceEl.textContent = `${analysis.confidence}%`;
  regionsEl.textContent = analysis.num_regions;
  maxAreaEl.textContent = analysis.max_region_area.toLocaleString();
  pixelsEl.textContent = analysis.landslide_pixels.toLocaleString();
  avgConfidenceEl.textContent = `${analysis.avg_confidence}%`;
  
  let summary = '';
  const percentage = analysis.landslide_percentage;
  
  if (percentage === 0) {
    summary = '✅ **检测结果**: 图像中未检测到滑坡区域。';
  } else if (percentage < 10) {
    summary = `⚠️ **检测结果**: 检测到小规模滑坡区域，占比约 ${percentage}%。建议进一步观察该区域变化趋势。`;
  } else if (percentage < 30) {
    summary = `🔶 **检测结果**: 检测到中等规模滑坡区域，占比约 ${percentage}%。建议进行现场勘察评估风险等级。`;
  } else {
    summary = `🔴 **检测结果**: 检测到大规模滑坡区域，占比约 ${percentage}%。该区域存在较高地质灾害风险，建议立即采取防护措施。`;
  }
  
  summary += `\n\n📊 **详细数据**:\n- 检测到 ${analysis.num_regions} 个滑坡区域\n- 最大区域面积: ${analysis.max_region_area.toLocaleString()} 像素\n- 平均检测置信度: ${analysis.confidence}%\n- 区域平均置信度: ${analysis.avg_confidence}%`;
  
  summaryTextEl.innerHTML = summary.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
}

function getCurrentParams() {
  return {
    confidence_threshold: parseFloat(confidenceThreshold.value),
    heatmap_alpha: parseFloat(heatmapOpacity.value),
    min_area: parseInt(minArea.value),
    mask_alpha: parseFloat(maskOpacity.value)
  };
}

confidenceThreshold.addEventListener('input', () => {
  confidenceThresholdValue.textContent = confidenceThreshold.value;
});

heatmapOpacity.addEventListener('input', () => {
  heatmapOpacityValue.textContent = heatmapOpacity.value;
});

minArea.addEventListener('input', () => {
  minAreaValue.textContent = minArea.value;
});

maskOpacity.addEventListener('input', () => {
  maskOpacityValue.textContent = maskOpacity.value;
  currentMaskOpacity = parseFloat(maskOpacity.value);
  if (currentImage && maskImage && document.querySelector('[data-tab="segmentation"].active')) {
    drawImageWithMask(currentImage, maskImage);
  }
});

resetParamsBtn.addEventListener('click', () => {
  confidenceThreshold.value = 0.5;
  confidenceThresholdValue.textContent = '0.5';
  heatmapOpacity.value = 0.5;
  heatmapOpacityValue.textContent = '0.5';
  minArea.value = 100;
  minAreaValue.textContent = '100';
});

imageInput?.addEventListener('change', () => {
  const file = imageInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    currentImage = new Image();
    currentImage.onload = () => {
      detectStatus.textContent = '已载入图像';
      detectStatus.style.background = 'rgba(127,209,255,.22)';
      drawImage(currentImage);
      tabButtons.forEach(btn => btn.classList.remove('active'));
      document.querySelector('[data-tab="original"]').classList.add('active');
    };
    currentImage.src = reader.result;
  };
  reader.readAsDataURL(file);
});

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    const tab = btn.dataset.tab;
    if (!currentImage) return;
    
    switch(tab) {
      case 'original':
        drawImage(currentImage);
        break;
      case 'segmentation':
        drawImageWithMask(currentImage, maskImage);
        break;
      case 'heatmap':
        drawImage(heatmapImage || currentImage);
        break;
      case 'contour':
        drawImage(contourImage || currentImage);
        break;
    }
  });
});

runDetectionBtn?.addEventListener('click', async () => {
  if (!currentImage) {
    detectStatus.textContent = '请先导入图片';
    detectStatus.style.background = 'rgba(255,255,255,.08)';
    return;
  }
  
  const selectedModel = modelSelect.value;
  
  detectStatus.textContent = '检查模型状态...';
  detectStatus.style.background = 'rgba(127,209,255,.22)';
  
  const isReady = await checkModelStatus();
  if (!isReady) {
    detectStatus.textContent = '模型正在加载，请稍候...';
    detectStatus.style.background = 'rgba(255, 200, 100, 0.2)';
    
    const checkAgain = async () => {
      const ready = await checkModelStatus();
      if (ready) {
        await runDetection(selectedModel);
      } else {
        setTimeout(checkAgain, 1000);
      }
    };
    checkAgain();
    return;
  }
  
  await runDetection(selectedModel);
});

async function runDetection(modelName) {
  detectStatus.textContent = `检测中：${modelName}`;
  detectStatus.style.background = 'rgba(127,209,255,.22)';
  detectStatus.classList.add('processing');
  
  try {
    const params = getCurrentParams();
    
    const response = await fetch('/api/detect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: currentImage.src,
        model: modelName,
        params: params
      })
    });
    
    const data = await response.json();
    
    if (!data.success) {
      detectStatus.classList.remove('processing');
      detectStatus.textContent = `错误: ${data.error}`;
      detectStatus.style.background = 'rgba(255, 100, 100, 0.2)';
      return;
    }
    
    await new Promise((resolve) => {
      maskImage = new Image();
      maskImage.onload = resolve;
      maskImage.src = data.mask;
    });
    
    heatmapImage = new Image();
    heatmapImage.src = data.heatmap;
    
    contourImage = new Image();
    contourImage.src = data.contour;
    
    currentAnalysis = data.analysis;
    updateAnalysis(currentAnalysis);
    
    document.querySelector('[data-tab="segmentation"]').click();
    
    detectStatus.classList.remove('processing');
    detectStatus.textContent = `检测完成：滑坡区域 ${data.analysis.landslide_percentage}%`;
    detectStatus.style.background = 'rgba(100, 255, 150, 0.2)';
    
  } catch (error) {
    detectStatus.classList.remove('processing');
    detectStatus.textContent = `检测失败: ${error.message}`;
    detectStatus.style.background = 'rgba(255, 100, 100, 0.2)';
    console.error('检测错误:', error);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  drawPlaceholder();
});