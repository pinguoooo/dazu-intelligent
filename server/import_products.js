const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'dazu.db');
const db = new sqlite3.Database(dbPath);

const runQuery = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
};

const getQuery = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

async function main() {
    try {
        console.log('Starting product and material import...');

        // 1. Clean existing products and materials (Optional, but user said "create these products" implying a fresh set)
        // We won't delete all materials, just update/add what's needed for these 8 products.

        // Material Updates/Creation
        const materials = [
            { name: '宣纸', price: 5, type: 'Raw', unit: '张', code: 'M001' },
            { name: '墨汁 (分摊)', price: 0.5, type: 'Auxiliary', unit: '份', code: 'M002' },
            { name: '青砂石 (高质)', price: 26.7, type: 'Raw', unit: '块', code: 'M003' },
            { name: '防滑底座', price: 3, type: 'Auxiliary', unit: '个', code: 'M004' },
            { name: '黄铜片', price: 10, type: 'Raw', unit: '片', code: 'M005' },
            { name: '防锈漆', price: 0.8, type: 'Auxiliary', unit: '份', code: 'M006' },
            { name: '特制红纸', price: 1, type: 'Raw', unit: '套', code: 'M007' },
            { name: '装裱卡纸', price: 2, type: 'Auxiliary', unit: '张', code: 'M008' },
            { name: '内页纸', price: 5, type: 'Raw', unit: '份', code: 'M009' },
            { name: 'PU封面', price: 8, type: 'Raw', unit: '个', code: 'M010' },
            { name: '烫金油墨', price: 1, type: 'Auxiliary', unit: '份', code: 'M011' },
            { name: '树脂 (分摊)', price: 3, type: 'Raw', unit: '份', code: 'M012' },
            { name: '包装纸盒 (精装)', price: 2, type: 'Auxiliary', unit: '个', code: 'M013' },
            { name: '3D建模/链费分摊', price: 0.8, type: 'Digital', unit: '份', code: 'M014' },
            { name: '明信片纸张', price: 1.5, type: 'Raw', unit: '张', code: 'M015' },
            { name: 'AR程序分摊', price: 0.2, type: 'Digital', unit: '份', code: 'M016' }
        ];

        for (const m of materials) {
            const existing = await getQuery("SELECT id FROM materials WHERE name = ?", [m.name]);
            if (existing) {
                await runQuery(`
                    UPDATE materials SET price = ?, unit = ?, type = ?, code = ? WHERE id = ?
                `, [m.price, m.unit, m.type, m.code, existing.id]);
            } else {
                await runQuery(`
                    INSERT INTO materials (name, price, type, unit, code, stock) 
                    VALUES (?, ?, ?, ?, ?, 1000)
                `, [m.name, m.price, m.type, m.unit, m.code]);
            }
        }

        // Product Creation
        const products = [
            {
                name: '千手观音拓片复刻（卷轴装）',
                category: '石刻复刻类',
                cost: 20.5,
                unit: '张',
                materials: [{ code: 'M001', qty: 1 }, { code: 'M002', qty: 1 }],
                labor_cost: 15
            },
            {
                name: '宝顶山卧佛石雕模型 (10cm)',
                category: '石刻复刻类',
                cost: 89.7,
                unit: '个',
                materials: [{ code: 'M003', qty: 1 }, { code: 'M004', qty: 1 }],
                labor_cost: 60
            },
            {
                name: '大足石雕书签 (含石刻纹)',
                category: '非遗手作类',
                cost: 15.8,
                unit: '个',
                materials: [{ code: 'M005', qty: 1 }, { code: 'M006', qty: 1 }],
                labor_cost: 5
            },
            {
                name: '大足剪纸丰顺窗花',
                category: '非遗手作类',
                cost: 28,
                unit: '套',
                materials: [{ code: 'M007', qty: 1 }, { code: 'M008', qty: 1 }],
                labor_cost: 25
            },
            {
                name: '石刻主题笔记本 (烫金封面)',
                category: '文化衍生类',
                cost: 14.5,
                unit: '本',
                materials: [{ code: 'M009', qty: 1 }, { code: 'M010', qty: 1 }, { code: 'M011', qty: 1 }],
                labor_cost: 0.5
            },
            {
                name: '大足石刻文创盲盒 (3款迷你)',
                category: '文化衍生类',
                cost: 12,
                unit: '盒',
                materials: [{ code: 'M012', qty: 3 }, { code: 'M013', qty: 1 }],
                labor_cost: 1
            },
            {
                name: '大足石刻3D数字藏品 (单款)',
                category: '数字文创类',
                cost: 0.8,
                unit: '份',
                materials: [{ code: 'M014', qty: 1 }],
                labor_cost: 0
            },
            {
                name: 'AR石刻导览明信片',
                category: '数字文创类',
                cost: 1.7,
                unit: '张',
                materials: [{ code: 'M015', qty: 1 }, { code: 'M016', qty: 1 }],
                labor_cost: 0
            }
        ];

        // Clear existing SPU/SKU to avoid duplicates if re-run
        await runQuery("DELETE FROM sku_materials");
        await runQuery("DELETE FROM product_sku");
        await runQuery("DELETE FROM product_spu");

        for (const p of products) {
            // Create SPU
            const spuResult = await runQuery(
                "INSERT INTO product_spu (name, category, status) VALUES (?, ?, 'Active')",
                [p.name, p.category]
            );
            const spuId = spuResult.lastID;

            // Create SKU (Price = Cost * 2)
            const price = Math.round(p.cost * 2 * 10) / 10;
            const skuResult = await runQuery(
                "INSERT INTO product_sku (spu_id, sku_name, cost, price, unit, status) VALUES (?, '标准款', ?, ?, ?, 'Listed')",
                [spuId, p.cost, price, p.unit]
            );
            const skuId = skuResult.lastID;

            // Link Materials (BOM)
            for (const mat of p.materials) {
                const materialRow = await getQuery("SELECT id FROM materials WHERE code = ?", [mat.code]);
                if (materialRow) {
                    await runQuery(
                        "INSERT INTO sku_materials (sku_id, material_id, quantity) VALUES (?, ?, ?)",
                        [skuId, materialRow.id, mat.qty]
                    );
                }
            }
        }

        console.log('Import successful! 8 Products created with 200% profit margin.');
    } catch (err) {
        console.error('Import failed:', err);
    } finally {
        db.close();
    }
}

main();
