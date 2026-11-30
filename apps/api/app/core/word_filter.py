"""违规词与交易信息检测（内存词表，后续可换配置表/数据库）。"""

SENSITIVE_WORDS = ("代考", "代写", "刷单", "赌博")
TRANSACTION_WORDS = ("多少钱", "有偿", "接单", "代拿", "代买", "跑腿", "报酬")


def scan_sensitive(text: str) -> str | None:
    """命中违规词返回该词，否则 None。"""
    for word in SENSITIVE_WORDS:
        if word in text:
            return word
    return None


def has_transaction(text: str) -> bool:
    """检测是否含交易信息（生活帖应拒绝，引导发任务）。"""
    return any(word in text for word in TRANSACTION_WORDS)
