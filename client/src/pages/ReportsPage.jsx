import React, { useState, useEffect } from 'react';
import {
    FileText, Download, Calendar, Filter,
    BarChart3, CheckCircle2, Clock, AlertCircle,
    ArrowRight, ChevronRight, X
} from 'lucide-react';

const ReportsPage = () => {
    // Helper to calculate CSV size in bytes
    const calculateSize = (data) => {
        const csvContent = data.map(row =>
            row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(",")
        ).join("\n");
        // Add 3 bytes for BOM (\ufeff)
        const totalBytes = new TextEncoder().encode(csvContent).length + 3;

        if (totalBytes < 1024) return `${totalBytes} B`;
        return `${(totalBytes / 1024).toFixed(1)} KB`;
    };

    const [allReports] = useState([
        {
            id: 'R20260101', name: '2026年1月经营运营月报', type: 'Monthly', category: '财税月报', date: '2026-01-01', status: 'Ready',
            data: [
                ['项目', '明细说明', '统计数值'],
                ['本月销售总额', '全站文创/石刻产品累计', '¥158,400'],
                ['有效订单总量', '线上商城与线下工坊同步', '1,248 笔'],
                ['活跃工匠人数', '当月有排产记录的在职员工', '12 人'],
                ['原材料预警', '青砂石/宣纸库存触发阈值', '2 项次']
            ]
        },
        {
            id: 'R20260052', name: '2025年Q4全站毛利分析报表', type: 'Quarterly', category: '专项分析', date: '2025-12-31', status: 'Ready',
            data: [
                ['分析维度', '核心指标内容', '百分比/金额'],
                ['综合毛利率', '扣除直接材料与人工后的毛利', '32.5%'],
                ['销售净总额', '2025年第四季度全站累计', '¥482,000'],
                ['平台退货率', '数字藏品与实物非遗合并统计', '0.2%'],
                ['成本波动', '石材物流费用上升趋势', '+1.5%']
            ]
        },
        {
            id: 'W202512W4', name: '2025年12月第4周生产周报', type: 'Weekly', category: '生产周报', date: '2025-12-28', status: 'Ready',
            data: [
                ['阶段', '生产任务', '完成进度'],
                ['修坯', '大足千手观音石塑', '85%'],
                ['粗刻', '石刻小件文创系列', '100%'],
                ['抛光', '大师定制级作品', '40%']
            ]
        },
        {
            id: 'D20251231', name: '2025年12月31日经营日报', type: 'Daily', category: '经营日报', date: '2025-12-31', status: 'Ready',
            data: [
                ['时间段', '销售笔数', '流水金额'],
                ['08:00 - 12:00', '12', '¥12,400'],
                ['13:00 - 18:00', '25', '¥34,000'],
                ['19:00 - 22:00', '8', '¥8,500']
            ]
        },
        {
            id: 'D20251230', name: '2025年12月30日经营日报', type: 'Daily', category: '经营日报', date: '2025-12-30', status: 'Ready',
            data: [
                ['时间段', '销售笔数', '流水金额'],
                ['08:00 - 22:00', '42', '¥52,800']
            ]
        },
        {
            id: 'D20251229', name: '2025年12月29日经营日报', type: 'Daily', category: '经营日报', date: '2025-12-29', status: 'Ready',
            data: [
                ['时间段', '销售笔数', '流水金额'],
                ['08:00 - 22:00', '45', '¥56,200']
            ]
        },
    ]);

    const [selectedCategory, setSelectedCategory] = useState('全部报表');
    const [dateFilter, setDateFilter] = useState('');
    const [previewReport, setPreviewReport] = useState(null);
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Dynamic filtering logic
    const filteredReports = allReports.filter(report => {
        const matchCategory = selectedCategory === '全部报表' || report.category === selectedCategory;
        const matchDate = !dateFilter || report.date === dateFilter;
        return matchCategory && matchDate;
    });

    const getCsvString = (data) => {
        return data.map(row =>
            row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(",")
        ).join("\n");
    };

    const handleDownload = (report) => {
        const csvContent = getCsvString(report.data);
        const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${report.name}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
    };

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem' }}>经营深度报表中心</h1>
                    <p style={{ color: 'var(--text-muted)' }}>汇总工坊生产、销售、财务及工匠绩效的周期性报告</p>
                </div>
                <div style={{ display: 'flex', gap: '15px', position: 'relative' }}>
                    {dateFilter && (
                        <div onClick={() => setDateFilter('')} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: '#f5f5f5', padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', cursor: 'pointer', color: '#8c8c8c' }}>
                            <span>日期: {dateFilter}</span>
                            <X size={14} />
                        </div>
                    )}
                    <div
                        className="glass-card"
                        onClick={() => setShowDatePicker(!showDatePicker)}
                        style={{ padding: '8px 20px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', cursor: 'pointer', border: '1px solid #d9d9d9', background: 'white', borderRadius: '20px' }}
                    >
                        <Filter size={16} color="#d48806" />
                        <span style={{ color: '#595959' }}>筛选日期</span>
                    </div>

                    {showDatePicker && (
                        <div className="glass-card" style={{ position: 'absolute', top: '50px', right: 0, zIndex: 100, padding: '15px', width: '250px', background: 'white', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
                            <p style={{ fontSize: '0.8rem', marginBottom: '10px', fontWeight: 'bold' }}>选择指定日期</p>
                            <input
                                type="date"
                                style={{ width: '100%', padding: '8px', marginBottom: '10px', border: '1px solid #d9d9d9', borderRadius: '4px' }}
                                onChange={(e) => {
                                    setDateFilter(e.target.value);
                                    setShowDatePicker(false);
                                }}
                            />
                            <div style={{ fontSize: '0.7rem', color: '#bfbfbf' }}>* 仅显示该日期生成的报表</div>
                        </div>
                    )}
                </div>
            </div>

            <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 3fr', gap: '24px' }}>
                {/* Analytics Summary */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="glass-card" style={{ background: '#d48806', color: 'white', border: 'none', boxShadow: '0 8px 20px rgba(212, 136, 6, 0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                            <BarChart3 size={20} />
                            <h3 style={{ fontSize: '1.1rem', color: 'white' }}>报表汇总概览</h3>
                        </div>
                        <div style={{ display: 'grid', gap: '15px' }}>
                            <div style={{ padding: '15px', background: 'rgba(255,255,255,0.15)', borderRadius: '12px' }}>
                                <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>本月生成报表</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 'bold', marginTop: '5px' }}>12 <span style={{ fontSize: '0.9rem', fontWeight: 'normal' }}>份</span></div>
                            </div>
                            <div style={{ padding: '15px', background: 'rgba(255,255,255,0.15)', borderRadius: '12px' }}>
                                <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>异常拦截次数</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 'bold', marginTop: '5px' }}>0 <span style={{ fontSize: '0.9rem', fontWeight: 'normal' }}>次</span></div>
                            </div>
                        </div>
                    </div>

                    <div className="glass-card" style={{ padding: '20px' }}>
                        <h4 style={{ marginBottom: '20px', fontSize: '0.95rem', fontWeight: 'bold' }}>报表分类</h4>
                        <div style={{ display: 'grid', gap: '4px' }}>
                            {[
                                { name: '全部报表' },
                                { name: '经营日报' },
                                { name: '生产周报' },
                                { name: '财税月报' },
                                { name: '专项分析' }
                            ].map((cat, i) => (
                                <div key={i}
                                    onClick={() => setSelectedCategory(cat.name)}
                                    style={{
                                        padding: '12px 15px', borderRadius: '10px', cursor: 'pointer',
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                        background: selectedCategory === cat.name ? 'rgba(212, 175, 55, 0.08)' : 'transparent',
                                        color: selectedCategory === cat.name ? '#d48806' : '#595959',
                                        transition: 'all 0.2s'
                                    }} className="category-item"
                                >
                                    <span style={{ fontSize: '0.9rem', fontWeight: selectedCategory === cat.name ? 'bold' : 'normal' }}>{cat.name}</span>
                                    <ChevronRight size={14} opacity={selectedCategory === cat.name ? 1 : 0.4} />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Report List */}
                <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                    <div style={{ padding: '24px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{selectedCategory}</h3>
                            <span style={{ fontSize: '0.85rem', color: '#bfbfbf' }}>共 {filteredReports.length} 份</span>
                        </div>
                        {selectedCategory !== '全部报表' && (
                            <button onClick={() => setSelectedCategory('全部报表')} style={{ border: 'none', background: 'transparent', color: '#d48806', cursor: 'pointer', fontSize: '0.8rem' }}>
                                重置分类
                            </button>
                        )}
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        {filteredReports.length > 0 ? (
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#fafafa', color: '#8c8c8c', fontSize: '0.85rem', textAlign: 'left' }}>
                                    <tr>
                                        <th style={{ padding: '16px 24px' }}>报表名称</th>
                                        <th style={{ padding: '16px 24px' }}>周期类型</th>
                                        <th style={{ padding: '16px 24px' }}>生成日期</th>
                                        <th style={{ padding: '16px 24px' }}>文件大小</th>
                                        <th style={{ padding: '16px 24px', textAlign: 'right' }}>操作</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredReports.map(report => (
                                        <tr key={report.id} style={{ borderBottom: '1px solid #f0f0f0' }} className="table-row-hover">
                                            <td style={{ padding: '20px 24px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                    <div style={{
                                                        width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        background: report.type === 'Monthly' ? '#e6f7ff' : report.type === 'Weekly' ? '#fff7e6' : '#f6ffed'
                                                    }}>
                                                        <FileText size={18} color={report.type === 'Monthly' ? '#1890ff' : report.type === 'Weekly' ? '#fa8c16' : '#52c41a'} />
                                                    </div>
                                                    <span style={{ fontWeight: '500', fontSize: '0.95rem', color: '#262626' }}>{report.name}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: '20px 24px' }}>
                                                <span className="tag" style={{
                                                    fontSize: '0.75rem',
                                                    background: report.type === 'Monthly' ? '#e6f7ff' : report.type === 'Weekly' ? '#fff7e6' : '#f6ffed',
                                                    color: report.type === 'Monthly' ? '#1890ff' : report.type === 'Weekly' ? '#fa8c16' : '#52c41a',
                                                    border: 'none',
                                                    padding: '4px 10px'
                                                }}>
                                                    {report.type === 'Monthly' ? '月度汇总' : report.type === 'Weekly' ? '周生产' : report.type === 'Daily' ? '日经营' : '分析报告'}
                                                </span>
                                            </td>
                                            <td style={{ padding: '20px 24px', color: '#595959', fontSize: '0.9rem' }}>{report.date}</td>
                                            <td style={{ padding: '20px 24px', color: '#8c8c8c', fontSize: '0.9rem' }}>
                                                {calculateSize(report.data)}
                                            </td>
                                            <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                                                <div style={{ display: 'flex', gap: '15px', justifyContent: 'flex-end' }}>
                                                    <button
                                                        onClick={() => setPreviewReport(report)}
                                                        style={{ border: 'none', background: 'transparent', color: '#d48806', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500' }}
                                                    >
                                                        预览
                                                    </button>
                                                    <button
                                                        onClick={() => handleDownload(report)}
                                                        style={{
                                                            border: 'none', background: 'transparent', color: '#d48806',
                                                            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                                                            fontWeight: 'bold', fontSize: '0.9rem'
                                                        }}
                                                    >
                                                        <Download size={16} /> 下载
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div style={{ padding: '100px', textAlign: 'center', color: '#bfbfbf' }}>
                                <FileText size={48} style={{ marginBottom: '20px', opacity: 0.2 }} />
                                <p>该条件下的报表清单为空</p>
                                <button
                                    onClick={() => { setSelectedCategory('全部报表'); setDateFilter(''); }}
                                    style={{ marginTop: '15px', border: '1px solid #d48806', background: 'white', color: '#d48806', padding: '8px 20px', borderRadius: '4px', cursor: 'pointer' }}
                                >
                                    重置所有筛选
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Preview Modal */}
            {previewReport && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="glass-card" style={{ width: '600px', background: 'white', padding: '0', overflow: 'hidden', borderRadius: '16px' }}>
                        <div style={{ padding: '20px 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fafafa' }}>
                            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>报表预览: {previewReport.name}</h3>
                            <button onClick={() => setPreviewReport(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '1.5rem', color: '#bfbfbf' }}><X /></button>
                        </div>
                        <div style={{ padding: '24px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #f0f0f0' }}>
                                <tbody>
                                    {previewReport.data.map((row, ridx) => (
                                        <tr key={ridx} style={{ background: ridx === 0 ? '#fafafa' : 'white' }}>
                                            {row.map((cell, cidx) => (
                                                <td key={cidx} style={{ padding: '12px 15px', border: '1px solid #f0f0f0', fontWeight: ridx === 0 ? 'bold' : 'normal', fontSize: '0.9rem', color: '#595959' }}>
                                                    {cell}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div style={{ padding: '15px 24px', borderTop: '1px solid #f0f0f0', textAlign: 'right', background: '#fafafa' }}>
                            <button
                                className="btn-primary"
                                onClick={() => handleDownload(previewReport)}
                                style={{ background: '#d48806', borderColor: '#d48806', padding: '10px 25px' }}
                            >
                                立即下载表格 (.csv)
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsPage;
