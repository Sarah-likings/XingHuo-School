"""全站只读状态（对账不平时置 True，写接口拦截）。

运行时状态与配置分离：多 worker 下各自独立，但比污染 Settings 对象更干净。
"""

_readonly = False


def is_readonly() -> bool:
    return _readonly


def set_readonly(value: bool) -> None:
    global _readonly
    _readonly = value
