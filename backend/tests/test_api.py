import io
import unittest
import json
from PIL import Image
from backend.app import app
from backend.database.db import (
    init_db,
    create_inspection,
    add_violation,
    update_violation_status,
    get_violations
)

class TestSafeSightAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = app.test_client()
        init_db()

        # Create or login test user for JWT
        import time
        email = f"test_{int(time.time())}@safesight.test"
        pwd = "Password123!"
        reg_res = cls.client.post('/api/auth/register', json={
            'full_name': 'Test User',
            'email': email,
            'password': pwd,
            'confirm_password': pwd
        })
        if reg_res.status_code == 201:
            cls.token = reg_res.get_json()['access_token']
        else:
            login_res = cls.client.post('/api/auth/login', json={'email': email, 'password': pwd})
            cls.token = login_res.get_json().get('access_token', '')

        cls.headers = {'Authorization': f'Bearer {cls.token}'}

    def test_01_health_check(self):
        """Test GET /api/health returns 200 with engine status."""
        response = self.client.get('/api/health')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data.get('status'), 'healthy')
        self.assertIn('ai_engine', data)

    def test_02_dashboard_stats(self):
        """Test GET /api/dashboard/stats returns stats structure."""
        response = self.client.get('/api/dashboard/stats', headers=self.headers)
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIn('total_inspections', data)
        self.assertIn('compliance_rate', data)
        self.assertIn('violations_by_category', data)

    def test_03_db_violation_audit_workflow(self):
        """Test creating an inspection and updating violation audit status."""
        # Insert test inspection
        insp_id, code = create_inspection(
            filename='unit_test.jpg',
            media_type='image',
            file_size=1024,
            total_persons=2,
            total_ppe_detected=1,
            total_violations=1,
            compliance_rate=50.0,
            processing_time_ms=45.0,
            original_path='uploads/unit_test.jpg',
            annotated_path='processed/annotated_unit_test.jpg'
        )
        self.assertIsNotNone(insp_id)

        # Add violation
        v_id = add_violation(
            inspection_id=insp_id,
            violation_type='Missing Helmet',
            severity='High',
            confidence=0.88,
            bbox=[10, 10, 100, 200],
            snapshot_path='processed/snapshots/snap_test.jpg',
            audit_status='Detected'
        )
        self.assertIsNotNone(v_id)

        # PATCH violation audit status
        patch_res = self.client.patch(
            f'/api/violations/{v_id}',
            json={'audit_status': 'Verified', 'notes': 'Confirmed by safety officer in audit'},
            headers=self.headers
        )
        self.assertEqual(patch_res.status_code, 200)
        patch_data = patch_res.get_json()
        self.assertEqual(patch_data.get('audit_status'), 'Verified')

    def test_04_report_generation(self):
        """Test POST /api/reports/generate creates a valid report record."""
        payload = {
            'title': 'Test Safety Audit Report',
            'report_type': 'Monthly Compliance Report',
            'include_snapshots': False
        }
        res = self.client.post('/api/reports/generate', json=payload, headers=self.headers)
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertTrue(data.get('success'))
        self.assertIn('report', data)
        report_id = data['report']['report_id']

        # List reports
        list_res = self.client.get('/api/reports', headers=self.headers)
        self.assertEqual(list_res.status_code, 200)

        # Download report
        dl_res = self.client.get(f'/api/reports/{report_id}/download', headers=self.headers)
        self.assertEqual(dl_res.status_code, 200)
        self.assertEqual(dl_res.mimetype, 'application/pdf')

    def test_05_dashboard_analytics_endpoint(self):
        """Test GET /api/dashboard/analytics returns full Milestone 4 intelligence metrics."""
        res = self.client.get('/api/dashboard/analytics', headers=self.headers)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn('kpis', data)
        self.assertIn('charts', data)
        self.assertIn('recent_violations', data)
        self.assertIn('recent_alerts', data)
        self.assertIn('filter_options', data)

        kpis = data['kpis']
        self.assertIn('total_inspections', kpis)
        self.assertIn('total_violations', kpis)
        self.assertIn('compliance_percentage', kpis)

        charts = data['charts']
        self.assertIn('ppe_violation_trends', charts)
        self.assertIn('incident_distribution', charts)
        self.assertIn('compliance_overview', charts)
        self.assertIn('department_compliance', charts)
        self.assertIn('daily_ppe_events', charts)
        self.assertIn('monthly_safety_performance', charts)


if __name__ == '__main__':
    unittest.main()
