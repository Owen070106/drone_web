from flask import Flask, render_template, redirect, url_for, request, jsonify
import base64
import numpy as np
import cv2
import threading

app = Flask(__name__)

model_initialized = False
initialization_error = None

def init_model():
    global model_initialized, initialization_error
    try:
        from model_inference import ModelInference, get_available_models, has_weights
        model_initialized = True
        print('模型系统初始化成功')
    except Exception as e:
        initialization_error = str(e)
        print(f'模型系统初始化失败: {e}')

threading.Thread(target=init_model, daemon=True).start()

@app.route('/')
def login():
    return render_template('login.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/image-detection')
def image_detection():
    return render_template('image_detection.html')

@app.route('/route-planning')
def route_planning():
    return render_template('route_planning.html')

@app.route('/login')
def login_alias():
    return redirect(url_for('login'))

@app.route('/api/model-status', methods=['GET'])
def model_status():
    return jsonify({
        'initialized': model_initialized,
        'error': initialization_error
    })

@app.route('/api/models', methods=['GET'])
def get_models():
    from model_inference import get_available_models, has_weights
    models = get_available_models()
    result = []
    for model in models:
        result.append({
            'name': model,
            'has_weights': has_weights(model)
        })
    return jsonify(result)

@app.route('/api/detect', methods=['POST'])
def detect():
    if not model_initialized:
        return jsonify({'error': '模型系统未初始化，请稍后重试', 'initialized': False}), 503
    
    try:
        data = request.get_json()
        if 'image' not in data:
            return jsonify({'error': '缺少图像数据'}), 400
        
        image_data = data['image'].split(',')[1]
        model_name = data.get('model', 'PPMamba')
        
        params = data.get('params', {})
        confidence_threshold = float(params.get('confidence_threshold', 0.5))
        min_area = int(params.get('min_area', 100))
        heatmap_alpha = float(params.get('heatmap_alpha', 0.5))
        mask_alpha = float(params.get('mask_alpha', 0.4))
        
        image_bytes = base64.b64decode(image_data)
        image_np = np.frombuffer(image_bytes, dtype=np.uint8)
        image_np = cv2.imdecode(image_np, cv2.IMREAD_COLOR)
        image_np = cv2.cvtColor(image_np, cv2.COLOR_BGR2RGB)
        
        from model_inference import ModelInference
        inference = ModelInference.get_instance(model_name)
        result = inference.get_analysis_result(image_np, confidence_threshold, min_area)
        
        mask_rgb = np.zeros((result['prediction'].shape[0], result['prediction'].shape[1], 3), dtype=np.uint8)
        mask_rgb[result['prediction'] == 1] = [255, 0, 0]
        
        _, mask_encoded = cv2.imencode('.png', cv2.cvtColor(mask_rgb, cv2.COLOR_RGB2BGR))
        mask_base64 = base64.b64encode(mask_encoded).decode('utf-8')
        
        heatmap = cv2.applyColorMap(np.uint8(255 * result['cam']), cv2.COLORMAP_JET)
        heatmap = cv2.cvtColor(heatmap, cv2.COLOR_BGR2RGB)
        overlay = cv2.addWeighted(image_np, 1 - heatmap_alpha, heatmap, heatmap_alpha, 0)
        _, heatmap_encoded = cv2.imencode('.png', cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))
        heatmap_base64 = base64.b64encode(heatmap_encoded).decode('utf-8')
        
        contours, _ = cv2.findContours(result['prediction'].astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        contour_image = image_np.copy()
        cv2.drawContours(contour_image, contours, -1, (0, 255, 0), 2)
        _, contour_encoded = cv2.imencode('.png', cv2.cvtColor(contour_image, cv2.COLOR_RGB2BGR))
        contour_base64 = base64.b64encode(contour_encoded).decode('utf-8')
        
        return jsonify({
            'success': True,
            'mask': f'data:image/png;base64,{mask_base64}',
            'heatmap': f'data:image/png;base64,{heatmap_base64}',
            'contour': f'data:image/png;base64,{contour_base64}',
            'analysis': {
                'landslide_percentage': result['percentage'],
                'landslide_pixels': result['landslide_pixels'],
                'total_pixels': result['total_pixels'],
                'confidence': result['confidence'],
                'num_regions': result['num_regions'],
                'max_region_area': result['max_region_area'],
                'avg_confidence': result['avg_confidence']
            },
            'model': model_name,
            'params_used': {
                'confidence_threshold': confidence_threshold,
                'min_area': min_area,
                'heatmap_alpha': heatmap_alpha,
                'mask_alpha': mask_alpha
            }
        })
    
    except Exception as e:
        import traceback
        print(f'检测错误: {traceback.format_exc()}')
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)