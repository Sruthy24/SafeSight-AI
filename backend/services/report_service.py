import os
import time
from datetime import datetime, timedelta
from pathlib import Path

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image as RLImage,
    KeepTogether,
    HRFlowable
)
from reportlab.lib.units import inch

from backend.config import REPORT_FOLDER, BASE_DIR
from backend.database.db import (
    create_report_record,
    get_violations,
    get_inspections,
    get_db_connection
)

# Soft Sage & Sunset Pastel ReportLab Palette
COLOR_FOREST = colors.HexColor('#344C43')
COLOR_SAGE = colors.HexColor('#E5F0E5')
COLOR_PEACH = colors.HexColor('#FCE8D5')
COLOR_SEAFOAM = colors.HexColor('#D9EDEB')
COLOR_YELLOW = colors.HexColor('#F7E6A8')
COLOR_ROSE = colors.HexColor('#F2DCE5')
COLOR_LILAC = colors.HexColor('#E8E0F1')
COLOR_WARM_WHITE = colors.HexColor('#FAF9F6')
COLOR_TEXT_DARK = colors.HexColor('#1E2922')
COLOR_TEXT_MUTED = colors.HexColor('#5E6E66')
COLOR_BORDER = colors.HexColor('#D0DCD5')

def generate_pdf_report(title="SafeSight AI - Workplace Safety Compliance Report",
                        filters=None, include_snapshots=True, inspection_id=None,
                        report_type="Daily Safety Report"):
    """
    Generates a formal, professional workplace safety compliance PDF report
    supporting all 6 required Milestone 4 report types:
      1. Daily Safety Report
      2. Weekly Safety Report
      3. Monthly Compliance Report
      4. PPE Violation Report
      5. Incident Summary Report
      6. Department-wise Safety Report
    """
    filters = filters or {}
    report_type = filters.get('report_type') or report_type or "Daily Safety Report"

    # Normalize filters
    start_date = filters.get('start_date')
    end_date = filters.get('end_date')
    zone = filters.get('zone') or filters.get('department')
    if zone in ('all', '', 'All', 'All Departments', 'All Zones'):
        zone = None
    violation_type = filters.get('violation_type') or filters.get('category')
    if violation_type in ('all', '', 'All', 'All Categories'):
        violation_type = None
    status = filters.get('status')
    if status in ('all', '', 'All', 'All Statuses'):
        status = None

    # Handle automatic date range preset if specific report type is selected without custom dates
    today = datetime.now().date()
    if not start_date or not end_date:
        if report_type == "Daily Safety Report":
            start_date = start_date or today.isoformat()
            end_date = end_date or today.isoformat()
        elif report_type == "Weekly Safety Report":
            start_date = start_date or (today - timedelta(days=7)).isoformat()
            end_date = end_date or today.isoformat()
        elif report_type == "Monthly Compliance Report":
            start_date = start_date or (today - timedelta(days=30)).isoformat()
            end_date = end_date or today.isoformat()

    timestamp_str = datetime.now().strftime('%Y%m%d_%H%M%S')
    clean_type_tag = report_type.replace(' ', '_')
    filename = f"SafeSight_{clean_type_tag}_{timestamp_str}.pdf"
    pdf_path = REPORT_FOLDER / filename

    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=COLOR_FOREST,
        spaceAfter=3
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=COLOR_TEXT_MUTED,
        spaceAfter=10
    )

    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=COLOR_FOREST,
        spaceBefore=12,
        spaceAfter=6
    )

    normal_text = ParagraphStyle(
        'NormalText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11.5,
        textColor=COLOR_TEXT_DARK
    )

    table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white
    )

    badge_high = ParagraphStyle(
        'BadgeHigh',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#b91c1c')
    )

    badge_med = ParagraphStyle(
        'BadgeMed',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#c2410c')
    )

    badge_low = ParagraphStyle(
        'BadgeLow',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#a16207')
    )

    story = []

    # 1. Header & SafeSight AI Branding Banner
    date_display = f"{start_date} to {end_date}" if start_date and end_date else "All Historical Records"
    header_data = [
        [
            Paragraph("<b>SAFESIGHT AI</b><br/><font size=8 color='#5E6E66'>Workplace Safety Intelligence Platform</font>", title_style),
            Paragraph(
                f"<b>Report Type:</b> {report_type}<br/>"
                f"<b>Generated:</b> {datetime.now().strftime('%B %d, %Y %H:%M:%S')}<br/>"
                f"<b>Date Range:</b> {date_display}<br/>"
                f"<b>Scope:</b> {zone or 'All Departments / Zones'}",
                subtitle_style
            )
        ]
    ]
    header_table = Table(header_data, colWidths=[3.7 * inch, 3.3 * inch])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(header_table)
    story.append(HRFlowable(width="100%", thickness=2.0, color=COLOR_FOREST, spaceAfter=12))

    # 2. Query Live Database Statistics based on actual records
    with get_db_connection() as conn:
        cursor = conn.cursor()

        # Inspections SQL
        insp_where = ['1=1']
        insp_params = []
        if start_date:
            insp_where.append('DATE(created_at) >= DATE(?)')
            insp_params.append(start_date)
        if end_date:
            insp_where.append('DATE(created_at) <= DATE(?)')
            insp_params.append(end_date)
        if zone:
            insp_where.append('zone = ?')
            insp_params.append(zone)

        insp_sql = ' AND '.join(insp_where)

        cursor.execute(f'SELECT COUNT(*) FROM inspections WHERE {insp_sql}', insp_params)
        total_inspections = cursor.fetchone()[0]

        cursor.execute(f'SELECT AVG(compliance_rate) FROM inspections WHERE {insp_sql}', insp_params)
        avg_comp = cursor.fetchone()[0]
        compliance_pct = round(avg_comp, 1) if avg_comp is not None else 100.0

        # Violations SQL
        viol_where = ['1=1']
        viol_params = []
        if start_date:
            viol_where.append('DATE(v.created_at) >= DATE(?)')
            viol_params.append(start_date)
        if end_date:
            viol_where.append('DATE(v.created_at) <= DATE(?)')
            viol_params.append(end_date)
        if zone:
            viol_where.append('v.zone = ?')
            viol_params.append(zone)
        if violation_type:
            viol_where.append('v.violation_type LIKE ?')
            viol_params.append(f'%{violation_type}%')
        if status:
            if status == 'Resolved':
                viol_where.append("v.audit_status = 'Verified'")
            elif status == 'Open':
                viol_where.append("v.audit_status = 'Detected'")
            elif status == 'Under Review':
                viol_where.append("v.audit_status = 'Requires Review'")

        viol_sql = ' AND '.join(viol_where)

        cursor.execute(f'SELECT COUNT(*) FROM violations v WHERE {viol_sql}', viol_params)
        total_violations = cursor.fetchone()[0]

        cursor.execute(f"SELECT COUNT(*) FROM violations v WHERE {viol_sql} AND v.audit_status = 'Verified'", viol_params)
        resolved_violations = cursor.fetchone()[0]
        unresolved_violations = max(0, total_violations - resolved_violations)

        # Category Breakdown
        cursor.execute(f'''
            SELECT v.violation_type, COUNT(*) as count, v.severity
            FROM violations v
            WHERE {viol_sql}
            GROUP BY v.violation_type
            ORDER BY count DESC
        ''', viol_params)
        cat_breakdown = [dict(r) for r in cursor.fetchall()]

        # Department / Zone statistics
        cursor.execute(f'''
            SELECT
                COALESCE(zone, 'General Plant') as dept,
                COUNT(DISTINCT id) as total_insp,
                ROUND(AVG(compliance_rate), 1) as comp_rate,
                COALESCE(SUM(total_violations), 0) as total_viol
            FROM inspections
            WHERE {insp_sql}
            GROUP BY dept
            ORDER BY dept ASC
        ''', insp_params)
        dept_stats = [dict(r) for r in cursor.fetchall()]

        # Violations sample list
        cursor.execute(f'''
            SELECT v.*, i.inspection_code, i.filename as source_filename
            FROM violations v
            JOIN inspections i ON v.inspection_id = i.id
            WHERE {viol_sql}
            ORDER BY v.created_at DESC
            LIMIT 25
        ''', viol_params)
        violations_list = [dict(r) for r in cursor.fetchall()]

    # 3. Executive Compliance Scorecard (Styled with Pastel Cards)
    story.append(Paragraph(f"1. Executive Scorecard – {title}", section_heading))

    scorecard_data = [
        [
            Paragraph("<b>Overall Compliance</b>", normal_text),
            Paragraph("<b>Total Inspections</b>", normal_text),
            Paragraph("<b>Total PPE Violations</b>", normal_text),
            Paragraph("<b>Resolved Violations</b>", normal_text),
            Paragraph("<b>Unresolved Violations</b>", normal_text)
        ],
        [
            Paragraph(f"<font size=14 color='#344C43'><b>{compliance_pct}%</b></font>", normal_text),
            Paragraph(f"<font size=14 color='#344C43'><b>{total_inspections}</b></font>", normal_text),
            Paragraph(f"<font size=14 color='#b91c1c'><b>{total_violations}</b></font>", normal_text),
            Paragraph(f"<font size=14 color='#15803d'><b>{resolved_violations}</b></font>", normal_text),
            Paragraph(f"<font size=14 color='#c2410c'><b>{unresolved_violations}</b></font>", normal_text)
        ]
    ]
    scorecard_table = Table(scorecard_data, colWidths=[1.4 * inch, 1.4 * inch, 1.4 * inch, 1.4 * inch, 1.4 * inch])
    scorecard_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), COLOR_SAGE),
        ('BACKGROUND', (0, 1), (-1, 1), COLOR_WARM_WHITE),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(scorecard_table)
    story.append(Spacer(1, 10))

    # 4. PPE Violation Category Breakdown
    story.append(Paragraph("2. PPE Non-Compliance Breakdown", section_heading))
    breakdown_rows = [
        [
            Paragraph("PPE Category", table_header),
            Paragraph("Violations Count", table_header),
            Paragraph("Share %", table_header),
            Paragraph("Risk Severity", table_header),
            Paragraph("Mandatory Standard / Protocol", table_header)
        ]
    ]

    if cat_breakdown:
        for cat in cat_breakdown:
            cnt = cat['count']
            share = round((cnt / total_violations * 100), 1) if total_violations > 0 else 0
            sev = cat.get('severity', 'High')
            badge = badge_high if sev == 'High' else (badge_med if sev == 'Medium' else badge_low)

            v_type = cat['violation_type']
            if 'Helmet' in v_type:
                std = "OSHA 1926.100 - Overhead impact protection required."
            elif 'Vest' in v_type:
                std = "ANSI/ISEA 107 - High-visibility apparel mandatory."
            elif 'Goggle' in v_type or 'Eye' in v_type:
                std = "OSHA 1910.133 - Eye and face protection required."
            else:
                std = "Industrial workplace safety standard operating procedure."

            breakdown_rows.append([
                Paragraph(f"<b>{v_type}</b>", normal_text),
                Paragraph(str(cnt), normal_text),
                Paragraph(f"{share}%", normal_text),
                Paragraph(sev, badge),
                Paragraph(std, normal_text)
            ])
    else:
        breakdown_rows.append([
            Paragraph("No violations recorded", normal_text),
            Paragraph("0", normal_text),
            Paragraph("0%", normal_text),
            Paragraph("None", normal_text),
            Paragraph("Standard safety protocols maintained.", normal_text)
        ])

    breakdown_table = Table(breakdown_rows, colWidths=[1.8 * inch, 1.1 * inch, 0.8 * inch, 0.9 * inch, 2.4 * inch])
    breakdown_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), COLOR_FOREST),
        ('GRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [COLOR_WARM_WHITE, COLOR_SAGE]),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(breakdown_table)
    story.append(Spacer(1, 10))

    # 5. Department / Zone Compliance Table
    story.append(Paragraph("3. Department & Zone Safety Performance", section_heading))
    dept_rows = [
        [
            Paragraph("Department / Zone", table_header),
            Paragraph("Total Inspections", table_header),
            Paragraph("Total Violations", table_header),
            Paragraph("Compliance Rate", table_header),
            Paragraph("Status Evaluation", table_header)
        ]
    ]

    if dept_stats:
        for d in dept_stats:
            crate = d['comp_rate'] if d['comp_rate'] is not None else 100.0
            status_text = "Satisfactory" if crate >= 80 else ("Needs Improvement" if crate >= 50 else "Critical Hazard")
            dept_rows.append([
                Paragraph(f"<b>{d['dept']}</b>", normal_text),
                Paragraph(str(d['total_insp']), normal_text),
                Paragraph(str(d['total_viol']), normal_text),
                Paragraph(f"<b>{crate}%</b>", normal_text),
                Paragraph(status_text, normal_text)
            ])
    else:
        dept_rows.append([
            Paragraph("General Plant", normal_text),
            Paragraph(str(total_inspections), normal_text),
            Paragraph(str(total_violations), normal_text),
            Paragraph(f"{compliance_pct}%", normal_text),
            Paragraph("Evaluation pending", normal_text)
        ])

    dept_table = Table(dept_rows, colWidths=[1.8 * inch, 1.2 * inch, 1.2 * inch, 1.2 * inch, 1.6 * inch])
    dept_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), COLOR_FOREST),
        ('GRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [COLOR_WARM_WHITE, COLOR_PEACH]),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(dept_table)
    story.append(Spacer(1, 10))

    # 6. Detailed Violation Evidence Log
    story.append(Paragraph(f"4. Violation Records & Audit Evidence ({len(violations_list)} Records)", section_heading))
    if violations_list:
        v_table_data = [
            [
                Paragraph("Snapshot", table_header),
                Paragraph("Ref Code", table_header),
                Paragraph("Violation Type", table_header),
                Paragraph("Zone", table_header),
                Paragraph("Severity", table_header),
                Paragraph("Conf", table_header),
                Paragraph("Status", table_header)
            ]
        ]

        for item in violations_list[:12]:
            snap_flowable = Paragraph("No Preview", normal_text)
            if include_snapshots and item.get('snapshot_path'):
                snap_full = BASE_DIR / item['snapshot_path']
                if snap_full.exists():
                    try:
                        snap_flowable = RLImage(str(snap_full), width=0.75 * inch, height=0.55 * inch)
                    except Exception:
                        snap_flowable = Paragraph("[Evidence]", normal_text)

            sev = item.get('severity', 'Medium')
            sev_flowable = badge_high if sev == 'High' else (badge_med if sev == 'Medium' else badge_low)

            v_table_data.append([
                snap_flowable,
                Paragraph(f"<font size=7>{item.get('inspection_code', 'N/A')}</font>", normal_text),
                Paragraph(f"<b>{item.get('violation_type', '')}</b>", normal_text),
                Paragraph(item.get('zone', 'Zone A'), normal_text),
                Paragraph(sev, sev_flowable),
                Paragraph(f"{int(float(item.get('confidence', 0.0)) * 100)}%", normal_text),
                Paragraph(f"<b>{item.get('audit_status', 'Detected')}</b>", normal_text)
            ])

        v_table = Table(v_table_data, colWidths=[0.9 * inch, 1.4 * inch, 1.8 * inch, 0.8 * inch, 0.7 * inch, 0.6 * inch, 0.8 * inch])
        v_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), COLOR_FOREST),
            ('GRID', (0, 0), (-1, -1), 0.5, COLOR_BORDER),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [COLOR_WARM_WHITE, COLOR_SAGE]),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(v_table)
    else:
        story.append(Paragraph("<i>No violation records found matching the specified report criteria.</i>", normal_text))

    story.append(Spacer(1, 10))

    # 7. Findings & OSHA Safety Recommendations based on actual data
    story.append(Paragraph("5. Findings & Safety Recommendations", section_heading))
    findings = []
    if total_violations > 0:
        top_viols = [c['violation_type'] for c in cat_breakdown[:2]]
        findings.append(f"• <b>Primary Risk Factors:</b> Most frequent non-compliance observed in: <b>{', '.join(top_viols)}</b>.")
    if compliance_pct < 85:
        findings.append(f"• <b>Compliance Advisory:</b> Overall compliance rate of {compliance_pct}% requires supervisor review and floor safety refresher briefings.")
    else:
        findings.append(f"• <b>Compliance Status:</b> Overall compliance rate of {compliance_pct}% meets the industrial baseline. Continuous monitoring active.")

    findings.append("• <b>Corrective Actions:</b> Safety supervisors should resolve pending reviews and verify flagged AI detection incidents.")
    findings.append("• <b>Access Control:</b> Enforce strict barrier requirements in zones with repetitive safety vest or helmet infractions.")

    story.append(Paragraph("<br/>".join(findings), normal_text))
    story.append(Spacer(1, 12))

    # Footer note & Branding
    story.append(HRFlowable(width="100%", thickness=0.8, color=COLOR_FOREST, spaceAfter=6))
    footer_text = Paragraph(
        f"<font size=7 color='#5E6E66'>SafeSight AI • Workplace Safety Intelligence Platform • Milestone 4 • Certified Industrial Compliance Report • Page 1 of 1</font>",
        normal_text
    )
    story.append(footer_text)

    # Build document
    doc.build(story)

    # Register in DB
    report_id, report_code = create_report_record(
        title=f"{report_type} - {title}",
        filename=filename,
        file_path=f"reports/{filename}",
        total_inspections=total_inspections,
        total_violations=total_violations,
        filter_criteria=filters
    )

    return {
        'report_id': report_id,
        'report_code': report_code,
        'filename': filename,
        'download_url': f"api/reports/{report_id}/download"
    }

