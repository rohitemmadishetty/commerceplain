from pydantic import BaseModel

class User(BaseModel):
    id: int # required
    name: str # required
    email: str = "private@xyz.com"