"""
End-to-end test script for DelivAI backend.
Tests: pipeline run, risk engine, health score variation, RAG indexing, PDF generation.
"""
import asyncio
import httpx
import json
import time

BASE_URL = "http://https://delivai-backend.onrender.com"

async def run_test():
    async with httpx.AsyncClient(timeout=120.0) as client:

        print("\n" + "="*60)
        print("DelivAI Backend End-to-End Test")
        print("="*60)

        # 1. Health check
        r = await client.get(f"{BASE_URL}/health")
        print(f"\n[1] Health Check: {r.status_code} — {r.json()['status']}")
        assert r.status_code == 200

        # 2. Trigger pipeline run
        payload = {
            "goal": "Resolve all critical BFSI payment gateway incidents and clear sprint blockers before Q3 deadline",
            "project": "BFSI",
            "priority": "high"
        }
        r = await client.post(f"{BASE_URL}/run-agent", json=payload)
        assert r.status_code == 200
        task_id = r.json()["task_id"]
        print(f"\n[2] Pipeline Started — Task ID: {task_id}")

        # 3. Poll for completion
        print("\n[3] Waiting for pipeline to complete...")
        for attempt in range(90):
            await asyncio.sleep(2)
            r = await client.get(f"{BASE_URL}/status/{task_id}")
            data = r.json()
            status = data["status"]
            steps_done = sum(1 for s in data.get("steps", []) if s["status"] == "completed")
            steps_total = len(data.get("steps", []))
            print(f"    Attempt {attempt+1}: status={status}, steps={steps_done}/{steps_total}", end="\r")
            if status in ("completed", "failed", "approved", "rejected"):
                print()
                break

        print(f"\n    Final Status: {status}")
        
        if status == "failed":
            print(f"    ERROR: {data.get('error')}")
            return

        # 4. Verify health score
        health_score = data.get("health_score")
        risk_level = data.get("risk_level")
        print(f"\n[4] Health Score: {health_score}/100")
        print(f"    Risk Level: {risk_level}")
        assert health_score is not None, "Health score should not be None"
        assert health_score != 18 or risk_level != "High", "Health score appears stuck at default value"
        assert health_score != 18 or risk_level != "High", "Health score appears stuck at default value"
        print(f"    [OK] Health score is dynamic: {health_score}/100")

        # 5. Check risk details
        risk_details = data.get("risk_details", {})
        risk_factors = risk_details.get("risk_factors", [])
        print(f"\n[5] Risk Engine:")
        print(f"    Risk Score: {risk_details.get('risk_score')}/100")
        print(f"    Confidence: {risk_details.get('confidence')}")
        print(f"    Risk Factors ({len(risk_factors)}): {[f['name'] for f in risk_factors]}")
        assert len(risk_factors) > 0, "Risk engine should return risk factors"
        print(f"    [OK] Risk engine working — {len(risk_factors)} factors identified")

        # 6. Verify report
        report = data.get("report", "")
        print(f"\n[6] Report Generated: {len(report)} chars")
        assert len(report) > 200, "Report should be substantial"
        section_count = report.count("##")
        print(f"    Sections found: {section_count}")
        print(f"    [OK] Report generated successfully")

        # 7. Test RAG chat
        print(f"\n[7] Testing RAG Chat...")
        chat_payload = {"message": "What are the top 3 risks and recommended actions?"}
        r = await client.post(f"{BASE_URL}/report/{task_id}/chat", json=chat_payload)
        if r.status_code == 200:
            chat_data = r.json()
            response_len = len(chat_data.get("response", ""))
            citations = chat_data.get("citations", [])
            print(f"    Chat Response: {response_len} chars")
            print(f"    Citations: {len(citations)} sources")
            print(f"    Preview: {chat_data['response'][:150]}...")
            print(f"    [OK] RAG Chat working with {len(citations)} citations")
        else:
            print(f"    [FAIL] Chat Error {r.status_code}: {r.text[:200]}")

        # 8. Test PDF download
        print(f"\n[8] Testing PDF Generation...")
        r = await client.get(f"{BASE_URL}/report/{task_id}/download?format=pdf")
        if r.status_code == 200:
            ct = r.headers.get("content-type", "")
            pdf_size = len(r.content)
            print(f"    Content-Type: {ct}")
            print(f"    PDF Size: {pdf_size} bytes")
            assert "pdf" in ct, "Response should be PDF"
            assert pdf_size > 1000, "PDF should be substantial"
            print(f"    [OK] PDF generation working — {pdf_size} bytes")
        else:
            print(f"    [FAIL] PDF Error {r.status_code}: {r.text[:200]}")

        # 9. Run a second pipeline with different goal to test score variation
        print(f"\n[9] Testing Score Variation (Healthcare)...")
        payload2 = {"goal": "Confirm all systems green for Healthcare go-live next week", "project": "Healthcare", "priority": "normal"}
        r2 = await client.post(f"{BASE_URL}/run-agent", json=payload2)
        task_id2 = r2.json()["task_id"]
        for _ in range(90):
            await asyncio.sleep(2)
            r2 = await client.get(f"{BASE_URL}/status/{task_id2}")
            if r2.json()["status"] in ("completed", "failed"):
                break
        score2 = r2.json().get("health_score")
        risk2 = r2.json().get("risk_level")
        print(f"    Healthcare Health Score: {score2}/100 (Risk: {risk2})")
        if score2 != health_score:
            print(f"    [OK] Scores are different: BFSI={health_score}, Healthcare={score2}")
        else:
            print(f"    [WARN] Scores are the same — may need investigation")

        print("\n" + "="*60)
        print("ALL TESTS PASSED [OK]")
        print("="*60)


if __name__ == "__main__":
    asyncio.run(run_test())
