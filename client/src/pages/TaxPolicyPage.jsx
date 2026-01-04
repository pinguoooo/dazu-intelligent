import React, { useState, useEffect } from 'react';
import {
    ShieldCheck, Info, FileText, CheckCircle2,
    ArrowUpRight, Percent, Award, Landmark, Settings,
    MapPin, Building, Sparkles, Binary, Save, X, RotateCw
} from 'lucide-react';
import axios from 'axios';
import Modal from '../components/Modal';

const API_BASE = 'http://localhost:3001/api';

const TaxPolicyPage = () => {
    const [profile, setProfile] = useState(null);
    const [summary, setSummary] = useState(null);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isDeclareModalOpen, setIsDeclareModalOpen] = useState(false);
    const [declareStep, setDeclareStep] = useState(1); // 1: Review, 2: Syncing, 3: Success
    const [editForm, setEditForm] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchTaxData();
    }, []);

    const fetchTaxData = async () => {
        try {
            const res = await axios.get(`${API_BASE}/tax/summary`);
            setSummary(res.data);
            setProfile(res.data.profile);
            setEditForm(res.data.profile);
        } catch (err) {
            console.error('Error fetching tax data', err);
        }
    };

    const handleSaveProfile = async () => {
        setSaving(true);
        try {
            await axios.patch(`${API_BASE}/tax/profile`, editForm);
            await fetchTaxData();
            setIsSettingsOpen(false);
        } catch (err) {
            alert('保存失败: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDeclaration = async () => {
        setDeclareStep(2);
        try {
            // Simulate API delay for realism
            await new Promise(resolve => setTimeout(resolve, 2500));

            await axios.post(`${API_BASE}/tax/declare`, {
                period: '2026 第一季度',
                income_amount: summary.calculations.income,
                tax_saved: (summary.calculations.vatExemption || 0) + (summary.calculations.rdDeductionAmount || 0)
            });

            setDeclareStep(3);
        } catch (err) {
            alert('接口调用异常: ' + err.message);
            setDeclareStep(1);
        }
    };

    const taxPolicies = [
        {
            type: '增值税',
            scope: '景区门票 / 文化、交通等服务',
            rate: '免征 / 1% - 6%',
            policy: '对文物保护单位第一道门票收入免征增值税。小规模纳税人月销售额未超10万元（季度未超30万元）免征，目前执行阶段性1%征收率优惠。',
            status: profile?.taxpayer_type === 'SMALL_SCALE' ? '已匹配优惠' : '标准税率',
            color: '#3498db'
        },
        {
            type: '企业所得税',
            scope: '设在景区内符合条件的企业',
            rate: profile?.location_type === 'WESTERN' ? '15% (优)' : '20% - 25%',
            policy: '西部地区鼓励类产业企业减按15%征收。小型微利企业（年应纳税额<300万）通过所得额减免，实际税负可低至5%或10%。',
            status: profile?.location_type === 'WESTERN' ? '西部大开发已生效' : '一般地区',
            color: 'var(--primary)'
        },
        {
            type: '房产税',
            scope: '名胜古迹自用的房产 (办公、管理等)',
            rate: '免征',
            policy: '宗教寺庙、公园、名胜古迹自用的房产，免征房产税。',
            status: '合规自动化匹配',
            color: '#52c41a'
        },
        {
            type: '城镇土地使用税',
            scope: '名胜古迹自用的土地',
            rate: '免征',
            policy: '宗教寺庙、公园、名胜古迹自用的土地，免征城镇土地使用税。',
            status: '合规自动化匹配',
            color: '#9b59b6'
        },
        {
            type: '个人所得税 (工资薪金)',
            scope: '企业在职员工 (含工匠)',
            rate: '3% - 45% 七级超额累进',
            policy: '企业作为扣缴义务人，需按月为员工办理个人所得税预扣预缴。累计免税额5000元/月及专项附加扣除。',
            status: '由企业代扣代缴',
            color: '#f39c12'
        },
        {
            type: '附加税',
            scope: '随增值税、消费税附征',
            rate: '1% / 5% / 7%',
            policy: '市区7%，县镇5%，其他1%。目前对小型微利企业、小规模纳税人享受减征收优惠。',
            status: profile?.taxpayer_type === 'SMALL_SCALE' ? '减免生效中' : '全额征收',
            color: '#e74c3c'
        },
        {
            type: '数字文创专项优惠',
            scope: '数字藏品研发与技术服务',
            rate: '100% 进项抵扣',
            policy: '针对数字文化产品的研发费用，支持根据最新数字经济扶持政策，在增值税申报环节进行全额进项抵扣或专项加计。',
            status: '技术费抵扣生效',
            color: '#6366f1'
        }
    ];

    if (!summary) return <div style={{ padding: '40px', textAlign: 'center' }}>正在解析最新税政引擎...</div>;

    const { calculations } = summary;

    return (
        <div className="animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem' }}>税务相关政策及税率明细</h1>
                    <p style={{ color: 'var(--text-muted)' }}>大足石韵工坊定制：合规性自动化匹配与申报指引</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn-secondary" onClick={() => setIsSettingsOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Settings size={18} /> 企业特征配置
                    </button>
                    <button
                        className="btn-primary"
                        onClick={() => {
                            setDeclareStep(1);
                            setIsDeclareModalOpen(true);
                        }}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#2c3e50' }}
                    >
                        <Landmark size={18} /> 调取申报接口
                    </button>
                </div>
            </div>

            {/* Tax Benefit Summary Cards */}
            <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '30px' }}>
                <div className="glass-card" style={{
                    background: profile.location_type === 'WESTERN' ? 'linear-gradient(135deg, #1e293b, #0f172a)' : 'white',
                    color: profile.location_type === 'WESTERN' ? 'white' : 'inherit',
                    border: profile.location_type === 'WESTERN' ? 'none' : '1px solid #e2e8f0'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                        <Award color="var(--primary)" size={24} />
                        <h4 style={{ margin: 0, color: profile.location_type === 'WESTERN' ? 'white' : 'inherit' }}>西部大开发优惠</h4>
                    </div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                        {calculations.incomeTaxRate}% <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>的企业所得税率</span>
                    </div>
                    <p style={{ fontSize: '0.75rem', marginTop: '10px', opacity: 0.8 }}>
                        {profile.location_type === 'WESTERN' ? '✅ 已自动识别工坊地址为西部地区，并匹配鼓励类产业目录。' : '⚠️ 当前未识别为西部优惠地区，请在配置中核实地址信息。'}
                    </p>
                </div>

                <div className="glass-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                        <Percent color="var(--accent)" size={24} />
                        <h4 style={{ margin: 0 }}>加计扣除收益</h4>
                    </div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>
                        {calculations.rdDeductionAmount > 0 ? '175%' : '未激活'}
                    </div>
                    <p style={{ fontSize: '0.75rem', marginTop: '10px', color: 'var(--text-muted)' }}>
                        计算基数：¥{(calculations.laborCost + (calculations.totalDigitalTechFee || 0))?.toLocaleString()} (人工 + 数字研发)。
                        {calculations.rdDeductionAmount > 0 ?
                            ` 本季拟抵免税金：¥${calculations.rdDeductionAmount.toLocaleString()}。` :
                            ' 暂无研发/文化属性加成，建议核实企业特征配置。'}
                    </p>
                </div>

                <div className="glass-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                        <CheckCircle2 color="#52c41a" size={24} />
                        <h4 style={{ margin: 0 }}>纳税人普惠状态</h4>
                    </div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#52c41a' }}>
                        {calculations.vatExemption > 0 ? `已减免增值税：¥${calculations.vatExemption.toLocaleString()}` : '标准征收状态'}
                    </div>
                    <p style={{ fontSize: '0.75rem', marginTop: '10px', color: 'var(--text-muted)' }}>
                        {profile.taxpayer_type === 'SMALL_SCALE' ?
                            '当前身份：小规模纳税人 (月均销售额 < 10万享受免征)。' :
                            '当前身份：一般纳税人 (按 6%/13% 标准税率申报)。'}
                    </p>
                </div>
                <div className="glass-card" style={{ background: 'white', borderLeft: '4px solid #6366f1' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                        <Sparkles color="#6366f1" size={24} />
                        <h4 style={{ margin: 0 }}>数字文创税惠</h4>
                    </div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#6366f1' }}>
                        ¥{(calculations.digitalVatDeduction || 0).toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>可抵扣</span>
                    </div>
                    <p style={{ fontSize: '0.75rem', marginTop: '10px', color: 'var(--text-muted)' }}>
                        数字研发费 100% 抵减增值税。
                    </p>
                </div>
            </div>

            {/* Policy List Table */}
            <div className="glass-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <ShieldCheck color="var(--primary)" />
                    <h3 style={{ margin: 0 }}>各项税种适用依据及自动化匹配明细</h3>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid #eee' }}>
                                <th style={{ padding: '15px' }}>税种</th>
                                <th style={{ padding: '15px' }}>适用场景 / 纳税人</th>
                                <th style={{ padding: '15px' }}>实时匹配税率</th>
                                <th style={{ padding: '15px' }}>关键政策依据与说明</th>
                                <th style={{ padding: '15px' }}>状态</th>
                            </tr>
                        </thead>
                        <tbody>
                            {taxPolicies.map((p, idx) => (
                                <tr key={idx} style={{ borderBottom: '1px solid #f9f9f9' }}>
                                    <td style={{ padding: '15px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ width: '4px', height: '16px', borderRadius: '2px', background: p.color }}></span>
                                            <span style={{ fontWeight: 'bold' }}>{p.type}</span>
                                        </div>
                                    </td>
                                    <td style={{ padding: '15px', fontSize: '0.85rem' }}>{p.scope}</td>
                                    <td style={{ padding: '15px', color: 'var(--primary)', fontWeight: 'bold' }}>{p.rate}</td>
                                    <td style={{ padding: '15px', fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.5', maxWidth: '400px' }}>
                                        {p.policy}
                                    </td>
                                    <td style={{ padding: '15px' }}>
                                        <span className="tag" style={{
                                            background: p.status.includes('已匹配') || p.status.includes('生效') ? 'rgba(82, 196, 26, 0.1)' : 'rgba(0,0,0,0.05)',
                                            color: p.status.includes('已匹配') || p.status.includes('生效') ? '#52c41a' : '#666',
                                            fontSize: '0.7rem',
                                            whiteSpace: 'nowrap',
                                            display: 'inline-block'
                                        }}>{p.status}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Configuration Modal */}
            <Modal
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                title="企业画像与合规申报配置"
                width="600px"
            >
                {editForm && (
                    <div style={{ display: 'grid', gap: '24px' }}>
                        <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                                <Info size={18} color="var(--primary)" />
                                <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>为什么需要配置？</span>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0, lineHeight: '1.5' }}>
                                税务优惠政策依赖于企业的地理位置、所属行业以及纳税身份。
                                通过设置以下特征，系统将自动生成最适合大足石韵工坊的合规避税算法。
                            </p>
                        </div>

                        <div style={{ display: 'grid', gap: '20px' }}>
                            <div>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '10px' }}>
                                    <MapPin size={16} color="#64748b" /> 地理位置归属
                                </label>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    {['WESTERN', 'OTHER'].map(type => (
                                        <button
                                            key={type}
                                            onClick={() => setEditForm({ ...editForm, location_type: type })}
                                            style={{
                                                flex: 1, padding: '12px', borderRadius: '8px', border: editing_border(editForm.location_type === type),
                                                background: editForm.location_type === type ? 'rgba(212, 175, 55, 0.05)' : 'white',
                                                cursor: 'pointer', fontSize: '0.85rem'
                                            }}
                                        >
                                            {type === 'WESTERN' ? '中国西部地区' : '其它地区'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '10px' }}>
                                    <Building size={16} color="#64748b" /> 纳税人身份
                                </label>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    {['SMALL_SCALE', 'GENERAL'].map(type => (
                                        <button
                                            key={type}
                                            onClick={() => setEditForm({ ...editForm, taxpayer_type: type })}
                                            style={{
                                                flex: 1, padding: '12px', borderRadius: '8px', border: editing_border(editForm.taxpayer_type === type),
                                                background: editForm.taxpayer_type === type ? 'rgba(212, 175, 55, 0.05)' : 'white',
                                                cursor: 'pointer', fontSize: '0.85rem'
                                            }}
                                        >
                                            {type === 'SMALL_SCALE' ? '小规模纳税人' : '一般纳税人'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '10px' }}>
                                    <Building size={16} color="#64748b" /> 企业主体类型
                                </label>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    {[
                                        { id: 'LIMITED', label: '有限责任公司' },
                                        { id: 'INDIVIDUAL', label: '个体工商户' }
                                    ].map(type => (
                                        <button
                                            key={type.id}
                                            onClick={() => setEditForm({ ...editForm, company_type: type.id })}
                                            style={{
                                                flex: 1, padding: '12px', borderRadius: '8px', border: editing_border(editForm.company_type === type.id),
                                                background: editForm.company_type === type.id ? 'rgba(212, 175, 55, 0.05)' : 'white',
                                                cursor: 'pointer', fontSize: '0.85rem'
                                            }}
                                        >
                                            {type.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div style={{ borderTop: '1px solid #eee', paddingTop: '20px' }}>
                                <label style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '15px', display: 'block' }}>专项政策资格勾选 (Checklist)</label>
                                <div style={{ display: 'grid', gap: '12px' }}>
                                    <div
                                        onClick={() => setEditForm({ ...editForm, has_intangible_heritage: editForm.has_intangible_heritage ? 0 : 1 })}
                                        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', cursor: 'pointer' }}
                                    >
                                        <Sparkles size={18} color={editForm.has_intangible_heritage ? 'var(--primary)' : '#cbd5e1'} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>非物质文化遗产保护认证</div>
                                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>匹配文化事业建设费减免及研发加计扣除</div>
                                        </div>
                                        <div style={checkbox_style(editForm.has_intangible_heritage)}></div>
                                    </div>

                                    <div
                                        onClick={() => setEditForm({ ...editForm, is_hightech: editForm.is_hightech ? 0 : 1 })}
                                        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', cursor: 'pointer' }}
                                    >
                                        <Binary size={18} color={editForm.is_hightech ? 'var(--accent)' : '#cbd5e1'} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>高新技术 / 数字文创企业认证</div>
                                            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>激活研发费用 175% 加计扣除资格</div>
                                        </div>
                                        <div style={checkbox_style(editForm.is_hightech)}></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
                            <button className="btn-secondary" onClick={() => setIsSettingsOpen(false)} style={{ flex: 1 }}>取消</button>
                            <button
                                className="btn-primary"
                                disabled={saving}
                                onClick={handleSaveProfile}
                                style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                            >
                                {saving ? '保存中...' : <><Save size={18} /> 应用动态算法</>}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Declaration Interface Modal */}
            <Modal
                isOpen={isDeclareModalOpen}
                onClose={() => declareStep !== 2 && setIsDeclareModalOpen(false)}
                title="云端纳税申报数字化接口"
                width="550px"
            >
                {summary && profile && declareStep === 1 && (
                    <div style={{ display: 'grid', gap: '20px' }}>
                        <div style={{ background: '#f0f7ff', padding: '20px', borderRadius: '16px', border: '1px solid #bae7ff' }}>
                            <div style={{ fontSize: '0.85rem', color: '#0050b3', marginBottom: '15px', fontWeight: 'bold' }}>申报预审核汇总 (2026-Q1)</div>
                            <div style={{ display: 'grid', gap: '10px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                    <span style={{ color: '#595959' }}>纳税人名称</span>
                                    <span style={{ fontWeight: 'bold' }}>{profile.company_name}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                    <span style={{ color: '#595959' }}>本期应税收入</span>
                                    <span style={{ fontWeight: 'bold' }}>¥{summary.calculations.income.toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#52c41a' }}>
                                    <span>政策减免总额</span>
                                    <span style={{ fontWeight: 'bold' }}>+ ¥{((summary.calculations.vatExemption || 0) + (summary.calculations.rdDeductionAmount || 0)).toLocaleString()}</span>
                                </div>
                                <div style={{ borderTop: '1px dashed #adc6ff', marginTop: '10px', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem' }}>
                                    <span style={{ fontWeight: 'bold' }}>预计应补(退)税额</span>
                                    <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>¥0.00</span>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '12px', background: '#fffbe6', borderRadius: '8px', border: '1px solid #ffe58f' }}>
                            <Info size={16} color="#faad14" style={{ marginTop: '2px' }} />
                            <div>
                                <p style={{ fontSize: '0.75rem', color: '#856404', margin: 0, fontWeight: 'bold' }}>
                                    预留演示模组说明：
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#856404', margin: 0 }}>
                                    当前环境为数字化申报模拟沙箱。调取接口后，系统将模拟向电子税务局提交数据包的过程，并完成本地财务维度的逻辑闭环。
                                </p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button className="btn-secondary" onClick={() => setIsDeclareModalOpen(false)} style={{ flex: 1 }}>重新核对</button>
                            <button className="btn-primary" onClick={handleConfirmDeclaration} style={{ flex: 2, background: '#2c3e50' }}>
                                确认并调取申报接口
                            </button>
                        </div>
                    </div>
                )}

                {declareStep === 2 && (
                    <div style={{ padding: '40px 0', textAlign: 'center', display: 'grid', gap: '20px' }}>
                        <div className="spin-animation" style={{ display: 'flex', justifyContent: 'center' }}>
                            <RotateCw size={48} color="var(--primary)" />
                        </div>
                        <div>
                            <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>正在建立加密申报通道...</div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                                正在进行 CA 证书核验与数据包合规性扫描
                            </div>
                        </div>
                        <div style={{
                            marginTop: '10px',
                            padding: '8px 12px',
                            background: 'rgba(0,0,0,0.03)',
                            borderRadius: '6px',
                            display: 'inline-block',
                            margin: '0 auto'
                        }}>
                            <span style={{ fontSize: '0.7rem', color: '#94a3b8', letterSpacing: '1px' }}>
                                [ 预留演示模组 · 云端沙箱环境 ]
                            </span>
                        </div>
                    </div>
                )}

                {declareStep === 3 && (
                    <div style={{ padding: '20px 0', textAlign: 'center', display: 'grid', gap: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                            <div style={{ background: '#f6ffed', width: '80px', height: '80px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #52c41a' }}>
                                <CheckCircle2 size={40} color="#52c41a" />
                            </div>
                        </div>
                        <div>
                            <div style={{ fontWeight: 'bold', fontSize: '1.2rem', color: '#52c41a' }}>申报提交成功！</div>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '10px', lineHeight: '1.6' }}>
                                2026 第一季度申报已成功受理。<br />
                                申报流水号：TX-2026Q1-{Math.random().toString(36).substr(2, 9).toUpperCase()}<br />
                                您可以在“报表中心”下载完整的申报回执。
                            </p>
                        </div>
                        <button className="btn-primary" onClick={() => setIsDeclareModalOpen(false)} style={{ marginTop: '10px' }}>
                            完成并返回
                        </button>
                    </div>
                )}
            </Modal>
        </div >
    );
};

const editing_border = (active) => active ? '2px solid var(--primary)' : '1px solid #e2e8f0';
const checkbox_style = (active) => ({
    width: '20px', height: '20px', borderRadius: '4px',
    border: active ? 'none' : '2px solid #cbd5e1',
    background: active ? 'var(--primary)' : 'transparent',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    position: 'relative'
});

export default TaxPolicyPage;
