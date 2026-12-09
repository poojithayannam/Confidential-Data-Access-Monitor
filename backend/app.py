import os
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///cdam.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'change-this-in-production')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=8)

CORS(app, resources={r"/api/*": {"origins": "*"}})
db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
jwt = JWTManager(app)
socketio = SocketIO(app, cors_allowed_origins='*')


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), default='admin')


class Activity(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    employee = db.Column(db.String(120), nullable=False)
    department = db.Column(db.String(80), nullable=False)
    activity_type = db.Column(db.String(50), nullable=False)
    resource = db.Column(db.String(180), nullable=False)
    risk = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(30), default='Open')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


@app.get('/api/health')
def health():
    return jsonify(status='online', service='CDAM')


@app.post('/api/auth/login')
def login():
    data = request.get_json(silent=True) or {}
    user = User.query.filter_by(email=data.get('email', '')).first()
    if not user or not bcrypt.check_password_hash(user.password_hash, data.get('password', '')):
        return jsonify(message='Invalid email or password'), 401
    token = create_access_token(identity=str(user.id), additional_claims={'role': user.role, 'name': user.name})
    return jsonify(access_token=token, user={'name': user.name, 'email': user.email, 'role': user.role})


@app.get('/api/dashboard')
@jwt_required()
def dashboard():
    activities = Activity.query.order_by(Activity.created_at.desc()).limit(100).all()
    alerts = [a for a in activities if a.risk in ('High', 'Critical')]
    return jsonify({
        'stats': {
            'criticalAlerts': sum(a.risk == 'Critical' for a in alerts),
            'highRiskEvents': sum(a.risk in ('High', 'Critical') for a in activities),
            'employeesMonitored': len(set(a.employee for a in activities)),
            'openInvestigations': sum(a.status == 'Open' for a in activities)
        },
        'activities': [activity_to_dict(a) for a in activities]
    })


@app.post('/api/events')
@jwt_required(optional=True)
def create_event():
    data = request.get_json(silent=True) or {}
    required = ('employee', 'department', 'activity_type', 'resource', 'risk')
    if not all(data.get(field) for field in required):
        return jsonify(message='Missing required event fields'), 400
    activity = Activity(
        employee=data['employee'], department=data['department'],
        activity_type=data['activity_type'], resource=data['resource'],
        risk=data['risk'], status=data.get('status', 'Open')
    )
    db.session.add(activity)
    db.session.commit()
    payload = activity_to_dict(activity)
    socketio.emit('new_alert', payload)
    return jsonify(payload), 201


def activity_to_dict(activity):
    return {
        'id': activity.id, 'employee': activity.employee,
        'department': activity.department, 'activityType': activity.activity_type,
        'resource': activity.resource, 'risk': activity.risk,
        'status': activity.status,
        'timestamp': activity.created_at.isoformat() + 'Z'
    }


def seed_database():
    if not User.query.first():
        db.session.add(User(name='Alex Morgan', email='admin@cdam.com',
                            password_hash=bcrypt.generate_password_hash('Admin@123').decode(), role='admin'))
    if not Activity.query.first():
        now = datetime.utcnow()
        items = [
            ('Sarah Chen', 'Finance', 'Screenshot Detected', 'Q4 Salary Report.xlsx', 'Critical'),
            ('Marcus Lee', 'Engineering', 'Bulk Data Export', 'Customer PII Dataset', 'High'),
            ('Priya Shah', 'Human Resources', 'Unauthorized Access', 'Employee Medical Records', 'High'),
            ('Daniel Kim', 'Sales', 'Normal Data Access', 'CRM Customer Records', 'Low'),
            ('Emma Wilson', 'Operations', 'Unusual Download', 'Vendor Contract Archive', 'Medium'),
            ('Oliver Brown', 'Finance', 'Screenshot Detected', 'Bank Reconciliation.pdf', 'Critical')
        ]
        for i, (employee, dept, kind, resource, risk) in enumerate(items):
            db.session.add(Activity(employee=employee, department=dept, activity_type=kind,
                                    resource=resource, risk=risk,
                                    status='Investigating' if risk in ('High', 'Critical') else 'Resolved',
                                    created_at=now - timedelta(minutes=i * 14)))
    db.session.commit()


with app.app_context():
    db.create_all()
    seed_database()


@socketio.on('connect')
def connected():
    socketio.emit('monitor_status', {'status': 'connected'})


if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)
