"""data/added_products.json (사이트 '제품 추가' 화면에서 저장한 필수 정보) → 빌드용 제품 데이터.

입력받지 않은 항목은 모두 비워 두어 화면에 '확인 필요'·'미확인'으로 표시한다. 추정값을 넣지 않는다.
필드와 검사 기준은 add.js의 AD_FIELDS와 같게 유지한다.
"""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

PATH = Path(__file__).resolve().parent.parent / "data" / "added_products.json"
REQUIRED = {"product": 100, "vendor": 100}
OPTIONAL = {"category": 30, "input_data": 100, "task": 1000, "source_url": 500, "disease": 200, "ledger_no": 40,
            "product_en": 100, "vendor_en": 100}
UNKNOWN = "확인 필요"
# 목록에서 뺀 제품의 조사 자료가 data/에 남아 있는 ID. 새 제품에 쓰면 남의 근거가 붙으므로 막는다 (add.js AD_RESERVED와 같게)
RESERVED = re.compile(r"714|90\d\d")
PENDING, DONE = "조사 전", "조사 완료"


AUTO_ID = {"fda": r"(K|DEN|BK)\d{6}", "papers": r"\d{1,9}", "trials": r"NCT\d{8}"}
HIDDEN = PATH.with_name("hidden_products.json")


def check_auto(pid, auto):
    """자동 수집 자료의 형식 검사 (저장 형식은 auto.js의 auPack)."""
    def text(value, limit):
        if value is not None and (not isinstance(value, str) or len(value) > limit):
            raise ValueError(f"추가 제품 {pid}: 자동 수집 값의 형식이 잘못됨")
    if not isinstance(auto, dict) or not re.fullmatch(r"\d{4}-\d\d-\d\d", str(auto.get("at") or "")):
        raise ValueError(f"추가 제품 {pid}: 자동 수집일 확인 필요")
    if set(auto) - {"at", "ledger", *AUTO_ID}:
        raise ValueError(f"추가 제품 {pid}: 자동 수집에 알 수 없는 항목이 있음")
    for kind, pattern in AUTO_ID.items():
        part = auto.get(kind)
        if not isinstance(part, dict) or part.get("state") not in ("ok", "failed", "skipped") or not isinstance(part.get("items"), list):
            raise ValueError(f"추가 제품 {pid}: 자동 수집 {kind} 형식이 잘못됨")
        for item in part["items"]:
            if not isinstance(item, dict) or not re.fullmatch(pattern, str(item.get("id"))) or not item.get("title"):
                raise ValueError(f"추가 제품 {pid}: 자동 수집 {kind} 식별번호 확인 필요")
            text(item["title"], 500)
            text(item.get("info"), 200)
    ledger = auto.get("ledger")
    if ledger is not None:
        if not isinstance(ledger, dict) or not ledger.get("no"):
            raise ValueError(f"추가 제품 {pid}: 식약처 대장 형식이 잘못됨")
        for value in ledger.values():
            text(value, 500)


def hidden_ids(existing_ids, path=HIDDEN):
    """사이트에서 내린 제품 ID. 자료는 지우지 않고 화면과 README 비교표에서만 뺀다."""
    entries = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(entries, list) or any(not isinstance(x, dict) or x.get("id") not in set(existing_ids) for x in entries):
        raise ValueError("hidden_products.json에 없는 제품 ID가 있음")
    return {x["id"] for x in entries}


def check(entry, categories):
    """잘못된 항목이면 이유를 담아 ValueError를 낸다."""
    if not isinstance(entry, dict):
        raise ValueError("추가 제품 항목의 형식이 잘못됨")
    pid = entry.get("id")
    if not isinstance(pid, str) or not re.fullmatch(r"[1-9][0-9]{0,5}", pid):
        raise ValueError(f"추가 제품 ID는 숫자 1~6자리 문자열이어야 함: {pid!r}")
    if RESERVED.fullmatch(pid):
        raise ValueError(f"추가 제품 ID {pid}: 이전 조사 자료가 남아 있어 사용할 수 없음")
    for key, limit in {**REQUIRED, **OPTIONAL}.items():
        value = entry.get(key)
        if value is None and key in OPTIONAL:
            continue
        if not isinstance(value, str) or not value.strip() or len(value) > limit:
            raise ValueError(f"추가 제품 {pid}: {key} 값이 없거나 {limit}자를 넘음")
    if entry.get("category") and entry["category"] not in categories:
        raise ValueError(f"추가 제품 {pid}: 등록되지 않은 분야 {entry['category']}")
    url = urlsplit(entry.get("source_url") or "https://none.invalid")
    if url.scheme not in ("http", "https") or not url.hostname:
        raise ValueError(f"추가 제품 {pid}: 출처는 http(s) 주소여야 함")
    if entry.get("status") not in (PENDING, DONE):
        raise ValueError(f"추가 제품 {pid}: status는 '{PENDING}' 또는 '{DONE}'")
    if not re.match(r"\d{4}-\d\d-\d\dT", str(entry.get("at") or "")):
        raise ValueError(f"추가 제품 {pid}: 입력 시각(at) 확인 필요")
    if entry.get("auto") is not None:
        check_auto(pid, entry["auto"])


def to_product(entry):
    return {
        "id": entry["id"], "product": entry["product"], "vendor": entry["vendor"], "category": entry.get("category") or UNKNOWN,
        "general": {"input_data": entry.get("input_data"), "body_part": None, "disease": entry.get("disease"), "task": entry.get("task")},
        "regulatory": {"kr_status": None, "mfds": None, "ce": None, "fda": None},
        "evidence": {"papers": None, "hair_url": None},
        "technical": {"input_format": None, "output": None, "output_format": None, "processing_time": None, "population": None},
        "market": {"on_market_since": None},
        "sources": [entry["source_url"]] if entry.get("source_url") else [],
        "added": {"status": entry["status"], "at": entry["at"], "ledger_no": entry.get("ledger_no"), "auto": entry.get("auto")},
    }


def load(existing_ids, categories, path=PATH):
    entries = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(entries, list):
        raise ValueError("added_products.json은 목록이어야 함")
    seen = set(existing_ids)
    for entry in entries:
        check(entry, categories)
        if entry["id"] in seen:
            raise ValueError(f"제품 ID 중복: {entry['id']}")
        seen.add(entry["id"])
    return [to_product(entry) for entry in entries]
