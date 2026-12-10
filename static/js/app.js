// AgroFuzzy AI - Main Application Script (app.js)
// Handles UI interactions, API calls, and Chart rendering

let defuzzChartInstance = null;

// ===========================
// SLIDER SYNCHRONIZATION
// ===========================
const sliders = [
    { range: 'ph_range', num: 'ph_num', badge: 'ph_status_badge', getLabel: getLabelPh },
    { range: 'moist_range', num: 'moist_num', badge: 'moist_status_badge', getLabel: getLabelMoisture },
    { range: 'n_range', num: 'n_num', badge: 'n_status_badge', getLabel: getLabelNPK },
    { range: 'p_range', num: 'p_num', badge: 'p_status_badge', getLabel: getLabelNPK },
    { range: 'k_range', num: 'k_num', badge: 'k_status_badge', getLabel: getLabelNPK }
];

sliders.forEach(({ range, num, badge, getLabel }) => {
    const r = document.getElementById(range);
    const n = document.getElementById(num);
    const b = document.getElementById(badge);
    if (!r || !n) return;

    r.addEventListener('input', () => {
        n.value = r.value;
        if (b && getLabel) updateBadge(b, getLabel(parseFloat(r.value)));
        debouncedCalculate();
    });
    n.addEventListener('input', () => {
        r.value = n.value;
        if (b && getLabel) updateBadge(b, getLabel(parseFloat(n.value)));
        debouncedCalculate();
    });
});

function getLabelPh(val) {
    if (val < 4.8) return ['Sangat Masam', 'bg-red-100 text-red-800'];
    if (val < 5.8) return ['Masam', 'bg-orange-100 text-orange-800'];
    if (val < 7.3) return ['Netral / Optimal', 'bg-emerald-100 text-emerald-800'];
    return ['Basa', 'bg-sky-100 text-sky-800'];
}

function getLabelMoisture(val) {
    if (val < 35) return ['Kering', 'bg-amber-100 text-amber-800'];
    if (val < 80) return ['Lembap / Ideal', 'bg-blue-100 text-blue-800'];
    return ['Basah / Jenuh', 'bg-cyan-100 text-cyan-800'];
}

function getLabelNPK(val) {
    if (val < 35) return ['Rendah', 'bg-red-100 text-red-800'];
    if (val < 65) return ['Sedang', 'bg-amber-100 text-amber-800'];
    return ['Tinggi', 'bg-green-100 text-green-800'];
}

function updateBadge(badgeEl, [label, cssClass]) {
    badgeEl.textContent = label;
    badgeEl.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full ' + cssClass;
}

// ==========================
// DEBOUNCE AUTO-CALCULATE
// ==========================
let debounceTimer = null;
function debouncedCalculate() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(calculateFertilizer, 450);
}

document.getElementById('fis_method').addEventListener('change', function() {
    calculateFertilizer();
});

// ==========================
// PRESET LOADER
// ==========================
const presets = {
    subur: { ph: 6.3, moisture: 75, n_level: 50, p_level: 30, k_level: 30, label: 'Sawah Irigasi Subur (Indramayu)' },
    masam: { ph: 4.2, moisture: 72, n_level: 18, p_level: 10, k_level: 10, label: 'Lahan Gambut Masam (Riau)' },
    kering: { ph: 6.5, moisture: 25, n_level: 20, p_level: 25, k_level: 30, label: 'Lahan Tadah Hujan Kering (NTB)' }
};

function loadScenarioPreset(key) {
    const p = presets[key];
    if (!p) return;
    document.getElementById('ph_range').value = p.ph;
    document.getElementById('ph_num').value = p.ph;
    document.getElementById('moist_range').value = p.moisture;
    document.getElementById('moist_num').value = p.moisture;
    document.getElementById('n_range').value = p.n_level;
    document.getElementById('n_num').value = p.n_level;
    document.getElementById('p_range').value = p.p_level;
    document.getElementById('p_num').value = p.p_level;
    document.getElementById('k_range').value = p.k_level;
    document.getElementById('k_num').value = p.k_level;
    // Update all badges
    updateBadge(document.getElementById('ph_status_badge'), getLabelPh(p.ph));
    updateBadge(document.getElementById('moist_status_badge'), getLabelMoisture(p.moisture));
    updateBadge(document.getElementById('n_status_badge'), getLabelNPK(p.n_level));
    updateBadge(document.getElementById('p_status_badge'), getLabelNPK(p.p_level));
    updateBadge(document.getElementById('k_status_badge'), getLabelNPK(p.k_level));
    calculateFertilizer();
}

// ==========================
// MAIN INFERENCING FUNCTION
// ==========================
async function calculateFertilizer() {
    const ph = parseFloat(document.getElementById('ph_num').value);
    const moisture = parseFloat(document.getElementById('moist_num').value);
    const n_level = parseFloat(document.getElementById('n_num').value);
    const p_level = parseFloat(document.getElementById('p_num').value);
    const k_level = parseFloat(document.getElementById('k_num').value);
    const method = document.getElementById('fis_method').value;
    const land_area_ha = parseFloat(document.getElementById('land_area').value) || 1.0;

    const payload = {
        ph, moisture, n_level, p_level, k_level,
        method, defuzz_method: 'centroid', land_area_ha
    };

    try {
        const resp = await fetch('/api/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const json = await resp.json();
        if (json.status === 'success') {
            renderResults(json.data, method);
        }
    } catch (err) {
        console.error('API Error:', err);
    }
}

// ==========================
// RENDER RESULTS
// ==========================
function renderResults(data, method) {
    const out = data.outputs;
    const total = data.total_for_area;
    const costs = data.estimated_costs || {};

    // Dosis per ha
    document.getElementById('urea_per_ha').textContent = out.urea.toFixed(1);
    document.getElementById('sp36_per_ha').textContent = out.sp36.toFixed(1);
    document.getElementById('kcl_per_ha').textContent = out.kcl.toFixed(1);
    document.getElementById('dolomite_per_ha').textContent = out.dolomite.toFixed(1);

    // Total untuk luas lahan
    document.getElementById('urea_total').textContent = total.urea.toFixed(1);
    document.getElementById('sp36_total').textContent = total.sp36.toFixed(1);
    document.getElementById('kcl_total').textContent = total.kcl.toFixed(1);
    document.getElementById('dolomite_total').textContent = total.dolomite.toFixed(1);

    // Cost
    document.getElementById('total_cost_rp').textContent = 'Rp ' + (costs.total_cost_rp || 0).toLocaleString('id-ID');

    // Latency
    document.getElementById('latency_val').textContent = data.execution_time_ms.toFixed(2);

    // Engine badge
    document.getElementById('engine_badge_info').textContent = `Metode: ${data.method}`;

}

function renderFiredRules(rules) {
    const container = document.getElementById('fired_rules_container');
    const badge = document.getElementById('rules_count_badge');
    badge.textContent = rules.length + ' Aturan Aktif';

    if (!rules.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 italic text-center py-4">Tidak ada aturan yang terpicu pada nilai input saat ini.</p>';
        return;
    }

    container.innerHTML = rules.map(rule => {
        const alpha = (rule.alpha * 100).toFixed(1);
        const alphaBarW = Math.round(rule.alpha * 100);
        // Assign class based on alpha strength
        const colorClass = rule.alpha > 0.7 ? 'bg-emerald-50 border-emerald-200' : (rule.alpha > 0.35 ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200');
        const badgeColor = rule.alpha > 0.7 ? 'bg-emerald-500' : (rule.alpha > 0.35 ? 'bg-amber-500' : 'bg-slate-400');

        // Antecedents string
        const ants = Object.entries(rule.antecedents).map(([k, v]) => `${k.toUpperCase().replace('_', ' ')} = <strong>${v}</strong>`).join(' <span class="text-slate-400">AND</span> ');
        const cons = Object.entries(rule.consequents).map(([k, v]) => `${k.toUpperCase().replace('_', ' ')} → <strong>${v}</strong>`).join(' & ');

        return `
        <div class="p-3 rounded-xl border ${colorClass}">
            <div class="flex justify-between items-start gap-2 mb-1.5">
                <div class="text-xs font-mono text-slate-500">${rule.id}</div>
                <div class="flex items-center gap-1.5">
                    <div class="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div class="h-full ${badgeColor} rounded-full transition-all" style="width: ${alphaBarW}%"></div>
                    </div>
                    <span class="text-xs font-bold font-mono text-slate-700">α=${alpha}%</span>
                </div>
            </div>
            <div class="text-xs text-slate-700 mb-1">
                <span class="text-slate-500 font-medium mr-1">IF</span>${ants}<span class="text-slate-500 font-medium mx-1">THEN</span>${cons}
            </div>
            <p class="text-[11px] text-slate-500 leading-relaxed italic">${rule.explanation}</p>
        </div>
        `;
    }).join('');
}

// ==============================
// CHART: Mamdani Defuzz Surface
// ==============================
const CHART_COLORS = {
    urea: { border: 'rgb(245, 158, 11)', bg: 'rgba(245, 158, 11, 0.2)' },
    sp36: { border: 'rgb(139, 92, 246)', bg: 'rgba(139, 92, 246, 0.2)' },
    kcl: { border: 'rgb(13, 148, 136)', bg: 'rgba(13, 148, 136, 0.2)' },
    dolomite: { border: 'rgb(100, 116, 139)', bg: 'rgba(100, 116, 139, 0.15)' },
};

function renderDefuzzChart(curves, outputs) {
    const ctx = document.getElementById('defuzzChart').getContext('2d');
    if (defuzzChartInstance) defuzzChartInstance.destroy();

    const datasets = Object.keys(curves).map(varName => {
        const pts = curves[varName];
        const color = CHART_COLORS[varName] || { border: '#888', bg: 'rgba(136,136,136,0.1)' };
        const labels_map = { urea: 'Urea (kg/ha)', sp36: 'SP-36 (kg/ha)', kcl: 'KCl (kg/ha)', dolomite: 'Dolomit (kg/ha)' };
        return {
            label: labels_map[varName] || varName,
            data: pts.map(p => ({ x: p.x, y: p.y })),
            borderColor: color.border,
            backgroundColor: color.bg,
            borderWidth: 2.5,
            fill: true,
            tension: 0.3,
            pointRadius: 0,
        };
    });

    // Add centroid lines (vertical annotations as extra datasets)
    Object.keys(outputs).forEach(varName => {
        const val = outputs[varName];
        const color = CHART_COLORS[varName] || { border: '#333', bg: '#333' };
        datasets.push({
            label: `★ ${varName.toUpperCase()} = ${val.toFixed(1)}`,
            data: [{ x: val, y: 0 }, { x: val, y: 1 }],
            borderColor: color.border,
            borderWidth: 1.5,
            borderDash: [4, 4],
            backgroundColor: 'transparent',
            fill: false,
            tension: 0,
            pointRadius: 0,
        });
    });

    defuzzChartInstance = new Chart(ctx, {
        type: 'line',
        data: { datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'nearest', intersect: false },
            parsing: false,
            scales: {
                x: {
                    type: 'linear',
                    title: { display: true, text: 'Nilai Output (kg/ha)', color: '#6b7280' },
                    grid: { color: '#f1f5f9' },
                    ticks: { font: { size: 11, family: 'JetBrains Mono' } }
                },
                y: {
                    min: 0, max: 1,
                    title: { display: true, text: 'Derajat Keanggotaan µ(y)', color: '#6b7280' },
                    grid: { color: '#f1f5f9' },
                    ticks: { font: { size: 11, family: 'JetBrains Mono' } }
                }
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: { font: { size: 10, family: 'Plus Jakarta Sans' }, boxWidth: 14, padding: 10 }
                },
                tooltip: {
                    callbacks: {
                        label: function(ctx) {
                            return ` ${ctx.dataset.label}: µ=${ctx.parsed.y.toFixed(3)} @ x=${ctx.parsed.x.toFixed(1)}`;
                        }
                    }
                }
            }
        }
    });
}

function renderSugenoSingletonChart(singletons, outputs) {
    const ctx = document.getElementById('defuzzChart').getContext('2d');
    if (defuzzChartInstance) defuzzChartInstance.destroy();

    const labels = Object.keys(singletons);
    const datasets = labels.flatMap((varName, vi) => {
        const terms = singletons[varName];
        const color = Object.values(CHART_COLORS)[vi] || { border: '#888', bg: '#ccc' };
        return [{
            label: varName.toUpperCase() + ' Output: ' + (outputs[varName] || 0).toFixed(1) + ' kg/ha',
            data: [outputs[varName] || 0],
            backgroundColor: color.bg,
            borderColor: color.border,
            borderWidth: 2
        }];
    });

    defuzzChartInstance = new Chart(ctx, {
        type: 'bar',
        data: { labels: ['Dosis (kg/ha)'], datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, title: { display: true, text: 'kg / ha' }, grid: { color: '#f1f5f9' } }
            },
            plugins: {
                legend: { labels: { font: { size: 10 } } }
            }
        }
    });
}

// ==========================
// INITIAL LOAD
// ==========================
window.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-lucide]').forEach(el => {});
    // Initialize all badges
    updateBadge(document.getElementById('ph_status_badge'), getLabelPh(parseFloat(document.getElementById('ph_num').value)));
    updateBadge(document.getElementById('moist_status_badge'), getLabelMoisture(parseFloat(document.getElementById('moist_num').value)));
    updateBadge(document.getElementById('n_status_badge'), getLabelNPK(parseFloat(document.getElementById('n_num').value)));
    updateBadge(document.getElementById('p_status_badge'), getLabelNPK(parseFloat(document.getElementById('p_num').value)));
    updateBadge(document.getElementById('k_status_badge'), getLabelNPK(parseFloat(document.getElementById('k_num').value)));
    // Run initial inference
    calculateFertilizer();
});

// Land area input
document.getElementById('land_area').addEventListener('input', debouncedCalculate);
