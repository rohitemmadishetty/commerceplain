import uvicorn
from api import apifactory as fp
from models import user, actions
from dto import employee
import json
from pathlib import Path
import httpx

app = fp.CoreAPI.getAPIObject()

def load_mock_users() -> dict:
    MOCK_DATA_PATH = Path(__file__).resolve().parents[3] / "data" / "mock_mappings.json"
    if not MOCK_DATA_PATH.exists():
        return {}
    with MOCK_DATA_PATH.open("r", encoding="utf-8") as file_obj:
        content = json.load(file_obj)
    return content.get("github_users", {})

@app.get("/")
def api_home():
    return {"message": "Home!"}

@app.get("/hello")
def say_hello():
    return {"message": "Hello, welcome to FastAPI!"}

@app.get("/github/{userid}")
async def git_user(userid: str):
    if userid:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"https://api.github.com/users/{userid}")
            if response.status_code == 200:
                return response.json()
            else:
                return {"message": f"Failed to fetch user data for {userid}"}
    else:
        users = load_mock_users()
        return users.get(userid, {"message": f"No mock mapping found for {userid}"})

@app.post("/user/{id}")
async def user_info(user: user.User):
    return {"user_name": user.name, "user_email": user.email}

@app.post("/actions/{action_type}")
async def action_info(actions: actions.Actions, action_type: str):
    model_info = None
    data = None
    if action_type == 'user':
        model_info = await git_user("rohitemmadishetty")
        if "id" not in model_info or "name" not in model_info or "following" not in model_info:
            return {"error": "Mock mapping missing required keys: id, name, following"}
    
    if actions.create == 'Y':
        employee.insert_data(model_info['id'], model_info['name'], model_info['following'])
    if actions.read == 'Y':
        data = employee.read_data(model_info['name'])
    if actions.update == 'Y':
        employee.update_data(model_info['name'], 999)
        data = employee.read_data(model_info['name'])
    if actions.delete == 'Y':
        employee.delete_data(model_info['name'])
    return {"create_action": actions.create, "read_action": actions.read, 
            "update_action": actions.update, "delete_action": actions.delete, "data": data}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)