"""Vector-style RAG using TF-IDF retrieval over indexed task document chunks."""

import json
import math
import re
from collections import Counter
from typing import Optional

from services.db import clear_chunks, get_chunks, save_chunks

TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower())


def _chunk_text(text: str, source: str, chunk_size: int = 480) -> list[dict]:
    if not text or not text.strip():
        return []
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    chunks: list[dict] = []
    buffer = ""
    for para in paragraphs:
        if len(buffer) + len(para) + 2 <= chunk_size:
            buffer = f"{buffer}\n\n{para}".strip() if buffer else para
        else:
            if buffer:
                chunks.append({"source": source, "content": buffer})
            if len(para) <= chunk_size:
                buffer = para
            else:
                for i in range(0, len(para), chunk_size):
                    chunks.append({"source": source, "content": para[i : i + chunk_size]})
                buffer = ""
    if buffer:
        chunks.append({"source": source, "content": buffer})
    return chunks


def _build_task_documents(task: dict) -> list[dict]:
    docs: list[dict] = []
    goal = task.get("goal") or ""
    if goal:
        docs.append({"source": "goal", "content": f"Project Goal: {goal}"})

    report = task.get("report") or ""
    docs.extend(_chunk_text(report, "report"))

    metrics = task.get("metrics") or {}
    if metrics:
        docs.append({"source": "metrics", "content": f"Delivery Metrics:\n{json.dumps(metrics, indent=2)}"})

    risk = task.get("risk_details") or {}
    if risk:
        docs.append({"source": "risk", "content": f"Risk Analysis:\n{json.dumps(risk, indent=2)}"})

    outputs = task.get("agent_outputs") or {}
    for agent, data in outputs.items():
        if isinstance(data, dict):
            docs.append({"source": f"agent:{agent}", "content": f"{agent.title()} Analysis:\n{json.dumps(data, indent=2)}"})
        elif data:
            docs.append({"source": f"agent:{agent}", "content": str(data)})

    return docs


def index_task(task_id: str, task: dict) -> int:
    """Chunk and index all task documents for retrieval."""
    documents = _build_task_documents(task)
    clear_chunks(task_id)
    rows = []
    for i, doc in enumerate(documents):
        rows.append({
            "chunk_id": f"{task_id}-{i}",
            "source": doc["source"],
            "content": doc["content"],
            "tokens": json.dumps(_tokenize(doc["content"])),
        })
    save_chunks(task_id, rows)
    return len(rows)


def _tfidf_scores(query_tokens: list[str], chunks: list[dict]) -> list[tuple[float, dict]]:
    if not chunks or not query_tokens:
        return []

    doc_tokens = [json.loads(c.get("tokens") or "[]") for c in chunks]
    n_docs = len(doc_tokens)
    df: Counter[str] = Counter()
    for tokens in doc_tokens:
        for t in set(tokens):
            df[t] += 1

    query_tf = Counter(query_tokens)
    scored: list[tuple[float, dict]] = []

    for chunk, tokens in zip(chunks, doc_tokens):
        if not tokens:
            continue
        tf = Counter(tokens)
        score = 0.0
        for term, q_count in query_tf.items():
            if term not in tf:
                continue
            idf = math.log((1 + n_docs) / (1 + df[term])) + 1
            score += (tf[term] / len(tokens)) * idf * q_count
        if score > 0:
            scored.append((score, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)
    return scored


def retrieve(task_id: str, query: str, top_k: int = 5) -> list[dict]:
    """Retrieve top-k relevant chunks for a query."""
    chunks = get_chunks(task_id)
    if not chunks:
        return []

    query_tokens = _tokenize(query)
    scored = _tfidf_scores(query_tokens, chunks)

    results = []
    for score, chunk in scored[:top_k]:
        results.append({
            "chunk_id": chunk["chunk_id"],
            "source": chunk["source"],
            "content": chunk["content"],
            "score": round(score, 4),
        })
    return results


def build_rag_context(task: dict, query: str, top_k: int = 5) -> tuple[str, list[dict]]:
    """Build retrieved context string and citation list for LLM prompt."""
    task_id = task.get("task_id", "")
    citations = retrieve(task_id, query, top_k=top_k)

    if not citations:
        return "", []

    context_parts = []
    for i, c in enumerate(citations, 1):
        context_parts.append(f"[Source {i}: {c['source']}]\n{c['content']}")

    context = "\n\n---\n\n".join(context_parts)
    return context, citations


async def generate_rag_response(task: dict, message: str, history: list[dict] | None = None) -> dict:
    """Run RAG pipeline: retrieve → augment prompt → LLM response."""
    import os
    from langchain_groq import ChatGroq

    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise ValueError("GROQ_API_KEY is not configured")

    retrieved_context, citations = build_rag_context(task, message, top_k=5)

    system_prompt = f"""You are DelivAI's RAG-powered Delivery Intelligence Assistant.
Answer using ONLY the retrieved context and task metadata below. If information is missing, say so clearly.
Cite sources by mentioning the source label (e.g., "report", "agent:jira", "risk") when referencing facts.

Task Metadata:
- Goal: {task.get('goal')}
- Project: {task.get('project')}
- Health Score: {task.get('health_score')}/100
- Risk Level: {task.get('risk_level')}

Retrieved Context:
{retrieved_context or 'No indexed documents found. Answer based on task metadata only.'}

Provide clear, actionable answers for Project Managers. Suggest mitigation steps when appropriate."""

    llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=api_key, temperature=0.3)

    messages = [{"role": "system", "content": system_prompt}]
    if history:
        for h in history[-6:]:
            messages.append({"role": h["role"], "content": h["content"]})
    messages.append({"role": "user", "content": message})

    response = await llm.ainvoke(messages)
    return {
        "response": response.content.strip(),
        "citations": citations,
        "retrieval_count": len(citations),
    }
