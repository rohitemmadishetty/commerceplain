from fastapi import FastAPI

class CoreAPI:
    def __init__(self):
        self.msg = "CoreAPI Initialization..."

    def getAPIObject():
        return FastAPI()

class ModelAPI(CoreAPI):
    def __init__(self, *args, **kwargs):
        self.args = args
        self.kwargs = kwargs