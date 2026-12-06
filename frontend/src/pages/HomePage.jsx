import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from 'recharts';
import {
  ShieldAlert,
  ClipboardCheck,
  CheckCircle2,
  TrendingUp,
  Image as ImageIcon,
  Video,
  FileUp,
  FileSpreadsheet,
  AlertTriangle,
  BellRing,
  Clock,
  RefreshCw,
  Filter,
  RotateCcw,
  Bot,
  MapPin,
  Calendar,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Eye
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// ── Soft Sage & Sunset Pastel Color Constants ───────────────────────────────
const PALETTE = {
  forest: '#344C43',
  sage: '#E5F0E5',
  peach: '#FCE8D5',
  seafoam: '#D9EDEB',
  yellow: '#F7E6A8',
  rose: '#F2DCE5',
  lilac: '#E8E0F1',
  warmWhite: '#FAF9F6',
  darkText: '#1E2922',
  mutedText: '#5E6E66',
  border: '#D0DCD5',
  // Chart specific accent colors derived from palette
  accentTeal: '#2D6A5D',
  accentPeach: '#E08E45',
  accentRed: '#B91C1C',
  accentGreen: '#15803D',
  accentPurple: '#6D28D9'
};

// ── Custom Tooltip for Recharts ──────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, suffix = '' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      border: `1px solid ${PALETTE.border}`,
      borderRadius: '10px',
      padding: '10px 14px',
      boxShadow: '0 6px 18px rgba(52, 76, 67, 0.12)',
      fontSize: '0.82rem'
    }}>
      <div style={{ color: PALETTE.darkText, marginBottom: '6px', fontWeight: 700 }}>
        {label}
      </div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || PALETTE.forest, fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>{p.name || 'Count'}:</span>
          <span style={{ fontWeight: 800 }}>{p.value}{suffix}</span>
        </div>
      ))}
    </div>
  );
};

// ── Single KPI Pastel Card ───────────────────────────────────────────────────
function PastelKpiCard({ title, value, desc, icon: Icon, bgClass, trend }) {
  return (
    <div className={`kpi-pastel-card ${bgClass}`}>
      <div className="kpi-card-top">
        <span className="kpi-card-title">{title}</span>
        <div className="kpi-card-icon-bubble">
          <Icon size={18} />
        </div>
      </div>
      <div className="kpi-card-value">
        {value}
      </div>
      <div className="kpi-card-desc">
        {trend && <span style={{ fontWeight: 700, color: PALETTE.forest }}>{trend}</span>}
        <span>{desc}</span>
      </div>
    </div>
  );
}

// ── Thumbnail with Image Preview Modal ───────────────────────────────────────
function ViolationThumbnail({ path, title }) {
  const [imgUrl, setImgUrl] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    if (path) {
      api.fetchAuthenticatedImage(path).then(blobUrl => {
        if (active && blobUrl) setImgUrl(blobUrl);
      });
    }
    return () => {
      active = false;
      if (imgUrl) URL.revokeObjectURL(imgUrl);
    };
  }, [path]);

  if (!path) return <span style={{ color: '#94a3b8', fontSize: '0.74rem' }}>No Image</span>;

  return (
    <>
      <div
        onClick={() => setModalOpen(true)}
        style={{
          width: '44px',
          height: '34px',
          borderRadius: '6px',
          overflow: 'hidden',
          backgroundColor: '#e2e8f0',
          cursor: 'pointer',
          border: '1px solid #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        title="Click to view evidence snapshot"
      >
        {imgUrl ? (
          <img src={imgUrl} alt={title || 'Evidence'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <Eye size={14} color="#64748b" />
        )}
      </div>

      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.65)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '16px',
              maxWidth: '540px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h4 style={{ fontSize: '0.96rem', fontWeight: 700, color: PALETTE.forest }}>Evidence Snapshot: {title}</h4>
              <button onClick={() => setModalOpen(false)} className="btn btn-outline btn-sm">Close</button>
            </div>
            {imgUrl ? (
              <img src={imgUrl} alt={title} style={{ width: '100%', borderRadius: '8px', maxHeight: '420px', objectFit: 'contain' }} />
            ) : (
              <p style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>Image preview loading or unavailable</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ── Main Workplace Intelligence Dashboard Page ──────────────────────────────
export default function HomePage() {
  const { user } = useAuth();

  // Filters State
  const [dateRangePreset, setDateRangePreset] = useState('all'); // 'all', '7d', '30d', '90d', 'custom'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedZone, setSelectedZone] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Data & Loading States
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Time-based Greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  // Fetch Dashboard Analytics
  const loadDashboardData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    const params = {
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      zone: selectedZone !== 'all' ? selectedZone : undefined,
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      status: selectedStatus !== 'all' ? selectedStatus : undefined
    };

    try {
      const data = await api.getDashboardAnalytics(params);
      setAnalytics(data);
    } catch (err) {
      console.error('Error fetching dashboard analytics:', err);
      setError(err.message || 'Failed to load workplace safety intelligence metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Trigger load on filter change
  useEffect(() => {
    loadDashboardData();
  }, [startDate, endDate, selectedZone, selectedCategory, selectedStatus]);

  // Handle Preset Date Range Clicks
  const handlePresetDate = (preset) => {
    setDateRangePreset(preset);
    const today = new Date();
    const formatDate = (d) => d.toISOString().split('T')[0];

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === '7d') {
      const past = new Date();
      past.setDate(today.getDate() - 7);
      setStartDate(formatDate(past));
      setEndDate(formatDate(today));
    } else if (preset === '30d') {
      const past = new Date();
      past.setDate(today.getDate() - 30);
      setStartDate(formatDate(past));
      setEndDate(formatDate(today));
    } else if (preset === '90d') {
      const past = new Date();
      past.setDate(today.getDate() - 90);
      setStartDate(formatDate(past));
      setEndDate(formatDate(today));
    }
  };

  // Reset All Filters
  const handleResetFilters = () => {
    setDateRangePreset('all');
    setStartDate('');
    setEndDate('');
    setSelectedZone('all');
    setSelectedCategory('all');
    setSelectedStatus('all');
  };

  // Extract metrics or fallbacks
  const kpis = analytics?.kpis || {
    total_inspections: 0,
    total_violations: 0,
    resolved_violations: 0,
    compliance_percentage: 100.0,
    open_incidents: 0,
    total_reports: 0,
    active_safety_alerts: 0,
    pending_reviews: 0
  };

  const charts = analytics?.charts || {};
  const recentViolations = analytics?.recent_violations || [];
  const recentAlerts = analytics?.recent_alerts || [];
  const filterOptions = analytics?.filter_options || {
    departments: ['Zone A', 'Zone B', 'Zone C'],
    categories: ['Missing Helmet', 'Missing Safety Vest', 'Missing Safety Goggles'],
    statuses: ['Open', 'Under Review', 'Resolved']
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', paddingBottom: '40px' }}>
      {/* ── 1. Welcome Section ─────────────────────────────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, ${PALETTE.forest} 0%, #20352E 100%)`,
        borderRadius: '16px',
        padding: '28px 32px',
        color: '#FFFFFF',
        marginBottom: '24px',
        boxShadow: '0 8px 24px rgba(52, 76, 67, 0.16)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ maxWidth: '780px' }}>
          <div style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: '#A7F3D0',
            marginBottom: '4px'
          }}>
            SafeSight AI • Workplace Safety Intelligence
          </div>
          <h1 style={{ fontSize: '1.9rem', fontWeight: 800, margin: '0 0 6px 0', letterSpacing: '-0.02em', color: '#FFFFFF' }}>
            Welcome to SafeSight AI
          </h1>
          <p style={{ fontSize: '1.02rem', fontWeight: 600, color: '#D1DDD7', margin: '0 0 6px 0' }}>
            Your Workplace Safety Intelligence Platform
          </p>
          <p style={{ fontSize: '0.86rem', color: '#A0B4AA', margin: 0, lineHeight: 1.4 }}>
            Monitor workplace safety, analyze PPE violations and improve workplace compliance with intelligent insights.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => loadDashboardData(true)}
            className="btn btn-secondary btn-sm"
            style={{
              backgroundColor: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            disabled={refreshing}
          >
            <RefreshCw size={14} className={refreshing ? 'spin-animation' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh Feed'}
          </button>
        </div>
      </div>

      {/* ── 2. Quick Actions ───────────────────────────────────────────────── */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', color: PALETTE.forest, letterSpacing: '0.05em', marginBottom: '10px' }}>
          Quick Action Shortcuts
        </div>
        <div className="quick-actions-bar">
          <Link to="/upload" className="quick-action-btn qa-sage">
            <ImageIcon size={18} color="#204033" />
            <span>Upload Image</span>
          </Link>

          <Link to="/live-monitor" className="quick-action-btn qa-peach">
            <Video size={18} color="#8A4A12" />
            <span>Analyze Video</span>
          </Link>

          <Link to="/documents" className="quick-action-btn qa-seafoam">
            <FileUp size={18} color="#1B554D" />
            <span>Upload Safety Document</span>
          </Link>

          <Link to="/reports" className="quick-action-btn qa-yellow">
            <FileSpreadsheet size={18} color="#7A6213" />
            <span>Generate Safety Report</span>
          </Link>

          <Link to="/incidents" className="quick-action-btn qa-rose">
            <AlertTriangle size={18} color="#802146" />
            <span>View Incidents</span>
          </Link>

          <Link to="/assistant" className="quick-action-btn qa-lilac">
            <Bot size={18} color="#4A2574" />
            <span>Open AI Assistant</span>
          </Link>
        </div>
      </div>

      {/* ── 3. Functional Dashboard Filter Bar ─────────────────────────────── */}
      <div className="filter-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '6px' }}>
          <Filter size={18} color={PALETTE.forest} />
          <span style={{ fontWeight: 700, fontSize: '0.86rem', color: PALETTE.forest }}>Filters</span>
        </div>

        {/* Preset Range Buttons */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Records' },
            { id: '7d',  label: 'Last 7 Days' },
            { id: '30d', label: 'Last 30 Days' },
            { id: '90d', label: 'Last 90 Days' },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetDate(preset.id)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 600,
                border: '1px solid',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                backgroundColor: dateRangePreset === preset.id ? PALETTE.forest : '#FFFFFF',
                color: dateRangePreset === preset.id ? '#FFFFFF' : PALETTE.forest,
                borderColor: dateRangePreset === preset.id ? PALETTE.forest : '#D0DCD5'
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Start Date */}
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="filter-input"
            value={startDate}
            onChange={(e) => {
              setDateRangePreset('custom');
              setStartDate(e.target.value);
            }}
          />
        </div>

        {/* End Date */}
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="filter-input"
            value={endDate}
            onChange={(e) => {
              setDateRangePreset('custom');
              setEndDate(e.target.value);
            }}
          />
        </div>

        {/* Department / Zone Dropdown */}
        <div className="filter-group">
          <label className="filter-label">Department / Zone</label>
          <select
            className="filter-select"
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
          >
            <option value="all">All Departments / Zones</option>
            {filterOptions.departments.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {/* Category Dropdown */}
        <div className="filter-group">
          <label className="filter-label">PPE Category</label>
          <select
            className="filter-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">All PPE Categories</option>
            {filterOptions.categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Status Dropdown */}
        <div className="filter-group">
          <label className="filter-label">Audit / Status</label>
          <select
            className="filter-select"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            {filterOptions.statuses.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Reset Filters Button */}
        <button
          onClick={handleResetFilters}
          className="btn btn-outline btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', alignSelf: 'flex-end', height: '36px' }}
          title="Reset all filters to defaults"
        >
          <RotateCcw size={14} />
          Reset Filters
        </button>
      </div>

      {/* ── Error Banner if any ────────────────────────────────────────────── */}
      {error && (
        <div style={{
          backgroundColor: '#FEF2F2',
          border: '1px solid #FECACA',
          borderRadius: '12px',
          padding: '14px 18px',
          color: '#991B1B',
          fontSize: '0.86rem',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '20px'
        }}>
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* ── 4. Eight Pastel KPI Cards ──────────────────────────────────────── */}
      <div className="kpi-pastel-grid">
        {/* Card 1: Total Inspections */}
        <PastelKpiCard
          title="Total Inspections"
          value={loading ? '...' : kpis.total_inspections}
          desc="Processed image and video inspection events"
          icon={ClipboardCheck}
          bgClass="kpi-pastel-sage"
          trend="Live"
        />

        {/* Card 2: Total PPE Violations */}
        <PastelKpiCard
          title="Total PPE Violations"
          value={loading ? '...' : kpis.total_violations}
          desc="Identified non-compliance infractions"
          icon={ShieldAlert}
          bgClass="kpi-pastel-peach"
          trend="Flagged"
        />

        {/* Card 3: Resolved Violations */}
        <PastelKpiCard
          title="Resolved Violations"
          value={loading ? '...' : kpis.resolved_violations}
          desc="Verified by safety officer audit"
          icon={CheckCircle2}
          bgClass="kpi-pastel-seafoam"
          trend="Audited"
        />

        {/* Card 4: Compliance Percentage */}
        <PastelKpiCard
          title="Compliance Percentage"
          value={loading ? '...' : `${kpis.compliance_percentage}%`}
          desc="Plant-wide overall safety compliance rate"
          icon={TrendingUp}
          bgClass="kpi-pastel-yellow"
          trend="Target: 95%"
        />

        {/* Card 5: Open Incidents */}
        <PastelKpiCard
          title="Open Incidents"
          value={loading ? '...' : kpis.open_incidents}
          desc="Workplace safety incidents awaiting action"
          icon={AlertTriangle}
          bgClass="kpi-pastel-rose"
          trend="Priority"
        />

        {/* Card 6: Total Reports Generated */}
        <PastelKpiCard
          title="Reports Generated"
          value={loading ? '...' : kpis.total_reports}
          desc="Certified compliance PDF reports created"
          icon={FileSpreadsheet}
          bgClass="kpi-pastel-lilac"
          trend="Archived"
        />

        {/* Card 7: Active Safety Alerts */}
        <PastelKpiCard
          title="Active Safety Alerts"
          value={loading ? '...' : kpis.active_safety_alerts}
          desc="Unread supervisor notifications"
          icon={BellRing}
          bgClass="kpi-pastel-forest"
          trend="Alerts"
        />

        {/* Card 8: Pending Reviews */}
        <PastelKpiCard
          title="Pending Reviews"
          value={loading ? '...' : kpis.pending_reviews}
          desc="Incidents and violations under inspection review"
          icon={Clock}
          bgClass="kpi-pastel-warm"
          trend="In Review"
        />
      </div>

      {/* ── 5. Workplace Safety Analytics (6 Interactive Recharts) ─────────── */}
      <div style={{ marginTop: '32px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.28rem', fontWeight: 800, color: PALETTE.forest, margin: 0 }}>
              Workplace Safety Analytics
            </h2>
            <p style={{ fontSize: '0.84rem', color: PALETTE.mutedText, margin: '2px 0 0 0' }}>
              Real-time statistical trendlines, category distributions, and compliance telemetry.
            </p>
          </div>
        </div>

        {/* Row 1: Chart A (PPE Violation Trends) & Chart B (Incident Distribution) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '20px', marginBottom: '20px' }}>
          {/* Chart A: PPE Violation Trends */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">
                <TrendingUp size={18} color={PALETTE.forest} />
                A. PPE Violation Trends
              </h3>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: PALETTE.mutedText }}>Daily Infraction Frequency</span>
            </div>

            <div style={{ height: '280px', width: '100%' }}>
              {charts.ppe_violation_trends?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.ppe_violation_trends} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: '#5E6E66' }}
                      tickFormatter={(val) => val.slice(5)}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5E6E66' }} />
                    <Tooltip content={<CustomTooltip suffix=" violations" />} />
                    <Line
                      type="monotone"
                      dataKey="violations"
                      name="Violations"
                      stroke={PALETTE.forest}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: PALETTE.forest }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No historical trend data for selected criteria.
                </div>
              )}
            </div>
          </div>

          {/* Chart B: Incident Distribution by Category */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">
                <ShieldAlert size={18} color={PALETTE.accentTeal} />
                B. Incident Distribution
              </h3>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: PALETTE.mutedText }}>Violations by PPE Category</span>
            </div>

            <div style={{ height: '280px', width: '100%' }}>
              {charts.incident_distribution?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.incident_distribution} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 10, fill: '#5E6E66' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5E6E66' }} />
                    <Tooltip content={<CustomTooltip suffix=" counts" />} />
                    <Bar dataKey="count" name="Violations" fill={PALETTE.accentTeal} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No category records available.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: Chart C (Compliance Overview Donut) & Chart D (Department-wise Compliance) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '20px', marginBottom: '20px' }}>
          {/* Chart C: Compliance Overview Donut */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">
                <ShieldCheck size={18} color={PALETTE.forest} />
                C. Compliance Overview
              </h3>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: PALETTE.mutedText }}>Compliant vs Non-Compliant</span>
            </div>

            <div style={{ height: '280px', width: '100%', position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.compliance_overview || [
                      { name: 'Compliant', value: 1, color: PALETTE.forest },
                      { name: 'Non-Compliant', value: 0, color: PALETTE.peach }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {(charts.compliance_overview || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || (index === 0 ? PALETTE.forest : PALETTE.peach)} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip suffix=" inspections" />} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>

              {/* Centered compliance rate display */}
              <div style={{
                position: 'absolute',
                top: '42%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
                pointerEvents: 'none'
              }}>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: PALETTE.forest, lineHeight: 1 }}>
                  {kpis.compliance_percentage}%
                </div>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: PALETTE.mutedText, marginTop: '2px' }}>
                  Compliance
                </div>
              </div>
            </div>
          </div>

          {/* Chart D: Department-wise Compliance */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">
                <MapPin size={18} color={PALETTE.forest} />
                D. Department-wise Compliance
              </h3>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: PALETTE.mutedText }}>Zone Safety Performance</span>
            </div>

            <div style={{ height: '280px', width: '100%' }}>
              {charts.department_compliance?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.department_compliance} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                    <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#5E6E66' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5E6E66' }} domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip suffix="%" />} />
                    <Legend verticalAlign="bottom" />
                    <Bar dataKey="compliance_rate" name="Compliance Rate %" fill={PALETTE.forest} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No zone compliance records available.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Chart E (Daily PPE Events) & Chart F (Monthly Safety Performance) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '20px', marginBottom: '20px' }}>
          {/* Chart E: Daily PPE Events */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">
                <Calendar size={18} color={PALETTE.forest} />
                E. Daily PPE Events
              </h3>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: PALETTE.mutedText }}>Inspections vs Violations</span>
            </div>

            <div style={{ height: '280px', width: '100%' }}>
              {charts.daily_ppe_events?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.daily_ppe_events} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5E6E66' }} tickFormatter={(val) => val.slice(5)} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5E6E66' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend verticalAlign="bottom" />
                    <Area type="monotone" dataKey="inspections" name="Total Inspections" stroke="#2D6A5D" fill="#D9EDEB" />
                    <Area type="monotone" dataKey="violations" name="Violations" stroke="#B91C1C" fill="#FCE8D5" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No daily telemetry available.
                </div>
              )}
            </div>
          </div>

          {/* Chart F: Monthly Safety Performance */}
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h3 className="card-title">
                <ClipboardCheck size={18} color={PALETTE.forest} />
                F. Monthly Safety Performance
              </h3>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: PALETTE.mutedText }}>Inspections, Violations & Resolutions</span>
            </div>

            <div style={{ height: '280px', width: '100%' }}>
              {charts.monthly_safety_performance?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.monthly_safety_performance} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E4" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5E6E66' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5E6E66' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend verticalAlign="bottom" />
                    <Bar dataKey="inspections" name="Inspections" fill={PALETTE.forest} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="violations" name="Violations" fill="#E08E45" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#2D6A5D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No monthly historical aggregate records.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 6. Recent Violations & Safety Alerts Section ───────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '20px' }}>
        {/* Recent Violations */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <ShieldAlert size={18} color={PALETTE.accentRed} />
              Recent Violations
            </h3>
            <Link to="/audit" style={{ fontSize: '0.78rem', fontWeight: 600, color: PALETTE.forest, textDecoration: 'none' }}>
              Full Audit Log &rarr;
            </Link>
          </div>

          {recentViolations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px', color: '#94a3b8', fontSize: '0.86rem' }}>
              No violations matching current filter criteria.
            </div>
          ) : (
            <div className="table-container" style={{ maxHeight: '380px', overflowY: 'auto' }}>
              <table className="custom-table" style={{ fontSize: '0.82rem' }}>
                <thead>
                  <tr>
                    <th>Evidence</th>
                    <th>Violation</th>
                    <th>Zone</th>
                    <th>Date / Time</th>
                    <th>Conf</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentViolations.slice(0, 7).map((v) => (
                    <tr key={v.id}>
                      <td>
                        <ViolationThumbnail path={v.snapshot_path} title={v.violation_type} />
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: PALETTE.darkText }}>{v.violation_type}</div>
                        <div style={{ fontSize: '0.70rem', color: '#64748b' }}>{v.inspection_code || v.source_filename}</div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#334155' }}>
                        {v.zone || 'Zone A'}
                      </td>
                      <td style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        {v.created_at ? v.created_at.slice(0, 16) : 'N/A'}
                      </td>
                      <td>
                        <span style={{ fontWeight: 700 }}>{intOrPercent(v.confidence)}</span>
                      </td>
                      <td>
                        <span className={`badge ${v.audit_status === 'Verified' ? 'badge-verified' : 'badge-high'}`}>
                          {v.audit_status || 'Detected'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Safety Alerts */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <h3 className="card-title">
              <BellRing size={18} color={PALETTE.accentPeach} />
              Recent Safety Alerts
            </h3>
            <Link to="/alerts" style={{ fontSize: '0.78rem', fontWeight: 600, color: PALETTE.forest, textDecoration: 'none' }}>
              View All Alerts &rarr;
            </Link>
          </div>

          {recentAlerts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px', color: '#94a3b8', fontSize: '0.86rem' }}>
              No active safety alerts matching filters.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '380px', overflowY: 'auto' }}>
              {recentAlerts.slice(0, 5).map((a) => (
                <div
                  key={a.id}
                  style={{
                    backgroundColor: a.is_read ? '#FAF9F6' : '#FFF7ED',
                    border: `1px solid ${a.is_read ? '#E2E8E4' : '#FDBA74'}`,
                    borderRadius: '10px',
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.84rem', color: PALETTE.darkText }}>
                        {a.alert_code || 'ALERT'}: {a.violation_type}
                      </span>
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        backgroundColor: a.severity === 'High' ? '#FEE2E2' : '#FEF3C7',
                        color: a.severity === 'High' ? '#B91C1C' : '#92400E',
                        padding: '1px 6px',
                        borderRadius: '6px'
                      }}>
                        {a.severity}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      {a.camera_id} • {a.zone} • {a.timestamp ? a.timestamp.slice(0, 16) : ''}
                    </div>
                  </div>

                  <Link
                    to="/alerts"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.74rem', padding: '4px 10px', whiteSpace: 'nowrap' }}
                  >
                    Details
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function intOrPercent(val) {
  if (val === null || val === undefined) return '0%';
  const n = parseFloat(val);
  if (isNaN(n)) return '0%';
  return n <= 1.0 ? `${Math.round(n * 100)}%` : `${Math.round(n)}%`;
}
