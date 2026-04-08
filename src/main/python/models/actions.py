from pydantic import BaseModel

class Actions(BaseModel):
    create: str
    read: str = "placeholder data"
    update: str
    delete: str