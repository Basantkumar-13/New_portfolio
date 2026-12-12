from fastapi import APIRouter, Depends

from app.dependencies import get_email_service
from app.schemas.contact import ContactRequest, ContactResponse
from app.services.email_service import EmailService

router = APIRouter(prefix="/api", tags=["Contact"])


@router.post("/contact", response_model=ContactResponse)
async def submit_contact_message(
    payload: ContactRequest,
    service: EmailService = Depends(get_email_service),
) -> ContactResponse:
    return await service.send_contact_email(payload)
