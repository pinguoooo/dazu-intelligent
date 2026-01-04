/**
 * Smart Order Allocation Logic based on Image 2
 */
async function allocateOrder(db, orderData) {
    const { price, priority } = orderData;
    let targetLevel = '石初匠';

    if (price > 5000) {
        targetLevel = '石艺师';
    } else if (price >= 1000) {
        targetLevel = '巧石工';
    } else {
        targetLevel = '石初匠';
    }

    // Try to find an artisan in the target level who is not at max load
    let artisan = await db.get(
        'SELECT * FROM artisans WHERE level = ? AND current_load < max_load ORDER BY current_load ASC LIMIT 1',
        [targetLevel]
    );

    // Fallback logic from Image 2: 
    // "If Master (石艺师) is full, urgent/high-value orders can be dispatched to Skilled Artisan (巧石工)"
    if (!artisan && targetLevel === '石艺师' && (price > 5000 || priority === 'Urgent')) {
        artisan = await db.get(
            'SELECT * FROM artisans WHERE level = "巧石工" AND current_load < max_load ORDER BY current_load ASC LIMIT 1'
        );
    }

    // Secondary Fallback: Any available artisan if strictly necessary? 
    // (The prompt says "Assign to different levels", so we should try to stick to rules)
    if (!artisan) {
        // If still no artisan found, we might need to queue it or return error
        return null;
    }

    return artisan;
}

module.exports = { allocateOrder };
