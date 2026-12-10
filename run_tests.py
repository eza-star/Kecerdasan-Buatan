# AgroFuzzy AI - Script Pengujian Aplikasi
# Menjalankan unit test, integrasi test, dan demonstrasi inference
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

def run_tests():
    print("=" * 60)
    print("AgroFuzzy FIS - Test Suite")
    print("=" * 60)
    result = subprocess.run(
        [sys.executable, "-m", "unittest", "tests/test_fis.py", "-v"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace"
    )
    print(result.stdout)
    if result.returncode != 0:
        print("ERRORS:", result.stderr)
    return result.returncode

def run_evaluation():
    print("\n" + "=" * 60)
    print("Menjalankan Evaluasi Komprehensif Model AI...")
    print("=" * 60)
    from fuzzy_engine.evaluator import ModelEvaluator
    evaluator = ModelEvaluator()
    report = evaluator.evaluate_all()
    
    print(f"\nTotal Skenario Evaluasi : {report['total_scenarios']}")
    print(f"\n--- Mamdani Centroid FIS ---")
    print(f"  Overall MAE        : {report['mamdani']['overall_mae']:.2f} kg/ha")
    print(f"  Overall RMSE       : {report['mamdani']['overall_rmse']:.2f} kg/ha")
    print(f"  Overall MAPE       : {report['mamdani']['overall_mape']:.2f}%")
    print(f"  Global Correlation : {report['mamdani']['global_correlation']:.4f}")
    print(f"  Latency (mean ms)  : {report['mamdani']['latency']['mean_ms']:.3f}")
    
    print(f"\n--- Sugeno Weighted-Average FIS ---")
    print(f"  Overall MAE        : {report['sugeno']['overall_mae']:.2f} kg/ha")
    print(f"  Overall RMSE       : {report['sugeno']['overall_rmse']:.2f} kg/ha")
    print(f"  Overall MAPE       : {report['sugeno']['overall_mape']:.2f}%")
    print(f"  Global Correlation : {report['sugeno']['global_correlation']:.4f}")
    print(f"  Latency (mean ms)  : {report['sugeno']['latency']['mean_ms']:.3f}")
    
    print("\n--- Metrik per Variabel (Mamdani) ---")
    for var, m in report['mamdani']['by_variable'].items():
        print(f"  {var:12s}: MAE={m['mae']:.1f}  RMSE={m['rmse']:.1f}  MAPE={m['mape']:.1f}%  r={m['pearson_r']:.4f}  Acc +/-15%={m['acc_within_15_pct']}%")

if __name__ == "__main__":
    rc = run_tests()
    run_evaluation()
    print(f"\n[OK] Semua pengujian selesai. Exit code: {rc}")
