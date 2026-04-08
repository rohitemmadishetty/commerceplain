from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine

class DBSession:
    _session = _engine = None
    def __new__(cls):
        if not cls._session and not cls._engine:
            DATABASE_URL = "postgresql://postgres:mysecretpassword@localhost:5432/test_db"
            cls._engine = create_engine(DATABASE_URL)
            cls._session = sessionmaker(bind=cls._engine)
        return cls._session, cls._engine
    
    def __init__(self):
        if getattr(self, "_singleton_init_done", False):
            return
        super().__init__()
        self._singleton_init_done = True

