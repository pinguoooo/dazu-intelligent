import React, { useState, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import { TrendingUp, Users, ShoppingBag, AlertTriangle, FileText, Calculator, ShieldCheck, RotateCw } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:3001/api';

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [forecast, setForecast] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setRefreshing(true);
        try {
            const [statsRes, forecastRes] = await Promise.all([
                axios.get(`${API_BASE}/stats`),
                axios.get(`${API_BASE}/finance/forecast`)
            ]);
            setStats(statsRes.data);
            setForecast(forecastRes.data);
            setLoading(false);
        } catch (err) {
            console.error('Error fetching dashboard data', err);
            setLoading(false);
        } finally {
            setTimeout(() => setRefreshing(false), 600); // Visual feedback
        }
    };

    const COLORS = ['#d4af37', '#2c3e50', '#3498db', '#e74c3c', '#9b59b6'];

    if (loading || !stats) return <div style={{ padding: '40px', textAlign: 'center' }}>正在同步工坊经营数据...</div>;

    // Transform categories for PieChart
    const categoryData = stats.categoryRevenue.map(item => ({
        name: item.category,
        value: item.revenue
    }));

    // Transform artisan load for BarChart
    const loadData = stats.artisanLoad.map(item => ({
        name: item.level,
        load: Math.round(item.avg_load * 100)
    }));

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem' }}>管理者全局看板</h1>
                    <p style={{ color: 'var(--text-muted)' }}>实时监控工坊运营动态与产能负荷</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                        className="btn-primary"
                        onClick={() => navigate('/reports')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 24px',
                            background: 'var(--primary)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '16px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            transition: 'all 0.3s',
                            boxShadow: '0 4px 12px rgba(212, 175, 55, 0.3)'
                        }}
                    >
                        <FileText size={18} /> 经营报表中心
                    </button>
                    <button
                        className="btn-primary"
                        onClick={fetchData}
                        disabled={refreshing}
                        style={{
                            background: 'white',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontWeight: '600',
                            borderRadius: '16px',
                            padding: '10px 24px',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                            cursor: refreshing ? 'not-allowed' : 'pointer'
                        }}
                    >
                        <RotateCw size={16} className={refreshing ? 'spin-animation' : ''} />
                        {refreshing ? '同步中...' : '刷新数据'}
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                <div
                    className="glass-card stat-card interactive-card"
                    onClick={() => navigate('/finance')}
                    style={{ cursor: 'pointer' }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>已结算销售额</span>
                        <TrendingUp size={20} color="#52c41a" />
                    </div>
                    <div className="stat-value">¥{stats.totalRevenue.toLocaleString()}</div>
                    <div style={{ fontSize: '0.8rem', color: '#52c41a' }}>本月目标完成率 82%</div>
                </div>

                <div
                    className="glass-card stat-card interactive-card"
                    onClick={() => navigate('/orders')}
                    style={{ cursor: 'pointer' }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>待调度订单</span>
                        <ShoppingBag size={20} color="var(--primary)" />
                    </div>
                    <div className="stat-value">{stats.totalOrders}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>实时接入多端平台数据</div>
                </div>

                <div
                    className="glass-card stat-card interactive-card"
                    onClick={() => navigate('/artisans')}
                    style={{ cursor: 'pointer' }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>大师级工匠负载</span>
                        <Users size={20} color="var(--accent)" />
                    </div>
                    <div className="stat-value">
                        {Math.round((stats.artisanLoad.find(l => l.level === '石艺师')?.avg_load || 0) * 100)}%
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#faad14' }}>整体产能压力: {stats.artisanLoad.find(l => l.level === '石艺师')?.avg_load > 0.8 ? '高负荷' : '适中'}</div>
                </div>

                <div
                    className="glass-card stat-card interactive-card"
                    onClick={() => navigate('/risks')}
                    style={{ borderLeft: stats.risks?.total > 0 ? '4px solid #ff4d4f' : '4px solid #52c41a', cursor: 'pointer' }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>风险预警</span>
                        <AlertTriangle size={20} color={stats.risks?.total > 0 ? "#ff4d4f" : "#52c41a"} />
                    </div>
                    <div className="stat-value">{stats.risks?.total || 0}</div>
                    <div style={{ fontSize: '0.8rem', color: stats.risks?.total > 0 ? '#ff4d4f' : '#52c41a' }}>
                        {stats.risks?.total > 0 ? (
                            <>
                                {stats.risks.lowStock > 0 && `库存告急: ${stats.risks.lowStock}项 `}
                                {stats.risks.overload > 0 && `产能过载: ${stats.risks.overload}人`}
                            </>
                        ) : '生产环境运行稳定'}
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="dashboard-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
                <div
                    className="glass-card interactive-card"
                    onClick={() => navigate('/artisans')}
                    style={{ cursor: 'pointer' }}
                >
                    <h3 style={{ marginBottom: '20px' }}>各等级工匠负荷监控</h3>
                    <div style={{ height: '300px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={loadData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                                <XAxis dataKey="name" />
                                <YAxis unit="%" />
                                <Tooltip />
                                <Bar dataKey="load" fill="var(--primary)" radius={[4, 4, 0, 0]} barSize={50}>
                                    {loadData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.load > 80 ? '#ff4d4f' : 'var(--primary)'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div
                    className="glass-card interactive-card"
                    onClick={() => navigate('/products')}
                    style={{ cursor: 'pointer' }}
                >
                    <h3 style={{ marginBottom: '20px' }}>产品类别收入占比 (¥)</h3>
                    <div style={{ height: '240px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div style={{ marginTop: '10px', fontSize: '0.8rem' }}>
                        {categoryData.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: COLORS[idx % COLORS.length] }}></span>
                                    {item.name}
                                </span>
                                <span style={{ fontWeight: '600' }}>¥{item.value.toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <style>{`
                .interactive-card {
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .interactive-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 10px 25px rgba(0,0,0,0.1);
                    border-color: var(--primary);
                    background: rgba(212, 175, 55, 0.02);
                }
            `}</style>

            {/* Finance & Prediction Row */}
            <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1.2fr' }}>
                <div className="glass-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                        <Calculator color="var(--primary)" />
                        <h3>智能销售与成本预测 (下月)</h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div style={{ background: 'rgba(212, 175, 55, 0.05)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(212, 175, 55, 0.1)' }}>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>预测销售收入</p>
                            <h4 style={{ fontSize: '1.4rem', color: 'var(--primary)' }}>¥{forecast?.predictedSalesRevenue?.toLocaleString() || '0'}</h4>
                            <div style={{ fontSize: '0.7rem', color: '#52c41a', marginTop: '4px' }}>↑ 推测增长 {forecast?.momGrowth || '0'}%</div>
                        </div>
                        <div style={{ background: 'rgba(0, 0, 0, 0.02)', padding: '15px', borderRadius: '12px' }}>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>预测物料支出</p>
                            <h4 style={{ fontSize: '1.4rem' }}>¥{forecast?.rawMaterialBudget?.toLocaleString() || '0'}</h4>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>核心物料状态: {forecast?.procurementList?.[0]?.status || '正常'}</div>
                        </div>
                    </div>
                    <button className="btn-primary" style={{ width: '100%', marginTop: '15px', fontSize: '0.85rem' }} onClick={() => navigate('/finance')}>
                        查看完整业财报表
                    </button>
                </div>

                <div
                    className="glass-card interactive-card"
                    onClick={() => navigate('/tax')}
                    style={{
                        background: 'linear-gradient(135deg, #1e293b, #0f172a)',
                        color: 'white',
                        border: 'none',
                        cursor: 'pointer'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                        <ShieldCheck color="var(--primary)" />
                        <h3 style={{ color: 'white' }}>数字化财税利利好政策</h3>
                    </div>
                    <div style={{ opacity: 0.9 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.9rem' }}>
                            <span>本季加计扣除申报额</span>
                            <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>¥{(forecast?.predictedSalesRevenue * 0.08)?.toLocaleString() || '12,500'}</span>
                        </div>
                        <p style={{ fontSize: '0.75rem', lineHeight: '1.6', color: '#94a3b8' }}>
                            根据您的“非遗”及“数字藏品”标签，系统已自动匹配“研发费用175%加计扣除”及“文化创意产业增值税抵扣”政策。
                        </p>
                        <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                                <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>建议抵扣人次</div>
                                <div style={{ fontWeight: 'bold' }}>12 位 (非遗标签)</div>
                            </div>
                            <div style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                                <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>有效抵扣凭证</div>
                                <div style={{ fontWeight: 'bold' }}>85% 已入库</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Notification Test Panel (Dev only but added for user requirement) */}
            <div className="glass-card" style={{ marginTop: '30px', border: '1px dashed var(--primary)', background: 'rgba(212, 175, 55, 0.02)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                    <AlertTriangle size={18} color="var(--primary)" />
                    <h3 style={{ fontSize: '1rem' }}>系统通知与业务预警功能测试</h3>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button className="btn-secondary" style={{ fontSize: '0.8rem' }} onClick={async () => {
                        await axios.post(`${API_BASE}/system/simulate-reports`, { type: 'Daily' });
                        // Automatic UI update via polling
                    }}>模拟：日报推送</button>
                    <button className="btn-secondary" style={{ fontSize: '0.8rem' }} onClick={async () => {
                        await axios.post(`${API_BASE}/system/simulate-reports`, { type: 'Weekly' });
                    }}>模拟：周报推送</button>
                    <button className="btn-secondary" style={{ fontSize: '0.8rem' }} onClick={async () => {
                        await axios.post(`${API_BASE}/system/simulate-reports`, { type: 'Monthly' });
                    }}>模拟：月报推送</button>
                </div>
                <p style={{ marginTop: '15px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {'提示：系统已自动集成：分配订单 → 工匠收到通知；工匠完工 → 管理员收到核对通知；物料库存 < 10 → 管理员收到预警。'}
                </p>
            </div>

            <style>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .spin-animation {
                    animation: spin 1s linear infinite;
                }
                .interactive-card {
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .interactive-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 12px 24px -10px rgba(0, 0, 0, 0.15);
                    background: rgba(255, 255, 255, 1);
                }
            `}</style>
        </div>
    );
};

export default AdminDashboard;
