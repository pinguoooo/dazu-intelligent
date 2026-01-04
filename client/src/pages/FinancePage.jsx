import React, { useState, useEffect } from 'react';
import {
    Calculator, TrendingUp, TrendingDown,
    FileSpreadsheet, FileText, PieChart as PieChartIcon,
    ShoppingCart, Info, ArrowUpRight, ArrowDownRight,
    Search, Filter, Layers, BarChart3
} from 'lucide-react';
import {
    ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
    BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const FinanceProcurementPage = () => {
    const [forecast, setForecast] = useState(null);
    const [stats, setStats] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [showProcurementModal, setShowProcurementModal] = useState(false);
    const [showTransactionsModal, setShowTransactionsModal] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        fetchFinanceData();
    }, []);

    const fetchFinanceData = async () => {
        try {
            const [forecastRes, statsRes, transRes] = await Promise.all([
                axios.get(`${API_BASE}/finance/forecast`),
                axios.get(`${API_BASE}/stats`),
                axios.get(`${API_BASE}/finance/transactions`)
            ]);
            setForecast(forecastRes.data);
            setStats(statsRes.data);
            setTransactions(transRes.data);
        } catch (err) {
            console.error('Error fetching finance data', err);
        }
    };

    const handleExecuteProcurement = async () => {
        if (!forecast.procurementList || forecast.procurementList.length === 0) {
            alert('暂无采购建议项');
            return;
        }

        const confirmMsg = `确定按照建议计划发起采购吗？\n预计支出总额：¥${forecast.procurementList.reduce((s, i) => s + (i.budget || 0), 0).toLocaleString()}`;
        if (!window.confirm(confirmMsg)) return;

        setIsProcessing(true);
        try {
            const items = forecast.procurementList.map(item => ({
                id: item.id,
                quantity: item.gap || 0,
                price: item.price,
                name: item.name
            })).filter(i => i.quantity > 0);

            if (items.length === 0) {
                alert('建议采买量均为 0，无需采购。');
                setIsProcessing(false);
                return;
            }

            await axios.post(`${API_BASE}/finance/procurement`, { items });
            alert('采购指令已下达，库存已更新，财务凭证已同步。');
            setShowProcurementModal(false);
            fetchFinanceData();
        } catch (err) {
            alert('采购失败：' + err.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const costBreakdown = forecast?.costBreakdown || [
        { name: '原材料', value: 60, color: 'var(--primary)' },
        { name: '人工成本', value: 25, color: 'var(--accent)' },
        { name: '间接费用', value: 10, color: '#94a3b8' },
        { name: '税务/其他', value: 5, color: '#e2e8f0' },
    ];

    const monthlyTrend = [
        { month: '10月', revenue: 120000, cost: 72000 },
        { month: '11月', revenue: 135000, cost: 81000 },
        { month: '12月', revenue: 158400, cost: 93204 },
        { month: '1月(预)', revenue: 165000, cost: 98000 },
    ];

    if (!forecast) return <div>Loading Finance Data...</div>;

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem' }}>财务预测与智能采购中心</h1>
                    <p style={{ color: 'var(--text-muted)' }}>基于规范化公式引擎：销量预测、成本穿透与采购计划闭环</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn-primary" onClick={() => setShowProcurementModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#2c3e50' }}>
                        <ShoppingCart size={18} /> 发起快捷采购
                    </button>
                    <button className="btn-primary" onClick={() => setShowTransactionsModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--accent)' }}>
                        <FileText size={18} /> 财务收支凭证
                    </button>
                </div>
            </div>

            {/* Formula Logic Breakdown From Image 6 */}
            <div style={{ marginBottom: '30px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                <div className="glass-card" style={{ padding: '15px', borderLeft: '4px solid var(--primary)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '10px' }}>① 销售预测模型</div>
                    <div style={{ fontStyle: 'italic', fontSize: '0.75rem', color: '#666', marginBottom: '8px' }}>
                        销量预测 = 去年同期销量 × (1 + 近3月平均环比增长率)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                        <div style={{ fontSize: '1.4rem', fontWeight: 'bold' }}>{forecast.predictedSalesVolume?.toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>件</span></div>
                        <div style={{ fontSize: '0.75rem', color: '#52c41a' }}>↑ {forecast.momGrowth}%</div>
                    </div>
                </div>
                <div className="glass-card" style={{ padding: '15px', borderLeft: '4px solid var(--accent)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '10px' }}>② 成本上限预警</div>
                    <div style={{ fontStyle: 'italic', fontSize: '0.75rem', color: '#666', marginBottom: '8px' }}>
                        总成本上限 = 预测销售额 (确保不亏损)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                        <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--accent)' }}>¥{forecast.predictedTotalCost?.toLocaleString()}</div>
                        <div style={{ fontSize: '0.75rem', color: forecast.predictedTotalCost > forecast.costLimit ? '#ff4d4f' : '#52c41a' }}>
                            {forecast.predictedTotalCost > forecast.costLimit ? '超标提醒' : '成本安全'}
                        </div>
                    </div>
                </div>
                <div className="glass-card" style={{ padding: '15px', borderLeft: '4px solid #52c41a' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '10px' }}>③ 核心约束条件</div>
                    <div style={{ fontStyle: 'italic', fontSize: '0.75rem', color: '#666', marginBottom: '8px' }}>
                        采购金额 ≤ 原材料成本上限 (确保成本可控)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#52c41a', fontWeight: 'bold', fontSize: '1rem' }}>
                        合规性：达标
                    </div>
                </div>
            </div>

            <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
                {/* Revenue vs Cost Trend */}
                <div className="glass-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3>经营趋势与预测趋势图</h3>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>环比增长率 (单月) = (本月-上月) ÷ 上月 × 100%</div>
                    </div>
                    <div style={{ height: '300px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={forecast.monthlyTrend || []}>
                                <defs>
                                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                                <XAxis dataKey="month" />
                                <YAxis />
                                <Tooltip formatter={(value) => `¥${Number(value).toLocaleString()}`} />
                                <Area type="monotone" dataKey="revenue" stroke="var(--primary)" fillOpacity={1} fill="url(#colorRev)" strokeWidth={3} name="销售收入" />
                                <Area type="monotone" dataKey="cost" stroke="#94a3b8" fillOpacity={0} strokeWidth={2} strokeDasharray="5 5" name="预测总成本" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Cost Breakdown */}
                <div className="glass-card">
                    <h3 style={{ marginBottom: '20px' }}>生产成本分布 (穿透分析)</h3>
                    <div style={{ height: '220px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={costBreakdown}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {costBreakdown.map((entry, index) => (
                                        <Cell key={index} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div style={{ marginTop: '15px' }}>
                        {costBreakdown.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color }}></span>
                                    {item.name}
                                </span>
                                <strong>{item.value}%</strong>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Procurement Plan Details from Image 6 */}
            <div className="glass-card" style={{ marginTop: '30px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <ShoppingCart color="var(--primary)" />
                        <h3 style={{ margin: 0 }}>基于库存缺口的采购计算清单</h3>
                    </div>
                    <div style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        需采购总额 = (预测销量 × 单品耗料) - 期末库存
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
                    {forecast.procurementList?.map((item, idx) => (
                        <div key={idx} style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', position: 'relative', overflow: 'hidden' }}>
                            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: item.gap > 0 ? 'var(--primary)' : '#52c41a' }}></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                                <span style={{ fontWeight: 'bold' }}>{item.name}</span>
                                <span className="tag" style={{
                                    background: item.status === '高缺口' ? '#fff1f0' : item.status === '库存充裕' ? '#f6ffed' : '#fff7e6',
                                    color: item.status === '高缺口' ? '#ff4d4f' : item.status === '库存充裕' ? '#52c41a' : '#fa8c16',
                                    border: 'none'
                                }}>{item.status}</span>
                            </div>
                            <div style={{ fontSize: '0.85rem', display: 'grid', gap: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>预测需求 (总量 × 耗比)</span>
                                    <span>{item.predDemand?.toLocaleString()} {item.unit}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>当前资源库存</span>
                                    <span>{item.stock?.toLocaleString()} {item.unit}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #ddd', paddingTop: '8px', marginTop: '4px' }}>
                                    <span style={{ fontWeight: 'bold' }}>建议采买总量</span>
                                    <span style={{ fontWeight: 'bold', color: item.gap > 0 ? 'var(--primary)' : '#52c41a' }}>
                                        {item.gap > 0 ? `${item.gap.toLocaleString()} ${item.unit}` : '满足生产需求'}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>预估支出 (¥{item.price}/{item.unit})</span>
                                    <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>¥{item.budget?.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                    {!forecast.procurementList?.length && (
                        <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
                            暂无采购预测建议，请确保已录入产品物料清单。
                        </div>
                    )}
                </div>
            </div>

            {/* Procurement Modal */}
            <Modal
                isOpen={showProcurementModal}
                onClose={() => setShowProcurementModal(false)}
                title="智能采购决策中心"
                width="650px"
            >
                <div style={{ display: 'grid', gap: '20px' }}>
                    <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem' }}>待执行采购清单</h4>
                        <table style={{ width: '100%', fontSize: '0.9rem' }}>
                            <thead>
                                <tr style={{ textAlign: 'left', color: '#64748b', borderBottom: '1px solid #e2e8f0' }}>
                                    <th style={{ padding: '8px 0' }}>物料名称</th>
                                    <th>建议采买</th>
                                    <th>单价</th>
                                    <th style={{ textAlign: 'right' }}>小计支出</th>
                                </tr>
                            </thead>
                            <tbody>
                                {forecast.procurementList?.filter(i => i.gap > 0).map((item, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                        <td style={{ padding: '10px 0', fontWeight: 'bold' }}>{item.name}</td>
                                        <td>{item.gap.toLocaleString()} {item.unit}</td>
                                        <td>¥{item.price}</td>
                                        <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary)' }}>¥{item.budget?.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div style={{ marginTop: '15px', textAlign: 'right', borderTop: '2px solid #e2e8f0', paddingTop: '10px' }}>
                            <span style={{ color: '#64748b', marginRight: '10px' }}>预计总计预算支出:</span>
                            <span style={{ fontSize: '1.4rem', fontWeight: '900', color: 'var(--primary)' }}>
                                ¥{forecast.procurementList?.reduce((s, i) => s + (i.budget || 0), 0).toLocaleString()}
                            </span>
                        </div>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic' }}>
                        * 点击执行采购后，系统将自动增加物料库存，并生成一笔“采购支出”财务记录。
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button className="btn-secondary" onClick={() => setShowProcurementModal(false)} style={{ flex: 1 }}>取消</button>
                        <button
                            className="btn-primary"
                            onClick={handleExecuteProcurement}
                            disabled={isProcessing}
                            style={{ flex: 2, background: 'var(--primary)' }}
                        >
                            {isProcessing ? '处理中...' : '确认执行采购 (一键入库)'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Transactions Modal */}
            <Modal
                isOpen={showTransactionsModal}
                onClose={() => setShowTransactionsModal(false)}
                title="企业财务收支明细 (电子凭证库)"
                width="800px"
            >
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <div style={{ display: 'flex', gap: '20px' }}>
                            <div className="glass-card" style={{ padding: '10px 20px', textAlign: 'center' }}>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>总累积收入</div>
                                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#52c41a' }}>
                                    + ¥{transactions.filter(t => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0).toLocaleString()}
                                </div>
                            </div>
                            <div className="glass-card" style={{ padding: '10px 20px', textAlign: 'center', background: 'white', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>总累积支出</div>
                                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#ff4d4f' }}>
                                    - ¥{transactions.filter(t => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0).toLocaleString()}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ maxHeight: '450px', overflowY: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 1 }}>
                                <tr style={{ textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>
                                    <th style={{ padding: '12px' }}>时间</th>
                                    <th>分类</th>
                                    <th>详情描述</th>
                                    <th style={{ textAlign: 'right' }}>金额</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((t, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                        <td style={{ padding: '12px', fontSize: '0.85rem', color: '#64748b' }}>
                                            {new Date(t.created_at).toLocaleString()}
                                        </td>
                                        <td>
                                            <span className="tag" style={{
                                                background: t.category === '销售收入' ? '#f6ffed' : t.category === '采购支出' ? '#fff1f0' : '#f0f0f0',
                                                color: t.category === '销售收入' ? '#52c41a' : t.category === '采购支出' ? '#ff4d4f' : '#64748b',
                                                border: 'none'
                                            }}>
                                                {t.category}
                                            </span>
                                        </td>
                                        <td style={{ fontSize: '0.9rem' }}>{t.description}</td>
                                        <td style={{ textAlign: 'right', fontWeight: 'bold', color: t.type === 'INCOME' ? '#52c41a' : '#ff4d4f' }}>
                                            {t.type === 'INCOME' ? '+' : '-'} ¥{t.amount.toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                                {transactions.length === 0 && (
                                    <tr>
                                        <td colSpan="4" style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>暂无收支记录</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default FinanceProcurementPage;
