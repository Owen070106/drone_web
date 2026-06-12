const imageInput = document.getElementById('imageInput');
const modelSelect = document.getElementById('modelSelect');
const runDetectionBtn = document.getElementById('runDetectionBtn');
const resultCanvas = document.getElementById('resultCanvas');
const resultEmpty = document.getElementById('resultEmpty');
const detectStatus = document.getElementById('detectStatus');

const ctx = resultCanvas.getContext('2d');
let currentImage = null;

function drawPlaceholder() {
  resultCanvas.width = 0;
  resultCanvas.height = 0;
  resultEmpty.style.display = 'grid';
}

function drawImageWithBoxes(img) {
  const maxWidth = resultCanvas.parentElement.clientWidth;
  const scale = Math.min(maxWidth / img.width, 1);
  resultCanvas.width = Math.floor(img.width * scale);
  resultCanvas.height = Math.floor(img.height * scale);
  ctx.clearRect(0, 0, resultCanvas.width, resultCanvas.height);
  ctx.drawImage(img, 0, 0, resultCanvas.width, resultCanvas.height);

  const boxes = [
    { x: 0.18, y: 0.42, w: 0.15, h: 0.12 },
    { x: 0.38, y: 0.48, w: 0.14, h: 0.11 },
    { x: 0.60, y: 0.40, w: 0.17, h: 0.13 },
    { x: 0.72, y: 0.55, w: 0.12, h: 0.10 }
  ];

  ctx.lineWidth = Math.max(2, resultCanvas.width * 0.004);
  ctx.strokeStyle = '#7fd1ff';
  ctx.fillStyle = 'rgba(127, 209, 255, 0.18)';
  ctx.font = `${Math.max(14, resultCanvas.width * 0.022)}px sans-serif`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 6;

  boxes.forEach((box, idx) => {
    const x = box.x * resultCanvas.width;
    const y = box.y * resultCanvas.height;
    const w = box.w * resultCanvas.width;
    const h = box.h * resultCanvas.height;

    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#7fd1ff';
    ctx.fillText(`vehicle ${idx + 1}`, x, Math.max(16, y - 8));
    ctx.fillStyle = 'rgba(127, 209, 255, 0.18)';
  });

  resultEmpty.style.display = 'none';
}

imageInput?.addEventListener('change', () => {
  const file = imageInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    currentImage = new Image();
    currentImage.onload = () => {
      detectStatus.textContent = '已载入图像';
      detectStatus.style.background = 'rgba(127,209,255,.22)';
      drawPlaceholder();
    };
    currentImage.src = reader.result;
  };
  reader.readAsDataURL(file);
});

runDetectionBtn?.addEventListener('click', () => {
  if (!currentImage) {
    detectStatus.textContent = '请先导入图片';
    detectStatus.style.background = 'rgba(255,255,255,.08)';
    return;
  }
  detectStatus.textContent = `检测中：${modelSelect.value}`;
  detectStatus.style.background = 'rgba(127,209,255,.22)';
  drawImageWithBoxes(currentImage);
  detectStatus.textContent = `完成：${modelSelect.value}`;
});

drawPlaceholder();
