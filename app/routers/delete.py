from fastapi import APIRouter, HTTPException

from app.deps import InfluxClientDep, SettingsDep
from app.models.jobs import (
    DeleteMeasurementExecuteRequest,
    DeleteMeasurementExecuteResponse,
    DeleteMeasurementPreviewRequest,
    DeleteMeasurementPreviewResponse,
    DeleteSelectedExecuteRequest,
    DeleteSelectedExecuteResponse,
    DeleteSelectedPreviewRequest,
    DeleteSelectedPreviewResponse,
)
from app.services import delete as delete_service

router = APIRouter(prefix="/api/delete", tags=["delete"])


@router.post("/points/preview", response_model=DeleteSelectedPreviewResponse)
def preview_selected(request: DeleteSelectedPreviewRequest) -> DeleteSelectedPreviewResponse:
    return delete_service.preview_delete_selected(request.points)


@router.post("/points/execute", response_model=DeleteSelectedExecuteResponse)
def execute_selected(
    request: DeleteSelectedExecuteRequest, client: InfluxClientDep, settings: SettingsDep
) -> DeleteSelectedExecuteResponse:
    try:
        return delete_service.execute_delete_selected(
            client, settings.influx_org, request.points, request.confirm_token
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/measurement/preview", response_model=DeleteMeasurementPreviewResponse)
def preview_measurement(request: DeleteMeasurementPreviewRequest) -> DeleteMeasurementPreviewResponse:
    return delete_service.preview_delete_measurement(request.bucket, request.measurement)


@router.post("/measurement/execute", response_model=DeleteMeasurementExecuteResponse)
def execute_measurement(
    request: DeleteMeasurementExecuteRequest, client: InfluxClientDep, settings: SettingsDep
) -> DeleteMeasurementExecuteResponse:
    try:
        return delete_service.execute_delete_measurement(
            client,
            settings.influx_org,
            request.bucket,
            request.measurement,
            request.confirm_token,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
