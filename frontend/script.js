const severityMap = [
    { keywords: ["502", "critical", "failure", "unhealthy"], color: "red" },
    { keywords: ["high CPU", "CPU usage", "memory leak"], color: "orange" },
    { keywords: ["restart", "slow response"], color: "blue" }
];

function highlightSeverity(text) {
    let highlighted = text;
    severityMap.forEach(item => {
        item.keywords.forEach(keyword => {
            const regex = new RegExp(`(${keyword})`, "gi");
            highlighted = highlighted.replace(regex, `<span style="color:${item.color}; font-weight:bold;">$1</span>`);
        });
    });
    return highlighted;
}

// Example architecture JSON
function loadExample() {
    document.getElementById("architecture").value = JSON.stringify({
        services: [
            { name: "web", type: "frontend" },
            { name: "app", type: "backend" },
            { name: "db", type: "database" }
        ]
    }, null, 2);
    document.getElementById("goal").value = "Add redundancy for high availability";
}

// Analyze Architecture
async function analyze() {
    const architecture = document.getElementById("architecture").value;
    const goal = document.getElementById("goal").value;
    const problem = document.getElementById("problems").value;

    document.getElementById("loading").style.display = "block";
    document.getElementById("result").innerHTML = "";
    document.getElementById("diagram").innerHTML = "";

    const response = await fetch("http://localhost:5000/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ architecture, goal, problem })
    });

    const data = await response.json();
    document.getElementById("loading").style.display = "none";

    // Check if AI returned structured JSON, otherwise fallback
    if (data.options) {
        renderStructuredAnalysis(data);
    } else {
        // Highlight plain text as fallback
        const formatted = highlightSeverity(data.analysis);
        document.getElementById("result").innerHTML = `${formatted}<br><br><strong>Estimated cost:</strong> $${data.estimated_cost_usd}`;
    }

    // Optionally render Mermaid diagram
    // renderDiagram(architecture, data.analysis);
}

function renderStructuredAnalysis(data) {
    const container = document.getElementById("result");
    container.innerHTML = ""; // clear previous

    // ----- Architecture Risks -----
    if (data.risks && data.risks.length > 0) {
        const risksEl = document.createElement("div");
        risksEl.style.border = "2px solid #e74c3c";
        risksEl.style.padding = "12px";
        risksEl.style.margin = "10px 0";
        risksEl.style.borderRadius = "8px";
        risksEl.style.backgroundColor = "#fdecea";

        risksEl.innerHTML = `<h3 style="color:#c0392b;">Architecture Risks:</h3>
        <ul>
        ${data.risks.map(r => `<li><strong>${r.risk}</strong>: ${r.impact}</li>`).join("")}
        </ul>`;
        container.appendChild(risksEl);
    }

    // ----- Improvement Options -----
    if (data.options && data.options.length > 0) {
        data.options.forEach(option => {
            const optEl = document.createElement("div");
            optEl.style.border = "2px solid #3498db";
            optEl.style.padding = "12px";
            optEl.style.margin = "10px 0";
            optEl.style.borderRadius = "8px";
            optEl.style.backgroundColor = "#ebf5fb";

            optEl.innerHTML = `
                <h4 style="color:#21618c;">${option.title}</h4>
                <p><strong>Description:</strong> ${option.description}</p>
                <p><strong>Problems Addressed:</strong> ${Array.isArray(option.problems_addressed) ? option.problems_addressed.join(", ") : option.problems_addressed}</p>
                <p><strong>Benefits:</strong> ${Array.isArray(option.benefits) ? option.benefits.join(", ") : option.benefits}</p>
                <p><strong>Trade-offs:</strong> ${Array.isArray(option.tradeoffs) ? option.tradeoffs.join(", ") : option.tradeoffs}</p>
            `;
            container.appendChild(optEl);
        });
    }

    // ----- Summary -----
    if (data.summary) {
        const summaryEl = document.createElement("div");
        summaryEl.style.border = "2px solid #2ecc71";
        summaryEl.style.padding = "12px";
        summaryEl.style.margin = "10px 0";
        summaryEl.style.borderRadius = "8px";
        summaryEl.style.backgroundColor = "#eafaf1";

        summaryEl.innerHTML = `<h3 style="color:#27ae60;">Summary:</h3><p>${data.summary}</p>`;
        container.appendChild(summaryEl);
    }

    // ----- Estimated cost -----
    if (data.estimated_cost_usd !== undefined) {
        const costEl = document.createElement("div");
        costEl.style.fontWeight = "bold";
        costEl.style.marginTop = "10px";
        costEl.innerHTML = `<p><strong>Estimated cost:</strong> $${data.estimated_cost_usd}</p>`;
        container.appendChild(costEl);
    }
}

// Render diagram using Mermaid
// function renderDiagram(architectureJson, recommendations) {
//     let arch;
//     try { arch = JSON.parse(architectureJson); }
//     catch { return; }

//     let mermaidText = "graph TD;\n";
//     arch.services.forEach(s => {
//         mermaidText += `${s.name}[${s.name} (${s.type})];\n`;
//     });

//     for (let i = 0; i < arch.services.length - 1; i++) {
//         mermaidText += `${arch.services[i].name} --> ${arch.services[i + 1].name};\n`;
//     }

//     if (recommendations.includes("Multi-AZ")) {
//         mermaidText += `db:::highlight;\n`;
//     }

//     mermaidText += `classDef highlight fill:#9f6,stroke:#333,stroke-width:2px;\n`;

//     window.mermaid.render('mermaidDiagram', mermaidText, (svgCode) => {
//         document.getElementById("diagram").innerHTML = svgCode;
//     });
// }

function generateMermaidDiagram(architecture) {

    let diagram = "graph TD\n";

    if (architecture.connections) {
        architecture.connections.forEach(conn => {
            diagram += `${conn.from.replace(/\s/g, "_")} --> ${conn.to.replace(/\s/g, "_")}\n`;
        });
    }

    return diagram;
}

async function renderDiagram(diagramCode) {

    const container = document.getElementById("diagramOutput");

    container.innerHTML = `<div class="mermaid">${diagramCode}</div>`;

    await window.mermaid.run({
        nodes: [container.querySelector(".mermaid")]
    });
}