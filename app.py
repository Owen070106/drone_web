from flask import Flask, render_template, redirect, url_for

app = Flask(__name__)

@app.route('/')
def login():
    return render_template('login.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/image-detection')
def image_detection():
    return render_template('image_detection.html')

@app.route('/video-detection')
def video_detection():
    return render_template('video_detection.html')

@app.route('/route-planning')
def route_planning():
    return render_template('route_planning.html')


@app.route('/route-map-test')
def route_map_test():
    return render_template('route_map_test.html')

@app.route('/login')
def login_alias():
    return redirect(url_for('login'))

if __name__ == '__main__':
    app.run(debug=True)
