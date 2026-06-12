const videoInput = document.getElementById('videoInput');
const modelSelect = document.getElementById('modelSelect');
const runVideoDetectionBtn = document.getElementById('runVideoDetectionBtn');
const previewVideo = document.getElementById('previewVideo');
const videoCanvas = document.getElementById('videoCanvas');
const videoResultEmpty = document.getElementById('videoResultEmpty');
const videoDetectStatus = document.getElementById('videoDetectStatus');

const vctx = videoCanvas.getContext('2d');
let currentVideoUrl = null;
let videoFrameTimer = null;

function drawVideoPlaceholder() {
  videoCanvas.width = 0;
  videoCanvas.height = 0;
  videoResultEmpty.style.display = 'grid';
}

function drawFrameOverlay() {
  const vw = previewVideo.videoWidth || 1280;
  const vh = previewVideo.videoHeight || 720;
  const maxWidth = videoCanvas.parentElement.clientWidth;
  const scale = Math.min(maxWidth / vw, 1);
  const cw = Math.floor(vw * scale);
  const ch = Math.floor(vh * scale);
  videoCanvas.width = cw;
  videoCanvas.height = ch;
  vctx.clearRect(0, 0, cw, ch);
  vctx.strokeStyle = '#7fd1ff';
  vctx.fillStyle = 'rgba(127, 209, 255, 0.18)';
  vctx.lineWidth = Math.max(2, cw * 0.004);
  vctx.font = `${Math.max(14, cw * 0.022)}px sans-serif`;

  const boxes = [
    { x: 0.16, y: 0.40, w: 0.13, h: 0.10 },
    { x: 0.34, y: 0.48, w: 0.12, h: 0.09 },
    { x: 0.54, y: 0.41, w: 0.15, h: 0.11 },
    { x: 0.72, y: 0.54, w: 0.12, h: 0.10 }
  ];

  boxes.forEach((box, idx) => {
    const x = box.x * cw;
    const y = box.y * ch;
    const w = box.w * cw;
    const h = box.h * ch;
    vctx.fillRect(x, y, w, h);
    vctx.strokeRect(x, y, w, h);
    vctx.fillStyle = '#7fd1ff';
    vctx.fillText(`vehicle ${idx + 1}`, x, Math.max(16, y - 8));
    vctx.fillStyle = 'rgba(127, 209, 255, 0.18)';
  });

  videoResultEmpty.style.display = 'none';
}

videoInput?.addEventListener('change', () => {
  const file = videoInput.files?.[0];
  if (!file) return;
  if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
  currentVideoUrl = URL.createObjectURL(file);
  previewVideo.src = currentVideoUrl;
  previewVideo.load();
  videoDetectStatus.textContent = '已载入视频';
  videoDetectStatus.style.background = 'rgba(127,209,255,.22)';
  drawVideoPlaceholder();
});

runVideoDetectionBtn?.addEventListener('click', () => {
  if (!currentVideoUrl) {
    videoDetectStatus.textContent = '请先导入视频';
    videoDetectStatus.style.background = 'rgba(255,255,255,.08)';
    return;
  }
  videoDetectStatus.textContent = `检测中：${modelSelect.value}`;
  videoDetectStatus.style.background = 'rgba(127,209,255,.22)';
  previewVideo.play();
  clearInterval(videoFrameTimer);
  videoFrameTimer = setInterval(drawFrameOverlay, 120);
  drawFrameOverlay();
  videoDetectStatus.textContent = `完成：${modelSelect.value}`;
});

drawVideoPlaceholder();
