from sqlalchemy import Column, Integer, String, select
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.types import Date, Float
from dbconfig import dbsession
import datetime

class Base(DeclarativeBase):
    pass

class Orders(Base):
    __tablename__ = "orders"
    __table_args__ = {'extend_existing': True}
    order_id = Column(Integer, primary_key=True, index=True)
    order_date = Column(Date, nullable=False)
    total_amount = Column(Float, nullable=False)
    order_status = Column(String(50), nullable=False)
    customer_id = Column(Integer, nullable=False)


class OrderDetails(Base):
    __tablename__ = "order_details"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(String(100), nullable=False, index=True)
    external_order_id = Column(String(100), nullable=False, unique=True, index=True)
    order_date = Column(Date, nullable=False)
    order_status = Column(String(50), nullable=False)
    customer_id = Column(Integer, nullable=False)
    product_id = Column(String(100), nullable=False)
    product_name = Column(String(255), nullable=False)
    product_category = Column(String(100), nullable=False)
    unit_price = Column(Float, nullable=False)
    quantity = Column(Float, nullable=False)
    tax = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)
   
def insert_data(order_id: int, order_date: datetime.date, total_amount: float, order_status: str, customer_id: int):
    # Start a session
    # CREATE: Add a new order
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        new_order = Orders(order_id=order_id, order_date=order_date, total_amount=total_amount, order_status=order_status, customer_id=customer_id)
        session.add(new_order)
        session.commit()
        print(f"Created order: {new_order.order_id}")
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()

def update_data(order_id: int, order_date: datetime.date, total_amount: float, order_status: str, customer_id: int):
    # Start a session
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        # READ: Query the user
        stmt = select(Orders).where(Orders.order_id == order_id)
        order = session.execute(stmt).scalar_one_or_none()
        print(f"Found order: {order.total_amount if order else 'Not Found, Cannot Update'}")

        # UPDATE: Change user dept_id
        if order:
            order.total_amount = total_amount
            session.commit()
            print("total_amount updated successfully.")
        if order:
            order.order_status = order_status
            session.commit()
            print("order_status updated successfully.")
        if order:
            order.customer_id = customer_id
            session.commit()
            print("customer_id updated successfully.")
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def read_data(order_id: int):
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        stmt = select(Orders).where(Orders.order_id == order_id)
        order = session.execute(stmt).scalar_one_or_none()
        if not order:
            print(f"Found order: {order.total_amount if order else 'Not Found'}")
            return None
        return {
            "order_id": order.order_id,
            "order_date": order.order_date,
            "total_amount": order.total_amount,
            "order_status": order.order_status,
            "customer_id": order.customer_id,
        }
    finally:
        session.close()

def delete_data(order_id: int):
    # Start a session
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        # READ: Query the user
        stmt = select(Orders).where(Orders.order_id == order_id)
        order = session.execute(stmt).scalar_one_or_none()
        print(f"Found order: {order.total_amount if order else 'Not Found, Cannot Delete'}")
        # DELETE: Remove the order
        if order:
            session.delete(order)
            session.commit()
            print("order deleted successfully.")
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def upsert_data(order_id: int, order_date: datetime.date, total_amount: float, order_status: str, customer_id: int):
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        stmt = select(Orders).where(Orders.order_id == order_id)
        order = session.execute(stmt).scalar_one_or_none()
        if order:
            order.order_date = order_date
            order.total_amount = total_amount
            order.order_status = order_status
            order.customer_id = customer_id
        else:
            order = Orders(
                order_id=order_id,
                order_date=order_date,
                total_amount=total_amount,
                order_status=order_status,
                customer_id=customer_id,
            )
            session.add(order)
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def upsert_full_order(
    user_id: str,
    external_order_id: str,
    order_date: datetime.date,
    order_status: str,
    customer_id: int,
    product_id: str,
    product_name: str,
    product_category: str,
    unit_price: float,
    quantity: float,
    tax: float,
    total_amount: float,
):
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        stmt = select(OrderDetails).where(OrderDetails.external_order_id == external_order_id)
        order = session.execute(stmt).scalar_one_or_none()

        if order:
            order.user_id = user_id
            order.order_date = order_date
            order.order_status = order_status
            order.customer_id = customer_id
            order.product_id = product_id
            order.product_name = product_name
            order.product_category = product_category
            order.unit_price = unit_price
            order.quantity = quantity
            order.tax = tax
            order.total_amount = total_amount
        else:
            order = OrderDetails(
                user_id=user_id,
                external_order_id=external_order_id,
                order_date=order_date,
                order_status=order_status,
                customer_id=customer_id,
                product_id=product_id,
                product_name=product_name,
                product_category=product_category,
                unit_price=unit_price,
                quantity=quantity,
                tax=tax,
                total_amount=total_amount,
            )
            session.add(order)

        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def read_full_orders_by_user(user_id: str):
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        stmt = select(OrderDetails).where(OrderDetails.user_id == user_id)
        orders = session.execute(stmt).scalars().all()
        return [
            {
                "order_id": order.external_order_id,
                "status": order.order_status,
                "customer_id": order.customer_id,
                "product": {
                    "product_id": order.product_id,
                    "name": order.product_name,
                    "category": order.product_category,
                },
                "pricing": {
                    "unit_price": order.unit_price,
                    "quantity": order.quantity,
                    "tax": order.tax,
                },
                "total_amount": order.total_amount,
            }
            for order in orders
        ]
    finally:
        session.close()