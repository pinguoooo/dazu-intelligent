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

async function seed() {
    console.log('Starting data simulation with Chronological Order Sync...');

    try {
        // 1. Ensure Artisans exist
        const artisans = await new Promise((resolve) => {
            db.all("SELECT id FROM artisans", (err, rows) => resolve(rows));
        });
        const artisanIds = artisans.map(a => a.id);

        if (artisanIds.length === 0) {
            console.log('No artisans found, seeding default ones...');
            await runQuery("INSERT INTO artisans (name, level, hourly_rate, max_load) VALUES ('张师傅', '石艺师', 100, 5), ('李工', '巧石工', 50, 8), ('小王', '石初匠', 20, 10)");
            const newArtisans = await new Promise((resolve) => db.all("SELECT id FROM artisans", (err, rows) => resolve(rows)));
            artisanIds.push(...newArtisans.map(a => a.id));
        }

        const skus = await new Promise((resolve) => {
            db.all("SELECT id, price, cost FROM product_sku", (err, rows) => resolve(rows));
        });

        // 2. Clear existing orders
        console.log('Clearing old orders...');
        await runQuery("DELETE FROM orders");
        await runQuery("DELETE FROM sqlite_sequence WHERE name='orders'"); // Reset auto-increment

        const allOrders = [];

        const collectOrdersForMonth = (year, month, targetQuantity, targetRevenue) => {
            console.log(`Planning orders for ${year}-${month}...`);
            let currentQty = 0;
            let currentRev = 0;
            const daysInMonth = new Date(year, month, 0).getDate();

            while (currentRev < targetRevenue || currentQty < targetQuantity) {
                const sku = skus[Math.floor(Math.random() * skus.length)];
                const qty = Math.floor(Math.random() * 5) + 1;
                const day = Math.floor(Math.random() * daysInMonth) + 1;
                const hours = Math.floor(Math.random() * 12) + 8;
                const mins = Math.floor(Math.random() * 60);
                const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')} ${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`;

                const artisanId = artisanIds[Math.floor(Math.random() * artisanIds.length)];
                const platform = ['线上商城', '线下工坊', '抖音直播', '文创快闪'][Math.floor(Math.random() * 4)];

                allOrders.push({
                    sku_id: sku.id,
                    artisan_id: artisanId,
                    quantity: qty,
                    unit_price: sku.price,
                    total_price: sku.price * qty,
                    platform,
                    order_date: dateStr
                });

                currentQty += qty;
                currentRev += (sku.price * qty);
                if (currentQty > targetQuantity * 1.5) break;
            }
        };

        collectOrdersForMonth(2025, 10, 1000, 120000);
        collectOrdersForMonth(2025, 11, 1100, 135000);
        collectOrdersForMonth(2025, 12, 1248, 158400);

        // 3. Sort ALL orders by date
        console.log(`Sorting ${allOrders.length} orders chronologically...`);
        allOrders.sort((a, b) => new Date(a.order_date) - new Date(b.order_date));

        // 4. Batch Insert
        console.log('Inserting orders into database...');
        await runQuery("BEGIN TRANSACTION");
        for (const o of allOrders) {
            await runQuery(
                `INSERT INTO orders (sku_id, artisan_id, quantity, unit_price, total_price, platform, status, priority, order_date, finish_date) 
                 VALUES (?, ?, ?, ?, ?, ?, 'Completed', '普通', ?, ?)`,
                [o.sku_id, o.artisan_id, o.quantity, o.unit_price, o.total_price, o.platform, o.order_date, o.order_date]
            );
        }
        await runQuery("COMMIT");

        console.log('Seeding completed successfully! Sync confirmed.');
    } catch (err) {
        console.error('Seeding failed:', err);
        await runQuery("ROLLBACK");
    } finally {
        db.close();
    }
}

seed();
