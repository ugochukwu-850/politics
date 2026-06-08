from fastapi import FastAPI
from pydantic import BaseModel
from typing import List

from classifier import compute_generalist_score

app = FastAPI(title="AI Training Job Classifier", version="1.0.0")


class ClassifyRequest(BaseModel):
    name: str
    description: str
    tags: List[str] = []


@app.post("/classify")
def classify(request: ClassifyRequest):
    text = request.description + " " + " ".join(request.tags)
    result = compute_generalist_score(text=text, name=request.name)
    return result


@app.get("/health")
def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
