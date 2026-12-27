from wsf_core.metrics import emit_metrics

NAMESPACE = "WSF/Notify"


def emit(**counts: int) -> None:
    emit_metrics(NAMESPACE, **counts)


def emit_latency(ms: int) -> None:
    """Elapsed time from first poller observation to SES acceptance."""
    emit_metrics(NAMESPACE, "Milliseconds", AlertEmailLatency=ms)
