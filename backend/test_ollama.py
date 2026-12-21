import ollama

prompt = """
Generate exactly one Python interview question.
Return only JSON with these fields:
question, topic, difficulty.
"""

response = ollama.chat(
    model="qwen3:4b",
    messages=[{"role": "user", "content": prompt}],
    think=False,
    format="json",
    options={
        "temperature": 0,
        "num_predict": 1200
    }
)

print("CONTENT:", repr(response["message"]["content"]))
print("THINKING:", repr(response["message"].get("thinking")))
print("DONE REASON:", response.get("done_reason"))

