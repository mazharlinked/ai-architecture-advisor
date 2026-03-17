from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json

app = Flask(__name__, static_folder="../frontend", static_url_path="/")
CORS(app)

USE_REAL_AI = True

# -------------------------------
# OpenAI Client Setup
# -------------------------------

try:
    from openai import OpenAI
    openai_available = True
except ImportError:
    openai_available = False

client = None
if USE_REAL_AI and openai_available:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise ValueError("OPENAI_API_KEY not set in environment variables")

    client = OpenAI(api_key=api_key)


# -------------------------------
# Simple cost estimator
# -------------------------------

def estimate_cost(tokens):
    return round(tokens / 1000 * 0.002, 6)


# -------------------------------
# Serve frontend
# -------------------------------

@app.route("/")
def index():
    return app.send_static_file("index.html")


# -------------------------------
# Architecture Analysis Endpoint
# -------------------------------

@app.route("/analyze", methods=["POST"])
def analyze():

    architecture_json = request.json.get("architecture", {})
    goal = request.json.get("goal", "")
    problem = request.json.get("problem", "")

    prompt = f"""
You are an expert cloud architecture AI assistant.

Analyze the following architecture JSON and provide recommendations
for:

• Resilience
• Performance
• Cost Optimization
• Security

IMPORTANT:
Carefully evaluate the architecture values.

If a capability already exists (for example replication, multi-AZ, caching, autoscaling),
DO NOT recommend enabling it again.

Focus only on missing or suboptimal aspects.

Architecture JSON:
{architecture_json}

Problems reported:
{problem if problem else "None reported"}

Goal:
{goal if goal else "General architecture review"}

Return ONLY valid JSON in the following format:

{{
  "risks":[
    {{"risk":"...", "impact":"..."}}
  ],
  "options":[
    {{
      "title":"...",
      "description":"...",
      "problems_addressed":["..."],
      "benefits":["..."],
      "tradeoffs":["..."]
    }}
  ],
  "summary":"..."
}}

Do not include markdown. Do not include explanations.
Return JSON only.
"""

    try:

        if USE_REAL_AI and openai_available and client:

            response = client.responses.create(
                model="gpt-4.1-mini",
                input=prompt
            )

            analysis_text = response.output_text.strip()

            # Parse AI JSON
            data = json.loads(analysis_text)

        else:
            data = mock_analysis()

    except Exception as e:
        print("AI parsing error:", e)
        data = mock_analysis()

    # Add estimated cost
    data["estimated_cost_usd"] = estimate_cost(1000)

    return jsonify(data)


# -------------------------------
# Mock fallback
# -------------------------------

def mock_analysis():

    return {
        "risks": [
            {
                "risk": "Single Availability Zone deployment",
                "impact": "Leads to downtime or degraded performance during AZ failure or maintenance."
            },
            {
                "risk": "No database replication",
                "impact": "Potential data unavailability and lack of failover reduces reliability and read performance."
            },
            {
                "risk": "No autoscaling",
                "impact": "Unable to handle traffic spikes efficiently, causing possible performance bottlenecks."
            },
            {
                "risk": "No caching layer",
                "impact": "Increased latency and backend load due to repetitive data fetching from databases."
            }
        ],
        "options": [
            {
                "title": "Enable Multi-AZ Deployment",
                "description": "Deploy services and databases across multiple availability zones to increase resilience.",
                "problems_addressed": [
                    "Single Availability Zone deployment"
                ],
                "benefits": [
                    "Improved availability",
                    "Better fault tolerance",
                    "Reduced downtime risk"
                ],
                "tradeoffs": [
                    "Higher infrastructure cost",
                    "Slightly more operational complexity"
                ]
            },
            {
                "title": "Implement Autoscaling",
                "description": "Configure autoscaling policies for backend services and API gateway.",
                "problems_addressed": [
                    "Traffic spikes",
                    "Performance bottlenecks"
                ],
                "benefits": [
                    "Better traffic handling",
                    "Improved resource efficiency",
                    "Better user experience"
                ],
                "tradeoffs": [
                    "Requires monitoring",
                    "Potential cost increase during peak load"
                ]
            },
            {
                "title": "Introduce Caching Layer",
                "description": "Add Redis or Memcached to reduce database load and improve latency.",
                "problems_addressed": [
                    "High latency",
                    "Database bottlenecks"
                ],
                "benefits": [
                    "Lower response latency",
                    "Reduced database load",
                    "Improved performance"
                ],
                "tradeoffs": [
                    "Cache invalidation complexity",
                    "Additional infrastructure"
                ]
            }
        ],
        "summary": "The architecture would benefit from improved resilience, scalability, and performance optimizations such as multi-AZ deployments, autoscaling, and caching to reduce latency and improve system reliability."
    }


# -------------------------------
# Run server
# -------------------------------

if __name__ == "__main__":
    app.run(port=5000, debug=True)