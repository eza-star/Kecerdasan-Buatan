"""
Web Application & REST API
Sistem Rekomendasi Dosis Pupuk Padi Berbasis Fuzzy Inference System (Mamdani & Sugeno)
"""

import os
import flask # type: ignore
from fuzzy_engine.mamdani import MamdaniEngine
from fuzzy_engine.sugeno import SugenoEngine
from fuzzy_engine.variables import create_standard_variables
from fuzzy_engine.rules import build_expert_rules
from fuzzy_engine.evaluator import ModelEvaluator

app = flask.Flask(__name__)

# Inisialisasi engine
variables = create_standard_variables()
expert_rules = build_expert_rules()
mamdani_engine = MamdaniEngine(variables, expert_rules)
sugeno_engine = SugenoEngine(variables, expert_rules)
evaluator = ModelEvaluator()

@app.route("/")
def index():
    """Halaman Dashboard Utama - Kalkulator Rekomendasi Pupuk Interaktif."""
    return flask.render_template("index.html")

@app.route("/evaluation")
def evaluation():
    """Halaman Evaluasi Kinerja Model AI & Benchmark Agronomi."""
    return flask.render_template("evaluation.html")

@app.route("/about")
def about():
    """Halaman Dokumentasi Ilmiah & Keunikan Algoritma AI."""
    return flask.render_template("about.html")

# ==========================================================
# REST API ENDPOINTS
# ==========================================================

@app.route("/api/predict", methods=["POST"])
def api_predict():
    """
    Endpoint inferensi fuzzy untuk input parameter tanah.
    Menerima JSON:
    {
        "ph": 6.2,
        "moisture": 75.0,
        "n_level": 50.0,
        "p_level": 30.0,
        "k_level": 25.0,
        "method": "mamdani" | "sugeno",
        "land_area_ha": 1.0 (opsional)
    }
    """
    try:
        data = flask.request.get_json(force=True)
        inputs = {
            "ph": float(data.get("ph", 6.0)),
            "moisture": float(data.get("moisture", 70.0)),
            "n_level": float(data.get("n_level", 50.0)),
            "p_level": float(data.get("p_level", 25.0)),
            "k_level": float(data.get("k_level", 25.0))
        }
        method = data.get("method", "mamdani").lower()
        defuzz_method = "centroid"
        land_area_ha = float(data.get("land_area_ha", 1.0))

        if method == "sugeno":
            result = sugeno_engine.infer(inputs)
        else:
            result = mamdani_engine.infer(inputs, defuzz_method=defuzz_method)

        # Hitung kebutuhan pupuk total berdasarkan luas lahan (ha)
        total_for_area = {
            k: round(v * land_area_ha, 2) for k, v in result["outputs"].items()
        }
        result["total_for_area"] = total_for_area
        result["land_area_ha"] = land_area_ha

        # Hitung perkiraan estimasi biaya (harga subsidi / nonsubsidi acuan Kementan)
        # Harga acuan umum: Urea ~ Rp 2.250/kg, SP-36 ~ Rp 2.400/kg, KCl ~ Rp 6.000/kg, Dolomit ~ Rp 1.000/kg
        price_rates = {"urea": 2250, "sp36": 2400, "kcl": 6000, "dolomite": 1000}
        estimated_costs = {
            k: round(total_for_area[k] * price_rates.get(k, 0)) for k in total_for_area
        }
        estimated_costs["total_cost_rp"] = sum(estimated_costs.values())
        result["estimated_costs"] = estimated_costs

        return flask.jsonify({"status": "success", "data": result})

    except Exception as e:
        return flask.jsonify({"status": "error", "message": str(e)}), 400


@app.route("/api/variables", methods=["GET"])
def api_variables():
    """Mengambil definisi variabel dan titik kurva keanggotaan untuk charting."""
    data = {}
    for var_name, var_obj in variables.items():
        data[var_name] = var_obj.get_curve_data()
    return flask.jsonify({"status": "success", "variables": data})


@app.route("/api/rules", methods=["GET"])
def api_rules():
    """Mengambil seluruh daftar aturan inferensi pakar."""
    rules_data = [r.to_dict() for r in expert_rules]
    return flask.jsonify({"status": "success", "total_rules": len(rules_data), "rules": rules_data})


@app.route("/api/evaluate", methods=["GET", "POST"])
def api_evaluate():
    """Menjalankan evaluasi komprehensif terhadap dataset benchmark."""
    try:
        report = evaluator.evaluate_all()
        return flask.jsonify({"status": "success", "report": report})
    except Exception as e:
        return flask.jsonify({"status": "error", "message": str(e)}), 500


@app.route("/api/scenarios", methods=["GET"])
def api_scenarios():
    """Mengambil daftar skenario kasus nyata benchmark."""
    return flask.jsonify({"status": "success", "scenarios": evaluator.dataset})


if __name__ == "__main__":
    # Port default 5000
    app.run(host="0.0.0.0", port=5000, debug=True)
