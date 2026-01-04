import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    AlertTriangle, ShieldAlert, ShoppingCart,
    Users, ArrowRight, Info, CheckCircle2, ChevronRight
} from 'lucide-react';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const RiskWarningsPage = () => {
    const [risks, setRisks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedRisk, setSelectedRisk] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchRisks();
    }, []);

    const fetchRisks = async () => {
        try {
            const res = await axios.get(`${API_BASE}/risks`);
            setRisks(res.data);
            setLoading(false);
        } catch (err) {
            console.error('Error fetching risks', err);
            setLoading(false);
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>深度扫描工坊运营风险中...</div>;

    const getSeverityStyle = (severity) => {
        switch (severity) {
            case 'CRITICAL': return { color: '#ff4d4f', bg: '#fff1f0', border: '#ffccc7' };
            default: return { color: '#faad14', bg: '#fffbe6', border: '#ffe58f' };
        }
    };

    return (
        <div className="animate-in">
            <div style={{ marginBottom: '30px' }}>
                <h1 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <ShieldAlert color="#ff4d4f" size={32} /> 运营风险监控中心
                </h1>
                <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
                    系统实时审计物料库存与生产链路，识别潜在瓶颈并提供智能化解决方案。
                </p>
            </div>

            <div style={{ display: 'grid', gap: '16px' }}>
                {risks.length === 0 ? (
                    <div className="glass-card" style={{ padding: '60px', textAlign: 'center' }}>
                        <CheckCircle2 size={48} color="#52c41a" style={{ marginBottom: '20px', opacity: 0.8 }} />
                        <h3 style={{ fontSize: '1.2rem', color: '#1e293b' }}>当前状态良好</h3>
                        <p style={{ color: 'var(--text-muted)', marginTop: '10px' }}>未检测到任何库存或产能层面的运营风险。</p>
                    </div>
                ) : (
                    risks.map(risk => {
                        const style = getSeverityStyle(risk.severity);
                        return (
                            <div
                                key={risk.id}
                                className="glass-card risk-item"
                                onClick={() => setSelectedRisk(risk)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '20px',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s',
                                    borderLeft: `5px solid ${style.color}`
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                    <div style={{
                                        width: '48px', height: '48px', borderRadius: '12px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        background: style.bg, color: style.color
                                    }}>
                                        {risk.type === 'MATERIAL' ? <ShoppingCart size={24} /> : <Users size={24} />}
                                    </div>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                                            <h4 style={{ margin: 0, fontSize: '1.05rem' }}>{risk.title}</h4>
                                            <span style={{
                                                fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px',
                                                background: style.bg, color: style.color, border: `1px solid ${style.border}`,
                                                fontWeight: 'bold'
                                            }}>
                                                {risk.severity === 'CRITICAL' ? '紧急关键' : '一般警告'}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>{risk.description}</p>
                                    </div>
                                </div>
                                <ChevronRight color="#cbd5e1" />
                            </div>
                        );
                    })
                )}
            </div>

            {/* Risk Detail & Solution Modal */}
            <Modal
                isOpen={!!selectedRisk}
                onClose={() => setSelectedRisk(null)}
                title="风险详情与决策建议"
                width="500px"
            >
                {selectedRisk && (
                    <div style={{ display: 'grid', gap: '20px' }}>
                        <div style={{
                            padding: '15px', borderRadius: '12px', background: '#f8fafc',
                            border: '1px solid #e2e8f0', display: 'flex', gap: '15px', alignItems: 'flex-start'
                        }}>
                            <Info color="var(--primary)" size={20} style={{ marginTop: '2px' }} />
                            <div>
                                <h4 style={{ margin: '0 0 8px 0' }}>情境分析</h4>
                                <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: '1.6', margin: 0 }}>
                                    {selectedRisk.description}
                                    {selectedRisk.type === 'MATERIAL' ?
                                        ' 建议立即补充库存以避免订单交付延期。' :
                                        ' 建议重新分配订单或利用“外部协作”调整生产资源。'}
                                </p>
                            </div>
                        </div>

                        <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <AlertTriangle size={18} color="#faad14" /> 智能化解决方案
                            </h4>
                            <div style={{
                                padding: '15px', borderRadius: '12px', border: '2px solid var(--primary)',
                                background: 'rgba(212, 175, 55, 0.03)', position: 'relative'
                            }}>
                                <p style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '5px' }}>
                                    {selectedRisk.type === 'MATERIAL' ? '一键补货策略' : '生产资源重组'}
                                </p>
                                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
                                    {selectedRisk.type === 'MATERIAL' ?
                                        '系统将引导您至财务控制中心，根据当前物料缺口批量发起智能采购指令。' :
                                        '系统将引导您至订单调度中心，建议将部分高优先级任务重指派至中低负载工匠。'}
                                </p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                            <button className="btn-secondary" onClick={() => setSelectedRisk(null)} style={{ flex: 1 }}>以后再说</button>
                            <button
                                className="btn-primary"
                                onClick={() => {
                                    navigate(selectedRisk.solution.path);
                                    setSelectedRisk(null);
                                }}
                                style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                            >
                                {selectedRisk.solution.text} <ArrowRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </Modal>

            <style>{`
                .risk-item:hover {
                    transform: translateX(5px);
                    background: rgba(212, 175, 55, 0.05);
                    box-shadow: 0 4px 12px rgba(0,0,0,0.05);
                }
            `}</style>
        </div>
    );
};

export default RiskWarningsPage;
