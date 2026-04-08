from sqlalchemy import Column, Integer, String, select
from sqlalchemy.orm import DeclarativeBase
from dbconfig import dbsession

class Base(DeclarativeBase):
    pass

class User(Base):
    __tablename__ = "employee"
    
    emp_id = Column(Integer, primary_key=True, index=True)
    emp_name = Column(String(50), nullable=False)
    dept_id = Column(String(100), unique=True)

def insert_data(id: int, name: str, dept_id: int):
    # Start a session
    # CREATE: Add a new user
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        new_user = User(emp_id=id, emp_name=name, dept_id=str(dept_id))
        session.add(new_user)
        session.commit()
        print(f"Created user: {new_user.emp_name}")
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()

def update_data(name: str, dept_id: int):
    # Start a session
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        # READ: Query the user
        stmt = select(User).where(User.emp_name == name)
        user = session.execute(stmt).scalar_one_or_none()
        print(f"Found user: {user.dept_id if user else 'Not Found, Cannot Update'}")

        # UPDATE: Change user dept_id
        if user:
            user.dept_id = str(dept_id)
            session.commit()
            print("dept_id updated successfully.")
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def read_data(name: str):
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        stmt = select(User).where(User.emp_name == name)
        user = session.execute(stmt).scalar_one_or_none()
        if not user:
            print(f"Found user: {user.dept_id if user else 'Not Found'}")
            return None
        return {
            "emp_id": user.emp_id,
            "emp_name": user.emp_name,
            "dept_id": user.dept_id,
        }
    finally:
        session.close()

def delete_data(name: str):
    # Start a session
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        # READ: Query the user
        stmt = select(User).where(User.emp_name == name)
        user = session.execute(stmt).scalar_one_or_none()
        print(f"Found user: {user.dept_id if user else 'Not Found, Cannot Delete'}")
        # DELETE: Remove the user
        if user:
            session.delete(user)
            session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()