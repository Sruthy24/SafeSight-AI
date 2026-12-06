from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from backend.database.db import (
    get_multimodal_dashboard_stats,
    get_violation_trends,
    get_resolved_violations_count,
    get_filtered_dashboard_analytics,
)

dashboard_bp = Blueprint('dashboard_bp', __name__)


@dashboard_bp.route('/dashboard/analytics', methods=['GET'])
@jwt_required()
def dashboard_analytics():
    """
    Return comprehensive Milestone 4 filtered analytics:
      - 8 KPI cards
      - 6 interactive charts (A: Trends, B: Categories, C: Compliance Donut, D: Dept, E: Daily Events, F: Monthly)
      - Filtered Recent Violations
      - Filtered Safety Alerts
      - Available filter options
    """
    filters = {
        'start_date': request.args.get('start_date'),
        'end_date': request.args.get('end_date'),
        'zone': request.args.get('zone') or request.args.get('department'),
        'category': request.args.get('category') or request.args.get('violation_type'),
        'status': request.args.get('status')
    }
    data = get_filtered_dashboard_analytics(filters)
    return jsonify(data), 200


@dashboard_bp.route('/dashboard/stats', methods=['GET'])
@jwt_required()
def dashboard_stats():
    """Return unified Milestone 1, 2, and 3 dashboard analytics from SQLite database."""
    stats = get_multimodal_dashboard_stats()

    # Augment with resolved violations count for the KPI card
    stats['resolved_violations'] = get_resolved_violations_count()

    # Check if user explicitly requested demo preview data when empty
    include_demo = request.args.get('demo', 'false').lower() == 'true'

    is_empty = stats['total_inspections'] == 0
    if is_empty and include_demo:
        # Provide clearly marked sample demo data for student demonstration
        demo_stats = {
            'is_demo_data': True,
            'demo_label': 'Demonstration Sample Metrics (No Live Records in Database Yet)',
            'total_inspections': 24,
            'total_images': 18,
            'total_videos': 6,
            'total_violations': 14,
            'resolved_violations': 5,
            'high_severity_violations': 9,
            'medium_severity_violations': 4,
            'low_severity_violations': 1,
            'helmet_violations': 8,
            'vest_violations': 5,
            'goggles_violations': 1,
            'compliance_rate': 87.5,
            'violations_by_category': [
                {'category': 'Missing Helmet', 'count': 8},
                {'category': 'Missing Safety Vest', 'count': 5},
                {'category': 'Missing Safety Goggles', 'count': 1}
            ],
            'severity_distribution': [
                {'name': 'High Severity', 'value': 9, 'color': '#ef4444'},
                {'name': 'Medium Severity', 'value': 4, 'color': '#f97316'},
                {'name': 'Low Severity', 'value': 1, 'color': '#eab308'}
            ],
            'recent_inspections': [],
            'recent_violations': []
        }
        return jsonify(demo_stats), 200

    stats['is_demo_data'] = False
    return jsonify(stats), 200


@dashboard_bp.route('/dashboard/trends', methods=['GET'])
@jwt_required()
def dashboard_trends():
    """
    Return daily PPE violation counts for the last N days (default: 7).
    Used by the line chart on the main dashboard.
    Response: { 'trends': [{'date': 'YYYY-MM-DD', 'count': N}, ...], 'has_data': bool }
    """
    days = max(1, min(int(request.args.get('days', 7)), 90))
    trends = get_violation_trends(days=days)
    has_data = any(point['count'] > 0 for point in trends)
    return jsonify({'trends': trends, 'has_data': has_data}), 200

