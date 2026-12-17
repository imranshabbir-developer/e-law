from .models import AuditLog


def log_action(actor, action, model_name, object_id, firm=None, old_value=None, new_value=None):
    def _serialize(value):
        if value is None:
            return None
        if isinstance(value, dict):
            return {k: str(v) if not isinstance(v, (str, int, float, bool, type(None), list, dict)) else v for k, v in value.items()}
        return value

    return AuditLog.objects.create(
        actor=actor,
        firm=firm or getattr(actor, "firm", None),
        action=action,
        model_name=model_name,
        object_id=str(object_id),
        old_value=_serialize(old_value),
        new_value=_serialize(new_value),
    )
