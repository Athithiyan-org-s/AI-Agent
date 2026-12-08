"""Privileged operator-only Gemini reconciliation. No model invocation."""
import argparse
import asyncio
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from uuid import UUID

async def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--receipt",required=True,type=Path)
    parser.add_argument("--independent-evidence",required=True,type=Path)
    parser.add_argument("--confirm-independent-zero-cost",required=True,action="store_true")
    args=parser.parse_args()
    with args.receipt.open("rb") as handle:
        raw=handle.read(8193)
    if len(raw)>8192:
        raise ValueError("Receipt too large")
    receipt=json.loads(raw)
    keys={"request_id","receipt_id","project_number","verified_at","input_tokens","output_tokens","total_tokens"}
    if not isinstance(receipt,dict) or set(receipt)!=keys:
        raise ValueError("Invalid receipt")
    request_id=UUID(receipt["request_id"])
    receipt_id=UUID(receipt["receipt_id"])
    project=receipt["project_number"]
    stamp=datetime.fromisoformat(receipt["verified_at"])
    if (not isinstance(project,str) or not project.isascii() or not project.isdigit()
            or not 6<=len(project)<=20 or stamp.utcoffset() is None
            or stamp>datetime.now(timezone.utc)):
        raise ValueError("Invalid receipt binding")
    i,o,t=(receipt[name] for name in ("input_tokens","output_tokens","total_tokens"))
    if any(type(n)is not int for n in (i,o,t)) or not (0<=i<=1000000 and 1<=o<=512 and i+o<=t<=1000000):
        raise ValueError("Invalid usage")
    digest=hashlib.sha256()
    size=0
    with args.independent_evidence.open("rb") as handle:
        while chunk:=handle.read(65536):
            size+=len(chunk)
            if size>16*1024*1024:
                raise ValueError("Evidence too large")
            digest.update(chunk)
    if not size:
        raise ValueError("Evidence is empty")
    import asyncpg
    # This DSN must belong to a separately provisioned reconciliation login.
    # The SQL function independently checks membership in its NOLOGIN role.
    conn=await asyncpg.connect(os.environ["AI_GEMINI_RECONCILIATION_DSN"],ssl="verify-full",
        timeout=10,command_timeout=15)
    try:
        result=await conn.fetchval("select private.reconcile_gemini_chat($1::uuid,$2::uuid,$3::text,$4::text,$5::timestamptz,$6::bigint,$7::bigint,$8::bigint)",
            request_id,receipt_id,project,digest.hexdigest(),stamp,i,o,t)
        if result not in {"SETTLED","ALREADY_SETTLED"}:
            raise RuntimeError("Receipt not confirmed")
        print(result)
    finally:
        await conn.close()

if __name__=="__main__":
    try:
        asyncio.run(main())
    except Exception:
        raise SystemExit("Reconciliation not confirmed. Review authoritative status before repeating.") from None
