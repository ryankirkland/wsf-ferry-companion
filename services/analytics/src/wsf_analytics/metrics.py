from wsf_core.metrics import emit_metrics

NAMESPACE = "WSF/Analytics"


def emit(**counts: int) -> None:
    emit_metrics(NAMESPACE, **counts)
