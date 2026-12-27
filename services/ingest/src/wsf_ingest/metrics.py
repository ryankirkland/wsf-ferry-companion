from wsf_core.metrics import emit_metrics

NAMESPACE = "WSF/Ingest"


def emit(**counts: int) -> None:
    emit_metrics(NAMESPACE, **counts)
